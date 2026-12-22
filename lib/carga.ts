import type { Tarefa } from "./tipos";
import { EQUIPE } from "./equipe";

/** Referência visual da barra: 5 tarefas abertas = barra cheia. */
export const CARGA_REFERENCIA = 5;

/** Tarefas abertas por pessoa. Tarefa devolvida ao gestor não conta para quem devolveu. */
export function contarAbertas(tarefas: Tarefa[]) {
  const cargas: Record<string, number> = Object.fromEntries(EQUIPE.map((f) => [f.id, 0]));
  for (const t of tarefas) {
    if (t.status !== "concluida" && !t.devolucao && t.responsavelId in cargas) cargas[t.responsavelId] += 1;
  }
  return cargas;
}

export function nivelCarga(abertas: number) {
  if (abertas <= 1) return { rotulo: "Livre", tom: "livre" as const };
  if (abertas <= 3) return { rotulo: "Equilibrada", tom: "media" as const };
  return { rotulo: "Alta", tom: "alta" as const };
}
