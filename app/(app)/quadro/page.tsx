import type { Metadata } from "next";
import { Quadro } from "./quadro";

export const metadata: Metadata = { title: "Quadro de tarefas" };

export default function Pagina() {
  return <Quadro />;
}
