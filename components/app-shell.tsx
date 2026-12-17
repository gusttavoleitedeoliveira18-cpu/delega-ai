"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Briefcase,
  ChevronDown,
  History,
  LogOut,
  KanbanSquare,
  ListChecks,
  Menu,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { buscarFuncionario } from "@/lib/equipe";
import { EMPRESA } from "@/lib/empresa";
import { inicioDoPerfil, useApp, useHidratado } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar } from "@/components/indicadores";
import { CarregandoPagina } from "@/components/guarda-perfil";

const NAV = [
  { href: "/nova-demanda", rotulo: "Nova demanda", icone: Sparkles, perfis: ["gestor"] },
  { href: "/minhas-tarefas", rotulo: "Minhas tarefas", icone: ListChecks, perfis: ["funcionario"] },
  { href: "/quadro", rotulo: "Quadro de tarefas", icone: KanbanSquare, perfis: ["gestor", "funcionario"] },
  { href: "/equipe", rotulo: "Equipe", icone: Users, perfis: ["gestor", "funcionario"] },
  { href: "/historico", rotulo: "Histórico da IA", icone: History, perfis: ["gestor"] },
] as const;

function Logo() {
  const perfil = useApp((s) => s.perfil);
  return (
    <Link href={inicioDoPerfil(perfil)} className="flex items-center gap-2.5 rounded-lg px-2 py-1">
      <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
        <Sparkles className="size-4" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-lg font-bold tracking-tight">
          Delega<span className="text-primary">.AI</span>
        </span>
        <span className="text-[11px] font-medium text-muted-foreground">{EMPRESA.nome}</span>
      </span>
    </Link>
  );
}

function Navegacao({ aoNavegar }: { aoNavegar?: () => void }) {
  const pathname = usePathname();
  const perfil = useApp((s) => s.perfil);
  const tipo = perfil === "gestor" ? "gestor" : "funcionario";
  const itens = NAV.filter((i) => (i.perfis as readonly string[]).includes(tipo));
  return (
    <nav aria-label="Principal">
      <ul className="flex flex-col gap-1">
        {itens.map(({ href, rotulo, icone: Icone }) => {
          const ativo = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={aoNavegar}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  ativo
                    ? "bg-primary/10 text-accent-foreground dark:bg-primary/15"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icone className={cn("size-[18px]", ativo && "text-primary")} aria-hidden="true" />
                {rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function RedefinirDemo() {
  const redefinir = useApp((s) => s.redefinirDemonstracao);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground">
          <RotateCcw aria-hidden="true" /> Redefinir demonstração
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir a demonstração?</DialogTitle>
          <DialogDescription>
            Apaga as tarefas e o histórico da IA salvos neste navegador e restaura as tarefas de exemplo.
            Exporte o histórico antes, se precisar dele como evidência.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button
              variant="destructive"
              onClick={() => {
                redefinir();
                toast.success("Demonstração redefinida.");
              }}
            >
              Redefinir
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rodape() {
  const gestor = useApp((s) => s.perfil === "gestor");
  return (
    <div className="mt-auto space-y-3 border-t pt-4">
      {gestor && <RedefinirDemo />}
      <p className="px-2 text-[11px] leading-relaxed text-muted-foreground">
        Protótipo acadêmico. Empresa, pessoas e tarefas são fictícias. Os dados ficam só neste navegador.
      </p>
    </div>
  );
}

function AvatarGestor({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white",
        className,
      )}
    >
      <Briefcase className="size-4" />
    </span>
  );
}

function MenuUsuario() {
  const router = useRouter();
  const perfil = useApp((s) => s.perfil);
  const sair = useApp((s) => s.sair);
  const funcionario = buscarFuncionario(perfil);
  const nome = funcionario ? funcionario.nome : "Gestor";
  const papel = funcionario ? funcionario.funcao : EMPRESA.nome;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-accent data-[state=open]:bg-accent sm:rounded-xl sm:pr-3"
        >
          {funcionario ? <Avatar funcionario={funcionario} tamanho="sm" className="size-8" /> : <AvatarGestor />}
          {/* O texto é o nome acessível do botão; no celular fica só para leitores de tela. */}
          <span className="sr-only text-left leading-tight sm:not-sr-only sm:block">
            <span className="block text-sm font-medium">{nome}</span>{" "}
            <span className="block max-w-44 truncate text-xs text-muted-foreground">{papel}</span>
          </span>
          <ChevronDown className="hidden size-4 text-muted-foreground sm:block" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="py-2">
          <span className="block text-sm font-medium text-foreground">{nome}</span>
          <span className="block text-xs font-normal">{papel}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            sair();
            router.push("/entrar");
          }}
        >
          <LogOut aria-hidden="true" /> Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Sem perfil escolhido, volta para a tela de entrada. */
function useExigirSessao() {
  const router = useRouter();
  const hidratado = useHidratado((s) => s.ok);
  const sessao = useApp((s) => s.sessao);
  useEffect(() => {
    if (hidratado && !sessao) router.replace("/entrar");
  }, [hidratado, sessao, router]);
  return hidratado && sessao;
}

export function AlternarTema() {
  const { resolvedTheme, setTheme } = useTheme();
  // O servidor não conhece o tema: até montar no navegador, usa o mesmo texto
  // dos dois lados para evitar diferença na hidratação.
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const escuro = montado && resolvedTheme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(escuro ? "light" : "dark")}
      aria-label={escuro ? "Ativar modo claro" : "Ativar modo escuro"}
    >
      <Sun className="hidden dark:block" aria-hidden="true" />
      <Moon className="dark:hidden" aria-hidden="true" />
    </Button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuAberto, setMenuAberto] = useState(false);
  const pronto = useExigirSessao();
  return (
    <div className="flex min-h-dvh">
      <a
        href="#conteudo"
        className="sr-only z-[60] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r bg-sidebar p-4 lg:flex">
        <Logo />
        <Navegacao />
        <Rodape />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
          <Dialog open={menuAberto} onOpenChange={setMenuAberto}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
                <Menu aria-hidden="true" />
              </Button>
            </DialogTrigger>
            <DialogContent lateral aria-describedby={undefined} className="gap-6">
              <DialogTitle className="sr-only">Menu</DialogTitle>
              <Logo />
              <Navegacao aoNavegar={() => setMenuAberto(false)} />
              <Rodape />
            </DialogContent>
          </Dialog>
          <div className="lg:hidden">
            <span className="text-base font-bold tracking-tight">
              Delega<span className="text-primary">.AI</span>
            </span>
          </div>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <AlternarTema />
            {pronto && <MenuUsuario />}
          </div>
        </header>
        <main id="conteudo" tabIndex={-1} className="flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-10 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{pronto ? children : <CarregandoPagina />}</div>
        </main>
      </div>
    </div>
  );
}

export function CabecalhoPagina({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{titulo}</h1>
        {descricao && <p className="text-muted-foreground">{descricao}</p>}
      </div>
      {children}
    </div>
  );
}
