import { NextResponse } from "next/server";
import { entradaSchema, saidaModeloSchema, type RespostaAnalise } from "@/lib/ai/schema";
import { montarMensagem } from "@/lib/ai/prompt";
import { escolherPorMenorCarga } from "@/lib/ai/atribuicao";
import { ErroConfiguracao, chaveInvalida, detalheGoogle, gerarAnaliseBruta, modeloConfigurado } from "@/lib/ai/gemini";
import { diaDaSemana, hojeISO } from "@/lib/datas";

export const maxDuration = 30;

/* Limite simples por IP (memória da instância; best effort em ambiente serverless). */
const JANELA_MS = 60_000;
const MAX_POR_JANELA = 10;
const acessos = new Map<string, number[]>();

function excedeuLimite(ip: string) {
  const agora = Date.now();
  const recentes = (acessos.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
  recentes.push(agora);
  acessos.set(ip, recentes);
  return recentes.length > MAX_POR_JANELA;
}

function responder(corpo: RespostaAnalise, status = 200) {
  return NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (excedeuLimite(ip)) {
    return responder(
      { ok: false, tipo: "limite", mensagem: "Muitas análises em sequência. Aguarde um minuto." },
      429,
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return responder({ ok: false, tipo: "entrada", mensagem: "Requisição inválida." }, 400);
  }

  const entrada = entradaSchema.safeParse(json);
  if (!entrada.success) {
    return responder(
      { ok: false, tipo: "entrada", mensagem: entrada.error.issues[0]?.message ?? "Entrada inválida." },
      400,
    );
  }

  const hoje = hojeISO();
  const mensagem = montarMensagem({
    comando: entrada.data.comando,
    hoje,
    diaSemana: diaDaSemana(hoje),
    habilidadesExtras: entrada.data.habilidadesExtras,
  });
  let modelo = modeloConfigurado();
  const inicio = performance.now();

  let bruto: string;
  try {
    const resultado = await gerarAnaliseBruta(mensagem);
    bruto = resultado.texto;
    modelo = resultado.modelo;
  } catch (erro) {
    const ms = Math.round(performance.now() - inicio);
    if (erro instanceof ErroConfiguracao) {
      return responder(
        { ok: false, tipo: "configuracao", mensagem: "A IA não está configurada no servidor (chave ausente).", ms, modelo },
        503,
      );
    }
    const nome = erro instanceof Error ? erro.name : "";
    if (nome === "TimeoutError" || nome === "AbortError") {
      console.error(`[analisar] sem resposta do Gemini em ${ms} ms (modelo ${modelo}).`);
      return responder(
        {
          ok: false,
          tipo: "tempo",
          mensagem:
            "A IA demorou demais para responder. Se acontecer sempre, a rede pode estar bloqueando o acesso ao Google.",
          ms,
          modelo,
        },
        504,
      );
    }
    // Falha de rede antes de qualquer resposta (proxy, firewall, sem internet).
    const causa = (erro as { cause?: { code?: string } })?.cause?.code;
    if (causa || (erro instanceof Error && /fetch failed/i.test(erro.message))) {
      console.error("[analisar] falha de conexão com o Gemini:", causa ?? (erro as Error).message);
      return responder(
        {
          ok: false,
          tipo: "ia",
          mensagem: "Não foi possível conectar ao serviço de IA. Verifique a internet ou se a rede bloqueia o Google.",
          ms,
          modelo,
        },
        502,
      );
    }
    const status = (erro as { status?: number })?.status;
    console.error("[analisar] falha na chamada ao Gemini:", status, erro instanceof Error ? erro.message : erro);
    const mensagemErro =
      chaveInvalida(erro)
        ? "Chave da IA inválida. Confira a GEMINI_API_KEY no arquivo .env.local (ou na Vercel) e reinicie o servidor."
        : status === 429
        ? "Limite do plano gratuito da IA atingido (muitas análises em pouco tempo). Aguarde cerca de 1 minuto e tente de novo, ou crie a tarefa manualmente."
        : status === 400 || status === 404
          ? `A IA recusou a requisição (erro ${status}): ${detalheGoogle(erro) || "verifique GEMINI_MODEL e a chave"}.`
          : status === 503
            ? "Os modelos de IA do Google estão sobrecarregados agora. Aguarde alguns segundos e tente de novo."
          : status === 401 || status === 403
            ? "Chave da IA inválida ou sem permissão."
            : `Não foi possível falar com a IA agora${status ? ` (erro ${status} do Gemini)` : ""}. Tente de novo em instantes.`;
    return responder({ ok: false, tipo: "ia", mensagem: mensagemErro, ms, modelo }, 502);
  }
  const ms = Math.round(performance.now() - inicio);

  let objeto: unknown;
  try {
    objeto = JSON.parse(bruto);
  } catch {
    return responder(
      { ok: false, tipo: "validacao", mensagem: "A IA respondeu em um formato inesperado.", ms, modelo },
      502,
    );
  }

  const saida = saidaModeloSchema.safeParse(objeto);
  if (!saida.success) {
    console.error("[analisar] resposta fora do schema:", saida.error.issues);
    return responder(
      { ok: false, tipo: "validacao", mensagem: "A resposta da IA não passou na validação.", ms, modelo },
      502,
    );
  }

  const dados = saida.data;
  const base = { ok: true as const, ms, modelo, faltando: dados.faltando, inferencias: dados.inferencias };

  if (dados.situacao === "incompleto") {
    return responder({ ...base, situacao: "incompleto", tarefa: null, sugestao: null, alternativas: [], aptos: [] });
  }

  // Regra "menor carga entre os aptos": a IA lista os aptos; o servidor escolhe o de menor carga.
  const { sugestao, aptos, alternativas } = escolherPorMenorCarga(
    dados.candidatos,
    entrada.data.cargas,
    dados.confianca ?? 0,
  );
  return responder({ ...base, situacao: "completo", tarefa: dados.tarefa!, sugestao, alternativas, aptos });
}
