import type { Metadata } from "next";
import { Pendencias } from "./pendencias";

export const metadata: Metadata = { title: "Pendências" };

export default function Pagina() {
  return <Pendencias />;
}
