import type { Tarefa } from "./tipos";
import { hojeISO, somarDias } from "./datas";

/** Tarefas de EXEMPLO (fictícias) para a demonstração não começar vazia. */
export function tarefasDeExemplo(): Tarefa[] {
  const hoje = hojeISO();
  const agora = new Date().toISOString();
  const base = (t: Omit<Tarefa, "criadaEm" | "atualizadaEm" | "origem">): Tarefa => ({
    ...t,
    origem: "manual",
    criadaEm: agora,
    atualizadaEm: agora,
  });
  return [
    base({ id: "ex1", titulo: "Montar orçamento para a Padaria Aurora", descricao: "Orçamento de 3 itens do catálogo, com frete.", prazo: somarDias(hoje, 2), prioridade: "alta", categoria: "Orçamentos", responsavelId: "f2", status: "em_andamento" }),
    base({ id: "ex2", titulo: "Revisar tabela de preços do trimestre", descricao: "Atualizar margens na planilha de preços.", prazo: somarDias(hoje, 6), prioridade: "media", categoria: "Orçamentos", responsavelId: "f2", status: "a_fazer" }),
    base({ id: "ex3", titulo: "Preparar proposta para a Construtora Horizonte", descricao: "Proposta comercial a partir do orçamento aprovado.", prazo: somarDias(hoje, 4), prioridade: "media", categoria: "Orçamentos", responsavelId: "f2", status: "a_fazer" }),
    base({ id: "ex4", titulo: "Visitar cliente Mercado Bom Preço", descricao: "Apresentar a nova linha de produtos.", prazo: somarDias(hoje, 3), prioridade: "media", categoria: "Vendas", responsavelId: "f1", status: "a_fazer" }),
    base({ id: "ex5", titulo: "Emitir notas fiscais da semana", descricao: "Notas das vendas fechadas até ontem.", prazo: somarDias(hoje, 1), prioridade: "alta", categoria: "Financeiro", responsavelId: "f3", status: "em_andamento" }),
    base({ id: "ex6", titulo: "Responder reclamação de atraso de entrega", descricao: "Cliente Ótica Visão relatou atraso no pedido.", prazo: hoje, prioridade: "urgente", categoria: "Atendimento", responsavelId: "f4", status: "a_fazer" }),
    base({ id: "ex7", titulo: "Publicar post da promoção de dezembro", descricao: "Post nas redes sociais com a arte aprovada.", prazo: somarDias(hoje, -2), prioridade: "baixa", categoria: "Marketing", responsavelId: "f5", status: "concluida" }),
    base({ id: "ex8", titulo: "Cotar papel A4 com 3 fornecedores", descricao: "Cotação para reposição do estoque do escritório.", prazo: somarDias(hoje, 5), prioridade: "baixa", categoria: "Compras e logística", responsavelId: "f6", status: "concluida" }),
  ];
}
