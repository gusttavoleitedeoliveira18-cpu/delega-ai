import type { Metadata } from "next";
import { Historico } from "./historico";

export const metadata: Metadata = { title: "Histórico da IA" };

export default function Pagina() {
  return <Historico />;
}
