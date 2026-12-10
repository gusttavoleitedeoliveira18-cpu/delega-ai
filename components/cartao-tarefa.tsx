"use client";

import { motion } from "motion/react";
import { CalendarDays, Sparkles } from "lucide-react";
import type { Tarefa } from "@/lib/tipos";
import { buscarFuncionario } from "@/lib/equipe";
import { formatarData, hojeISO, prazoRelativo } from "@/lib/datas";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Avatar, PrioridadeBadge } from "@/components/indicadores";

export function CartaoTarefa({
  tarefa,
  acoes,
  mostrarResponsavel = true,
  className,
}: {
  tarefa: Tarefa;
  acoes?: React.ReactNode;
  mostrarResponsavel?: boolean;
  className?: string;
}) {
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
          {tarefa.titulo}
        </h3>
        {acoes}
      </div>
      {tarefa.descricao && <p className="line-clamp-2 text-xs text-muted-foreground">{tarefa.descricao}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        <PrioridadeBadge prioridade={tarefa.prioridade} />
        <Badge variant="outline">{tarefa.categoria}</Badge>
        {tarefa.origem === "ia" && (
          <Badge variant="default" title="Criada a partir de sugestão da IA, confirmada pelo gestor">
            <Sparkles aria-hidden="true" /> IA
          </Badge>
        )}
      </div>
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
