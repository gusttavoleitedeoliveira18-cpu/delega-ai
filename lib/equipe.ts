import type { Funcionario } from "./tipos";

/**
 * Equipe FICTÍCIA do escritório comercial de exemplo.
 * Só função e habilidades são enviadas à IA; o nome nunca sai do navegador.
 */
export const EQUIPE: Funcionario[] = [
  {
    id: "f1",
    login: "matheus.vieira",
    email: "matheus.vieira@vertice.example",
    desde: "2022-03",
    nome: "Matheus Vieira",
    iniciais: "MV",
    funcao: "Vendas externas",
    habilidades: ["Negociação", "Visitas a clientes", "Prospecção", "Propostas comerciais"],
    cor: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200",
  },
  {
    id: "f2",
    login: "kaick.moreira",
    email: "kaick.moreira@vertice.example",
    desde: "2023-01",
    nome: "Kaick Moreira",
    iniciais: "KM",
    funcao: "Orçamentos",
    habilidades: ["Orçamentos", "Precificação", "Planilhas", "Propostas comerciais"],
    cor: "bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200",
  },
  {
    id: "f3",
    login: "alissa.reis",
    email: "alissa.reis@vertice.example",
    desde: "2021-08",
    nome: "Alissa Reis",
    iniciais: "AR",
    funcao: "Administrativo e financeiro",
    habilidades: ["Contas a pagar e receber", "Notas fiscais", "Cobrança", "Planilhas"],
    cor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  },
  {
    id: "f4",
    login: "beatriz.sales",
    email: "beatriz.sales@vertice.example",
    desde: "2023-06",
    nome: "Beatriz Sales",
    iniciais: "BS",
    funcao: "Atendimento e pós-venda",
    habilidades: ["Atendimento ao cliente", "Reclamações", "Follow-up", "Renovação de contratos"],
    cor: "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200",
  },
  {
    id: "f5",
    login: "joao.pacheco",
    email: "joao.pacheco@vertice.example",
    desde: "2024-02",
    nome: "João Pacheco",
    iniciais: "JP",
    funcao: "Marketing e redes sociais",
    habilidades: ["Redes sociais", "Campanhas", "Design gráfico", "Apresentações"],
    cor: "bg-pink-100 text-pink-800 dark:bg-pink-500/20 dark:text-pink-200",
  },
  {
    id: "f6",
    login: "gustavo.oliveira",
    email: "gustavo.oliveira@vertice.example",
    desde: "2022-11",
    nome: "Gustavo Oliveira",
    iniciais: "GO",
    funcao: "Compras e logística",
    habilidades: ["Fornecedores", "Cotações", "Controle de estoque", "Entregas"],
    cor: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  },
];

export const IDS_EQUIPE = EQUIPE.map((f) => f.id);

export function buscarFuncionario(id: string | undefined) {
  return EQUIPE.find((f) => f.id === id);
}

export function buscarPorLogin(login: string) {
  const l = login.trim().toLowerCase();
  return EQUIPE.find((f) => f.login === l || f.email === l);
}

/** Habilidades usadas pela IA: as do cadastro mais as aprovadas pelo gestor. */
export function habilidadesDe(f: Funcionario, aprovadas: string[] = []) {
  const vistas = new Set(f.habilidades.map((h) => h.toLowerCase()));
  return [...f.habilidades, ...aprovadas.filter((h) => !vistas.has(h.toLowerCase()))];
}

/** Senha inicial dos colaboradores na demonstração. */
export const SENHA_INICIAL_COLABORADOR = "1234";
