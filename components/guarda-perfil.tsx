"use client";

import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useApp, useHidratado } from "@/lib/store";
import { papelDe } from "@/lib/permissoes";
import { Button } from "@/components/ui/button";
import { EstadoVazio } from "@/components/indicadores";

/** Mostra o conteúdo só para o perfil indicado (simulação de perfis da demonstração, não é autenticação). */
const TEXTO = {
  admin: { titulo: "Área do admin", descricao: "Esta tela é usada pelo admin. Saia e entre com a conta admin para acessá-la." },
  gestor: { titulo: "Área do gestor", descricao: "Esta tela é usada pelo gestor. Saia e entre com o perfil de gestor para acessá-la." },
  funcionario: {
    titulo: "Área do funcionário",
    descricao: "Esta tela mostra as tarefas de um funcionário. Saia e entre com o perfil de um funcionário.",
  },
};

export function GuardaPerfil({ perfil, children }: { perfil: "admin" | "gestor" | "funcionario"; children: React.ReactNode }) {
  const atual = useApp((s) => s.perfil);
  const sair = useApp((s) => s.sair);
  const router = useRouter();
  const hidratado = useHidratado((s) => s.ok);
  if (!hidratado) return <CarregandoPagina />;
  const papel = papelDe(atual);
  const tipo = papel === "colaborador" ? "funcionario" : papel;
  if (tipo === perfil) return <>{children}</>;
  return (
    <EstadoVazio
      icone={Lock}
      titulo={TEXTO[perfil].titulo}
      descricao={TEXTO[perfil].descricao}
    >
      <Button
        onClick={() => {
          sair();
          router.push("/entrar");
        }}
      >
        Trocar de perfil
      </Button>
    </EstadoVazio>
  );
}

export function CarregandoPagina() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando">
      <div className="skeleton h-9 w-64 rounded-lg" />
      <div className="skeleton h-5 w-96 max-w-full rounded-md" />
      <div className="grid gap-4 pt-4 md:grid-cols-3">
        <div className="skeleton h-40 rounded-xl" />
        <div className="skeleton h-40 rounded-xl" />
        <div className="skeleton h-40 rounded-xl" />
      </div>
    </div>
  );
}
