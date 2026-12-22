import type { Metadata } from "next";
import { EntrarComo } from "./entrar-como";

export const metadata: Metadata = { title: "Entrar como" };

export default function Pagina() {
  return <EntrarComo />;
}
