"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { MotionConfig } from "motion/react";
import { Toaster, toast } from "sonner";
import { EVENTO_SEM_ESPACO, restaurarSessao, useApp, useHidratado } from "@/lib/store";

function Hidratacao() {
  const marcar = useHidratado((s) => s.marcar);
  useEffect(() => {
    Promise.resolve(useApp.persist.rehydrate()).then(() => {
      useApp.getState().inicializar();
      restaurarSessao();
      marcar();
    });
  }, [marcar]);
  useEffect(() => {
    const avisar = () =>
      toast.error("O espaço deste navegador acabou.", {
        id: "sem-espaco",
        description: "A última alteração não foi salva. Use imagens menores ou Redefinir demonstração.",
      });
    window.addEventListener(EVENTO_SEM_ESPACO, avisar);
    return () => window.removeEventListener(EVENTO_SEM_ESPACO, avisar);
  }, []);
  return null;
}

function Toasts() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{ className: "font-sans" }}
    />
  );
}

export function Provedores({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <Hidratacao />
        {children}
        <Toasts />
      </MotionConfig>
    </ThemeProvider>
  );
}
