"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { consumirEntrarComo, inicioDoPerfil, useApp, useHidratado } from "@/lib/store";
import { Button } from "@/components/ui/button";

/**
 * Aba aberta pelo admin em "Entrar como". Confere o código de uso único e entra na conta pedida
 * só nesta aba; a aba do admin continua como estava.
 */
export function EntrarComo() {
  const router = useRouter();
  const hidratado = useHidratado((s) => s.ok);
  const entrar = useApp((s) => s.entrar);
  const [invalido, setInvalido] = useState(false);

  useEffect(() => {
    if (!hidratado) return;
    const token = new URLSearchParams(window.location.search).get("t") ?? "";
    const perfil = consumirEntrarComo(token);
    if (!perfil) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resultado de ler o localStorage (sistema externo)
      setInvalido(true);
      return;
    }
    entrar(perfil, { comoAdmin: true });
    router.replace(inicioDoPerfil(perfil));
  }, [hidratado, entrar, router]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      {invalido ? (
        <>
          <ShieldAlert className="size-10 text-amber-500" aria-hidden="true" />
          <h1 className="text-xl font-semibold">Este link de “Entrar como” não vale mais</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Ele só funciona uma vez e por 1 minuto. Volte à aba do admin e clique em “Entrar como” de novo.
          </p>
          <Button asChild variant="outline">
            <Link href="/entrar">Ir para a tela de entrada</Link>
          </Button>
        </>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Abrindo a conta…
        </p>
      )}
    </main>
  );
}
