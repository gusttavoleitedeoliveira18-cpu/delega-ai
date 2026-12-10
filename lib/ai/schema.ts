import { z } from "zod";
import { CATEGORIAS, PRIORIDADES } from "@/lib/tipos";
import { IDS_EQUIPE } from "@/lib/equipe";

/* ---------- Entrada da rota /api/analisar ---------- */

export const LIMITE_COMANDO = 500;

export const entradaSchema = z.object({
  comando: z
    .string()
    .trim()
    .min(5, "Escreva um pedido com pelo menos 5 caracteres.")
    .max(LIMITE_COMANDO, `O pedido pode ter no máximo ${LIMITE_COMANDO} caracteres.`),
  /** tarefas abertas (A fazer + Em andamento) por funcionário, calculadas no navegador */
  cargas: z.record(z.string(), z.number().int().min(0).max(999)),
});
export type EntradaAnalise = z.infer<typeof entradaSchema>;

/* ---------- Saída esperada do modelo ---------- */

const idEquipe = z.string().refine((id) => IDS_EQUIPE.includes(id), {
  message: "A IA indicou um funcionário que não existe na equipe.",
});
const dataISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Prazo fora do formato AAAA-MM-DD.");

export const saidaModeloSchema = z
  .object({
    situacao: z.enum(["completo", "incompleto"]),
    faltando: z.array(z.string()).default([]),
    inferencias: z.array(z.string()).default([]),
    tarefa: z
      .object({
        titulo: z.string().min(3).max(80),
        descricao: z.string().min(3).max(600),
        // o modelo devolve "" quando o pedido não tem prazo
        prazo: z.union([dataISO, z.literal("")]).nullable().transform((v) => v || null),
        prioridade: z.enum(PRIORIDADES),
        categoria: z.enum(CATEGORIAS),
      })
      .nullable()
      .optional(),
    sugestao: z
      .object({
        responsavelId: idEquipe,
        justificativa: z.string().min(5).max(500),
        confianca: z.number().min(0).max(100),
      })
      .nullable()
      .optional(),
    alternativas: z
      .array(z.object({ responsavelId: idEquipe, motivo: z.string().max(300) }))
      .max(2)
      .default([]),
  })
  .superRefine((v, ctx) => {
    if (v.situacao === "completo" && (!v.tarefa || !v.sugestao)) {
      ctx.addIssue({ code: "custom", message: "Resposta completa sem tarefa ou sugestão." });
    }
    if (v.situacao === "incompleto" && v.faltando.length === 0) {
      ctx.addIssue({ code: "custom", message: "Resposta incompleta sem indicar o que falta." });
    }
  });
export type SaidaModelo = z.infer<typeof saidaModeloSchema>;

/**
 * JSON Schema enviado ao Gemini (responseJsonSchema) para forçar o formato.
 * A validação de verdade é feita depois com o zod acima.
 */
export const jsonSchemaGemini = {
  type: "object",
  properties: {
    situacao: { type: "string", enum: ["completo", "incompleto"] },
    faltando: { type: "array", items: { type: "string" } },
    inferencias: { type: "array", items: { type: "string" } },
    tarefa: {
      type: "object",
      description: "Omitir quando situacao = incompleto",
      properties: {
        titulo: { type: "string" },
        descricao: { type: "string" },
        prazo: { type: "string", description: "AAAA-MM-DD, ou string vazia se o pedido não informar prazo" },
        prioridade: { type: "string", enum: [...PRIORIDADES] },
        categoria: { type: "string", enum: [...CATEGORIAS] },
      },
      required: ["titulo", "descricao", "prazo", "prioridade", "categoria"],
    },
    sugestao: {
      type: "object",
      description: "Omitir quando situacao = incompleto",
      properties: {
        responsavelId: { type: "string", enum: IDS_EQUIPE },
        justificativa: { type: "string" },
        confianca: { type: "integer", minimum: 0, maximum: 100 },
      },
      required: ["responsavelId", "justificativa", "confianca"],
    },
    alternativas: {
      type: "array",
      maxItems: 2,
      items: {
        type: "object",
        properties: {
          responsavelId: { type: "string", enum: IDS_EQUIPE },
          motivo: { type: "string" },
        },
        required: ["responsavelId", "motivo"],
      },
    },
  },
  required: ["situacao", "faltando", "inferencias", "alternativas"],
} as const;

/* ---------- Resposta da rota para o navegador ---------- */

export type RespostaAnalise =
  | ({ ok: true; ms: number; modelo: string } & SaidaModelo)
  | {
      ok: false;
      tipo: "configuracao" | "entrada" | "limite" | "ia" | "validacao" | "tempo";
      mensagem: string;
      ms?: number;
      modelo?: string;
    };
