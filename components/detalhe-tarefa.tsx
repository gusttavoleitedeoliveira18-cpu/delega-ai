"use client";

import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertOctagon,
  CalendarClock,
  CheckSquare,
  ExternalLink,
  History,
  Link2,
  MessageSquare,
  NotebookPen,
  Plus,
  Trash2,
  Undo2,
  Unlock,
  UserRoundCog,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { novoId } from "@/lib/store";
import { EQUIPE, buscarFuncionario } from "@/lib/equipe";
import { contarAbertas } from "@/lib/carga";
import { formatarData, formatarDataHora, hojeISO } from "@/lib/datas";
import { ehResponsavel, podeAcionarColaborador, podeComentar, podeEditarApoio } from "@/lib/permissoes";
import type { EventoTarefa, Perfil, Tarefa, TipoEvento } from "@/lib/tipos";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, PrioridadeBadge, StatusBadge } from "@/components/indicadores";

const LIMITE_TEXTO = 600;
const LIMITE_ITENS = 30;

function nomeDe(p: Perfil) {
  if (p === "admin") return "Admin";
  return p === "gestor" ? "Gestor" : (buscarFuncionario(p)?.nome ?? "Colaborador");
}

function autoria(e: EventoTarefa) {
  return e.comoAdmin ? `Admin (como ${nomeDe(e.autor)})` : nomeDe(e.autor);
}

/** Painel completo da tarefa: o que o gestor pediu, o que o colaborador detalhou e tudo o que aconteceu. */
export function DetalheTarefa({ tarefaId, aoFechar }: { tarefaId: string | null; aoFechar: () => void }) {
  const tarefa = useApp((s) => s.tarefas.find((t) => t.id === tarefaId));
  return (
    <Dialog open={!!tarefa} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-w-2xl">
        {tarefa && <Conteudo tarefa={tarefa} />}
      </DialogContent>
    </Dialog>
  );
}

function Conteudo({ tarefa }: { tarefa: Tarefa }) {
  const perfil = useApp((s) => s.perfil);
  const resp = buscarFuncionario(tarefa.responsavelId);
  const eventos = tarefa.eventos ?? [];
  const detalhes = eventos.filter((e) => e.tipo === "detalhe");
  const comentarios = eventos.filter((e) => e.tipo === "comentario");

  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-4">{tarefa.titulo}</DialogTitle>
        <DialogDescription className="sr-only">Detalhes, checklist, links, comentários e histórico da tarefa.</DialogDescription>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <StatusBadge status={tarefa.status} />
          <PrioridadeBadge prioridade={tarefa.prioridade} />
          <Badge variant="outline">{tarefa.categoria}</Badge>
          <Badge variant="outline">Prazo: {formatarData(tarefa.prazo)}</Badge>
          {resp && (
            <span className="ml-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Avatar funcionario={resp} tamanho="sm" /> {resp.nome}
            </span>
          )}
        </div>
      </DialogHeader>

      <Alertas tarefa={tarefa} />

      {tarefa.status === "concluida" && <SecaoConclusao tarefa={tarefa} />}
      {tarefa.status === "em_andamento" && tarefa.iniciadaEm && (
        <p className="text-xs text-muted-foreground">
          Pegou a tarefa em <strong className="text-foreground">{formatarDataHora(tarefa.iniciadaEm)}</strong>.
        </p>
      )}

      <Secao icone={NotebookPen} titulo="Descrição do gestor">
        <p className="text-sm whitespace-pre-wrap">{tarefa.descricao || <span className="text-muted-foreground">Sem descrição.</span>}</p>
      </Secao>

      <Secao icone={NotebookPen} titulo="Detalhes do colaborador">
        <p className="-mt-1 mb-2 text-xs text-muted-foreground">
          O colaborador complementa a descrição aqui. O texto do gestor nunca é alterado.
        </p>
        <ListaEventos eventos={detalhes} vazio="Nenhum detalhe adicionado ainda." />
        {ehResponsavel(perfil, tarefa) && (
          <NovoTexto
            rotulo="Adicionar detalhe"
            dica="Ex.: o que já foi feito, contato do cliente, informação que faltava."
            tarefa={tarefa}
            tipo="detalhe"
          />
        )}
      </Secao>

      <Checklist tarefa={tarefa} />
      <Anexos tarefa={tarefa} />

      <Secao icone={MessageSquare} titulo={`Comentários (${comentarios.length})`}>
        <ListaEventos eventos={comentarios} vazio="Nenhum comentário." />
        {podeComentar(perfil, tarefa) && <NovoTexto rotulo="Comentar" tarefa={tarefa} tipo="comentario" />}
      </Secao>

      {podeAcionarColaborador(perfil, tarefa) && <AcoesColaborador tarefa={tarefa} />}
      {perfil === "gestor" && <AcoesGestor tarefa={tarefa} />}

      <details className="rounded-xl border p-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
          <History className="size-4 text-muted-foreground" aria-hidden="true" /> Histórico completo ({eventos.length})
        </summary>
        <div className="pt-3">
          <ListaEventos eventos={[...eventos].reverse()} vazio="Nenhum registro ainda." mostrarTipo />
        </div>
      </details>
    </>
  );
}

/* ---------------- Peças ---------------- */

/** Duração entre pegar e concluir, em texto curto ("2 dias e 3 h", "45 min"). */
function duracao(inicio: string, fim: string) {
  const min = Math.max(0, Math.round((Date.parse(fim) - Date.parse(inicio)) / 60_000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h${min % 60 ? ` e ${min % 60} min` : ""}`;
  const d = Math.floor(h / 24);
  return `${d} dia${d === 1 ? "" : "s"}${h % 24 ? ` e ${h % 24} h` : ""}`;
}

/** Datas de quando pegou e concluiu, e o formulário de conclusão preenchido. */
function SecaoConclusao({ tarefa }: { tarefa: Tarefa }) {
  const c = tarefa.conclusao;
  return (
    <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <CheckSquare className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /> Conclusão
      </h3>
      <dl className="grid gap-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Pegou a tarefa</dt>
          <dd className="font-medium tabular-nums">{tarefa.iniciadaEm ? formatarDataHora(tarefa.iniciadaEm) : "Não registrado"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Concluiu</dt>
          <dd className="font-medium tabular-nums">{tarefa.concluidaEm ? formatarDataHora(tarefa.concluidaEm) : "Não registrado"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Tempo de execução</dt>
          <dd className="font-medium">{tarefa.iniciadaEm && tarefa.concluidaEm ? duracao(tarefa.iniciadaEm, tarefa.concluidaEm) : "—"}</dd>
        </div>
      </dl>
      {c ? (
        <div className="space-y-2">
          <div>
            <p className="text-xs text-muted-foreground">
              Formulário preenchido por{" "}
              <strong className="text-foreground">{c.comoAdmin ? `Admin (como ${nomeDe(c.porId)})` : nomeDe(c.porId)}</strong> em{" "}
              {formatarDataHora(c.em)}
            </p>
            <p className="text-xs text-muted-foreground">O que foi feito</p>
            <p className="text-sm whitespace-pre-wrap">{c.descricao}</p>
          </div>
          <figure className="overflow-hidden rounded-lg border bg-card">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem salva no navegador (data URL) */}
            <img src={c.imagem} alt={`Imagem de comprovação: ${c.imagemNome}`} className="max-h-56 w-full object-contain" />
            <figcaption className="border-t px-2 py-1 text-[11px] text-muted-foreground">{c.imagemNome}</figcaption>
          </figure>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          {tarefa.concluidaEm
            ? "Concluída pelo gestor no Quadro, sem formulário de conclusão."
            : "Concluída antes de o Delega.AI registrar datas e formulário de conclusão (“não registrado”)."}
        </p>
      )}
    </section>
  );
}

function Secao({ icone: Icone, titulo, children }: { icone: typeof History; titulo: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icone className="size-4 text-muted-foreground" aria-hidden="true" /> {titulo}
      </h3>
      {children}
    </section>
  );
}

const TIPO_ROTULO: Record<TipoEvento, string> = {
  detalhe: "Detalhe",
  comentario: "Comentário",
  status: "Status",
  bloqueio: "Bloqueio",
  desbloqueio: "Desbloqueio",
  pedido_prazo: "Pedido de prazo",
  prazo_aprovado: "Prazo aprovado",
  prazo_recusado: "Prazo recusado",
  devolucao: "Devolução",
  reatribuicao: "Responsável",
  conclusao: "Conclusão",
};

function ListaEventos({ eventos, vazio, mostrarTipo = false }: { eventos: EventoTarefa[]; vazio: string; mostrarTipo?: boolean }) {
  if (eventos.length === 0) return <p className="text-xs text-muted-foreground">{vazio}</p>;
  return (
    <ul className="space-y-2">
      {eventos.map((e) => (
        <li key={e.id} className="rounded-lg bg-muted/60 px-3 py-2">
          <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">{autoria(e)}</span>
            <span>{formatarDataHora(e.em)}</span>
            {mostrarTipo && <Badge variant="secondary">{TIPO_ROTULO[e.tipo]}</Badge>}
          </p>
          <p className="mt-0.5 text-sm whitespace-pre-wrap">{e.texto}</p>
        </li>
      ))}
    </ul>
  );
}

/** Campo de texto que registra um detalhe ou comentário e avisa a outra parte. */
function NovoTexto({ rotulo, dica, tarefa, tipo }: { rotulo: string; dica?: string; tarefa: Tarefa; tipo: "detalhe" | "comentario" }) {
  const id = useId();
  const perfil = useApp((s) => s.perfil);
  const registrarEvento = useApp((s) => s.registrarEvento);
  const notificar = useApp((s) => s.notificar);
  const [texto, setTexto] = useState("");

  return (
    <form
      className="space-y-2 pt-1"
      onSubmit={(e) => {
        e.preventDefault();
        const limpo = texto.trim();
        if (limpo.length < 2) return;
        registrarEvento(tarefa.id, tipo, limpo);
        const para = perfil === "gestor" ? tarefa.responsavelId : "gestor";
        const quem = nomeDe(perfil);
        notificar(
          para,
          tipo === "detalhe" ? `${quem} detalhou “${tarefa.titulo}”.` : `${quem} comentou em “${tarefa.titulo}”.`,
          tarefa.id,
        );
        setTexto("");
        toast.success(tipo === "detalhe" ? "Detalhe adicionado." : "Comentário enviado.");
      }}
    >
      <Label htmlFor={id} className="sr-only">
        {rotulo}
      </Label>
      <Textarea id={id} value={texto} maxLength={LIMITE_TEXTO} placeholder={dica} onChange={(e) => setTexto(e.target.value)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {texto.length}/{LIMITE_TEXTO}
        </span>
        <Button type="submit" size="sm" disabled={texto.trim().length < 2}>
          {rotulo}
        </Button>
      </div>
    </form>
  );
}

function Alertas({ tarefa }: { tarefa: Tarefa }) {
  return (
    <>
      {tarefa.bloqueio && (
        <Aviso tom="perigo" icone={AlertOctagon} titulo="Tarefa bloqueada">
          {tarefa.bloqueio.motivo} <span className="opacity-70">· {formatarDataHora(tarefa.bloqueio.em)}</span>
        </Aviso>
      )}
      {tarefa.pedidoPrazo && (
        <Aviso tom="alerta" icone={CalendarClock} titulo={`Pedido de novo prazo: ${formatarData(tarefa.pedidoPrazo.novaData)}`}>
          {tarefa.pedidoPrazo.motivo} <span className="opacity-70">· aguardando o gestor</span>
        </Aviso>
      )}
      {tarefa.devolucao && (
        <Aviso tom="alerta" icone={Undo2} titulo={`Devolvida por ${nomeDe(tarefa.devolucao.porId)}`}>
          {tarefa.devolucao.motivo} <span className="opacity-70">· aguardando o gestor reatribuir</span>
        </Aviso>
      )}
    </>
  );
}

function Aviso({
  tom,
  icone: Icone,
  titulo,
  children,
}: {
  tom: "perigo" | "alerta";
  icone: typeof History;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex gap-2 rounded-xl border px-3 py-2 text-sm",
        tom === "perigo"
          ? "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
          : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200",
      )}
    >
      <Icone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">{titulo}</p>
        <p>{children}</p>
      </div>
    </div>
  );
}

/* ---------------- Checklist e links ---------------- */

function Checklist({ tarefa }: { tarefa: Tarefa }) {
  const id = useId();
  const perfil = useApp((s) => s.perfil);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const [novo, setNovo] = useState("");
  const itens = tarefa.checklist ?? [];
  const feitos = itens.filter((i) => i.feito).length;
  const pode = podeEditarApoio(perfil, tarefa);
  const salvar = (checklist: typeof itens) => atualizarTarefa(tarefa.id, { checklist }, { silencioso: true });

  return (
    <Secao icone={CheckSquare} titulo={`Checklist (${feitos}/${itens.length})`}>
      {itens.length === 0 && <p className="text-xs text-muted-foreground">Nenhum passo. {pode && "Divida a tarefa em passos menores."}</p>}
      <ul className="space-y-1">
        {itens.map((item) => (
          <li key={item.id} className="flex items-center gap-2 rounded-lg px-1 py-0.5 hover:bg-muted/60">
            <input
              id={`${id}-${item.id}`}
              type="checkbox"
              className="size-4 accent-[var(--color-primary)]"
              checked={item.feito}
              disabled={!pode}
              onChange={() => salvar(itens.map((i) => (i.id === item.id ? { ...i, feito: !i.feito } : i)))}
            />
            <label htmlFor={`${id}-${item.id}`} className={cn("flex-1 text-sm", item.feito && "text-muted-foreground line-through")}>
              {item.texto}
            </label>
            {pode && (
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remover passo: ${item.texto}`}
                onClick={() => salvar(itens.filter((i) => i.id !== item.id))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {pode && itens.length < LIMITE_ITENS && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const texto = novo.trim();
            if (texto.length < 2) return;
            salvar([...itens, { id: novoId("c"), texto, feito: false }]);
            setNovo("");
          }}
        >
          <Label htmlFor={`${id}-novo`} className="sr-only">
            Novo passo do checklist
          </Label>
          <Input id={`${id}-novo`} value={novo} maxLength={120} placeholder="Novo passo" onChange={(e) => setNovo(e.target.value)} className="h-9" />
          <Button type="submit" size="sm" variant="outline" className="h-9" disabled={novo.trim().length < 2}>
            <Plus aria-hidden="true" /> Adicionar
          </Button>
        </form>
      )}
    </Secao>
  );
}

function urlValida(url: string) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function Anexos({ tarefa }: { tarefa: Tarefa }) {
  const id = useId();
  const perfil = useApp((s) => s.perfil);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const [nome, setNome] = useState("");
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState("");
  const anexos = tarefa.anexos ?? [];
  const pode = podeEditarApoio(perfil, tarefa);
  const salvar = (lista: typeof anexos) => atualizarTarefa(tarefa.id, { anexos: lista }, { silencioso: true });

  return (
    <Secao icone={Link2} titulo={`Links e arquivos (${anexos.length})`}>
      <p className="-mt-1 text-xs text-muted-foreground">Cole o link do arquivo (ex.: Google Drive). O arquivo não fica salvo no Delega.AI.</p>
      {anexos.length > 0 && (
        <ul className="space-y-1">
          {anexos.map((a) => (
            <li key={a.id} className="flex items-center gap-2">
              <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline">
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{a.nome}</span>
              </a>
              {pode && (
                <Button variant="ghost" size="icon-sm" aria-label={`Remover link: ${a.nome}`} onClick={() => salvar(anexos.filter((x) => x.id !== a.id))}>
                  <Trash2 aria-hidden="true" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {pode && anexos.length < LIMITE_ITENS && (
        <form
          noValidate
          className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            if (nome.trim().length < 2) return setErro("Dê um nome ao link.");
            if (!urlValida(url.trim())) return setErro("Informe um link completo, começando com https://");
            salvar([...anexos, { id: novoId("l"), nome: nome.trim(), url: url.trim() }]);
            setNome("");
            setUrl("");
            setErro("");
          }}
        >
          <Label htmlFor={`${id}-nome`} className="sr-only">Nome do link</Label>
          <Input id={`${id}-nome`} value={nome} maxLength={60} placeholder="Nome (ex.: Orçamento v2)" onChange={(e) => setNome(e.target.value)} className="h-9" />
          <Label htmlFor={`${id}-url`} className="sr-only">Endereço do link</Label>
          <Input id={`${id}-url`} type="url" value={url} maxLength={500} placeholder="https://…" onChange={(e) => setUrl(e.target.value)} className="h-9" />
          <Button type="submit" size="sm" variant="outline" className="h-9">
            <Plus aria-hidden="true" /> Adicionar
          </Button>
          {erro && <p role="alert" className="text-xs text-destructive sm:col-span-3">{erro}</p>}
        </form>
      )}
    </Secao>
  );
}

/* ---------------- Ações ---------------- */

type AcaoColaborador = "bloquear" | "prazo" | "devolver" | null;

function AcoesColaborador({ tarefa }: { tarefa: Tarefa }) {
  const id = useId();
  const perfil = useApp((s) => s.perfil);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const registrarEvento = useApp((s) => s.registrarEvento);
  const notificar = useApp((s) => s.notificar);
  const [acao, setAcao] = useState<AcaoColaborador>(null);
  const [motivo, setMotivo] = useState("");
  const [novaData, setNovaData] = useState("");
  const [erro, setErro] = useState("");
  const quem = nomeDe(perfil);

  function abrir(a: AcaoColaborador) {
    setAcao(a);
    setMotivo("");
    setNovaData("");
    setErro("");
  }

  function confirmar(e: React.FormEvent) {
    e.preventDefault();
    const m = motivo.trim();
    if (m.length < 5) return setErro("Explique o motivo (mínimo 5 caracteres).");
    const agora = new Date().toISOString();
    if (acao === "bloquear") {
      atualizarTarefa(tarefa.id, { bloqueio: { motivo: m, em: agora } }, { silencioso: true });
      registrarEvento(tarefa.id, "bloqueio", m);
      notificar("gestor", `${quem} marcou “${tarefa.titulo}” como bloqueada: ${m}`, tarefa.id);
      toast.success("Tarefa marcada como bloqueada. O gestor foi avisado.");
    }
    if (acao === "prazo") {
      if (!novaData) return setErro("Escolha a nova data.");
      if (novaData <= tarefa.prazo) return setErro("A nova data precisa ser depois do prazo atual.");
      atualizarTarefa(tarefa.id, { pedidoPrazo: { novaData, motivo: m, em: agora } }, { silencioso: true });
      registrarEvento(tarefa.id, "pedido_prazo", `Pediu prazo até ${formatarData(novaData)}: ${m}`);
      notificar("gestor", `${quem} pediu prazo até ${formatarData(novaData)} para “${tarefa.titulo}”.`, tarefa.id);
      toast.success("Pedido enviado ao gestor.");
    }
    if (acao === "devolver") {
      atualizarTarefa(
        tarefa.id,
        { devolucao: { motivo: m, em: agora, porId: perfil }, bloqueio: undefined, pedidoPrazo: undefined },
        { silencioso: true },
      );
      registrarEvento(tarefa.id, "devolucao", m);
      notificar("gestor", `${quem} devolveu “${tarefa.titulo}”: ${m}`, tarefa.id);
      toast.success("Tarefa devolvida ao gestor.");
    }
    abrir(null);
  }

  return (
    <section className="space-y-3 rounded-xl border border-dashed p-3">
      <h3 className="text-sm font-semibold">Precisa de algo?</h3>
      <div className="flex flex-wrap gap-2">
        {tarefa.bloqueio ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              atualizarTarefa(tarefa.id, { bloqueio: undefined }, { silencioso: true });
              registrarEvento(tarefa.id, "desbloqueio", "Bloqueio resolvido.");
              notificar("gestor", `${quem} desbloqueou “${tarefa.titulo}”.`, tarefa.id);
              toast.success("Tarefa desbloqueada.");
            }}
          >
            <Unlock aria-hidden="true" /> Desbloquear
          </Button>
        ) : (
          <Button size="sm" variant={acao === "bloquear" ? "secondary" : "outline"} onClick={() => abrir("bloquear")}>
            <AlertOctagon aria-hidden="true" /> Estou bloqueado
          </Button>
        )}
        <Button
          size="sm"
          variant={acao === "prazo" ? "secondary" : "outline"}
          onClick={() => abrir("prazo")}
          disabled={!!tarefa.pedidoPrazo}
          title={tarefa.pedidoPrazo ? "Já existe um pedido aguardando o gestor" : undefined}
        >
          <CalendarClock aria-hidden="true" /> Pedir mais prazo
        </Button>
        <Button size="sm" variant={acao === "devolver" ? "secondary" : "outline"} onClick={() => abrir("devolver")}>
          <Undo2 aria-hidden="true" /> Devolver tarefa
        </Button>
      </div>

      {acao && (
        <form noValidate onSubmit={confirmar} className="space-y-2">
          {acao === "prazo" && (
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-data`}>Nova data</Label>
              <Input
                id={`${id}-data`}
                type="date"
                min={tarefa.prazo > hojeISO() ? tarefa.prazo : hojeISO()}
                value={novaData}
                onChange={(e) => setNovaData(e.target.value)}
                className="h-9 w-48"
              />
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor={`${id}-motivo`}>
              {acao === "bloquear" ? "O que está impedindo?" : acao === "prazo" ? "Por que precisa de mais prazo?" : "Por que está devolvendo?"}{" "}
              <span className="font-normal text-muted-foreground">(obrigatório)</span>
            </Label>
            <Textarea
              id={`${id}-motivo`}
              value={motivo}
              maxLength={300}
              onChange={(e) => setMotivo(e.target.value)}
              aria-invalid={erro ? true : undefined}
              aria-describedby={erro ? `${id}-erro` : undefined}
            />
          </div>
          {erro && (
            <p id={`${id}-erro`} role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => abrir(null)}>
              Cancelar
            </Button>
            <Button type="submit" size="sm" variant={acao === "devolver" ? "destructive" : "default"}>
              {acao === "bloquear" ? "Marcar como bloqueada" : acao === "prazo" ? "Enviar pedido" : "Devolver ao gestor"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

function AcoesGestor({ tarefa }: { tarefa: Tarefa }) {
  const id = useId();
  const tarefas = useApp((s) => s.tarefas);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const registrarEvento = useApp((s) => s.registrarEvento);
  const notificar = useApp((s) => s.notificar);
  const cargas = useMemo(() => contarAbertas(tarefas), [tarefas]);
  const [recusando, setRecusando] = useState(false);
  const [motivoRecusa, setMotivoRecusa] = useState("");
  const [novoResp, setNovoResp] = useState("");

  const temAlgo = tarefa.pedidoPrazo || tarefa.bloqueio || tarefa.devolucao;
  if (!temAlgo) return null;

  return (
    <section className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
      <h3 className="text-sm font-semibold">Decisões do gestor</h3>

      {tarefa.pedidoPrazo && (
        <div className="space-y-2">
          <p className="text-sm">
            Novo prazo pedido: <strong>{formatarData(tarefa.pedidoPrazo.novaData)}</strong> (atual: {formatarData(tarefa.prazo)}).
          </p>
          {!recusando ? (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  const data = tarefa.pedidoPrazo!.novaData;
                  atualizarTarefa(tarefa.id, { prazo: data, pedidoPrazo: undefined }, { silencioso: true });
                  registrarEvento(tarefa.id, "prazo_aprovado", `Prazo alterado para ${formatarData(data)}.`);
                  notificar(tarefa.responsavelId, `O gestor aprovou o novo prazo de “${tarefa.titulo}”: ${formatarData(data)}.`, tarefa.id);
                  toast.success("Prazo aprovado.");
                }}
              >
                Aprovar novo prazo
              </Button>
              <Button size="sm" variant="outline" onClick={() => setRecusando(true)}>
                Recusar
              </Button>
            </div>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const m = motivoRecusa.trim() || "Sem justificativa.";
                atualizarTarefa(tarefa.id, { pedidoPrazo: undefined }, { silencioso: true });
                registrarEvento(tarefa.id, "prazo_recusado", m);
                notificar(tarefa.responsavelId, `O gestor recusou o novo prazo de “${tarefa.titulo}”: ${m}`, tarefa.id);
                setRecusando(false);
                setMotivoRecusa("");
                toast.success("Pedido recusado.");
              }}
            >
              <Label htmlFor={`${id}-recusa`}>Motivo da recusa (opcional)</Label>
              <Textarea id={`${id}-recusa`} value={motivoRecusa} maxLength={300} onChange={(e) => setMotivoRecusa(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button type="button" size="sm" variant="ghost" onClick={() => setRecusando(false)}>
                  Cancelar
                </Button>
                <Button type="submit" size="sm" variant="destructive">
                  Recusar pedido
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {tarefa.bloqueio && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            atualizarTarefa(tarefa.id, { bloqueio: undefined }, { silencioso: true });
            registrarEvento(tarefa.id, "desbloqueio", "Bloqueio resolvido pelo gestor.");
            notificar(tarefa.responsavelId, `O gestor desbloqueou “${tarefa.titulo}”.`, tarefa.id);
            toast.success("Tarefa desbloqueada.");
          }}
        >
          <Unlock aria-hidden="true" /> Marcar bloqueio como resolvido
        </Button>
      )}

      {tarefa.devolucao && (
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!novoResp) return;
            const mesmaPessoa = novoResp === tarefa.responsavelId;
            atualizarTarefa(tarefa.id, { responsavelId: novoResp, status: "a_fazer", devolucao: undefined });
            if (mesmaPessoa) {
              registrarEvento(tarefa.id, "reatribuicao", `Devolução recusada: a tarefa continua com ${nomeDe(novoResp)}.`);
              notificar(novoResp, `O gestor manteve “${tarefa.titulo}” com você.`, tarefa.id);
            }
            toast.success(`Tarefa reatribuída para ${nomeDe(novoResp)}.`);
            setNovoResp("");
          }}
        >
          <div className="grid flex-1 gap-1.5">
            <Label htmlFor={`${id}-resp`}>Reatribuir para</Label>
            <NativeSelect id={`${id}-resp`} value={novoResp} onChange={(e) => setNovoResp(e.target.value)} className="h-9">
              <option value="">Selecione…</option>
              {EQUIPE.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome} — {f.funcao} ({cargas[f.id]} abertas){f.id === tarefa.devolucao!.porId ? " · devolveu" : ""}
                </option>
              ))}
            </NativeSelect>
          </div>
          <Button type="submit" size="sm" className="h-9" disabled={!novoResp}>
            <UserRoundCog aria-hidden="true" /> Reatribuir
          </Button>
        </form>
      )}
    </section>
  );
}
