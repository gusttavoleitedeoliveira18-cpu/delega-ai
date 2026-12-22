import type { Metadata } from "next";
import { MeuPerfil } from "./meu-perfil";

export const metadata: Metadata = { title: "Meu perfil" };

export default function Pagina() {
  return <MeuPerfil />;
}
