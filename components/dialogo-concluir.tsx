"use client";

import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCheck, ImagePlus, Loader2, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { IMAGEM_EXEMPLO, reduzirImagem } from "@/lib/imagem";
import { formatarDataHora } from "@/lib/datas";
import type { Tarefa } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/form";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const DESCRICAO_MIN = 10;
export const DESCRICAO_MAX = 600;

/**
 * Formulário de conclusão. É OBRIGATÓRIO para o colaborador concluir a própria tarefa:
 * descrição do que foi feito e uma imagem de comprovação (foto enviada ou a imagem de exemplo).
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
  const [imagem, setImagem] = useState<{ src: string; nome: string } | null>(null);
  const [processando, setProcessando] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [erroImagem, setErroImagem] = useState("");
  const campoArquivo = useRef<HTMLInputElement>(null);

  const erroDescricao =
    descricao.trim().length < DESCRICAO_MIN ? `Descreva o que foi feito (mínimo ${DESCRICAO_MIN} caracteres).` : "";
  const faltaImagem = !imagem ? "Envie uma imagem ou use a imagem de exemplo." : "";

  async function escolherArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setProcessando(true);
    setErroImagem("");
    try {
      setImagem({ src: await reduzirImagem(arquivo), nome: arquivo.name });
    } catch (erro) {
      setErroImagem(erro instanceof Error ? erro.message : "Não foi possível usar esta imagem.");
    } finally {
      setProcessando(false);
    }
  }

  function concluir(e: React.FormEvent) {
    e.preventDefault();
    setTentou(true);
    if (erroDescricao || faltaImagem || !imagem) return;
    const texto = descricao.trim();
    atualizarTarefa(tarefa.id, {
      status: "concluida",
      conclusao: { descricao: texto, imagem: imagem.src, imagemNome: imagem.nome, porId: perfil, comoAdmin: comoAdmin || undefined, em: new Date().toISOString() },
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
          “{tarefa.titulo}”. Para concluir, preencha o formulário: os dois campos são obrigatórios.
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

        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-medium">
            Imagem de comprovação <span className="text-destructive">*</span>
          </legend>
          {imagem ? (
            <div className="relative overflow-hidden rounded-xl border bg-muted/40">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL local, sem otimização do Next */}
              <img src={imagem.src} alt={`Imagem escolhida: ${imagem.nome}`} className="max-h-64 w-full object-contain" />
              <div className="flex items-center justify-between gap-2 border-t bg-card px-3 py-2 text-xs">
                <span className="truncate text-muted-foreground">{imagem.nome}</span>
                <Button type="button" size="sm" variant="ghost" onClick={() => setImagem(null)}>
                  <Trash2 aria-hidden="true" /> Remover
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center">
              <input ref={campoArquivo} id={`${id}-arquivo`} type="file" accept="image/*" className="sr-only" onChange={escolherArquivo} />
              <Button type="button" variant="outline" onClick={() => campoArquivo.current?.click()} disabled={processando}>
                {processando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
                Enviar foto
              </Button>
              <Button type="button" variant="ghost" onClick={() => setImagem({ src: IMAGEM_EXEMPLO, nome: "Imagem de exemplo" })}>
                <Sparkles aria-hidden="true" /> Usar imagem de exemplo
              </Button>
              <span className="text-xs text-muted-foreground sm:ml-auto">JPG, PNG ou WEBP, até 10 MB.</span>
            </div>
          )}
          {(erroImagem || (tentou && faltaImagem)) && (
            <p role="alert" className="text-xs text-destructive">
              {erroImagem || faltaImagem}
            </p>
          )}
        </fieldset>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={processando}>
            <CheckCheck aria-hidden="true" /> Concluir tarefa
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
