import type { Perfil, Tarefa } from "./tipos";

/*
 * Regras de permissão do Delega.AI, num lugar só.
 * Perfis: "admin" (administra os acessos), "gestor" (distribui as tarefas) e
 * "colaborador" (cada funcionário, com login próprio).
 * A tabela completa, para explicar o sistema, está em docs/perfis-e-permissoes.md.
 */

export type Papel = "admin" | "gestor" | "colaborador";

export function papelDe(perfil: Perfil): Papel {
  if (perfil === "admin") return "admin";
  return perfil === "gestor" ? "gestor" : "colaborador";
}

/** Só o responsável pela tarefa trabalha nela (detalhar, bloquear, pedir prazo, devolver, mudar status). */
export function ehResponsavel(perfil: Perfil, tarefa: Tarefa) {
  return papelDe(perfil) === "colaborador" && tarefa.responsavelId === perfil;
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

/** Concluir a própria tarefa exige o formulário de conclusão (descrição + imagem). */
export function exigeFormularioConclusao(perfil: Perfil, tarefa: Tarefa) {
  return ehResponsavel(perfil, tarefa);
}
