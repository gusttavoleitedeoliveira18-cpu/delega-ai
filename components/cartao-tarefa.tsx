"use client";

import { motion } from "motion/react";
import { AlertOctagon, CalendarClock, CalendarDays, CheckSquare, MessageSquare, Sparkles, Undo2 } from "lucide-react";
import type { Tarefa } from "@/lib/tipos";
import { buscarFuncionario } from "@/lib/equipe";
import { formatarData, formatarDataHora, hojeISO, prazoRelativo } from "@/lib/datas";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, PrioridadeBadge } from "@/components/indicadores";

export function CartaoTarefa({
  tarefa,
  acoes,
  mostrarResponsavel = true,
  className,
  aoAbrir,
}: {
  tarefa: Tarefa;
  acoes?: React.ReactNode;
  mostrarResponsavel?: boolean;
  className?: string;
  /** Abre o painel de detalhes da tarefa. */
  aoAbrir?: () => void;
}) {
  const checklist = tarefa.checklist ?? [];
  const feitos = checklist.filter((i) => i.feito).length;
  const comentarios = (tarefa.eventos ?? []).filter((e) => e.tipo === "comentario" || e.tipo === "detalhe").length;
  const resp = buscarFuncionario(tarefa.responsavelId);
  const concluida = tarefa.status === "concluida";
  const rel = prazoRelativo(tarefa.prazo, hojeISO());
  const corPrazo = concluida
    ? "text-muted-foreground"
    : rel.tom === "perigo"
      ? "text-red-700 dark:text-red-400"
      : rel.tom === "alerta"
        ? "text-amber-700 dark:text-amber-400"
        : "text-muted-foreground";

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.2 }}
      aria-labelledby={`tarefa-${tarefa.id}`}
      className={cn(
        "group flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-[var(--shadow-soft)] transition-shadow hover:shadow-[var(--shadow-lift)]",
        concluida && "opacity-75",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 id={`tarefa-${tarefa.id}`} className={cn("text-sm leading-snug font-semibold", concluida && "line-through decoration-muted-foreground/60")}>
          {aoAbrir ? (
            <button
              type="button"
              onClick={aoAbrir}
              className="text-left underline-offset-4 hover:text-primary hover:underline focus-visible:underline"
            >
              {tarefa.titulo}
              <span className="sr-only"> (abrir detalhes)</span>
            </button>
          ) : (
            tarefa.titulo
          )}
        </h3>
        {acoes}
      </div>
      {tarefa.descricao && <p className="line-clamp-2 text-xs text-muted-foreground">{tarefa.descricao}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        <PrioridadeBadge prioridade={tarefa.prioridade} />
        <Badge variant="outline">{tarefa.categoria}</Badge>
        {tarefa.bloqueio && (
          <Badge variant="perigo" title={tarefa.bloqueio.motivo}>
            <AlertOctagon aria-hidden="true" /> Bloqueada
          </Badge>
        )}
        {tarefa.devolucao && (
          <Badge variant="alerta" title={tarefa.devolucao.motivo}>
            <Undo2 aria-hidden="true" /> Devolvida
          </Badge>
        )}
        {tarefa.pedidoPrazo && (
          <Badge variant="alerta" title={tarefa.pedidoPrazo.motivo}>
            <CalendarClock aria-hidden="true" /> Pediu prazo
          </Badge>
        )}
        {checklist.length > 0 && (
          <Badge variant="secondary">
            <CheckSquare aria-hidden="true" />
            <span className="sr-only">Checklist: </span>
            {feitos}/{checklist.length}
          </Badge>
        )}
        {comentarios > 0 && (
          <Badge variant="secondary">
            <MessageSquare aria-hidden="true" />
            {comentarios}
            <span className="sr-only"> detalhes e comentários</span>
          </Badge>
        )}
        {tarefa.origem === "ia" && (
          <Badge variant="default" title="Criada a partir de sugestão da IA, confirmada pelo gestor">
            <Sparkles aria-hidden="true" /> IA
          </Badge>
        )}
      </div>
      {(tarefa.iniciadaEm || concluida) && (
        <dl className="grid gap-0.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
          <div className="flex gap-1">
            <dt>Pegou a tarefa:</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {tarefa.iniciadaEm ? formatarDataHora(tarefa.iniciadaEm) : <span className="font-normal italic text-muted-foreground">não registrado</span>}
            </dd>
          </div>
          {tarefa.conclusao && (
            <div className="flex gap-1">
              <dt>Concluída por:</dt>
              <dd className="font-medium text-foreground">{buscarFuncionario(tarefa.conclusao.porId)?.nome ?? "—"}</dd>
            </div>
          )}
          {concluida && (
            <div className="flex gap-1">
              <dt>Concluiu:</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {tarefa.concluidaEm ? formatarDataHora(tarefa.concluidaEm) : <span className="font-normal italic text-muted-foreground">não registrado</span>}
              </dd>
            </div>
          )}
        </dl>
      )}
      <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
        <span className={cn("flex min-w-0 items-start gap-1.5 font-medium", corPrazo)}>
          <CalendarDays className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          <span className="flex flex-col">
            <span className="whitespace-nowrap">
              <span className="sr-only">Prazo: </span>
              {formatarData(tarefa.prazo)}
            </span>
            {!concluida && <span className="font-normal">{rel.texto}</span>}
          </span>
        </span>
        {mostrarResponsavel && resp && (
          <span className="flex shrink-0 items-center gap-1.5">
            <Avatar funcionario={resp} tamanho="sm" />
            <span className="whitespace-nowrap text-muted-foreground">
              <span className="sr-only">Responsável: </span>
              {resp.nome.split(" ")[0]}
            </span>
          </span>
        )}
      </div>
    </motion.article>
  );
}
