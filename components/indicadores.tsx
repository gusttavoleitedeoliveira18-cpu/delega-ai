import { AlertTriangle, ArrowDown, ArrowUp, Flame, Minus, Sparkles } from "lucide-react";
import type { Funcionario, Prioridade, Status } from "@/lib/tipos";
import { PRIORIDADE_ROTULO, STATUS_ROTULO } from "@/lib/tipos";
import { CARGA_REFERENCIA, nivelCarga } from "@/lib/carga";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function Avatar({
  funcionario,
  tamanho = "md",
  className,
}: {
  funcionario?: Funcionario;
  tamanho?: "sm" | "md" | "lg";
  className?: string;
}) {
  const tam = { sm: "size-7 text-[11px]", md: "size-9 text-xs", lg: "size-12 text-sm" }[tamanho];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-card",
        funcionario?.cor ?? "bg-muted text-muted-foreground",
        tam,
        className,
      )}
    >
      {funcionario?.iniciais ?? "?"}
    </span>
  );
}

const PRIORIDADE_ESTILO: Record<Prioridade, { variante: "secondary" | "info" | "alerta" | "perigo"; Icone: typeof Minus }> = {
  baixa: { variante: "secondary", Icone: ArrowDown },
  media: { variante: "info", Icone: Minus },
  alta: { variante: "alerta", Icone: ArrowUp },
  urgente: { variante: "perigo", Icone: Flame },
};

export function PrioridadeBadge({ prioridade }: { prioridade: Prioridade }) {
  const { variante, Icone } = PRIORIDADE_ESTILO[prioridade];
  return (
    <Badge variant={variante}>
      <Icone aria-hidden="true" />
      <span>
        <span className="sr-only">Prioridade </span>
        {PRIORIDADE_ROTULO[prioridade]}
      </span>
    </Badge>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const variante = status === "concluida" ? "sucesso" : status === "em_andamento" ? "default" : "secondary";
  return <Badge variant={variante}>{STATUS_ROTULO[status]}</Badge>;
}

export function BarraCarga({ abertas, compacta = false }: { abertas: number; compacta?: boolean }) {
  const nivel = nivelCarga(abertas);
  const pct = Math.min(100, Math.round((abertas / CARGA_REFERENCIA) * 100));
  const cor = { livre: "bg-emerald-500", media: "bg-amber-500", alta: "bg-red-500" }[nivel.tom];
  return (
    <span className="flex w-full flex-col gap-1.5">
      {!compacta && (
        <span className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Carga de trabalho</span>
          <span className="font-medium">
            {abertas} {abertas === 1 ? "aberta" : "abertas"} · {nivel.rotulo}
          </span>
        </span>
      )}
      <span
        role="meter"
        aria-label="Carga de trabalho"
        aria-valuemin={0}
        aria-valuemax={CARGA_REFERENCIA}
        aria-valuenow={Math.min(abertas, CARGA_REFERENCIA)}
        aria-valuetext={`${abertas} ${abertas === 1 ? "tarefa aberta" : "tarefas abertas"}, carga ${nivel.rotulo.toLowerCase()}`}
        className="block h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <span className={cn("block h-full rounded-full transition-[width] duration-500", cor)} style={{ width: `${Math.max(pct, 4)}%` }} />
      </span>
    </span>
  );
}

export function MedidorConfianca({ valor }: { valor: number }) {
  const tom = valor >= 75 ? "bg-emerald-500" : valor >= 60 ? "bg-amber-500" : "bg-red-500";
  const rotulo = valor >= 75 ? "alta" : valor >= 60 ? "moderada" : "baixa";
  return (
    <div className="flex items-center gap-2">
      <div
        role="meter"
        aria-label="Confiança declarada pela IA"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valor}
        aria-valuetext={`${valor}%, confiança ${rotulo}`}
        className="h-1.5 w-20 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full", tom)} style={{ width: `${valor}%` }} />
      </div>
      <span className="text-xs font-medium tabular-nums">{valor}%</span>
    </div>
  );
}

export function EstadoVazio({
  icone: Icone,
  titulo,
  descricao,
  children,
}: {
  icone: typeof Sparkles;
  titulo: string;
  descricao?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 px-6 py-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icone className="size-6" aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <p className="font-medium">{titulo}</p>
        {descricao && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      </div>
      {children}
    </div>
  );
}

export function AvisoIA({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200",
        className,
      )}
    >
      <AlertTriangle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
      <span>
        Sugestões geradas por IA podem conter erros. Revise antes de confirmar: a decisão final é sempre do
        gestor.
      </span>
    </p>
  );
}
