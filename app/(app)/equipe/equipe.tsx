"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { CircleCheck, CircleDot, CircleDashed } from "lucide-react";
import { useApp, useHidratado } from "@/lib/store";
import { EQUIPE } from "@/lib/equipe";
import { contarAbertas } from "@/lib/carga";
import { Card } from "@/components/ui/card";
import { CabecalhoPagina } from "@/components/app-shell";
import { CarregandoPagina } from "@/components/guarda-perfil";
import { Avatar, BarraCarga } from "@/components/indicadores";

export function Equipe() {
  const hidratado = useHidratado((s) => s.ok);
  const tarefas = useApp((s) => s.tarefas);
  const cargas = useMemo(() => contarAbertas(tarefas), [tarefas]);

  if (!hidratado) return <CarregandoPagina />;

  return (
    <>
      <CabecalhoPagina
        titulo="Equipe"
        descricao="A IA indica quem está apto pela função e pelas habilidades; entre os aptos, a tarefa vai para quem tem menos tarefas abertas."
      />
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {EQUIPE.map((f, i) => {
          const minhas = tarefas.filter((t) => t.responsavelId === f.id);
          const n = {
            a_fazer: minhas.filter((t) => t.status === "a_fazer").length,
            em_andamento: minhas.filter((t) => t.status === "em_andamento").length,
            concluida: minhas.filter((t) => t.status === "concluida").length,
          };
          return (
            <motion.li
              key={f.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card className="flex h-full flex-col gap-4 p-5 transition-shadow hover:shadow-[var(--shadow-lift)]">
                <div className="flex items-center gap-3">
                  <Avatar funcionario={f} tamanho="lg" />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{f.nome}</h2>
                    <p className="text-sm text-muted-foreground">{f.funcao}</p>
                  </div>
                </div>
                <div>
                  <h3 className="sr-only">Habilidades</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {f.habilidades.map((h) => (
                      <li key={h} className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground">
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-auto space-y-3 border-t pt-4">
                  <BarraCarga abertas={cargas[f.id]} />
                  <dl className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-muted/60 py-2">
                      <dt className="flex items-center justify-center gap-1 text-muted-foreground"><CircleDashed className="size-3" aria-hidden="true" /> A fazer</dt>
                      <dd className="text-base font-semibold tabular-nums">{n.a_fazer}</dd>
                    </div>
                    <div className="rounded-lg bg-muted/60 py-2">
                      <dt className="flex items-center justify-center gap-1 text-muted-foreground"><CircleDot className="size-3" aria-hidden="true" /> Andamento</dt>
                      <dd className="text-base font-semibold tabular-nums">{n.em_andamento}</dd>
                    </div>
                    <div className="rounded-lg bg-muted/60 py-2">
                      <dt className="flex items-center justify-center gap-1 text-muted-foreground"><CircleCheck className="size-3" aria-hidden="true" /> Concluídas</dt>
                      <dd className="text-base font-semibold tabular-nums">{n.concluida}</dd>
                    </div>
                  </dl>
                </div>
              </Card>
            </motion.li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">
        Carga = tarefas abertas (A fazer + Em andamento). Barra cheia = 5 ou mais. Todas as pessoas são fictícias.
      </p>
    </>
  );
}
