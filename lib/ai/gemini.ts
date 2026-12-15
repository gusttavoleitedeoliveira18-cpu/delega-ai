import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { INSTRUCAO_SISTEMA } from "./prompt";
import { jsonSchemaGemini } from "./schema";

export const MODELO_PADRAO = "gemini-3.8-flash";
/** Usado quando o modelo principal falha (sobrecarga, cota, demora ou nome inválido). */
export const MODELO_RESERVA_PADRAO = "gemini-flash-lite-latest";
/** Limites por tentativa: a soma fica abaixo dos 30 s da rota. */
const TEMPO_PRINCIPAL_MS = 15_000;
const TEMPO_RESERVA_MS = 12_000;

let cliente: GoogleGenAI | null = null;

function obterCliente() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  cliente ??= new GoogleGenAI({ apiKey });
  return cliente;
}

export function modeloConfigurado() {
  return process.env.GEMINI_MODEL?.trim() || MODELO_PADRAO;
}

function modeloReserva() {
  return process.env.GEMINI_MODEL_RESERVA?.trim() || MODELO_RESERVA_PADRAO;
}

export class ErroConfiguracao extends Error {}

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

async function chamar(ai: GoogleGenAI, modelo: string, mensagem: string, tempoMs: number, comRaciocinioBaixo: boolean) {
  const resposta = await ai.models.generateContent({
    model: modelo,
    contents: mensagem,
    config: {
      systemInstruction: INSTRUCAO_SISTEMA,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchemaGemini,
      abortSignal: AbortSignal.timeout(tempoMs),
      // Modelos Gemini 3 "pensam" antes de responder; um raciocínio baixo basta
      // para esta tarefa e deixa a resposta bem mais rápida.
      ...(comRaciocinioBaixo ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
    },
  });
  return resposta.text ?? "";
}

/**
 * Chama o Gemini e devolve o texto JSON bruto (validado depois com zod) e o modelo
 * que respondeu. Se o modelo principal falhar, tenta uma vez o modelo reserva.
 */
export async function gerarAnaliseBruta(mensagem: string): Promise<{ texto: string; modelo: string }> {
  const ai = obterCliente();
  if (!ai) throw new ErroConfiguracao("GEMINI_API_KEY não configurada no servidor.");

  const principal = modeloConfigurado();
  try {
    const texto = await chamar(ai, principal, mensagem, TEMPO_PRINCIPAL_MS, principal.startsWith("gemini-3"));
    return { texto, modelo: principal };
  } catch (erro) {
    const reserva = modeloReserva();
    if (reserva === principal || !valeTentarReserva(erro)) throw erro;
    const status = (erro as { status?: number })?.status;
    console.warn(
      `[analisar] modelo ${principal} falhou (${status ?? (erro as Error)?.name ?? "erro"}); tentando ${reserva}.`,
    );
    const texto = await chamar(ai, reserva, mensagem, TEMPO_RESERVA_MS, false);
    return { texto, modelo: reserva };
  }
}
