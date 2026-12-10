"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Download, History, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { formatarDataHora } from "@/lib/datas";
import type { RegistroIA } from "@/lib/tipos";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { Avatar, EstadoVazio } from "@/components/indicadores";
import { calcularMetricas, exportarCSV } from "@/lib/metricas";

export function Historico() {
  return (
    <GuardaPerfil perfil="gestor">
      <Conteudo />
    </GuardaPerfil>
  );
}

function Conteudo() {
  const historico = useApp((s) => s.historico);
  const m = useMemo(() => calcularMetricas(historico), [historico]);

  return (
    <>
      <CabecalhoPagina
        titulo="Histórico da IA"
        descricao="Registro de cada análise para auditoria: o que foi pedido, o que a IA sugeriu e o que o gestor decidiu."
      >
        <Button variant="outline" onClick={() => exportarCSV(historico)} disabled={historico.length === 0}>
          <Download aria-hidden="true" /> Exportar CSV
        </Button>
      </CabecalhoPagina>

      <dl className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Indicador rotulo="Análises realizadas" valor={String(m.total)} detalhe={`${m.tarefas} tarefas · ${m.incompletos} incompletos · ${m.erros} erros`} />
        <Indicador
          rotulo="Taxa de aceitação"
          valor={m.decididas ? `${Math.round(m.taxaAceitacao * 100)}%` : "—"}
          detalhe={m.decididas ? `${m.aceitas} aceitas de ${m.decididas} confirmadas` : "Nenhuma sugestão confirmada ainda"}
          destaque
        />
        <Indicador
          rotulo="Tempo médio da IA"
          valor={m.tempoMedioMs !== null ? `${(m.tempoMedioMs / 1000).toFixed(1)} s` : "—"}
          detalhe={m.tempoMedioMs !== null ? `${m.comTempo} respostas medidas no servidor` : "Sem medições"}
        />
        <Indicador
          rotulo="Confiança média"
          valor={m.confiancaMedia !== null ? `${Math.round(m.confiancaMedia)}%` : "—"}
          detalhe="Declarada pela própria IA"
        />
      </dl>

      {historico.length === 0 ? (
        <EstadoVazio icone={History} titulo="Nenhuma análise registrada" descricao="Cada pedido analisado pela IA aparece aqui, com a sugestão e a sua decisão.">
          <Button asChild>
            <Link href="/nova-demanda">
              <Sparkles aria-hidden="true" /> Fazer uma análise
            </Link>
          </Button>
        </EstadoVazio>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <caption className="sr-only">Histórico de sugestões da IA, da mais recente para a mais antiga</caption>
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Data</th>
                  <th scope="col" className="px-4 py-3 font-medium">Comando</th>
                  <th scope="col" className="px-4 py-3 font-medium">Sugestão da IA</th>
                  <th scope="col" className="px-4 py-3 font-medium">Decisão do gestor</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Confiança</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Tempo</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {historico.map((r) => (
                  <Linha key={r.id} r={r} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function Indicador({ rotulo, valor, detalhe, destaque }: { rotulo: string; valor: string; detalhe: string; destaque?: boolean }) {
  return (
    <Card className={destaque ? "border-primary/30 bg-gradient-to-br from-indigo-50 to-violet-50 p-4 dark:from-indigo-500/10 dark:to-violet-500/10" : "p-4"}>
      <dt className="text-xs font-medium text-muted-foreground">{rotulo}</dt>
      <dd className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{valor}</dd>
      <dd className="mt-0.5 text-xs text-muted-foreground">{detalhe}</dd>
    </Card>
  );
}

function Pessoa({ id }: { id?: string }) {
  const f = buscarFuncionario(id);
  if (!f) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex items-center gap-2">
      <Avatar funcionario={f} tamanho="sm" />
      <span className="whitespace-nowrap">{f.nome}</span>
    </span>
  );
}

function Linha({ r }: { r: RegistroIA }) {
  return (
    <tr className="align-top transition-colors hover:bg-muted/30">
      <td className="px-4 py-3 text-xs whitespace-nowrap text-muted-foreground">{formatarDataHora(r.criadoEm)}</td>
      <td className="max-w-sm px-4 py-3">
        <p className="line-clamp-3">{r.comando}</p>
        {r.justificativa && (
          <details className="mt-1 text-xs text-muted-foreground">
            <summary className="cursor-pointer font-medium text-primary">Justificativa da IA</summary>
            <p className="mt-1">{r.justificativa}</p>
          </details>
        )}
        {r.resultado === "incompleto" && r.faltando && (
          <details className="mt-1 text-xs text-muted-foreground">
            <summary className="cursor-pointer font-medium text-primary">O que faltou</summary>
            <ul className="mt-1 list-disc pl-4">
              {r.faltando.map((f, i) => <li key={i}>{f}</li>)}
            </ul>
          </details>
        )}
      </td>
      <td className="px-4 py-3">
        {r.resultado === "tarefa" ? (
          <Pessoa id={r.sugeridoId} />
        ) : r.resultado === "incompleto" ? (
          <Badge variant="alerta">Pedido incompleto</Badge>
        ) : (
          <span className="flex flex-col gap-1">
            <Badge variant="perigo" className="w-fit">Erro</Badge>
            <span className="text-xs text-muted-foreground">{r.erro}</span>
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        {r.resultado !== "tarefa" ? (
          <span className="text-muted-foreground">—</span>
        ) : r.decisao === "aceitou" ? (
          <span className="flex flex-col gap-1">
            <Badge variant="sucesso" className="w-fit">Aceitou{r.editouCampos ? " (editou campos)" : ""}</Badge>
          </span>
        ) : r.decisao === "trocou" ? (
          <span className="flex flex-col gap-1.5">
            <Badge variant="alerta" className="w-fit">Trocou</Badge>
            <span className="flex items-center gap-1 text-xs">
              <ArrowRight className="size-3 text-muted-foreground" aria-label="para" />
              <Pessoa id={r.finalId} />
            </span>
          </span>
        ) : r.decisao === "descartou" ? (
          <Badge variant="secondary">Descartou</Badge>
        ) : (
          <Badge variant="outline">Pendente</Badge>
        )}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{r.confianca !== undefined ? `${r.confianca}%` : "—"}</td>
      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{r.ms !== undefined && r.resultado !== "erro" ? `${(r.ms / 1000).toFixed(1)} s` : "—"}</td>
    </tr>
  );
}
