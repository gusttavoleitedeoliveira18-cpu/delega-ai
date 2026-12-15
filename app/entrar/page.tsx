import type { Metadata } from "next";
import { TelaEntrada } from "./tela-entrada";

export const metadata: Metadata = { title: "Entrar" };

export default function Pagina() {
  return <TelaEntrada />;
}
