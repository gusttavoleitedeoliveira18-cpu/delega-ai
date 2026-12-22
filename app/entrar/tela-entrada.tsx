"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, KeyRound, Loader2, LogIn, Sparkles } from "lucide-react";
import { EQUIPE, SENHA_INICIAL_COLABORADOR, buscarPorLogin } from "@/lib/equipe";
import { conferirSenha, hashSenha, validarNovaSenha } from "@/lib/senha";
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
  const [loginEscolhido, setLoginEscolhido] = useState<{ login: string; vez: number } | null>(null);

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
            <p className="text-muted-foreground">Entre com seu login e senha. Vale para o admin, o gestor e os colaboradores.</p>
          </div>

          {/* key: ao clicar num nome, o formulário recomeça com o login preenchido */}
          <FormularioEntrada key={loginEscolhido?.vez ?? 0} loginInicial={loginEscolhido?.login ?? ""} />

          <div className="my-7 flex items-center gap-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border" />
            Colaboradores
            <span className="h-px flex-1 bg-border" />
          </div>

          <p className="mb-3 text-sm text-muted-foreground">Clique no seu nome para preencher o login e digite a senha.</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {EQUIPE.map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => setLoginEscolhido({ login: f.login, vez: Date.now() })}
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
            <span>
              Ambiente de demonstração. Senha inicial de todos os colaboradores: <strong>{SENHA_INICIAL_COLABORADOR}</strong>{" "}
              (cada um pode trocá-la em Meu perfil). Empresa, pessoas e tarefas são fictícias, e os dados ficam só neste
              navegador.
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}

/** Limite local de tentativas erradas dos colaboradores nesta aba. */
const MAX_ERROS = 5;
const BLOQUEIO_MS = 30_000;

/**
 * Formulário único de entrada.
 * - Login de colaborador: senha conferida neste navegador (hash SHA-256; ver lib/senha.ts).
 * - Qualquer outro login: enviado ao servidor (/api/entrar), que confere o gestor.
 * - Senha temporária (gerada pelo gestor): o colaborador define uma nova antes de entrar.
 */
function FormularioEntrada({ loginInicial }: { loginInicial: string }) {
  const router = useRouter();
  const entrar = useApp((s) => s.entrar);
  const credenciais = useApp((s) => s.credenciais);
  const registrarAcesso = useApp((s) => s.registrarAcesso);
  const definirCredencial = useApp((s) => s.definirCredencial);

  const [login, setLogin] = useState(loginInicial);
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [trocarSenhaDe, setTrocarSenhaDe] = useState<Perfil | null>(null);
  const erros = useRef({ n: 0, ate: 0 });
  const campoSenha = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loginInicial) campoSenha.current?.focus();
  }, [loginInicial]);

  function acessar(p: Perfil) {
    setLogin("");
    setSenha("");
    setVerSenha(false);
    entrar(p);
    router.push(inicioDoPerfil(p));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!login.trim() || !senha) {
      setErro("Preencha o login e a senha.");
      return;
    }
    const colaborador = buscarPorLogin(login);
    if (colaborador) {
      if (Date.now() < erros.current.ate) {
        setErro("Muitas tentativas. Aguarde 30 segundos e tente de novo.");
        return;
      }
      setEnviando(true);
      const ok = await conferirSenha(colaborador.login, senha, credenciais[colaborador.id]);
      setEnviando(false);
      if (!ok) {
        registrarAcesso(colaborador.id, "falha_login");
        erros.current.n += 1;
        if (erros.current.n >= MAX_ERROS) erros.current = { n: 0, ate: Date.now() + BLOQUEIO_MS };
        setErro("Login ou senha incorretos.");
        setSenha("");
        return;
      }
      erros.current = { n: 0, ate: 0 };
      setErro(null);
      if (credenciais[colaborador.id]?.situacao === "temporaria") {
        setSenha("");
        setTrocarSenhaDe(colaborador.id);
        return;
      }
      acessar(colaborador.id);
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
      const dados = (await resposta.json()) as { ok: boolean; perfil?: "gestor" | "admin"; mensagem?: string };
      if (dados.ok && dados.perfil) {
        acessar(dados.perfil);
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

  if (trocarSenhaDe) {
    const colaborador = EQUIPE.find((f) => f.id === trocarSenhaDe)!;
    return (
      <FormularioNovaSenha
        nome={colaborador.nome}
        aoCancelar={() => setTrocarSenhaDe(null)}
        aoSalvar={async (nova) => {
          definirCredencial(colaborador.id, {
            hash: await hashSenha(colaborador.login, nova),
            situacao: "definida",
            alteradaEm: new Date().toISOString(),
          });
          registrarAcesso(colaborador.id, "senha_alterada");
          setTrocarSenhaDe(null);
          acessar(colaborador.id);
        }}
      />
    );
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      aria-labelledby="titulo-acesso"
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
          <LogIn className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 id="titulo-acesso" className="font-semibold">
            Acesso
          </h3>
          <p className="text-sm text-muted-foreground">Admin: administra os acessos. Gestor: cria demandas e acompanha a equipe. Colaborador: executa as tarefas.</p>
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
          maxLength={60}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="senha">Senha</Label>
        <div className="relative">
          <Input
            ref={campoSenha}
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

/** Troca obrigatória da senha temporária, antes de entrar. */
function FormularioNovaSenha({
  nome,
  aoCancelar,
  aoSalvar,
}: {
  nome: string;
  aoCancelar: () => void;
  aoSalvar: (nova: string) => Promise<void>;
}) {
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  return (
    <form
      noValidate
      aria-labelledby="titulo-nova-senha"
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-[var(--shadow-soft)]"
      onSubmit={async (e) => {
        e.preventDefault();
        const problema = validarNovaSenha(nova, confirmacao);
        if (problema) {
          setErro(problema);
          return;
        }
        setSalvando(true);
        await aoSalvar(nova);
      }}
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h3 id="titulo-nova-senha" className="font-semibold">
            Defina sua nova senha
          </h3>
          <p className="text-sm text-muted-foreground">
            {nome}, você entrou com uma senha temporária criada pelo gestor. Escolha uma senha só sua para continuar.
          </p>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="nova-senha">Nova senha (mínimo 6 caracteres)</Label>
        <Input id="nova-senha" type="password" autoComplete="new-password" value={nova} maxLength={50} onChange={(e) => setNova(e.target.value)} aria-invalid={erro ? true : undefined} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmar-senha">Confirme a nova senha</Label>
        <Input
          id="confirmar-senha"
          type="password"
          autoComplete="new-password"
          value={confirmacao}
          maxLength={50}
          onChange={(e) => setConfirmacao(e.target.value)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? "erro-nova-senha" : undefined}
        />
      </div>
      {erro && (
        <p id="erro-nova-senha" role="alert" className="flex items-center gap-2 text-sm font-medium text-destructive">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {erro}
        </p>
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={aoCancelar}>
          Voltar
        </Button>
        <Button type="submit" disabled={salvando}>
          {salvando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <KeyRound aria-hidden="true" />}
          Salvar e entrar
        </Button>
      </div>
    </form>
  );
}
