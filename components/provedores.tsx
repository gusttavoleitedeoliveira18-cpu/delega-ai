"use client";

import { useEffect } from "react";
import { ThemeProvider, useTheme } from "next-themes";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { restaurarSessao, useApp, useHidratado } from "@/lib/store";

function Hidratacao() {
  const marcar = useHidratado((s) => s.marcar);
  useEffect(() => {
    Promise.resolve(useApp.persist.rehydrate()).then(() => {
      useApp.getState().inicializar();
      restaurarSessao();
      marcar();
    });
  }, [marcar]);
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
