"use client";

import { useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { CheckCheck, Info, PartyPopper, Play, RotateCcw } from "lucide-react";
import { useApp } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { STATUS_ROTULO, type Prioridade, type Status } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { CartaoTarefa } from "@/components/cartao-tarefa";
import { EstadoVazio } from "@/components/indicadores";
import { DetalheTarefa } from "@/components/detalhe-tarefa";
import { DialogoConcluir } from "@/components/dialogo-concluir";

type Filtro = "abertas" | Status;
const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "abertas", rotulo: "Abertas" },
  { valor: "a_fazer", rotulo: "A fazer" },
  { valor: "em_andamento", rotulo: "Em andamento" },
  { valor: "concluida", rotulo: "Concluídas" },
];
const PESO: Record<Prioridade, number> = { urgente: 0, alta: 1, media: 2, baixa: 3 };

export function MinhasTarefas() {
  return (
    <GuardaPerfil perfil="funcionario">
      <Conteudo />
    </GuardaPerfil>
  );
}

function Conteudo() {
  const perfil = useApp((s) => s.perfil);
  const tarefas = useApp((s) => s.tarefas);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const eu = buscarFuncionario(perfil);
  const [filtro, setFiltro] = useState<Filtro>("abertas");
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [concluindoId, setConcluindoId] = useState<string | null>(null);

  // Tarefas devolvidas ao gestor saem da lista até ele reatribuir.
  const minhas = useMemo(() => tarefas.filter((t) => t.responsavelId === perfil && !t.devolucao), [tarefas, perfil]);
  const devolvidas = useMemo(() => tarefas.filter((t) => t.responsavelId === perfil && t.devolucao), [tarefas, perfil]);
  const contagem = (f: Filtro) => minhas.filter((t) => (f === "abertas" ? t.status !== "concluida" : t.status === f)).length;
  const lista = minhas
    .filter((t) => (filtro === "abertas" ? t.status !== "concluida" : t.status === filtro))
    .sort((a, b) => PESO[a.prioridade] - PESO[b.prioridade] || a.prazo.localeCompare(b.prazo));

  function mudar(id: string, titulo: string, status: Status) {
    atualizarTarefa(id, { status });
    toast(`Status: ${STATUS_ROTULO[status]}`, { description: titulo });
  }

  return (
    <>
      <CabecalhoPagina
        titulo={`Olá, ${eu?.nome.split(" ")[0] ?? ""}`}
        descricao={`${eu?.funcao} · ${contagem("abertas")} ${contagem("abertas") === 1 ? "tarefa aberta" : "tarefas abertas"}`}
      />

      {devolvidas.length > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Você devolveu {devolvidas.length === 1 ? "1 tarefa" : `${devolvidas.length} tarefas`} ao gestor:{" "}
          {devolvidas.map((t) => `“${t.titulo}”`).join(", ")}. Ela{devolvidas.length === 1 ? "" : "s"} volta
          {devolvidas.length === 1 ? "" : "m"} para cá se o gestor mantiver com você.
        </p>
      )}

      <p className="mb-3 text-sm text-muted-foreground">
        Para concluir, preencha o formulário de conclusão (descrição do que foi feito). Clique no título da tarefa para detalhar a descrição, montar o checklist, anexar links, comentar, avisar que está
        bloqueado, pedir mais prazo ou devolver a tarefa.
      </p>

      <div role="group" aria-label="Filtrar tarefas por status" className="mb-5 inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            type="button"
            aria-pressed={filtro === f.valor}
            onClick={() => setFiltro(f.valor)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              filtro === f.valor ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {f.rotulo} <span className="ml-1 text-xs tabular-nums opacity-70">{contagem(f.valor)}</span>
          </button>
        ))}
      </div>

      <div>
        {/* Título da lista para leitores de tela (mantém a ordem h1 → h2 → h3 dos cartões). */}
        <h2 className="sr-only">Tarefas: {FILTROS.find((f) => f.valor === filtro)?.rotulo}</h2>
        {lista.length === 0 ? (
          <EstadoVazio
            icone={PartyPopper}
            titulo={filtro === "concluida" ? "Nenhuma tarefa concluída ainda" : "Tudo em dia!"}
            descricao={filtro === "concluida" ? "As tarefas que você concluir aparecem aqui." : "Você não tem tarefas nesta lista."}
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            <AnimatePresence initial={false}>
              {lista.map((t) => (
                <li key={t.id}>
                  <CartaoTarefa
                    tarefa={t}
                    aoAbrir={() => setAbertaId(t.id)}
                    mostrarResponsavel={false}
                    className="h-full"
                    acoes={
                      <div className="flex shrink-0 gap-1">
                        {t.status === "a_fazer" && (
                          <Button size="sm" variant="outline" onClick={() => mudar(t.id, t.titulo, "em_andamento")} aria-label={`Iniciar: ${t.titulo}`}>
                            <Play aria-hidden="true" /> Iniciar
                          </Button>
                        )}
                        {t.status === "em_andamento" && (
                          <Button size="sm" onClick={() => setConcluindoId(t.id)} aria-label={`Concluir: ${t.titulo}`}>
                            <CheckCheck aria-hidden="true" /> Concluir
                          </Button>
                        )}
                        {t.status === "concluida" && (
                          <Button size="sm" variant="ghost" onClick={() => mudar(t.id, t.titulo, "em_andamento")} aria-label={`Reabrir: ${t.titulo}`}>
                            <RotateCcw aria-hidden="true" /> Reabrir
                          </Button>
                        )}
                      </div>
                    }
                  />
                </li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
      <DetalheTarefa tarefaId={abertaId} aoFechar={() => setAbertaId(null)} />
      {/* Concluir exige o formulário (descrição). */}
      <DialogoConcluir tarefa={tarefas.find((t) => t.id === concluindoId) ?? null} aoFechar={() => setConcluindoId(null)} />
    </>
  );
}
