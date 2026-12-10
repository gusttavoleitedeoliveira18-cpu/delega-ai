export const PRIORIDADES = ["baixa", "media", "alta", "urgente"] as const;
export type Prioridade = (typeof PRIORIDADES)[number];

export const PRIORIDADE_ROTULO: Record<Prioridade, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Urgente",
};

export const CATEGORIAS = [
  "Vendas",
  "Orçamentos",
  "Financeiro",
  "Atendimento",
  "Marketing",
  "Compras e logística",
  "Administrativo",
  "Outro",
] as const;
export type Categoria = (typeof CATEGORIAS)[number];

export const STATUS = ["a_fazer", "em_andamento", "concluida"] as const;
export type Status = (typeof STATUS)[number];

export const STATUS_ROTULO: Record<Status, string> = {
  a_fazer: "A fazer",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};

export interface Funcionario {
  id: string;
  nome: string;
  iniciais: string;
  funcao: string;
  habilidades: string[];
  /** classe de cor do avatar */
  cor: string;
}

export interface Tarefa {
  id: string;
  titulo: string;
  descricao: string;
  /** AAAA-MM-DD */
  prazo: string;
  prioridade: Prioridade;
  categoria: Categoria;
  responsavelId: string;
  status: Status;
  origem: "ia" | "manual";
  criadaEm: string;
  atualizadaEm: string;
}

export type DecisaoGestor = "pendente" | "aceitou" | "trocou" | "descartou";

export interface RegistroIA {
  id: string;
  criadoEm: string;
  comando: string;
  resultado: "tarefa" | "incompleto" | "erro";
  modelo?: string;
  /** tempo de resposta da IA medido no servidor (ms) */
  ms?: number;
  /** tempo total percebido no navegador (ms) */
  msTotal?: number;
  sugeridoId?: string;
  finalId?: string;
  confianca?: number;
  justificativa?: string;
  faltando?: string[];
  erro?: string;
  decisao: DecisaoGestor;
  editouCampos?: boolean;
  tarefaId?: string;
}

export type Perfil = "gestor" | string;
