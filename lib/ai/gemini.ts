import "server-only";
import { GoogleGenAI } from "@google/genai";
import { INSTRUCAO_SISTEMA } from "./prompt";
import { jsonSchemaGemini } from "./schema";

export const MODELO_PADRAO = "gemini-3.8-flash";
export const TEMPO_LIMITE_MS = 20_000;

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

  const resposta = await ai.models.generateContent({
    model: modeloConfigurado(),
    contents: mensagem,
    config: {
      systemInstruction: INSTRUCAO_SISTEMA,
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: jsonSchemaGemini,
      abortSignal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    },
  });
  return resposta.text ?? "";
}
