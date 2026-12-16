import { NextResponse, connection } from "next/server";
import { ErroConfiguracao, diagnosticarGemini, modeloConfigurado } from "@/lib/ai/gemini";
import { montarMensagem } from "@/lib/ai/prompt";
import { diaDaSemana, hojeISO } from "@/lib/datas";

export const maxDuration = 60;

/**
 * Diagnóstico da integração com o Gemini. Só funciona com `npm run dev`
 * (na versão publicada responde 404, para não gastar a cota).
 */
export async function GET() {
  await connection();
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ erro: "Disponível só em desenvolvimento." }, { status: 404 });
  }
  const chave = process.env.GEMINI_API_KEY?.trim() ?? "";
  const base = {
    chaveEncontrada: chave.length > 0,
    chaveComeco: chave ? `${chave.slice(0, 4)}… (${chave.length} caracteres)` : "",
    modelo: modeloConfigurado(),
    modeloReserva: process.env.GEMINI_MODEL_RESERVA?.trim() || "gemini-flash-lite-latest (padrão)",
  };
  const hoje = hojeISO();
  const mensagem = montarMensagem({
    comando: "Preciso que alguém refaça o orçamento do cliente Silva até sexta, é urgente.",
    hoje,
    diaSemana: diaDaSemana(hoje),
  });
  try {
    const testes = await diagnosticarGemini(mensagem);
    return NextResponse.json({ ...base, testes }, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    const motivo = erro instanceof ErroConfiguracao ? erro.message : String(erro);
    return NextResponse.json({ ...base, erro: motivo }, { status: 500 });
  }
}
