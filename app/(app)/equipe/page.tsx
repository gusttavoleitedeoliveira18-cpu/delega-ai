import type { Metadata } from "next";
import { Equipe } from "./equipe";

export const metadata: Metadata = { title: "Equipe" };

export default function Pagina() {
  return <Equipe />;
}
