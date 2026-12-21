"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertOctagon, CalendarClock, Check, Inbox, Sparkles, Undo2, X } from "lucide-react";
import { useApp } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { formatarData, formatarDataHora } from "@/lib/datas";
import type { Tarefa } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { Avatar, EstadoVazio } from "@/components/indicadores";
import { DetalheTarefa } from "@/components/detalhe-tarefa";

export function Pendencias() {
  return (
    <GuardaPerfil perfil="gestor">
      <Conteudo />
    </GuardaPerfil>
  );
}

function Conteudo() {
  const tarefas = useApp((s) => s.tarefas);
  const sugestoes = useApp((s) => s.sugestoesHabilidade);
  const responder = useApp((s) => s.responderSugestao);
  const [abertaId, setAbertaId] = useState<string | null>(null);

  const prazos = useMemo(() => tarefas.filter((t) => t.pedidoPrazo), [tarefas]);
  const bloqueios = useMemo(() => tarefas.filter((t) => t.bloqueio && t.status !== "concluida"), [tarefas]);
  const devolucoes = useMemo(() => tarefas.filter((t) => t.devolucao), [tarefas]);
  const habilidades = useMemo(() => sugestoes.filter((h) => h.status === "pendente"), [sugestoes]);
  const total = prazos.length + bloqueios.length + devolucoes.length + habilidades.length;

  return (
    <>
      <CabecalhoPagina
        titulo="Pendências"
        descricao="Tudo o que os colaboradores pediram e espera a sua decisão. Abra a tarefa para responder."
      />
      {total === 0 ? (
        <EstadoVazio icone={Inbox} titulo="Nenhuma pendência" descricao="Quando um colaborador pedir prazo, avisar de um bloqueio, devolver uma tarefa ou sugerir uma habilidade, aparece aqui." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Grupo icone={CalendarClock} titulo="Pedidos de prazo" tarefas={prazos} aoAbrir={setAbertaId}
            linha={(t) => `Pede ${formatarData(t.pedidoPrazo!.novaData)} (atual ${formatarData(t.prazo)}): ${t.pedidoPrazo!.motivo}`} />
          <Grupo icone={AlertOctagon} titulo="Tarefas bloqueadas" tarefas={bloqueios} aoAbrir={setAbertaId} linha={(t) => t.bloqueio!.motivo} />
          <Grupo icone={Undo2} titulo="Tarefas devolvidas" tarefas={devolucoes} aoAbrir={setAbertaId} linha={(t) => t.devolucao!.motivo} />

          <Card className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-4 text-primary" aria-hidden="true" /> Habilidades sugeridas ({habilidades.length})
            </h2>
            <p className="text-xs text-muted-foreground">Ao aprovar, a habilidade passa a contar na análise da IA para essa pessoa.</p>
            {habilidades.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma.</p>
            ) : (
              <ul className="divide-y">
                {habilidades.map((h) => {
                  const f = buscarFuncionario(h.funcionarioId);
                  return (
                    <li key={h.id} className="flex items-center gap-3 py-2.5">
                      <Avatar funcionario={f} tamanho="sm" />
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="font-medium">{h.habilidade}</span>
                        <span className="block text-xs text-muted-foreground">
                          {f?.nome} · {f?.funcao} · {formatarDataHora(h.criadaEm)}
                        </span>
                      </span>
                      <Button size="sm" onClick={() => { responder(h.id, true); toast.success("Habilidade aprovada."); }}>
                        <Check aria-hidden="true" /> Aprovar<span className="sr-only"> {h.habilidade}</span>
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { responder(h.id, false); toast("Habilidade recusada."); }}>
                        <X aria-hidden="true" /> Recusar<span className="sr-only"> {h.habilidade}</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      )}
      <DetalheTarefa tarefaId={abertaId} aoFechar={() => setAbertaId(null)} />
    </>
  );
}

function Grupo({
  icone: Icone,
  titulo,
  tarefas,
  linha,
  aoAbrir,
}: {
  icone: typeof Inbox;
  titulo: string;
  tarefas: Tarefa[];
  linha: (t: Tarefa) => string;
  aoAbrir: (id: string) => void;
}) {
  return (
    <Card className="space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Icone className="size-4 text-primary" aria-hidden="true" /> {titulo} ({tarefas.length})
      </h2>
      {tarefas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma.</p>
      ) : (
        <ul className="divide-y">
          {tarefas.map((t) => {
            const f = buscarFuncionario(t.devolucao?.porId ?? t.responsavelId);
            return (
              <li key={t.id} className="flex items-start gap-3 py-2.5">
                <Avatar funcionario={f} tamanho="sm" />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="font-medium">{t.titulo}</span>
                  <span className="block text-xs text-muted-foreground">{f?.nome}</span>
                  <span className="mt-0.5 block text-xs">{linha(t)}</span>
                </span>
                <Button size="sm" variant="outline" onClick={() => aoAbrir(t.id)}>
                  Abrir<span className="sr-only"> {t.titulo}</span>
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
