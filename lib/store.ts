"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Perfil, RegistroIA, Status, Tarefa } from "./tipos";
import { tarefasDeExemplo } from "./seed";

interface EstadoApp {
  inicializado: boolean;
  perfil: Perfil;
  /**
   * Há um perfil "logado" (demonstração sem senha). Fica só nesta aba (sessionStorage):
   * ao abrir o app de novo, a tela Entrar aparece e é preciso clicar para entrar.
   */
  sessao: boolean;
  tarefas: Tarefa[];
  historico: RegistroIA[];
  setPerfil: (p: Perfil) => void;
  entrar: (p: Perfil) => void;
  sair: () => void;
  inicializar: () => void;
  adicionarTarefa: (t: Tarefa) => void;
  atualizarTarefa: (id: string, dados: Partial<Omit<Tarefa, "id">>) => void;
  excluirTarefa: (id: string) => void;
  registrarIA: (r: RegistroIA) => void;
  atualizarRegistro: (id: string, dados: Partial<RegistroIA>) => void;
  redefinirDemonstracao: () => void;
}

const CHAVE_SESSAO = "delega-ai:sessao";

/** Lê a sessão desta aba (chamado depois de carregar o estado salvo). */
export function restaurarSessao() {
  useApp.setState({ sessao: sessionStorage.getItem(CHAVE_SESSAO) === "1" });
}

export const useApp = create<EstadoApp>()(
  persist(
    (set) => ({
      inicializado: false,
      perfil: "gestor",
      sessao: false,
      tarefas: [],
      historico: [],
      setPerfil: (perfil) => set({ perfil }),
      entrar: (perfil) => {
        sessionStorage.setItem(CHAVE_SESSAO, "1");
        set({ perfil, sessao: true });
      },
      sair: () => {
        sessionStorage.removeItem(CHAVE_SESSAO);
        set({ sessao: false });
      },
      inicializar: () =>
        set((s) => (s.inicializado ? s : { inicializado: true, tarefas: tarefasDeExemplo() })),
      adicionarTarefa: (t) => set((s) => ({ tarefas: [t, ...s.tarefas] })),
      atualizarTarefa: (id, dados) =>
        set((s) => ({
          tarefas: s.tarefas.map((t) =>
            t.id === id ? { ...t, ...dados, atualizadaEm: new Date().toISOString() } : t,
          ),
        })),
      excluirTarefa: (id) => set((s) => ({ tarefas: s.tarefas.filter((t) => t.id !== id) })),
      registrarIA: (r) => set((s) => ({ historico: [r, ...s.historico] })),
      atualizarRegistro: (id, dados) =>
        set((s) => ({ historico: s.historico.map((r) => (r.id === id ? { ...r, ...dados } : r)) })),
      redefinirDemonstracao: () =>
        set({ inicializado: true, perfil: "gestor", tarefas: tarefasDeExemplo(), historico: [] }),
    }),
    {
      name: "delega-ai:v1",
      version: 1,
      skipHydration: true,
      partialize: (s) => ({
        inicializado: s.inicializado,
        perfil: s.perfil,
        tarefas: s.tarefas,
        historico: s.historico,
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
  return perfil === "gestor" ? "/nova-demanda" : "/minhas-tarefas";
}
