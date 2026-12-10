import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Provedores } from "@/components/provedores";

export const metadata: Metadata = {
  title: {
    default: "Delega.AI — distribuição de tarefas com IA",
    template: "%s · Delega.AI",
  },
  description:
    "O gestor descreve a demanda em linguagem natural; a IA monta a tarefa e sugere quem deve executá-la, explicando o motivo.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#16151f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="min-h-dvh">
        <Provedores>{children}</Provedores>
      </body>
    </html>
  );
}
