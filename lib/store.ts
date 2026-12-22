"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  Credencial,
  Funcionario,
  EventoTarefa,
  Notificacao,
  Perfil,
  PerfilColaborador,
  RegistroAcesso,
  RegistroIA,
  Status,
  SugestaoHabilidade,
  Tarefa,
  TipoAcesso,
  TipoEvento,
} from "./tipos";
import { STATUS_ROTULO } from "./tipos";
import { tarefasDeExemplo } from "./seed";
import { buscarFuncionario, habilidadesDe } from "./equipe";

export const PERFIL_VAZIO: PerfilColaborador = { sobre: "", telefone: "", habilidadesAprovadas: [] };

interface EstadoApp {
  inicializado: boolean;
  perfil: Perfil;
  /**
   * Há um perfil "logado". Fica só nesta aba (sessionStorage):
   * ao abrir o app de novo, a tela Entrar aparece.
   */
  sessao: boolean;
  /** true quando o admin está usando "Entrar como" outra conta (só nesta aba). */
  comoAdmin: boolean;
  tarefas: Tarefa[];
  historico: RegistroIA[];
  /** Dados de perfil mantidos pelo colaborador, por id do funcionário. */
  perfis: Record<string, PerfilColaborador>;
  /** Hash da senha de cada colaborador. Sem registro = senha inicial da demonstração. */
  credenciais: Record<string, Credencial>;
  acessos: RegistroAcesso[];
  sugestoesHabilidade: SugestaoHabilidade[];
  notificacoes: Notificacao[];

  setPerfil: (p: Perfil) => void;
  entrar: (p: Perfil, opcoes?: { comoAdmin?: boolean }) => void;
  /** Sai do "Entrar como" e volta para a conta do admin. */
  voltarParaAdmin: () => void;
  sair: () => void;
  inicializar: () => void;

  adicionarTarefa: (t: Tarefa) => void;
  /** Atualiza a tarefa e registra automaticamente mudança de status e de responsável. */
  atualizarTarefa: (id: string, dados: Partial<Omit<Tarefa, "id">>, opcoes?: { silencioso?: boolean }) => void;
  excluirTarefa: (id: string) => void;
  /** Registra um evento na tarefa (autor = perfil atual). */
  registrarEvento: (tarefaId: string, tipo: TipoEvento, texto: string) => void;

  registrarIA: (r: RegistroIA) => void;
  atualizarRegistro: (id: string, dados: Partial<RegistroIA>) => void;

  atualizarPerfilColaborador: (id: string, dados: Partial<Omit<PerfilColaborador, "habilidadesAprovadas">>) => void;
  definirCredencial: (id: string, c: Credencial) => void;
  registrarAcesso: (perfil: Perfil, tipo: TipoAcesso) => void;
  sugerirHabilidade: (funcionarioId: string, habilidade: string) => void;
  responderSugestao: (id: string, aprovar: boolean) => void;
  removerHabilidadeAprovada: (funcionarioId: string, habilidade: string) => void;

  notificar: (para: Perfil, texto: string, tarefaId?: string) => void;
  marcarNotificacoesLidas: (para: Perfil) => void;

  redefinirDemonstracao: () => void;
}

const CHAVE_SESSAO = "delega-ai:sessao";
/** Perfil logado NESTA aba (cada aba do navegador pode estar numa conta diferente). */
const CHAVE_PERFIL = "delega-ai:perfil";
/** Pedido de "Entrar como" para a nova aba: { perfil, token, expira }. */
const CHAVE_ENTRAR_COMO = "delega-ai:entrar-como";
/** Nome do item do localStorage com os dados do app (usado para sincronizar as abas). */
export const CHAVE_DADOS = "delega-ai:v1";
/** Disparado quando o localStorage não tem mais espaço para salvar. */
export const EVENTO_SEM_ESPACO = "delega-ai:sem-espaco";
const CHAVE_COMO_ADMIN = "delega-ai:como-admin";
const LIMITE_ACESSOS = 300;
const LIMITE_NOTIFICACOES = 200;

/** Campos que, editados pelo gestor, geram aviso ao responsável. */
const CAMPOS_DO_GESTOR = ["titulo", "descricao", "prazo", "prioridade", "categoria"];

export function novoId(prefixo: string) {
  return `${prefixo}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function nomeCurto(p: Perfil) {
  if (p === "admin") return "Admin";
  return p === "gestor" ? "Gestor" : (buscarFuncionario(p)?.nome ?? "Colaborador");
}

/** Lê a sessão desta aba (chamado depois de carregar o estado salvo). */
export function restaurarSessao() {
  const perfil = sessionStorage.getItem(CHAVE_PERFIL);
  useApp.setState({
    ...(perfil ? { perfil } : {}),
    // Sessões de versões antigas (sem perfil salvo na aba) pedem login de novo.
    sessao: !!perfil && sessionStorage.getItem(CHAVE_SESSAO) === "1",
    comoAdmin: sessionStorage.getItem(CHAVE_COMO_ADMIN) === "1",
  });
}

// Redefinir não muda quem está logado nesta aba.
const estadoInicialDados = () => ({
  inicializado: true,
  tarefas: tarefasDeExemplo(),
  historico: [] as RegistroIA[],
  perfis: {} as Record<string, PerfilColaborador>,
  credenciais: {} as Record<string, Credencial>,
  acessos: [] as RegistroAcesso[],
  sugestoesHabilidade: [] as SugestaoHabilidade[],
  notificacoes: [] as Notificacao[],
});

export const useApp = create<EstadoApp>()(
  persist(
    (set, get) => {
      const notificacao = (para: Perfil, texto: string, tarefaId?: string): Notificacao => ({
        id: novoId("n"),
        em: new Date().toISOString(),
        para,
        texto,
        tarefaId,
        lida: false,
      });
      const evento = (tipo: TipoEvento, texto: string): EventoTarefa => {
        const { perfil, comoAdmin } = get();
        return { id: novoId("e"), em: new Date().toISOString(), tipo, autor: perfil, comoAdmin: comoAdmin || undefined, texto };
      };

      return {
        inicializado: false,
        perfil: "gestor",
        sessao: false,
        comoAdmin: false,
        tarefas: [],
        historico: [],
        perfis: {},
        credenciais: {},
        acessos: [],
        sugestoesHabilidade: [],
        notificacoes: [],

        setPerfil: (perfil) => set({ perfil }),
        entrar: (perfil, opcoes) => {
          const comoAdmin = !!opcoes?.comoAdmin;
          sessionStorage.setItem(CHAVE_SESSAO, "1");
          sessionStorage.setItem(CHAVE_PERFIL, perfil);
          if (comoAdmin) sessionStorage.setItem(CHAVE_COMO_ADMIN, "1");
          else sessionStorage.removeItem(CHAVE_COMO_ADMIN);
          set({ perfil, sessao: true, comoAdmin });
          get().registrarAcesso(perfil, comoAdmin ? "entrar_como" : "login");
        },
        voltarParaAdmin: () => {
          sessionStorage.removeItem(CHAVE_COMO_ADMIN);
          sessionStorage.setItem(CHAVE_PERFIL, "admin");
          set({ perfil: "admin", comoAdmin: false });
        },
        sair: () => {
          sessionStorage.removeItem(CHAVE_SESSAO);
          sessionStorage.removeItem(CHAVE_PERFIL);
          sessionStorage.removeItem(CHAVE_COMO_ADMIN);
          set({ sessao: false, comoAdmin: false });
        },
        inicializar: () => set((s) => (s.inicializado ? s : { inicializado: true, tarefas: tarefasDeExemplo() })),

        adicionarTarefa: (t) =>
          set((s) => ({
            tarefas: [t, ...s.tarefas],
            notificacoes: [notificacao(t.responsavelId, `Nova tarefa para você: “${t.titulo}”.`, t.id), ...s.notificacoes],
          })),

        atualizarTarefa: (id, dados, opcoes) =>
          set((s) => {
            const antes = s.tarefas.find((t) => t.id === id);
            if (!antes) return s;
            const novosEventos: EventoTarefa[] = [];
            const novasNotificacoes: Notificacao[] = [];
            const extra: Partial<Tarefa> = {};

            if (dados.status && dados.status !== antes.status) {
              const agora = new Date().toISOString();
              novosEventos.push(evento("status", `Status: ${STATUS_ROTULO[antes.status]} → ${STATUS_ROTULO[dados.status]}.`));
              if (s.perfil !== "gestor" && dados.status === "concluida") {
                novasNotificacoes.push(notificacao("gestor", `${nomeCurto(s.perfil)} concluiu “${antes.titulo}”.`, id));
              }
              // "Pegou a tarefa": a primeira vez que ela vai para Em andamento (ou direto para Concluída).
              if (!antes.iniciadaEm && dados.status !== "a_fazer") extra.iniciadaEm = agora;
              if (dados.status === "concluida") {
                extra.bloqueio = undefined;
                extra.concluidaEm = agora;
              }
              // Reabrir apaga a conclusão anterior: ao concluir de novo, o formulário é preenchido outra vez.
              if (antes.status === "concluida") {
                extra.concluidaEm = undefined;
                extra.conclusao = undefined;
              }
            }
            if (dados.responsavelId && dados.responsavelId !== antes.responsavelId) {
              novosEventos.push(
                evento("reatribuicao", `Responsável: ${nomeCurto(antes.responsavelId)} → ${nomeCurto(dados.responsavelId)}.`),
              );
              novasNotificacoes.push(notificacao(dados.responsavelId, `Nova tarefa para você: “${antes.titulo}”.`, id));
              // Reatribuir encerra a devolução, o bloqueio e o pedido de prazo da pessoa anterior.
              extra.devolucao = undefined;
              extra.bloqueio = undefined;
              extra.pedidoPrazo = undefined;
              // A nova pessoa começa do zero: datas e conclusão da anterior ficam só no histórico.
              extra.iniciadaEm = undefined;
              extra.concluidaEm = undefined;
              extra.conclusao = undefined;
            } else if (
              !opcoes?.silencioso &&
              s.perfil === "gestor" &&
              Object.keys(dados).some((k) => CAMPOS_DO_GESTOR.includes(k))
            ) {
              novasNotificacoes.push(notificacao(antes.responsavelId, `O gestor atualizou “${antes.titulo}”.`, id));
            }

            return {
              tarefas: s.tarefas.map((t) =>
                t.id === id
                  ? {
                      ...t,
                      ...dados,
                      ...extra,
                      eventos: [...(t.eventos ?? []), ...novosEventos],
                      atualizadaEm: new Date().toISOString(),
                    }
                  : t,
              ),
              notificacoes: [...novasNotificacoes, ...s.notificacoes].slice(0, LIMITE_NOTIFICACOES),
            };
          }),

        excluirTarefa: (id) => set((s) => ({ tarefas: s.tarefas.filter((t) => t.id !== id) })),

        registrarEvento: (tarefaId, tipo, texto) =>
          set((s) => ({
            tarefas: s.tarefas.map((t) =>
              t.id === tarefaId
                ? { ...t, eventos: [...(t.eventos ?? []), evento(tipo, texto)], atualizadaEm: new Date().toISOString() }
                : t,
            ),
          })),

        registrarIA: (r) => set((s) => ({ historico: [r, ...s.historico] })),
        atualizarRegistro: (id, dados) =>
          set((s) => ({ historico: s.historico.map((r) => (r.id === id ? { ...r, ...dados } : r)) })),

        atualizarPerfilColaborador: (id, dados) =>
          set((s) => ({ perfis: { ...s.perfis, [id]: { ...PERFIL_VAZIO, ...s.perfis[id], ...dados } } })),

        definirCredencial: (id, c) => set((s) => ({ credenciais: { ...s.credenciais, [id]: c } })),

        registrarAcesso: (perfil, tipo) =>
          set((s) => ({
            acessos: [{ id: novoId("a"), em: new Date().toISOString(), perfil, tipo }, ...s.acessos].slice(0, LIMITE_ACESSOS),
          })),

        sugerirHabilidade: (funcionarioId, habilidade) =>
          set((s) => ({
            sugestoesHabilidade: [
              { id: novoId("h"), funcionarioId, habilidade, status: "pendente", criadaEm: new Date().toISOString() },
              ...s.sugestoesHabilidade,
            ],
            notificacoes: [
              notificacao("gestor", `${nomeCurto(funcionarioId)} sugeriu a habilidade “${habilidade}”.`),
              ...s.notificacoes,
            ],
          })),

        responderSugestao: (id, aprovar) =>
          set((s) => {
            const sug = s.sugestoesHabilidade.find((h) => h.id === id);
            if (!sug || sug.status !== "pendente") return s;
            const perfilAtual = { ...PERFIL_VAZIO, ...s.perfis[sug.funcionarioId] };
            const perfis = aprovar
              ? {
                  ...s.perfis,
                  [sug.funcionarioId]: {
                    ...perfilAtual,
                    habilidadesAprovadas: [...perfilAtual.habilidadesAprovadas, sug.habilidade],
                  },
                }
              : s.perfis;
            return {
              perfis,
              sugestoesHabilidade: s.sugestoesHabilidade.map((h) =>
                h.id === id ? { ...h, status: aprovar ? "aprovado" : "recusado", respondidaEm: new Date().toISOString() } : h,
              ),
              notificacoes: [
                notificacao(
                  sug.funcionarioId,
                  aprovar
                    ? `O gestor aprovou a habilidade “${sug.habilidade}”. Ela já conta na análise da IA.`
                    : `O gestor recusou a habilidade “${sug.habilidade}”.`,
                ),
                ...s.notificacoes,
              ],
            };
          }),

        removerHabilidadeAprovada: (funcionarioId, habilidade) =>
          set((s) => {
            const p = { ...PERFIL_VAZIO, ...s.perfis[funcionarioId] };
            return {
              perfis: {
                ...s.perfis,
                [funcionarioId]: { ...p, habilidadesAprovadas: p.habilidadesAprovadas.filter((h) => h !== habilidade) },
              },
            };
          }),

        notificar: (para, texto, tarefaId) =>
          set((s) => ({ notificacoes: [notificacao(para, texto, tarefaId), ...s.notificacoes].slice(0, LIMITE_NOTIFICACOES) })),

        marcarNotificacoesLidas: (para) =>
          set((s) => ({ notificacoes: s.notificacoes.map((n) => (n.para === para ? { ...n, lida: true } : n)) })),

        redefinirDemonstracao: () => set(estadoInicialDados()),
      };
    },
    {
      name: CHAVE_DADOS,
      version: 2,
      // Se o espaço do navegador acabar (imagens), avisa em vez de quebrar a tela.
      storage: createJSONStorage(() => ({
        getItem: (k) => localStorage.getItem(k),
        removeItem: (k) => localStorage.removeItem(k),
        setItem: (k, v) => {
          try {
            localStorage.setItem(k, v);
          } catch {
            window.dispatchEvent(new Event(EVENTO_SEM_ESPACO));
          }
        },
      })),
      skipHydration: true,
      // v1 -> v2: os campos novos começam vazios (o merge com o estado inicial cuida disso).
      migrate: (salvo) => salvo as EstadoApp,
      // O perfil logado é de cada aba: ignora o "perfil" que versões antigas salvavam no localStorage.
      merge: (salvo, atual) => {
        const { perfil: _ignorado, ...dados } = (salvo ?? {}) as Partial<EstadoApp>;
        void _ignorado;
        return { ...atual, ...dados };
      },
      partialize: (s) => ({
        inicializado: s.inicializado,
        tarefas: s.tarefas,
        historico: s.historico,
        perfis: s.perfis,
        credenciais: s.credenciais,
        acessos: s.acessos,
        sugestoesHabilidade: s.sugestoesHabilidade,
        notificacoes: s.notificacoes,
      }),
    },
  ),
);

/** true depois que o estado foi lido do localStorage. */
export const useHidratado = create<{ ok: boolean; marcar: () => void }>((set) => ({
  ok: false,
  marcar: () => set({ ok: true }),
}));

/** Atalho para mudar o status de uma tarefa. */
export function moverTarefa(id: string, status: Status) {
  useApp.getState().atualizarTarefa(id, { status });
}

/** Tela inicial de cada perfil. */
export function inicioDoPerfil(perfil: Perfil) {
  if (perfil === "admin") return "/acessos";
  return perfil === "gestor" ? "/nova-demanda" : "/minhas-tarefas";
}

/** Perfil completo (com valores padrão) de um colaborador. */
export function usePerfilColaborador(id: string) {
  const p = useApp((s) => s.perfis[id]);
  return { ...PERFIL_VAZIO, ...p };
}

/** Habilidades de cada pessoa como a IA vê: cadastro + aprovadas pelo gestor. */
export function useHabilidadesDe() {
  const perfis = useApp((s) => s.perfis);
  return (f: Funcionario) => habilidadesDe(f, perfis[f.id]?.habilidadesAprovadas);
}

/* ---------------- "Entrar como" numa nova aba ---------------- */

const VALIDADE_ENTRAR_COMO_MS = 60_000;

/**
 * O admin abre a conta de outra pessoa numa NOVA aba do navegador; a aba do admin continua aberta.
 * A aba nova recebe um código de uso único (válido por 1 minuto) e entra na conta pedida.
 */
export function abrirEntrarComoEmNovaAba(perfil: Perfil) {
  const token = crypto.randomUUID();
  localStorage.setItem(CHAVE_ENTRAR_COMO, JSON.stringify({ perfil, token, expira: Date.now() + VALIDADE_ENTRAR_COMO_MS }));
  const aba = window.open(`/entrar-como?t=${encodeURIComponent(token)}`, "_blank");
  if (aba) aba.opener = null;
  return !!aba;
}

/** Usado pela aba nova: confere o código, apaga o pedido e devolve o perfil (ou null). */
export function consumirEntrarComo(token: string): Perfil | null {
  const bruto = localStorage.getItem(CHAVE_ENTRAR_COMO);
  if (!bruto) return null;
  try {
    const pedido = JSON.parse(bruto) as { perfil: Perfil; token: string; expira: number };
    if (pedido.token !== token || Date.now() > pedido.expira) return null;
    localStorage.removeItem(CHAVE_ENTRAR_COMO);
    return pedido.perfil;
  } catch {
    return null;
  }
}

/* ---------------- Datas de tarefas antigas ---------------- */

/**
 * Tarefas concluídas antes da versão com datas não têm "pegou" e "concluiu".
 * Recupera as datas do histórico da tarefa (eventos de status), quando ele existe.
 */
export function completarDatasDasTarefas() {
  const { tarefas } = useApp.getState();
  let mudou = false;
  const novas = tarefas.map((t) => {
    if (t.status === "a_fazer" || (t.iniciadaEm && (t.status !== "concluida" || t.concluidaEm))) return t;
    const status = (t.eventos ?? []).filter((e) => e.tipo === "status");
    const iniciadaEm = t.iniciadaEm ?? status.find((e) => /→ (Em andamento|Concluída)/.test(e.texto))?.em;
    const concluidaEm =
      t.status === "concluida" ? (t.concluidaEm ?? [...status].reverse().find((e) => /→ Concluída/.test(e.texto))?.em) : t.concluidaEm;
    if (iniciadaEm === t.iniciadaEm && concluidaEm === t.concluidaEm) return t;
    mudou = true;
    return { ...t, iniciadaEm, concluidaEm };
  });
  if (mudou) useApp.setState({ tarefas: novas });
}
