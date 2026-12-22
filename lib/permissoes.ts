import type { Perfil, Tarefa } from "./tipos";

/*
 * Regras de permissão do Delega.AI, num lugar só.
 * Perfis: "gestor" (um login) e "colaborador" (cada funcionário, com login próprio).
 * A tabela completa, para explicar o sistema, está em docs/perfis-e-permissoes.md.
 */

export type Papel = "gestor" | "colaborador";

export function papelDe(perfil: Perfil): Papel {
  return perfil === "gestor" ? "gestor" : "colaborador";
}

/** Só o responsável pela tarefa trabalha nela (detalhar, bloquear, pedir prazo, devolver, mudar status). */
export function ehResponsavel(perfil: Perfil, tarefa: Tarefa) {
  return perfil !== "gestor" && tarefa.responsavelId === perfil;
}

/** Checklist e links: o responsável e o gestor. */
export function podeEditarApoio(perfil: Perfil, tarefa: Tarefa) {
  return perfil === "gestor" || ehResponsavel(perfil, tarefa);
}

/** Comentários: o responsável e o gestor. Os demais colaboradores só leem. */
export function podeComentar(perfil: Perfil, tarefa: Tarefa) {
  return perfil === "gestor" || ehResponsavel(perfil, tarefa);
}

/** Bloquear, pedir prazo e devolver: só o responsável, com a tarefa aberta e não devolvida. */
export function podeAcionarColaborador(perfil: Perfil, tarefa: Tarefa) {
  return ehResponsavel(perfil, tarefa) && tarefa.status !== "concluida" && !tarefa.devolucao;
}
