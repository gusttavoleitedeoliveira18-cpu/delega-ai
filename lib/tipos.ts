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
  /** login de acesso (fictício) */
  login: string;
  /** e-mail corporativo (fictício) */
  email: string;
  /** mês/ano de entrada na empresa (fictício), AAAA-MM */
  desde: string;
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
  /** Checklist montado pelo colaborador (ou pelo gestor). */
  checklist?: ItemChecklist[];
  /** Links de arquivos (ex.: Google Drive). Os arquivos não ficam no app. */
  anexos?: LinkAnexo[];
  /** Detalhes, comentários e ações registradas na tarefa (mais recente no fim). */
  eventos?: EventoTarefa[];
  /** Preenchido enquanto a tarefa está bloqueada. */
  bloqueio?: { motivo: string; em: string };
  /** Pedido de novo prazo aguardando o gestor. */
  pedidoPrazo?: PedidoPrazo;
  /** Preenchido quando o colaborador devolve a tarefa; some quando o gestor reatribui. */
  devolucao?: { motivo: string; em: string; porId: string };
  /** Quando o responsável pegou a tarefa (primeira vez que foi para "Em andamento"). */
  iniciadaEm?: string;
  /** Quando a tarefa foi concluída. */
  concluidaEm?: string;
  /** Formulário de conclusão preenchido pelo colaborador (obrigatório para ele concluir). */
  conclusao?: Conclusao;
}

export interface Conclusao {
  /** O que foi feito (10 a 600 caracteres). */
  descricao: string;
  /** Imagem de comprovação: data URL (foto enviada, já reduzida) ou o caminho da imagem de exemplo. */
  imagem: string;
  imagemNome: string;
  /** Colaborador que preencheu o formulário. */
  porId: string;
  /** true quando o admin preencheu usando "Entrar como" esse colaborador. */
  comoAdmin?: boolean;
  em: string;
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

/** "admin", "gestor" ou o id de um funcionário (ex.: "f1"). */
export type Perfil = "admin" | "gestor" | string;

/* ---------------- Perfis, acessos e colaboração ---------------- */

/** Dados do perfil que o próprio colaborador mantém. */
export interface PerfilColaborador {
  /** "Sobre mim": texto livre do colaborador (até 400 caracteres). */
  sobre: string;
  /** Telefone ou ramal (até 30 caracteres). */
  telefone: string;
  /** Habilidades sugeridas pelo colaborador e aprovadas pelo gestor (entram na análise da IA). */
  habilidadesAprovadas: string[];
}

export type SituacaoSenha = "padrao" | "temporaria" | "definida";

export const SITUACAO_SENHA_ROTULO: Record<SituacaoSenha, string> = {
  padrao: "Senha inicial da demonstração",
  temporaria: "Senha temporária (troca obrigatória)",
  definida: "Senha definida pelo colaborador",
};

/** Credencial de um colaborador. A senha nunca é guardada: só o hash SHA-256 com sal. */
export interface Credencial {
  hash: string;
  situacao: SituacaoSenha;
  alteradaEm?: string;
}

export type TipoAcesso = "login" | "entrar_como" | "senha_redefinida" | "senha_alterada" | "falha_login";

export const TIPO_ACESSO_ROTULO: Record<TipoAcesso, string> = {
  login: "Entrou",
  entrar_como: "Admin entrou como",
  senha_redefinida: "Admin redefiniu a senha",
  senha_alterada: "Colaborador alterou a senha",
  falha_login: "Tentativa com senha errada",
};

export interface RegistroAcesso {
  id: string;
  em: string;
  /** "admin", "gestor" ou id do funcionário a que o registro se refere */
  perfil: Perfil;
  tipo: TipoAcesso;
}

export type StatusPedido = "pendente" | "aprovado" | "recusado";

export interface SugestaoHabilidade {
  id: string;
  funcionarioId: string;
  habilidade: string;
  status: StatusPedido;
  criadaEm: string;
  respondidaEm?: string;
}

/** Tipos de evento registrados na atividade de uma tarefa. */
export type TipoEvento =
  | "detalhe"
  | "comentario"
  | "status"
  | "bloqueio"
  | "desbloqueio"
  | "pedido_prazo"
  | "prazo_aprovado"
  | "prazo_recusado"
  | "devolucao"
  | "reatribuicao"
  | "conclusao";

export interface EventoTarefa {
  id: string;
  em: string;
  tipo: TipoEvento;
  /** quem fez: "gestor" ou id do funcionário */
  autor: Perfil;
  /** true quando o admin fez a ação usando "Entrar como" */
  comoAdmin?: boolean;
  texto: string;
}

export interface ItemChecklist {
  id: string;
  texto: string;
  feito: boolean;
}

export interface LinkAnexo {
  id: string;
  nome: string;
  url: string;
}

export interface PedidoPrazo {
  novaData: string;
  motivo: string;
  em: string;
}

export interface Notificacao {
  id: string;
  em: string;
  /** destinatário: "gestor" ou id do funcionário */
  para: Perfil;
  texto: string;
  tarefaId?: string;
  lida: boolean;
}
