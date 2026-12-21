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
  /**
   * Habilidades sugeridas pelo colaborador e APROVADAS pelo gestor, por funcionário.
   * Somam-se às do cadastro na lista enviada à IA.
   */
  habilidadesExtras: z
    .record(
      z.string().refine((id) => IDS_EQUIPE.includes(id), { message: "Funcionário inexistente." }),
      z.array(z.string().trim().min(2).max(40)).max(8),
    )
    .optional()
    .default({}),
});
export type EntradaAnalise = z.infer<typeof entradaSchema>;

/* ---------- Saída esperada do modelo ---------- */

const idEquipe = z.string().refine((id) => IDS_EQUIPE.includes(id), {
  message: "A IA indicou um funcionário que não existe na equipe.",
});
const dataISO = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Prazo fora do formato AAAA-MM-DD.");

/**
 * O modelo NÃO escolhe o responsável: ele lista quem é apto (por função e habilidades),
 * do mais para o menos aderente. A escolha por menor carga é feita no servidor (atribuicao.ts).
 */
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
    candidatos: z
      .array(z.object({ responsavelId: idEquipe, motivo: z.string().min(3).max(300) }))
      .max(IDS_EQUIPE.length)
      .default([])
      .refine((lista) => new Set(lista.map((c) => c.responsavelId)).size === lista.length, {
        message: "A IA repetiu um candidato.",
      }),
    confianca: z.number().min(0).max(100).nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.situacao === "completo") {
      if (!v.tarefa) ctx.addIssue({ code: "custom", message: "Resposta completa sem tarefa." });
      if (v.candidatos.length === 0) ctx.addIssue({ code: "custom", message: "Resposta completa sem candidatos aptos." });
      if (typeof v.confianca !== "number") ctx.addIssue({ code: "custom", message: "Resposta completa sem confiança." });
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
    candidatos: {
      type: "array",
      description: "Todas as pessoas aptas, da mais para a menos aderente. Vazio quando situacao = incompleto",
      maxItems: IDS_EQUIPE.length,
      items: {
        type: "object",
        properties: {
          responsavelId: { type: "string", enum: IDS_EQUIPE },
          motivo: { type: "string" },
        },
        required: ["responsavelId", "motivo"],
      },
    },
    confianca: { type: "integer", minimum: 0, maximum: 100 },
  },
  required: ["situacao", "faltando", "inferencias", "candidatos"],
} as const;

/* ---------- Resposta da rota para o navegador ---------- */

export interface Sugestao {
  responsavelId: string;
  justificativa: string;
  confianca: number;
}
export interface Apto {
  responsavelId: string;
  motivo: string;
  carga: number;
}

export type RespostaAnalise =
  | {
      ok: true;
      ms: number;
      modelo: string;
      situacao: "completo" | "incompleto";
      faltando: string[];
      inferencias: string[];
      tarefa: NonNullable<SaidaModelo["tarefa"]> | null;
      /** escolhido pela regra "menor carga entre os aptos" */
      sugestao: Sugestao | null;
      /** demais aptos (ordem de aderência) */
      alternativas: Apto[];
      /** todos os aptos, com a carga usada na decisão */
      aptos: Apto[];
    }
  | {
      ok: false;
      tipo: "configuracao" | "entrada" | "limite" | "ia" | "validacao" | "tempo";
      mensagem: string;
      ms?: number;
      modelo?: string;
    };
