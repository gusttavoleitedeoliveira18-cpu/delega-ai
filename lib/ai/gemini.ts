import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { INSTRUCAO_SISTEMA } from "./prompt";
import { jsonSchemaGemini } from "./schema";

/**
 * Modelo principal padrão. Decisão de implementação: o Google indica o gemini-3.5-flash-lite
 * para contas novas (o 2.5 não está mais disponível para elas), e a versão "lite" é a mais
 * rápida e com menos fila no plano gratuito.
 */
export const MODELO_PADRAO = "gemini-3.5-flash-lite";
/** Tentados em ordem quando o principal falha (sobrecarga, cota, demora ou nome inválido). */
export const MODELOS_RESERVA_PADRAO = ["gemini-3.1-flash-lite", "gemini-3.5-flash", "gemini-flash-lite-latest"];
/** Tempo total da análise (a rota tem 30 s) e limite de cada tentativa. */
const TEMPO_TOTAL_MS = 27_000;
const TEMPO_TENTATIVA_MS = 12_000;

let cliente: GoogleGenAI | null = null;

function obterCliente() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  // v1beta: é a versão que lista todos os modelos do AI Studio (a v1 não reconhece alguns nomes).
  cliente ??= new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  return cliente;
}

export function modeloConfigurado() {
  return process.env.GEMINI_MODEL?.trim() || MODELO_PADRAO;
}

/** GEMINI_MODEL_RESERVA aceita um ou mais modelos separados por vírgula. */
export function modelosReserva() {
  const env = process.env.GEMINI_MODEL_RESERVA?.split(",").map((m) => m.trim()).filter(Boolean);
  const lista = env?.length ? env : MODELOS_RESERVA_PADRAO;
  return lista.filter((m) => m !== modeloConfigurado());
}

/** Raciocínio reduzido: basta para esta tarefa e deixa a resposta mais rápida. */
function configRaciocinio(modelo: string) {
  if (modelo.startsWith("gemini-3")) return { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } };
  return {};
}

export class ErroConfiguracao extends Error {}

/** Extrai a mensagem que o Google devolveu (sem chave), para mostrar e registrar. */
export function detalheGoogle(erro: unknown) {
  if (!(erro instanceof Error)) return "";
  let texto = erro.message;
  try {
    const inicio = texto.indexOf("{");
    if (inicio >= 0) {
      const json = JSON.parse(texto.slice(inicio)) as { error?: { message?: string } };
      if (json.error?.message) texto = json.error.message;
    }
  } catch {
    /* mantém o texto original */
  }
  texto = texto.replace(/\s+/g, " ").trim();
  if (texto.length <= 220) return texto;
  const corte = texto.lastIndexOf(". ", 220);
  return corte > 60 ? texto.slice(0, corte + 1) : `${texto.slice(0, 217)}...`;
}

/** O Gemini responde 400 (e não 401) quando a chave é inválida. */
export function chaveInvalida(erro: unknown) {
  return erro instanceof Error && /API_KEY_INVALID|API key not valid/i.test(erro.message);
}

/** Erros em que vale tentar outro modelo. Chave inválida (401/403) não entra: falharia de novo. */
function valeTentarReserva(erro: unknown) {
  if (erro instanceof Error && (erro.name === "TimeoutError" || erro.name === "AbortError")) return true;
  if (chaveInvalida(erro)) return false;
  const status = (erro as { status?: number })?.status;
  if (status === undefined) return true; // falha de rede ou resposta inesperada
  return status === 400 || status === 404 || status === 429 || status >= 500;
}

async function chamar(ai: GoogleGenAI, modelo: string, mensagem: string, tempoMs: number) {
  const resposta = await ai.models.generateContent({
    model: modelo,
    contents: mensagem,
    config: {
      systemInstruction: INSTRUCAO_SISTEMA,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchemaGemini,
      abortSignal: AbortSignal.timeout(tempoMs),
      ...configRaciocinio(modelo),
    },
  });
  return resposta.text ?? "";
}

/**
 * Chama o Gemini e devolve o texto JSON bruto (validado depois com zod) e o modelo
 * que respondeu. Se o principal falhar, tenta os modelos reserva, em ordem, até o
 * tempo total acabar. Se todos falharem, lança o erro que melhor explica a falha.
 */
/** Modelos que o Google disse não existir (404) para esta chave: não são tentados de novo. */
const modelosIndisponiveis = new Set<string>();

/** Quanto mais útil para o usuário, maior: cota e sobrecarga explicam mais do que "modelo não encontrado". */
function relevancia(erro: unknown) {
  const status = (erro as { status?: number })?.status;
  if (status === 429) return 4;
  if (status !== undefined && status >= 500) return 3;
  if (erro instanceof Error && (erro.name === "TimeoutError" || erro.name === "AbortError")) return 2;
  if (status === 404) return 0;
  return 1;
}

export async function gerarAnaliseBruta(mensagem: string): Promise<{ texto: string; modelo: string }> {
  const ai = obterCliente();
  if (!ai) throw new ErroConfiguracao("GEMINI_API_KEY não configurada no servidor.");

  const inicio = Date.now();
  const todos = [modeloConfigurado(), ...modelosReserva()];
  const modelos = todos.filter((m) => !modelosIndisponiveis.has(m));
  let erroMostrado: unknown;
  for (const modelo of modelos.length ? modelos : todos) {
    const restante = TEMPO_TOTAL_MS - (Date.now() - inicio);
    if (restante < 3_000) break;
    try {
      const texto = await chamar(ai, modelo, mensagem, Math.min(restante, TEMPO_TENTATIVA_MS));
      return { texto, modelo };
    } catch (erro) {
      const status = (erro as { status?: number })?.status;
      if (status === 404) modelosIndisponiveis.add(modelo);
      if (erroMostrado === undefined || relevancia(erro) > relevancia(erroMostrado)) erroMostrado = erro;
      console.warn(
        `[analisar] modelo ${modelo} falhou (${status ?? (erro as Error)?.name ?? "erro"}): ${detalheGoogle(erro)}`,
      );
      if (!valeTentarReserva(erro)) break;
    }
  }
  throw erroMostrado;
}

/* ---------- Diagnóstico (só em desenvolvimento) ---------- */

export interface ResultadoTeste {
  teste: string;
  modelo: string;
  ok: boolean;
  status?: number;
  ms: number;
  detalhe: string;
}

/** Modelos testados no diagnóstico (nomes que aparecem no AI Studio). */
const MODELOS_DIAGNOSTICO = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
];

/**
 * 1) Chamada simples em vários modelos, em paralelo, para ver quais respondem e em quanto tempo.
 * 2) Chamada completa (JSON + schema + raciocínio reduzido), igual à do app, nos modelos configurados.
 */
export async function diagnosticarGemini(mensagemExemplo: string): Promise<ResultadoTeste[]> {
  const ai = obterCliente();
  if (!ai) throw new ErroConfiguracao("GEMINI_API_KEY não configurada no servidor.");

  async function medir(teste: string, modelo: string, config: Record<string, unknown>, contents: string) {
    const inicio = performance.now();
    try {
      const r = await ai!.models.generateContent({
        model: modelo,
        contents,
        config: { abortSignal: AbortSignal.timeout(20_000), ...config },
      });
      return {
        teste,
        modelo,
        ok: true,
        ms: Math.round(performance.now() - inicio),
        detalhe: (r.text ?? "").replace(/\s+/g, " ").slice(0, 120),
      };
    } catch (erro) {
      return {
        teste,
        modelo,
        ok: false,
        status: (erro as { status?: number })?.status,
        ms: Math.round(performance.now() - inicio),
        detalhe: `${(erro as Error)?.name ?? ""} ${detalheGoogle(erro)}`.trim().slice(0, 160),
      };
    }
  }

  const simples = await Promise.all(
    MODELOS_DIAGNOSTICO.map((m) => medir("simples", m, configRaciocinio(m), "Responda apenas: ok")),
  );
  const completo = (m: string) => ({
    systemInstruction: INSTRUCAO_SISTEMA,
    temperature: 0.2,
    responseMimeType: "application/json",
    responseJsonSchema: jsonSchemaGemini,
    ...configRaciocinio(m),
  });
  const configurados = [modeloConfigurado(), ...modelosReserva()];
  const completos = await Promise.all(
    configurados.map((m) => medir("completo (igual ao app)", m, completo(m), mensagemExemplo)),
  );
  return [...completos, ...simples.sort((a, b) => Number(b.ok) - Number(a.ok) || a.ms - b.ms)];
}
