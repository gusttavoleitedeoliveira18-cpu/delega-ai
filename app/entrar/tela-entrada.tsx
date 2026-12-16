"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Briefcase, CheckCircle2, Eye, EyeOff, Info, Loader2, LogIn, Sparkles } from "lucide-react";
import { EQUIPE } from "@/lib/equipe";
import { EMPRESA } from "@/lib/empresa";
import { inicioDoPerfil, useApp } from "@/lib/store";
import type { Perfil } from "@/lib/tipos";
import { Avatar } from "@/components/indicadores";
import { AlternarTema } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";

const DESTAQUES = [
  "Descreva a demanda em linguagem natural.",
  "A IA monta a tarefa e indica quem está apto e menos sobrecarregado.",
  "Você confirma, troca ou edita. A decisão final é sempre do gestor.",
];

export function TelaEntrada() {
  const router = useRouter();
  const entrar = useApp((s) => s.entrar);

  function acessar(p: Perfil) {
    entrar(p);
    router.push(inicioDoPerfil(p));
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Painel da marca */}
      <section
        aria-label="Sobre o Delega.AI"
        className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 -left-24 size-[26rem] rounded-full bg-violet-400/20 blur-3xl"
        />
        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <span className="text-xl font-bold tracking-tight">Delega.AI</span>
        </div>

        <div className="relative my-auto max-w-lg space-y-8">
          <h1 className="text-4xl leading-tight font-bold tracking-tight text-balance">
            Distribua as tarefas da equipe com ajuda da IA.
          </h1>
          <ul className="space-y-4">
            {DESTAQUES.map((d) => (
              <li key={d} className="flex gap-3 text-base text-indigo-50">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-indigo-200" aria-hidden="true" />
                {d}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-indigo-100/80">
          {EMPRESA.razao} · {EMPRESA.ramo}
        </p>
      </section>

      {/* Acesso */}
      <main className="relative flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 lg:invisible">
            <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Delega<span className="text-primary">.AI</span>
            </span>
          </span>
          <AlternarTema />
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-10">
          <div className="mb-8 space-y-2">
            <p className="text-sm font-medium text-primary">{EMPRESA.nome}</p>
            <h2 className="text-3xl font-bold tracking-tight">Entrar</h2>
            <p className="text-muted-foreground">Acesse com o login do gestor ou escolha um funcionário.</p>
          </div>

          <LoginGestor aoEntrar={() => acessar("gestor")} />

          <div className="my-7 flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border" />
            Acesso dos funcionários
            <span className="h-px flex-1 bg-border" />
          </div>

          <ul className="grid gap-2 sm:grid-cols-2">
            {EQUIPE.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => acessar(f.id)}
                  className="flex w-full items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left transition hover:border-primary/50 hover:bg-accent/60"
                >
                  <Avatar funcionario={f} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{f.nome}</span>
                    <span className="block truncate text-xs text-muted-foreground">{f.funcao}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="mt-8 flex gap-2 rounded-xl bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-px size-4 shrink-0" aria-hidden="true" />
            Ambiente de demonstração: funcionários entram sem senha. Empresa, pessoas e tarefas são fictícias, e
            os dados ficam só neste navegador.
          </p>
        </div>
      </main>
    </div>
  );
}

/** Formulário do gestor. A senha é conferida no servidor (/api/entrar). */
function LoginGestor({ aoEntrar }: { aoEntrar: () => void }) {
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !senha) {
      setErro("Preencha o login e a senha.");
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/entrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login, senha }),
      });
      const dados = (await resposta.json()) as { ok: boolean; mensagem?: string };
      if (dados.ok) {
        // Limpa o formulário: ao Sair, a tela volta sem login e senha preenchidos.
        setLogin("");
        setSenha("");
        setVerSenha(false);
        aoEntrar();
        return;
      }
      setErro(dados.mensagem ?? "Não foi possível entrar.");
      setSenha("");
    } catch {
      setErro("Não foi possível conectar ao servidor. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      aria-labelledby="titulo-gestor"
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
          <Briefcase className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 id="titulo-gestor" className="font-semibold">
            Acesso do gestor
          </h3>
          <p className="text-sm text-muted-foreground">Cria demandas, acompanha a equipe e audita a IA.</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="login">Login</Label>
        <Input
          id="login"
          name="username"
          autoComplete="username"
          value={login}
          onChange={(e) => setLogin(e.target.value)}
          aria-invalid={erro ? true : undefined}
          maxLength={50}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="senha">Senha</Label>
        <div className="relative">
          <Input
            id="senha"
            name="password"
            type={verSenha ? "text" : "password"}
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            aria-invalid={erro ? true : undefined}
            aria-describedby={erro ? "erro-login" : undefined}
            maxLength={50}
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setVerSenha((v) => !v)}
            aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={verSenha}
            className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
          >
            {verSenha ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </Button>
        </div>
      </div>

      {erro && (
        <p id="erro-login" role="alert" className="flex items-center gap-2 text-sm font-medium text-destructive">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {erro}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={enviando}>
        {enviando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
