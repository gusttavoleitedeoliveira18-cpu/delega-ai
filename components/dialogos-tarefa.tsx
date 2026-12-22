"use client";

import { useId, useMemo, useState } from "react";
import { RadioGroup } from "radix-ui";
import { Sparkles } from "lucide-react";
import { CATEGORIAS, PRIORIDADES, PRIORIDADE_ROTULO, type Categoria, type Prioridade } from "@/lib/tipos";
import { EQUIPE } from "@/lib/equipe";
import { contarAbertas } from "@/lib/carga";
import { useApp, useHabilidadesDe } from "@/lib/store";
import { hojeISO } from "@/lib/datas";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, NativeSelect, Textarea } from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, BarraCarga } from "@/components/indicadores";

export interface DadosTarefa {
  titulo: string;
  descricao: string;
  prazo: string;
  prioridade: Prioridade;
  categoria: Categoria;
  responsavelId: string;
}

export const DADOS_VAZIOS: DadosTarefa = {
  titulo: "",
  descricao: "",
  prazo: "",
  prioridade: "media",
  categoria: "Outro",
  responsavelId: "",
};

/* ---------------- Formulário de tarefa (criar/editar) ---------------- */

export function DialogoTarefa({
  aberto,
  aoMudar,
  titulo,
  descricao,
  inicial,
  textoSalvar = "Salvar",
  aoSalvar,
}: {
  aberto: boolean;
  aoMudar: (v: boolean) => void;
  titulo: string;
  descricao?: string;
  inicial: DadosTarefa;
  textoSalvar?: string;
  aoSalvar: (dados: DadosTarefa) => void;
}) {
  return (
    <Dialog open={aberto} onOpenChange={aoMudar}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          {descricao ? <DialogDescription>{descricao}</DialogDescription> : <DialogDescription className="sr-only">Formulário da tarefa</DialogDescription>}
        </DialogHeader>
        {/* key força reinício do formulário a cada abertura */}
        {aberto && <FormularioTarefa inicial={inicial} textoSalvar={textoSalvar} aoCancelar={() => aoMudar(false)} aoSalvar={aoSalvar} />}
      </DialogContent>
    </Dialog>
  );
}

function FormularioTarefa({
  inicial,
  textoSalvar,
  aoCancelar,
  aoSalvar,
}: {
  inicial: DadosTarefa;
  textoSalvar: string;
  aoCancelar: () => void;
  aoSalvar: (dados: DadosTarefa) => void;
}) {
  const id = useId();
  const tarefas = useApp((s) => s.tarefas);
  const cargas = useMemo(() => contarAbertas(tarefas), [tarefas]);
  const [dados, setDados] = useState<DadosTarefa>(inicial);
  const [tentou, setTentou] = useState(false);

  const erros = {
    titulo: dados.titulo.trim().length < 3 ? "Informe um título (mínimo 3 caracteres)." : "",
    prazo: !dados.prazo ? "Defina um prazo: tarefa sem prazo é um dos problemas que o Delega.AI quer evitar." : "",
    responsavelId: !dados.responsavelId ? "Escolha um responsável." : "",
  };
  const valido = !erros.titulo && !erros.prazo && !erros.responsavelId;

  function campo<K extends keyof DadosTarefa>(k: K, v: DadosTarefa[K]) {
    setDados((d) => ({ ...d, [k]: v }));
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTentou(true);
        if (valido) aoSalvar({ ...dados, titulo: dados.titulo.trim(), descricao: dados.descricao.trim() });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-titulo`}>Título</Label>
        <Input
          id={`${id}-titulo`}
          value={dados.titulo}
          maxLength={80}
          onChange={(e) => campo("titulo", e.target.value)}
          aria-invalid={tentou && !!erros.titulo}
          aria-describedby={tentou && erros.titulo ? `${id}-titulo-erro` : undefined}
        />
        {tentou && erros.titulo && <p id={`${id}-titulo-erro`} className="text-xs text-destructive">{erros.titulo}</p>}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-desc`}>Descrição</Label>
        <Textarea id={`${id}-desc`} value={dados.descricao} maxLength={600} onChange={(e) => campo("descricao", e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-prazo`}>Prazo</Label>
          <Input
            id={`${id}-prazo`}
            type="date"
            min={hojeISO()}
            value={dados.prazo}
            onChange={(e) => campo("prazo", e.target.value)}
            aria-invalid={tentou && !!erros.prazo}
            aria-describedby={tentou && erros.prazo ? `${id}-prazo-erro` : undefined}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-prio`}>Prioridade</Label>
          <NativeSelect id={`${id}-prio`} value={dados.prioridade} onChange={(e) => campo("prioridade", e.target.value as Prioridade)}>
            {PRIORIDADES.map((p) => (
              <option key={p} value={p}>{PRIORIDADE_ROTULO[p]}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-cat`}>Categoria</Label>
          <NativeSelect id={`${id}-cat`} value={dados.categoria} onChange={(e) => campo("categoria", e.target.value as Categoria)}>
            {CATEGORIAS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </NativeSelect>
        </div>
      </div>
      {tentou && erros.prazo && <p id={`${id}-prazo-erro`} className="-mt-2 text-xs text-destructive">{erros.prazo}</p>}
      <div className="grid gap-1.5">
        <Label htmlFor={`${id}-resp`}>Responsável</Label>
        <NativeSelect
          id={`${id}-resp`}
          value={dados.responsavelId}
          onChange={(e) => campo("responsavelId", e.target.value)}
          aria-invalid={tentou && !!erros.responsavelId}
        >
          <option value="">Selecione…</option>
          {EQUIPE.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nome} — {f.funcao} ({cargas[f.id]} abertas)
            </option>
          ))}
        </NativeSelect>
        {tentou && erros.responsavelId && <p className="text-xs text-destructive">{erros.responsavelId}</p>}
      </div>
      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={aoCancelar}>Cancelar</Button>
        <Button type="submit">{textoSalvar}</Button>
      </DialogFooter>
    </form>
  );
}

/* ---------------- Trocar responsável ---------------- */

export function DialogoTrocarResponsavel({
  aberto,
  aoMudar,
  atualId,
  sugeridoId,
  alternativas = [],
  aoEscolher,
}: {
  aberto: boolean;
  aoMudar: (v: boolean) => void;
  atualId: string;
  sugeridoId?: string;
  alternativas?: { responsavelId: string; motivo: string }[];
  aoEscolher: (id: string) => void;
}) {
  const tarefas = useApp((s) => s.tarefas);
  const cargas = useMemo(() => contarAbertas(tarefas), [tarefas]);
  const [escolhido, setEscolhido] = useState(atualId);
  const habilidadesDe = useHabilidadesDe();
  const ordenada = useMemo(() => [...EQUIPE].sort((a, b) => cargas[a.id] - cargas[b.id]), [cargas]);

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        if (v) setEscolhido(atualId);
        aoMudar(v);
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Trocar responsável</DialogTitle>
          <DialogDescription>Equipe ordenada pela menor carga de trabalho. A decisão é sua.</DialogDescription>
        </DialogHeader>
        <RadioGroup.Root
          value={escolhido}
          onValueChange={setEscolhido}
          aria-label="Responsável pela tarefa"
          className="-mx-1 flex max-h-[55vh] flex-col gap-2 overflow-y-auto px-1 py-1"
        >
          {ordenada.map((f) => {
            const alt = alternativas.find((a) => a.responsavelId === f.id);
            const sugerido = f.id === sugeridoId;
            return (
              <RadioGroup.Item
                key={f.id}
                value={f.id}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent/60",
                  "data-[state=checked]:border-primary data-[state=checked]:bg-primary/5 data-[state=checked]:ring-1 data-[state=checked]:ring-primary",
                )}
              >
                <Avatar funcionario={f} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{f.nome}</span>
                    {sugerido && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
                        <Sparkles className="size-3" aria-hidden="true" /> Sugerido pela IA
                      </span>
                    )}
                    {alt && (
                      <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                        Alternativa da IA
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">{f.funcao} · {habilidadesDe(f).join(", ")}</span>
                  {alt && <span className="text-xs text-muted-foreground italic">“{alt.motivo}”</span>}
                  <BarraCarga abertas={cargas[f.id]} />
                </span>
                <span
                  aria-hidden="true"
                  className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-full border border-input"
                >
                  <RadioGroup.Indicator className="size-2 rounded-full bg-primary" />
                </span>
              </RadioGroup.Item>
            );
          })}
        </RadioGroup.Root>
        <DialogFooter>
          <Button variant="outline" onClick={() => aoMudar(false)}>Cancelar</Button>
          <Button
            onClick={() => {
              aoEscolher(escolhido);
              aoMudar(false);
            }}
          >
            Usar este responsável
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
