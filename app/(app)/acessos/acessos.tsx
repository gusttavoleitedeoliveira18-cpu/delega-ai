"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, KeyRound, ShieldCheck } from "lucide-react";
import { abrirEntrarComoEmNovaAba, useApp } from "@/lib/store";
import { EQUIPE, buscarFuncionario } from "@/lib/equipe";
import { gerarSenhaTemporaria, hashSenha } from "@/lib/senha";
import { SITUACAO_SENHA_ROTULO, TIPO_ACESSO_ROTULO, type Funcionario, type Perfil } from "@/lib/tipos";
import { formatarDataHora } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Label, NativeSelect } from "@/components/ui/form";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { Avatar } from "@/components/indicadores";

export function Acessos() {
  return (
    <GuardaPerfil perfil="admin">
      <Conteudo />
    </GuardaPerfil>
  );
}

function nomeDe(p: Perfil) {
  if (p === "admin") return "Admin";
  return p === "gestor" ? "Gestor" : (buscarFuncionario(p)?.nome ?? p);
}

function Conteudo() {
  const acessos = useApp((s) => s.acessos);
  const credenciais = useApp((s) => s.credenciais);
  function abrirNovaAba(perfil: Perfil, nome: string) {
    if (abrirEntrarComoEmNovaAba(perfil)) {
      toast.success(`Conta de ${nome} aberta numa nova aba.`, { description: "Esta aba continua na conta admin." });
    } else {
      toast.error("O navegador bloqueou a nova aba.", { description: "Permita pop-ups para este site e tente de novo." });
    }
  }
  const [redefinindo, setRedefinindo] = useState<Funcionario | null>(null);
  const [filtro, setFiltro] = useState<string>("todos");

  const ultimoLogin = useMemo(() => {
    const mapa: Record<string, string> = {};
    for (const a of acessos) if (a.tipo === "login" && !mapa[a.perfil]) mapa[a.perfil] = a.em;
    return mapa;
  }, [acessos]);
  const registros = acessos.filter((a) => filtro === "todos" || a.perfil === filtro).slice(0, 60);

  return (
    <>
      <CabecalhoPagina
        titulo="Acessos e logins"
        descricao="Todos os logins do sistema num lugar só. Como admin, você vê cada conta e pode entrar como o gestor ou qualquer colaborador, mas nunca vê senhas."
      />

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">Contas de acesso</caption>
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Pessoa e login</th>
                <th scope="col" className="px-4 py-3 font-medium">Perfil</th>
                <th scope="col" className="px-4 py-3 font-medium">Senha</th>
                <th scope="col" className="px-4 py-3 font-medium">Último acesso</th>
                <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Ações</span></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(["admin", "gestor"] as const).map((conta) => (
                <tr key={conta}>
                  <td className="px-4 py-3">
                    <span className="block font-medium">{conta === "admin" ? "Admin" : "Gestor"}</span>
                    <span className="block font-mono text-xs">{conta === "admin" ? "admin" : "Gestor123"} (padrão)</span>
                    <span className="block text-xs text-muted-foreground">
                      {conta === "admin" ? "Administra os acessos" : "Distribui as tarefas"}
                    </span>
                  </td>
                  <td className="px-4 py-3"><Badge>{conta === "admin" ? "Admin" : "Gestor"}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">Conferida no servidor</td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">{ultimoLogin[conta] ? formatarDataHora(ultimoLogin[conta]) : "—"}</td>
                  <td className="px-4 py-3">
                    {conta === "gestor" && (
                      <span className="flex flex-col items-stretch gap-1.5 xl:flex-row xl:justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            abrirNovaAba("gestor", "Gestor");
                          }}
                        >
                          <Eye aria-hidden="true" /> Entrar como<span className="sr-only"> (abre nova aba)</span><span className="sr-only"> Gestor</span>
                        </Button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {EQUIPE.map((f) => {
                const cred = credenciais[f.id];
                return (
                  <tr key={f.id}>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-2.5">
                        <Avatar funcionario={f} tamanho="sm" />
                        <span className="min-w-0">
                          <span className="block font-medium whitespace-nowrap">{f.nome}</span>
                          <span className="block font-mono text-xs">{f.login}</span>
                          <span className="block text-xs text-muted-foreground">{f.funcao}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3"><Badge variant="secondary">Colaborador</Badge></td>
                    <td className="px-4 py-3 text-xs">
                      <Badge className="whitespace-normal" variant={cred?.situacao === "temporaria" ? "alerta" : cred?.situacao === "definida" ? "sucesso" : "outline"}>
                        {SITUACAO_SENHA_ROTULO[cred?.situacao ?? "padrao"]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">{ultimoLogin[f.id] ? formatarDataHora(ultimoLogin[f.id]) : "Nunca entrou"}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-col items-stretch gap-1.5 xl:flex-row xl:justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            abrirNovaAba(f.id, f.nome);
                          }}
                        >
                          <Eye aria-hidden="true" /> Entrar como<span className="sr-only"> (abre nova aba)</span><span className="sr-only"> {f.nome}</span>
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setRedefinindo(f)}>
                          <KeyRound aria-hidden="true" /> Redefinir senha<span className="sr-only"> de {f.nome}</span>
                        </Button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden="true" />
        As senhas são guardadas só como código embaralhado (hash), por isso ninguém consegue vê-las. “Entrar como” abre a conta numa
        nova aba do navegador, exatamente como a pessoa vê (esta aba continua no admin), e tudo o que for feito fica registrado
        como “Admin (como …)”. As senhas do admin e do
        gestor ficam no servidor e não podem ser redefinidas por aqui.
      </p>

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Registro de acessos</h2>
          <div className="grid gap-1.5">
            <Label htmlFor="filtro-acessos" className="text-xs text-muted-foreground">Pessoa</Label>
            <NativeSelect id="filtro-acessos" value={filtro} onChange={(e) => setFiltro(e.target.value)} className="h-9 w-56">
              <option value="todos">Todas</option>
              <option value="admin">Admin</option>
              <option value="gestor">Gestor</option>
              {EQUIPE.map((f) => (
                <option key={f.id} value={f.id}>{f.nome}</option>
              ))}
            </NativeSelect>
          </div>
        </div>
        {registros.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Nenhum acesso registrado.</p>
        ) : (
          <Card className="divide-y p-0">
            {registros.map((a) => (
              <p key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                <span className="w-36 shrink-0 text-xs text-muted-foreground tabular-nums">{formatarDataHora(a.em)}</span>
                <Badge variant={a.tipo === "falha_login" ? "perigo" : a.tipo === "entrar_como" ? "alerta" : "secondary"}>
                  {TIPO_ACESSO_ROTULO[a.tipo]}
                </Badge>
                <span className="font-medium">{nomeDe(a.perfil)}</span>
              </p>
            ))}
          </Card>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Mostra os 60 registros mais recentes deste navegador.</p>
      </section>

      <DialogoRedefinir funcionario={redefinindo} aoFechar={() => setRedefinindo(null)} />
    </>
  );
}

/** Gera uma senha temporária, mostrada uma única vez. No próximo login o colaborador escolhe outra. */
function DialogoRedefinir({ funcionario, aoFechar }: { funcionario: Funcionario | null; aoFechar: () => void }) {
  const definirCredencial = useApp((s) => s.definirCredencial);
  const registrarAcesso = useApp((s) => s.registrarAcesso);
  const [senha, setSenha] = useState<string | null>(null);

  function fechar() {
    setSenha(null);
    aoFechar();
  }

  return (
    <Dialog open={!!funcionario} onOpenChange={(v) => !v && fechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Redefinir senha de {funcionario?.nome}</DialogTitle>
          <DialogDescription>
            {senha
              ? "Passe esta senha temporária ao colaborador. Ela aparece só agora. No próximo login ele terá que escolher uma senha nova."
              : "A senha atual deixa de funcionar e o sistema gera uma senha temporária. Use isto quando o colaborador esquecer a senha."}
          </DialogDescription>
        </DialogHeader>
        {senha ? (
          <div className="flex items-center gap-2 rounded-xl border bg-muted/60 p-3">
            <code className="flex-1 font-mono text-lg tracking-wider">{senha}</code>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(senha).then(
                  () => toast.success("Senha copiada."),
                  () => toast.error("Não foi possível copiar. Anote a senha."),
                );
              }}
            >
              <Copy aria-hidden="true" /> Copiar
            </Button>
          </div>
        ) : null}
        <DialogFooter>
          {senha ? (
            <Button onClick={fechar}>Concluir</Button>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!funcionario) return;
                  const temporaria = gerarSenhaTemporaria();
                  definirCredencial(funcionario.id, {
                    hash: await hashSenha(funcionario.login, temporaria),
                    situacao: "temporaria",
                    alteradaEm: new Date().toISOString(),
                  });
                  registrarAcesso(funcionario.id, "senha_redefinida");
                  setSenha(temporaria);
                }}
              >
                Gerar senha temporária
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
