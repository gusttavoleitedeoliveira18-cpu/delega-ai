"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { ArrowRight, CircleDashed, CircleDot, CircleCheck, Inbox, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useApp, useHidratado } from "@/lib/store";
import { EQUIPE } from "@/lib/equipe";
import { PRIORIDADES, PRIORIDADE_ROTULO, STATUS, STATUS_ROTULO, type Prioridade, type Status, type Tarefa } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Label, NativeSelect } from "@/components/ui/form";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CabecalhoPagina } from "@/components/app-shell";
import { CarregandoPagina } from "@/components/guarda-perfil";
import { CartaoTarefa } from "@/components/cartao-tarefa";
import { DialogoTarefa } from "@/components/dialogos-tarefa";
import { DetalheTarefa } from "@/components/detalhe-tarefa";

const ICONE_STATUS: Record<Status, typeof CircleDot> = {
  a_fazer: CircleDashed,
  em_andamento: CircleDot,
  concluida: CircleCheck,
};
const COR_STATUS: Record<Status, string> = {
  a_fazer: "text-muted-foreground",
  em_andamento: "text-primary",
  concluida: "text-emerald-600 dark:text-emerald-400",
};
const PESO_PRIORIDADE: Record<Prioridade, number> = { urgente: 0, alta: 1, media: 2, baixa: 3 };

export function Quadro() {
  const hidratado = useHidratado((s) => s.ok);
  const tarefas = useApp((s) => s.tarefas);
  const perfil = useApp((s) => s.perfil);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const excluirTarefa = useApp((s) => s.excluirTarefa);
  const ehGestor = perfil === "gestor";

  const [pessoa, setPessoa] = useState("todas");
  const [prioridade, setPrioridade] = useState("todas");
  const [editando, setEditando] = useState<Tarefa | null>(null);
  const [excluindo, setExcluindo] = useState<Tarefa | null>(null);
  const [abertaId, setAbertaId] = useState<string | null>(null);

  const filtradas = useMemo(
    () =>
      tarefas
        .filter((t) => (pessoa === "todas" || t.responsavelId === pessoa) && (prioridade === "todas" || t.prioridade === prioridade))
        .sort((a, b) => PESO_PRIORIDADE[a.prioridade] - PESO_PRIORIDADE[b.prioridade] || a.prazo.localeCompare(b.prazo)),
    [tarefas, pessoa, prioridade],
  );

  if (!hidratado) return <CarregandoPagina />;

  const filtroAtivo = pessoa !== "todas" || prioridade !== "todas";

  return (
    <>
      <CabecalhoPagina
        titulo="Quadro de tarefas"
        descricao={ehGestor ? "Acompanhe e mova as tarefas da equipe. Clique no título para ver detalhes, comentários e pedidos." : "Visão geral das tarefas da equipe (somente leitura). Clique no título para ver os detalhes."}
      >
        {ehGestor && (
          <Button asChild>
            <Link href="/nova-demanda">
              <Plus aria-hidden="true" /> Nova demanda
            </Link>
          </Button>
        )}
      </CabecalhoPagina>

      <div role="search" aria-label="Filtros do quadro" className="mb-6 grid grid-cols-2 items-end gap-3 rounded-xl border bg-card p-3 shadow-[var(--shadow-soft)] sm:flex sm:flex-wrap">
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-pessoa" className="text-xs text-muted-foreground">Pessoa</Label>
          <NativeSelect id="filtro-pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)} className="h-9 w-full sm:w-48">
            <option value="todas">Todas</option>
            {EQUIPE.map((f) => (
              <option key={f.id} value={f.id}>{f.nome}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="filtro-prioridade" className="text-xs text-muted-foreground">Prioridade</Label>
          <NativeSelect id="filtro-prioridade" value={prioridade} onChange={(e) => setPrioridade(e.target.value)} className="h-9 w-full sm:w-40">
            <option value="todas">Todas</option>
            {PRIORIDADES.map((p) => (
              <option key={p} value={p}>{PRIORIDADE_ROTULO[p]}</option>
            ))}
          </NativeSelect>
        </div>
        {filtroAtivo && (
          <Button variant="ghost" size="sm" onClick={() => { setPessoa("todas"); setPrioridade("todas"); }}>
            Limpar filtros
          </Button>
        )}
        <p className="col-span-2 text-xs text-muted-foreground sm:ml-auto sm:self-center" aria-live="polite">
          {filtradas.length} de {tarefas.length} tarefas
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {STATUS.map((status) => {
          const Icone = ICONE_STATUS[status];
          const daColuna = filtradas.filter((t) => t.status === status);
          return (
            <section key={status} aria-labelledby={`coluna-${status}`} className="flex flex-col gap-3 rounded-2xl bg-muted/50 p-3">
              <h2 id={`coluna-${status}`} className="flex items-center gap-2 px-1 pt-1 text-sm font-semibold">
                <Icone className={`size-4 ${COR_STATUS[status]}`} aria-hidden="true" />
                {STATUS_ROTULO[status]}
                <span className="ml-auto rounded-full bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums shadow-xs">
                  {daColuna.length}
                </span>
              </h2>
              <ul className="flex min-h-24 flex-col gap-3">
                <AnimatePresence initial={false}>
                  {daColuna.map((t) => (
                    <li key={t.id}>
                      <CartaoTarefa
                        tarefa={t}
                        aoAbrir={() => setAbertaId(t.id)}
                        acoes={
                          ehGestor ? (
                            <MenuAcoes
                              tarefa={t}
                              aoMover={(s) => {
                                atualizarTarefa(t.id, { status: s });
                                toast.success(`Movida para “${STATUS_ROTULO[s]}”.`);
                              }}
                              aoEditar={() => setEditando(t)}
                              aoExcluir={() => setExcluindo(t)}
                            />
                          ) : undefined
                        }
                      />
                    </li>
                  ))}
                </AnimatePresence>
                {daColuna.length === 0 && (
                  <li className="flex flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed py-8 text-center text-xs text-muted-foreground">
                    <Inbox className="size-5" aria-hidden="true" />
                    {filtroAtivo ? "Nada com esses filtros" : "Nenhuma tarefa aqui"}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <DetalheTarefa tarefaId={abertaId} aoFechar={() => setAbertaId(null)} />
      <DialogoTarefa
        aberto={!!editando}
        aoMudar={(v) => !v && setEditando(null)}
        titulo="Editar tarefa"
        inicial={editando ?? { titulo: "", descricao: "", prazo: "", prioridade: "media", categoria: "Outro", responsavelId: "" }}
        aoSalvar={(dados) => {
          if (editando) atualizarTarefa(editando.id, dados);
          setEditando(null);
          toast.success("Tarefa atualizada.");
        }}
      />
      <Dialog open={!!excluindo} onOpenChange={(v) => !v && setExcluindo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir tarefa?</DialogTitle>
            <DialogDescription>“{excluindo?.titulo}” será removida. O registro da IA no histórico é mantido.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (excluindo) excluirTarefa(excluindo.id);
                setExcluindo(null);
                toast.success("Tarefa excluída.");
              }}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MenuAcoes({
  tarefa,
  aoMover,
  aoEditar,
  aoExcluir,
}: {
  tarefa: Tarefa;
  aoMover: (s: Status) => void;
  aoEditar: () => void;
  aoExcluir: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="-mt-1 -mr-2 shrink-0" aria-label={`Ações da tarefa ${tarefa.titulo}`}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Mover para</DropdownMenuLabel>
        {STATUS.filter((s) => s !== tarefa.status).map((s) => (
          <DropdownMenuItem key={s} onSelect={() => aoMover(s)}>
            <ArrowRight aria-hidden="true" /> {STATUS_ROTULO[s]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={aoEditar}>
          <Pencil aria-hidden="true" /> Editar
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={aoExcluir} className="text-destructive data-[highlighted]:text-destructive">
          <Trash2 aria-hidden="true" /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
