import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { INSTRUCAO_SISTEMA } from "./prompt";
import { jsonSchemaGemini } from "./schema";

export const MODELO_PADRAO = "gemini-3.8-flash";
export const TEMPO_LIMITE_MS = 25_000;

let cliente: GoogleGenAI | null = null;

function obterCliente() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  cliente ??= new GoogleGenAI({ apiKey });
  return cliente;
}

export function modeloConfigurado() {
  return process.env.GEMINI_MODEL?.trim() || MODELO_PADRAO;
}

export class ErroConfiguracao extends Error {}

/** Chama o Gemini e devolve o texto JSON bruto (validado depois com zod). */
export async function gerarAnaliseBruta(mensagem: string) {
  const ai = obterCliente();
  if (!ai) throw new ErroConfiguracao("GEMINI_API_KEY não configurada no servidor.");

  const modelo = modeloConfigurado();
  // Modelos Gemini 3 "pensam" antes de responder; um raciocínio baixo basta
  // para esta tarefa e deixa a resposta bem mais rápida.
  const raciocinio = modelo.startsWith("gemini-3")
    ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
    : {};

  const resposta = await ai.models.generateContent({
    model: modelo,
    contents: mensagem,
    config: {
      systemInstruction: INSTRUCAO_SISTEMA,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchemaGemini,
      abortSignal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      ...raciocinio,
    },
  });
  return resposta.text ?? "";
}
