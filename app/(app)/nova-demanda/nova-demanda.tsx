"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  AlertCircle,
  CalendarDays,
  Check,
  CircleHelp,
  Info,
  Loader2,
  PenLine,
  PencilLine,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRoundCog,
  Wand2,
  X,
} from "lucide-react";
import { useApp, useHidratado } from "@/lib/store";
import { contarAbertas } from "@/lib/carga";
import { EQUIPE, buscarFuncionario } from "@/lib/equipe";
import { formatarData } from "@/lib/datas";
import { gerarId } from "@/lib/utils";
import { LIMITE_COMANDO, type RespostaAnalise } from "@/lib/ai/schema";
import type { Tarefa } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/form";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { AvisoIA, Avatar, BarraCarga, MedidorConfianca, PrioridadeBadge } from "@/components/indicadores";
import {
  DADOS_VAZIOS,
  DialogoTarefa,
  DialogoTrocarResponsavel,
  type DadosTarefa,
} from "@/components/dialogos-tarefa";

const EXEMPLOS = [
  { rotulo: "Orçamento urgente", texto: "Preciso que alguém refaça o orçamento do cliente Silva até sexta, é urgente." },
  { rotulo: "Reclamação", texto: "A Ótica Visão reclamou de cobrança em duplicidade na última fatura. Alguém precisa retornar para eles hoje." },
  { rotulo: "Post de Natal", texto: "Criar uma arte para divulgar a promoção de Natal no Instagram até terça-feira." },
  { rotulo: "Cotação sem pressa", texto: "Cotar caixas de papelão com pelo menos três fornecedores. Não tem pressa." },
  { rotulo: "Pedido vago", texto: "Resolve aquilo lá que eu te falei." },
];

const ETAPAS_ANALISE = [
  "Lendo o pedido…",
  "Identificando prazo e prioridade…",
  "Comparando funções e habilidades da equipe…",
  "Considerando a carga de trabalho atual…",
];

type Analise = Extract<RespostaAnalise, { ok: true }>;

type Estado =
  | { fase: "inicio" }
  | { fase: "analisando" }
  | { fase: "incompleto"; faltando: string[]; inferencias: string[] }
  | { fase: "erro"; mensagem: string }
  | {
      fase: "previa";
      registroId: string;
      analise: Analise;
      dados: DadosTarefa;
      editou: boolean;
    };

export function NovaDemanda() {
  return (
    <GuardaPerfil perfil="gestor">
      <Conteudo />
    </GuardaPerfil>
  );
}

function Conteudo() {
  const tarefas = useApp((s) => s.tarefas);
  const adicionarTarefa = useApp((s) => s.adicionarTarefa);
  const registrarIA = useApp((s) => s.registrarIA);
  const atualizarRegistro = useApp((s) => s.atualizarRegistro);
  const hidratado = useHidratado((s) => s.ok);
  const cargas = useMemo(() => contarAbertas(tarefas), [tarefas]);
  const router = useRouter();

  const [comando, setComando] = useState("");
  const [estado, setEstado] = useState<Estado>({ fase: "inicio" });
  const [manualAberto, setManualAberto] = useState(false);
  const [editarAberto, setEditarAberto] = useState(false);
  const [trocarAberto, setTrocarAberto] = useState(false);
  const campoRef = useRef<HTMLTextAreaElement>(null);
  const resultadoRef = useRef<HTMLDivElement>(null);

  const analisando = estado.fase === "analisando";
  const comandoValido = comando.trim().length >= 5;

  // Leva o foco ao resultado quando ele aparece (leitor de tela e teclado).
  useEffect(() => {
    if (estado.fase !== "inicio" && estado.fase !== "analisando") resultadoRef.current?.focus();
  }, [estado.fase]);

  function descartarPendente() {
    if (estado.fase === "previa") atualizarRegistro(estado.registroId, { decisao: "descartou" });
  }

  async function analisar() {
    if (!comandoValido || analisando) return;
    descartarPendente();
    setEstado({ fase: "analisando" });
    const texto = comando.trim();
    const inicio = performance.now();
    let resposta: RespostaAnalise;
    try {
      const r = await fetch("/api/analisar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comando: texto,
          cargas,
          habilidadesExtras: Object.fromEntries(
            Object.entries(useApp.getState().perfis).map(([id, p]) => [id, p.habilidadesAprovadas.slice(0, 8)]),
          ),
        }),
      });
      resposta = (await r.json()) as RespostaAnalise;
    } catch {
      resposta = { ok: false, tipo: "ia", mensagem: "Sem conexão com o servidor." };
    }
    const msTotal = Math.round(performance.now() - inicio);
    const base = { id: gerarId("ia"), criadoEm: new Date().toISOString(), comando: texto, msTotal };

    if (!resposta.ok) {
      registrarIA({ ...base, resultado: "erro", erro: resposta.mensagem, ms: resposta.ms, modelo: resposta.modelo, decisao: "pendente" });
      setEstado({ fase: "erro", mensagem: resposta.mensagem });
      return;
    }
    if (resposta.situacao === "incompleto" || !resposta.tarefa || !resposta.sugestao) {
      registrarIA({ ...base, resultado: "incompleto", faltando: resposta.faltando, ms: resposta.ms, modelo: resposta.modelo, decisao: "pendente" });
      setEstado({ fase: "incompleto", faltando: resposta.faltando, inferencias: resposta.inferencias });
      return;
    }
    registrarIA({
      ...base,
      resultado: "tarefa",
      ms: resposta.ms,
      modelo: resposta.modelo,
      sugeridoId: resposta.sugestao.responsavelId,
      confianca: resposta.sugestao.confianca,
      justificativa: resposta.sugestao.justificativa,
      decisao: "pendente",
    });
    setEstado({
      fase: "previa",
      registroId: base.id,
      analise: resposta,
      editou: false,
      dados: {
        titulo: resposta.tarefa.titulo,
        descricao: resposta.tarefa.descricao,
        prazo: resposta.tarefa.prazo ?? "",
        prioridade: resposta.tarefa.prioridade,
        categoria: resposta.tarefa.categoria,
        responsavelId: resposta.sugestao.responsavelId,
      },
    });
  }

  function criarTarefa(dados: DadosTarefa, origem: Tarefa["origem"]) {
    const agora = new Date().toISOString();
    const tarefa: Tarefa = { id: gerarId("t"), ...dados, status: "a_fazer", origem, criadaEm: agora, atualizadaEm: agora };
    adicionarTarefa(tarefa);
    const resp = buscarFuncionario(dados.responsavelId);
    toast.success("Tarefa criada", {
      description: `“${dados.titulo}” atribuída a ${resp?.nome ?? "—"}.`,
      action: { label: "Ver no quadro", onClick: () => router.push("/quadro") },
    });
    return tarefa;
  }

  function confirmar() {
    if (estado.fase !== "previa") return;
    if (!estado.dados.prazo) {
      toast.warning("Defina um prazo antes de confirmar.");
      setEditarAberto(true);
      return;
    }
    const tarefa = criarTarefa(estado.dados, "ia");
    const sugeridoId = estado.analise.sugestao!.responsavelId;
    atualizarRegistro(estado.registroId, {
      decisao: estado.dados.responsavelId === sugeridoId ? "aceitou" : "trocou",
      finalId: estado.dados.responsavelId,
      editouCampos: estado.editou,
      tarefaId: tarefa.id,
    });
    setEstado({ fase: "inicio" });
    setComando("");
    campoRef.current?.focus();
  }

  function descartar() {
    descartarPendente();
    setEstado({ fase: "inicio" });
    campoRef.current?.focus();
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Nova demanda"
        descricao="Descreva o que precisa ser feito. A IA monta a tarefa e indica quem deve executá-la."
      >
        <Button variant="outline" onClick={() => setManualAberto(true)}>
          <PenLine aria-hidden="true" /> Criar manualmente
        </Button>
      </CabecalhoPagina>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-6">
          {/* ---------- Campo do comando ---------- */}
          <Card className="relative overflow-hidden">
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-gradient-to-br from-indigo-400/20 to-violet-500/20 blur-3xl" />
            <form
              className="relative flex flex-col gap-3 p-5"
              onSubmit={(e) => {
                e.preventDefault();
                analisar();
              }}
            >
              <label htmlFor="comando" className="flex items-center gap-2 text-sm font-semibold">
                <Wand2 className="size-4 text-primary" aria-hidden="true" />
                O que precisa ser feito?
              </label>
              <Textarea
                id="comando"
                ref={campoRef}
                value={comando}
                onChange={(e) => setComando(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    analisar();
                  }
                }}
                maxLength={LIMITE_COMANDO}
                rows={4}
                placeholder="Ex.: preciso que alguém refaça o orçamento do cliente Silva até sexta, é urgente"
                className="min-h-28 resize-y text-base"
                aria-describedby="comando-ajuda"
                disabled={analisando}
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p id="comando-ajuda" className="text-xs text-muted-foreground">
                  Use apenas dados fictícios.{" "}
                  <span className="hidden sm:inline">
                    <kbd className="rounded border bg-muted px-1 font-sans">Ctrl</kbd> +{" "}
                    <kbd className="rounded border bg-muted px-1 font-sans">Enter</kbd> para analisar
                  </span>{" "}
                  ·{" "}
                  <span className="tabular-nums">{comando.length}/{LIMITE_COMANDO}</span>
                </p>
                <Button type="submit" size="lg" disabled={!comandoValido || analisando || !hidratado}>
                  {analisando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
                  {analisando ? "Analisando…" : "Analisar com IA"}
                </Button>
              </div>
            </form>
            <div className="relative border-t bg-muted/40 px-5 py-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground" id="exemplos-rotulo">
                Experimente um exemplo
              </p>
              <ul className="flex flex-wrap gap-2" aria-labelledby="exemplos-rotulo">
                {EXEMPLOS.map((ex) => (
                  <li key={ex.rotulo}>
                    <button
                      type="button"
                      disabled={analisando}
                      onClick={() => {
                        setComando(ex.texto);
                        campoRef.current?.focus();
                      }}
                      className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium transition-all hover:-translate-y-px hover:border-primary/40 hover:text-primary disabled:opacity-50"
                      title={ex.texto}
                    >
                      {ex.rotulo}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {/* ---------- Resultado ---------- */}
          <div aria-live="polite" className="sr-only">
            {analisando && "Analisando o pedido com IA."}
            {estado.fase === "previa" && "Tarefa gerada. Revise a prévia."}
            {estado.fase === "incompleto" && "O pedido está incompleto."}
            {estado.fase === "erro" && "Não foi possível analisar o pedido."}
          </div>
          <div ref={resultadoRef} tabIndex={-1} className="focus:outline-none">
            <AnimatePresence mode="wait">
              {estado.fase === "inicio" && (
                <motion.div key="inicio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <ComoFunciona />
                </motion.div>
              )}
              {estado.fase === "analisando" && (
                <motion.div key="analisando" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Analisando />
                </motion.div>
              )}
              {estado.fase === "incompleto" && (
                <motion.div key="incompleto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Card className="border-amber-300 dark:border-amber-500/40">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CircleHelp className="size-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                        Faltam informações para criar a tarefa
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        A IA não inventa dados. Complete o pedido acima respondendo:
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <ul className="list-disc space-y-1.5 pl-5 text-sm">
                        {estado.faltando.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          onClick={() => {
                            setEstado({ fase: "inicio" });
                            campoRef.current?.focus();
                          }}
                        >
                          <PencilLine aria-hidden="true" /> Completar o pedido
                        </Button>
                        <Button variant="outline" onClick={() => setManualAberto(true)}>
                          <PenLine aria-hidden="true" /> Criar manualmente
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
              {estado.fase === "erro" && (
                <motion.div key="erro" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Card className="border-red-300 dark:border-red-500/40">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <AlertCircle className="size-5 text-destructive" aria-hidden="true" />
                        Não foi possível analisar com a IA
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">{estado.mensagem} Você pode tentar de novo ou criar a tarefa manualmente.</p>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                      <Button onClick={() => setManualAberto(true)}>
                        <PenLine aria-hidden="true" /> Criar manualmente
                      </Button>
                      <Button variant="outline" onClick={analisar}>
                        <RefreshCw aria-hidden="true" /> Tentar novamente
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
              {estado.fase === "previa" && (
                <motion.div key={`previa-${estado.registroId}`} initial={{ opacity: 0, y: 12, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>
                  <CardPrevia
                    estado={estado}
                    aoConfirmar={confirmar}
                    aoTrocar={() => setTrocarAberto(true)}
                    aoEditar={() => setEditarAberto(true)}
                    aoDescartar={descartar}
                    cargas={cargas}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <aside className="flex flex-col gap-4" aria-label="Contexto da equipe">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Carga da equipe agora</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3.5">
                {EQUIPE.map((f) => (
                  <li key={f.id} className="flex items-center gap-3">
                    <Avatar funcionario={f} tamanho="sm" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="truncate font-medium">{f.nome}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{hidratado ? cargas[f.id] : "–"}</span>
                      </div>
                      <BarraCarga abertas={hidratado ? cargas[f.id] : 0} compacta />
                    </div>
                  </li>
                ))}
              </ul>
              <Link href="/equipe" className="mt-4 inline-block text-xs font-medium text-primary hover:underline">
                Ver equipe completa
              </Link>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10">
            <CardContent className="space-y-2 pt-5 text-xs leading-relaxed text-muted-foreground">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldCheck className="size-4 text-primary" aria-hidden="true" /> Como a IA decide
              </p>
              <p>
                A IA identifica quem está <strong>apto</strong> pela <strong>função</strong> e pelas <strong>habilidades</strong>. Entre os aptos, a tarefa
                vai para quem tem a <strong>menor carga de trabalho</strong>.
              </p>
              <p>Nomes e dados pessoais não são enviados à IA.</p>
              <p>Toda sugestão fica registrada no Histórico da IA para auditoria.</p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* ---------- Diálogos ---------- */}
      <DialogoTarefa
        aberto={manualAberto}
        aoMudar={setManualAberto}
        titulo="Criar tarefa manualmente"
        descricao="Sem IA: você preenche todos os campos."
        inicial={{ ...DADOS_VAZIOS, descricao: estado.fase === "erro" || estado.fase === "incompleto" ? comando.trim() : "" }}
        textoSalvar="Criar tarefa"
        aoSalvar={(dados) => {
          criarTarefa(dados, "manual");
          setManualAberto(false);
          if (estado.fase === "erro" || estado.fase === "incompleto") {
            setEstado({ fase: "inicio" });
            setComando("");
          }
        }}
      />
      {estado.fase === "previa" && (
        <>
          <DialogoTarefa
            aberto={editarAberto}
            aoMudar={setEditarAberto}
            titulo="Editar tarefa antes de confirmar"
            inicial={estado.dados}
            textoSalvar="Aplicar alterações"
            aoSalvar={(dados) => {
              setEstado({ ...estado, dados, editou: true });
              setEditarAberto(false);
              toast.success("Alterações aplicadas à prévia.");
            }}
          />
          <DialogoTrocarResponsavel
            aberto={trocarAberto}
            aoMudar={setTrocarAberto}
            atualId={estado.dados.responsavelId}
            sugeridoId={estado.analise.sugestao?.responsavelId}
            alternativas={estado.analise.alternativas}
            aoEscolher={(id) => {
              setEstado({ ...estado, dados: { ...estado.dados, responsavelId: id } });
            }}
          />
        </>
      )}
    </>
  );
}

function ComoFunciona() {
  const passos = [
    { icone: Wand2, titulo: "Descreva", texto: "Escreva o pedido como falaria com a equipe." },
    { icone: Sparkles, titulo: "A IA organiza", texto: "Título, prazo, prioridade, categoria e responsável sugerido, com o motivo." },
    { icone: Check, titulo: "Você decide", texto: "Confirme, troque o responsável ou edite antes de salvar." },
  ];
  return (
    <ol className="grid gap-3 sm:grid-cols-3">
      {passos.map(({ icone: Icone, titulo, texto }, i) => (
        <li key={titulo} className="flex gap-3 rounded-xl border border-dashed bg-card/60 p-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icone className="size-4" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">
              <span className="sr-only">Passo {i + 1}: </span>
              {titulo}
            </p>
            <p className="text-xs text-muted-foreground">{texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Analisando() {
  const [etapa, setEtapa] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setEtapa((e) => Math.min(e + 1, ETAPAS_ANALISE.length - 1)), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <Card aria-busy="true">
      <CardContent className="space-y-5 pt-5">
        <div className="flex items-center gap-3">
          <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
            <Sparkles className="size-4 animate-pulse" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">A IA está analisando o pedido</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={etapa}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="text-xs text-muted-foreground"
              >
                {ETAPAS_ANALISE[etapa]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <div className="space-y-3">
          <div className="skeleton h-6 w-2/3 rounded-md" />
          <div className="skeleton h-4 w-full rounded-md" />
          <div className="skeleton h-4 w-5/6 rounded-md" />
          <div className="flex gap-2 pt-1">
            <div className="skeleton h-6 w-20 rounded-full" />
            <div className="skeleton h-6 w-24 rounded-full" />
            <div className="skeleton h-6 w-28 rounded-full" />
          </div>
          <div className="skeleton h-20 w-full rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

function CardPrevia({
  estado,
  cargas,
  aoConfirmar,
  aoTrocar,
  aoEditar,
  aoDescartar,
}: {
  estado: Extract<Estado, { fase: "previa" }>;
  cargas: Record<string, number>;
  aoConfirmar: () => void;
  aoTrocar: () => void;
  aoEditar: () => void;
  aoDescartar: () => void;
}) {
  const { analise, dados, editou } = estado;
  const sugestao = analise.sugestao!;
  const sugerido = buscarFuncionario(sugestao.responsavelId);
  const escolhido = buscarFuncionario(dados.responsavelId);
  const trocou = dados.responsavelId !== sugestao.responsavelId;

  return (
    <Card className="overflow-hidden border-primary/30 shadow-[var(--shadow-lift)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-r from-indigo-50 to-violet-50 px-5 py-2.5 dark:from-indigo-500/10 dark:to-violet-500/10">
        <span className="flex items-center gap-2 text-xs font-semibold text-accent-foreground">
          <Sparkles className="size-3.5" aria-hidden="true" /> Prévia gerada pela IA
          {editou && <Badge variant="secondary">editada por você</Badge>}
        </span>
        <span className="text-[11px] text-muted-foreground tabular-nums">
          {analise.modelo} · {(analise.ms / 1000).toFixed(1)} s
        </span>
      </div>

      <div className="space-y-5 p-5">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">{dados.titulo}</h2>
          {dados.descricao && <p className="text-sm text-muted-foreground">{dados.descricao}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <PrioridadeBadge prioridade={dados.prioridade} />
            <Badge variant="outline">{dados.categoria}</Badge>
            {dados.prazo ? (
              <Badge variant="outline">
                <CalendarDays aria-hidden="true" /> <span className="sr-only">Prazo:</span> {formatarData(dados.prazo)}
              </Badge>
            ) : (
              <Badge variant="alerta">
                <CalendarDays aria-hidden="true" /> Sem prazo: defina antes de confirmar
              </Badge>
            )}
          </div>
        </div>

        {analise.inferencias.length > 0 && (
          <div className="rounded-lg bg-muted/60 p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
              <Info className="size-3.5 text-primary" aria-hidden="true" /> O que a IA deduziu
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {analise.inferencias.map((i, k) => (
                <li key={k}>{i}</li>
              ))}
            </ul>
          </div>
        )}

        <section aria-labelledby="titulo-responsavel" className="rounded-xl border bg-card p-4">
          <h3 id="titulo-responsavel" className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            {trocou ? "Responsável escolhido por você" : "Responsável sugerido"}
          </h3>
          <div className="flex items-start gap-3">
            <Avatar funcionario={escolhido} tamanho="lg" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">{escolhido?.nome}</p>
              <p className="text-xs text-muted-foreground">
                {escolhido?.funcao} · {cargas[dados.responsavelId]}{" "}
                {cargas[dados.responsavelId] === 1 ? "tarefa aberta" : "tarefas abertas"}
              </p>
            </div>
            {!trocou && (
              <div className="text-right">
                <p className="mb-1 text-[11px] text-muted-foreground">Confiança da IA</p>
                <MedidorConfianca valor={sugestao.confianca} />
              </div>
            )}
          </div>
          <blockquote className="mt-3 border-l-2 border-primary/50 pl-3 text-sm">
            <span className="block text-[11px] font-medium text-muted-foreground">
              Por que a IA sugeriu {sugerido?.nome}:
            </span>
            {sugestao.justificativa}
          </blockquote>
          <div className="mt-3">
            <p id="aptos-rotulo" className="mb-1.5 text-[11px] font-medium text-muted-foreground">
              Regra: menor carga entre os aptos ({analise.aptos.length} {analise.aptos.length === 1 ? "pessoa apta" : "pessoas aptas"})
            </p>
            <ul aria-labelledby="aptos-rotulo" className="flex flex-wrap gap-1.5">
              {analise.aptos.map((a) => {
                const f = buscarFuncionario(a.responsavelId);
                const ehEscolhido = a.responsavelId === sugestao.responsavelId;
                return (
                  <li
                    key={a.responsavelId}
                    title={a.motivo}
                    className={
                      ehEscolhido
                        ? "flex items-center gap-1.5 rounded-full border border-primary bg-primary/10 py-0.5 pr-2.5 pl-0.5 text-xs font-medium text-accent-foreground"
                        : "flex items-center gap-1.5 rounded-full border bg-card py-0.5 pr-2.5 pl-0.5 text-xs text-muted-foreground"
                    }
                  >
                    <Avatar funcionario={f} tamanho="sm" className="size-5 text-[9px] ring-0" />
                    {f?.nome.split(" ")[0]}
                    <span className="tabular-nums">· {a.carga} {a.carga === 1 ? "aberta" : "abertas"}</span>
                    {ehEscolhido && <span className="sr-only">(escolhido)</span>}
                  </li>
                );
              })}
            </ul>
          </div>
          {trocou && (
            <p className="mt-2 text-xs text-muted-foreground">
              Você trocou a sugestão da IA ({sugerido?.nome}). A troca fica registrada no histórico.
            </p>
          )}
        </section>

        <AvisoIA />

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Button size="lg" onClick={aoConfirmar} className="col-span-2 sm:col-span-1">
            <Check aria-hidden="true" /> Confirmar
          </Button>
          <Button size="lg" variant="outline" onClick={aoTrocar} className="col-span-2 sm:col-span-1">
            <UserRoundCog aria-hidden="true" /> Trocar responsável
          </Button>
          <Button size="lg" variant="outline" onClick={aoEditar}>
            <PencilLine aria-hidden="true" /> Editar
          </Button>
          <Button size="lg" variant="ghost" onClick={aoDescartar} className="sm:ml-auto">
            <X aria-hidden="true" /> Descartar
          </Button>
        </div>
      </div>
    </Card>
  );
}
