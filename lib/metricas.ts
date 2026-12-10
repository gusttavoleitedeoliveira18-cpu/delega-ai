import type { RegistroIA } from "./tipos";
import { buscarFuncionario } from "./equipe";

export function calcularMetricas(historico: RegistroIA[]) {
  const tarefas = historico.filter((r) => r.resultado === "tarefa");
  const aceitas = tarefas.filter((r) => r.decisao === "aceitou").length;
  const trocadas = tarefas.filter((r) => r.decisao === "trocou").length;
  const decididas = aceitas + trocadas;
  const tempos = historico.filter((r) => r.resultado !== "erro" && typeof r.ms === "number").map((r) => r.ms!);
  const confiancas = tarefas.filter((r) => typeof r.confianca === "number").map((r) => r.confianca!);
  const media = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  return {
    total: historico.length,
    tarefas: tarefas.length,
    incompletos: historico.filter((r) => r.resultado === "incompleto").length,
    erros: historico.filter((r) => r.resultado === "erro").length,
    aceitas,
    trocadas,
    decididas,
    taxaAceitacao: decididas ? aceitas / decididas : 0,
    tempoMedioMs: media(tempos),
    comTempo: tempos.length,
    confiancaMedia: media(confiancas),
  };
}

function celula(v: unknown) {
  const s = v === undefined || v === null ? "" : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

/** Exporta o histórico (evidência para a documentação). Separador ; para abrir direto no Excel pt-BR. */
export function exportarCSV(historico: RegistroIA[]) {
  const cabecalho = [
    "data_hora", "comando", "resultado", "sugerido", "funcao_sugerido", "decisao", "final", "editou_campos",
    "confianca", "tempo_ia_ms", "tempo_total_ms", "modelo", "justificativa", "faltando", "erro",
  ];
  const linhas = historico
    .slice()
    .reverse()
    .map((r) =>
      [
        r.criadoEm, r.comando, r.resultado,
        buscarFuncionario(r.sugeridoId)?.nome, buscarFuncionario(r.sugeridoId)?.funcao,
        r.resultado === "tarefa" ? r.decisao : "",
        buscarFuncionario(r.finalId)?.nome, r.editouCampos ? "sim" : "",
        r.confianca, r.ms, r.msTotal, r.modelo, r.justificativa, r.faltando?.join(" | "), r.erro,
      ].map(celula).join(";"),
    );
  const csv = "﻿" + [cabecalho.join(";"), ...linhas].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `delega-ai-historico-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
