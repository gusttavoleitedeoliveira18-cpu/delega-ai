import type { Metadata } from "next";
import { NovaDemanda } from "./nova-demanda";

export const metadata: Metadata = { title: "Nova demanda" };

export default function Pagina() {
  return <NovaDemanda />;
}
