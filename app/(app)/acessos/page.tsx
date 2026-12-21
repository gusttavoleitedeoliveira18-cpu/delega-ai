import type { Metadata } from "next";
import { Acessos } from "./acessos";

export const metadata: Metadata = { title: "Acessos e logins" };

export default function Pagina() {
  return <Acessos />;
}
