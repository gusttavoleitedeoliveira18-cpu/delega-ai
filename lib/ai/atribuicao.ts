import { buscarFuncionario } from "@/lib/equipe";
import type { Apto, Sugestao } from "./schema";

/**
 * Regra de atribuição: "menor carga entre os aptos".
 * A IA indica quem é apto (por função e habilidades), em ordem de aderência.
 * Aqui, de forma determinística, escolhe-se o apto com menos tarefas abertas.
 * Empate: vence quem veio primeiro na lista (maior aderência segundo a IA).
 */
export function escolherPorMenorCarga(
  candidatos: { responsavelId: string; motivo: string }[],
  cargas: Record<string, number>,
  confianca: number,
): { sugestao: Sugestao; aptos: Apto[]; alternativas: Apto[] } {
  if (candidatos.length === 0) throw new Error("Sem candidatos aptos.");
  const aptos: Apto[] = candidatos.map((c) => ({ ...c, carga: cargas[c.responsavelId] ?? 0 }));

  let escolhido = aptos[0];
  for (const a of aptos) if (a.carga < escolhido.carga) escolhido = a;

  const funcao = (id: string) => buscarFuncionario(id)?.funcao ?? id;
  const tarefas = (n: number) => `${n} tarefa${n === 1 ? "" : "s"} aberta${n === 1 ? "" : "s"}`;
  const motivo = escolhido.motivo.trim().replace(/[.;]+$/, "");

  const justificativa =
    aptos.length === 1
      ? `${motivo}. É a única pessoa apta para esta tarefa (${tarefas(escolhido.carga)}).`
      : `${motivo}. Entre os aptos (${aptos.map((a) => `${funcao(a.responsavelId)}: ${a.carga}`).join("; ")}), ` +
        `é quem tem a menor carga: ${tarefas(escolhido.carga)}.`;

  return {
    sugestao: { responsavelId: escolhido.responsavelId, justificativa, confianca: Math.round(confianca) },
    aptos,
    alternativas: aptos.filter((a) => a.responsavelId !== escolhido.responsavelId),
  };
}
