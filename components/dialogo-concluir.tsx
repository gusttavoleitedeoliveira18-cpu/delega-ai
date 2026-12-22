"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { CheckCheck } from "lucide-react";
import { useApp } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { IMAGEM_EXEMPLO } from "@/lib/imagem";
import { formatarDataHora } from "@/lib/datas";
import type { Tarefa } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const DESCRICAO_MIN = 10;
export const DESCRICAO_MAX = 600;

/**
 * Formulário de conclusão. É OBRIGATÓRIO para o colaborador concluir a própria tarefa:
 * descrição do que foi feito. A imagem de exemplo vai junto automaticamente (sem envio de foto).
 */
export function DialogoConcluir({ tarefa, aoFechar }: { tarefa: Tarefa | null; aoFechar: () => void }) {
  return (
    <Dialog open={!!tarefa} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="max-w-xl">
        {tarefa && <Formulario tarefa={tarefa} aoFechar={aoFechar} />}
      </DialogContent>
    </Dialog>
  );
}

function Formulario({ tarefa, aoFechar }: { tarefa: Tarefa; aoFechar: () => void }) {
  const id = useId();
  const perfil = useApp((s) => s.perfil);
  const comoAdmin = useApp((s) => s.comoAdmin);
  const colaborador = buscarFuncionario(perfil);
  const atualizarTarefa = useApp((s) => s.atualizarTarefa);
  const registrarEvento = useApp((s) => s.registrarEvento);
  const [descricao, setDescricao] = useState("");
  const [tentou, setTentou] = useState(false);

  const erroDescricao =
    descricao.trim().length < DESCRICAO_MIN ? `Descreva o que foi feito (mínimo ${DESCRICAO_MIN} caracteres).` : "";

  function concluir(e: React.FormEvent) {
    e.preventDefault();
    setTentou(true);
    if (erroDescricao) return;
    const texto = descricao.trim();
    atualizarTarefa(tarefa.id, {
      status: "concluida",
      conclusao: { descricao: texto, imagem: IMAGEM_EXEMPLO, imagemNome: "Imagem de exemplo", porId: perfil, comoAdmin: comoAdmin || undefined, em: new Date().toISOString() },
    });
    registrarEvento(tarefa.id, "conclusao", texto);
    const atual = useApp.getState().tarefas.find((t) => t.id === tarefa.id);
    toast.success("Tarefa concluída!", {
      description: atual?.iniciadaEm
        ? `Pegou em ${formatarDataHora(atual.iniciadaEm)} · concluiu em ${formatarDataHora(atual.concluidaEm!)}`
        : tarefa.titulo,
    });
    aoFechar();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Concluir tarefa</DialogTitle>
        <DialogDescription>
          “{tarefa.titulo}”. Para concluir, descreva o que foi feito.
        </DialogDescription>
      </DialogHeader>

      <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
        Você pegou esta tarefa em <strong className="text-foreground">{tarefa.iniciadaEm ? formatarDataHora(tarefa.iniciadaEm) : "—"}</strong>.
        A data e a hora da conclusão serão registradas agora.
      </p>

      <form noValidate onSubmit={concluir} className="flex flex-col gap-4">
        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-colaborador`}>Colaborador</Label>
          <Input
            id={`${id}-colaborador`}
            value={colaborador ? `${colaborador.nome} — ${colaborador.funcao}` : ""}
            readOnly
            aria-describedby={`${id}-colaborador-info`}
            className="bg-muted/60 font-medium"
          />
          <p id={`${id}-colaborador-info`} className="text-xs text-muted-foreground">
            Preenchido automaticamente com quem está logado.
            {comoAdmin && " Você é o admin usando “Entrar como”: a conclusão fica registrada como “Admin (como este colaborador)”."}
          </p>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`${id}-desc`}>
            Descrição do que foi feito <span className="text-destructive">*</span>
          </Label>
          <Textarea
            id={`${id}-desc`}
            value={descricao}
            maxLength={DESCRICAO_MAX}
            placeholder="Ex.: visitei o cliente, apresentei a nova linha e deixei o catálogo. Ele pediu orçamento de 3 itens."
            onChange={(e) => setDescricao(e.target.value)}
            aria-invalid={tentou && !!erroDescricao}
            aria-describedby={`${id}-desc-info`}
            className="min-h-28"
          />
          <p id={`${id}-desc-info`} className="flex justify-between gap-2 text-xs">
            <span className={tentou && erroDescricao ? "text-destructive" : "text-muted-foreground"}>
              {tentou && erroDescricao ? erroDescricao : `Mínimo ${DESCRICAO_MIN} caracteres.`}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {descricao.length}/{DESCRICAO_MAX}
            </span>
          </p>
        </div>

        <figure className="grid gap-1.5">
          <figcaption className="text-sm font-medium">Imagem de exemplo</figcaption>
          <div className="overflow-hidden rounded-xl border bg-muted/40">
            {/* eslint-disable-next-line @next/next/no-img-element -- imagem estática de exemplo */}
            <img src={IMAGEM_EXEMPLO} alt="Imagem de exemplo de comprovante" className="max-h-48 w-full object-contain" />
          </div>
          <p className="text-xs text-muted-foreground">Vai junto com a conclusão automaticamente. Não é preciso enviar foto.</p>
        </figure>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button type="submit">
            <CheckCheck aria-hidden="true" /> Concluir tarefa
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
