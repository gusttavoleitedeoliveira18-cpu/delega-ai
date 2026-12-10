"use client";

import { Lock } from "lucide-react";
import { useApp, useHidratado } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { EstadoVazio } from "@/components/indicadores";

/** Mostra o conteúdo só para o perfil indicado (simulação de perfis da demonstração, não é autenticação). */
export function GuardaPerfil({ perfil, children }: { perfil: "gestor" | "funcionario"; children: React.ReactNode }) {
  const atual = useApp((s) => s.perfil);
  const setPerfil = useApp((s) => s.setPerfil);
  const hidratado = useHidratado((s) => s.ok);
  if (!hidratado) return <CarregandoPagina />;
  const tipo = atual === "gestor" ? "gestor" : "funcionario";
  if (tipo === perfil) return <>{children}</>;
  return (
    <EstadoVazio
      icone={Lock}
      titulo={perfil === "gestor" ? "Área do gestor" : "Área do funcionário"}
      descricao={
        perfil === "gestor"
          ? "Esta tela é usada pelo gestor. Na demonstração, troque o perfil em “Ver como”."
          : "Escolha um funcionário em “Ver como” para ver as tarefas dele."
      }
    >
      {perfil === "gestor" && <Button onClick={() => setPerfil("gestor")}>Ver como Gestor</Button>}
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
