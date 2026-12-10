import type { Metadata } from "next";
import { MinhasTarefas } from "./minhas-tarefas";

export const metadata: Metadata = { title: "Minhas tarefas" };

export default function Pagina() {
  return <MinhasTarefas />;
}
