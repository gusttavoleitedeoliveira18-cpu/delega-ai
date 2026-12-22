"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Clock, KeyRound, Mail, Plus, Sparkles, X } from "lucide-react";
import { useApp, usePerfilColaborador } from "@/lib/store";
import { buscarFuncionario } from "@/lib/equipe";
import { conferirSenha, hashSenha, validarNovaSenha } from "@/lib/senha";
import { SITUACAO_SENHA_ROTULO } from "@/lib/tipos";
import { formatarDataHora, formatarDesde } from "@/lib/datas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form";
import { CabecalhoPagina } from "@/components/app-shell";
import { GuardaPerfil } from "@/components/guarda-perfil";
import { Avatar } from "@/components/indicadores";

const LIMITE_SOBRE = 400;
/** Máximo de habilidades extras por pessoa (aprovadas + aguardando). */
const LIMITE_EXTRAS = 8;

export function MeuPerfil() {
  return (
    <GuardaPerfil perfil="funcionario">
      <Conteudo />
    </GuardaPerfil>
  );
}

function Conteudo() {
  const id = useApp((s) => s.perfil);
  const comoGestor = useApp((s) => s.comoGestor);
  const f = buscarFuncionario(id)!;
  const perfil = usePerfilColaborador(id);
  const atualizar = useApp((s) => s.atualizarPerfilColaborador);
  const [sobre, setSobre] = useState(perfil.sobre);
  const [telefone, setTelefone] = useState(perfil.telefone);
  const alterado = sobre.trim() !== perfil.sobre || telefone.trim() !== perfil.telefone;

  return (
    <>
      <CabecalhoPagina titulo="Meu perfil" descricao="O que você escreve aqui aparece para o gestor e para a equipe na página Equipe." />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Card className="space-y-5 p-5">
            <div className="flex items-center gap-4">
              <Avatar funcionario={f} tamanho="lg" />
              <div className="min-w-0">
                <h2 className="text-lg font-semibold">{f.nome}</h2>
                <p className="text-sm text-muted-foreground">{f.funcao}</p>
              </div>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <Dado rotulo="Login" valor={f.login} />
              <Dado rotulo="E-mail" valor={f.email} icone={Mail} />
              <Dado rotulo="Na empresa desde" valor={formatarDesde(f.desde)} icone={Clock} />
              <Dado rotulo="Perfil de acesso" valor="Colaborador" />
            </dl>
            <p className="text-xs text-muted-foreground">Nome, função, login e e-mail são definidos pelo gestor.</p>
          </Card>

          <Card className="p-5">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                atualizar(id, { sobre: sobre.trim(), telefone: telefone.trim() });
                toast.success("Perfil atualizado.");
              }}
            >
              <h2 className="font-semibold">Sobre você</h2>
              <div className="grid gap-1.5">
                <Label htmlFor="sobre">Sobre mim</Label>
                <Textarea
                  id="sobre"
                  value={sobre}
                  maxLength={LIMITE_SOBRE}
                  placeholder="Ex.: atendo a região centro, tenho experiência com clientes do varejo, prefiro ser avisado por telefone."
                  onChange={(e) => setSobre(e.target.value)}
                  className="min-h-28"
                />
                <span className="text-right text-[11px] text-muted-foreground tabular-nums">
                  {sobre.length}/{LIMITE_SOBRE}
                </span>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="telefone">Telefone ou ramal</Label>
                <Input id="telefone" value={telefone} maxLength={30} placeholder="Ex.: (71) 90000-0000 ou ramal 214" onChange={(e) => setTelefone(e.target.value)} className="sm:w-72" />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={!alterado}>
                  Salvar perfil
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-5">
          <Habilidades id={id} />
          {comoGestor ? (
            <Card className="space-y-2 p-5 text-sm">
              <h2 className="flex items-center gap-2 font-semibold">
                <KeyRound className="size-4" aria-hidden="true" /> Senha
              </h2>
              <p className="text-muted-foreground">
                Como gestor, você não troca a senha do colaborador por aqui. Use “Redefinir senha” em Acessos e logins.
              </p>
            </Card>
          ) : (
            <TrocarSenha id={id} />
          )}
        </div>
      </div>
    </>
  );
}

function Dado({ rotulo, valor, icone: Icone }: { rotulo: string; valor: string; icone?: typeof Mail }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="flex items-center gap-1.5 font-medium break-all">
        {Icone && <Icone className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
        {valor}
      </dd>
    </div>
  );
}

function Habilidades({ id }: { id: string }) {
  const f = buscarFuncionario(id)!;
  const perfil = usePerfilColaborador(id);
  const todas = useApp((s) => s.sugestoesHabilidade);
  const sugestoes = useMemo(() => todas.filter((h) => h.funcionarioId === id), [todas, id]);
  const sugerir = useApp((s) => s.sugerirHabilidade);
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState("");
  const pendentes = sugestoes.filter((h) => h.status === "pendente");
  const recusadas = sugestoes.filter((h) => h.status === "recusado");
  const usadas = perfil.habilidadesAprovadas.length + pendentes.length;

  return (
    <Card className="space-y-4 p-5">
      <div>
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-primary" aria-hidden="true" /> Habilidades
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          A IA usa suas habilidades para decidir quem está apto para cada tarefa. Por isso, uma habilidade nova só passa a valer
          depois que o gestor aprova.
        </p>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {f.habilidades.map((h) => (
          <li key={h}>
            <Badge variant="secondary">{h}</Badge>
          </li>
        ))}
        {perfil.habilidadesAprovadas.map((h) => (
          <li key={h}>
            <Badge variant="sucesso" title="Sugerida por você e aprovada pelo gestor">
              {h}
            </Badge>
          </li>
        ))}
      </ul>
      {pendentes.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground">Aguardando o gestor</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {pendentes.map((h) => (
              <li key={h.id}>
                <Badge variant="alerta">{h.habilidade}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {recusadas.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground">Recusadas</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {recusadas.map((h) => (
              <li key={h.id}>
                <Badge variant="outline" className="text-muted-foreground line-through">
                  {h.habilidade}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {usadas < LIMITE_EXTRAS ? (
        <form
          noValidate
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const h = nova.trim().replace(/\s+/g, " ");
            if (h.length < 2) return setErro("Escreva a habilidade (mínimo 2 caracteres).");
            const existentes = [...f.habilidades, ...perfil.habilidadesAprovadas, ...pendentes.map((p) => p.habilidade)];
            if (existentes.some((x) => x.toLowerCase() === h.toLowerCase())) return setErro("Essa habilidade já está no seu perfil ou aguardando.");
            sugerir(id, h);
            setNova("");
            setErro("");
            toast.success("Sugestão enviada ao gestor.");
          }}
        >
          <Label htmlFor="nova-habilidade">Sugerir nova habilidade</Label>
          <div className="flex gap-2">
            <Input id="nova-habilidade" value={nova} maxLength={40} placeholder="Ex.: Excel avançado" onChange={(e) => setNova(e.target.value)} aria-invalid={erro ? true : undefined} />
            <Button type="submit" variant="outline">
              <Plus aria-hidden="true" /> Sugerir
            </Button>
          </div>
          {erro && (
            <p role="alert" className="text-xs text-destructive">
              {erro}
            </p>
          )}
        </form>
      ) : (
        <p className="text-xs text-muted-foreground">Limite de {LIMITE_EXTRAS} habilidades extras atingido.</p>
      )}
    </Card>
  );
}

function TrocarSenha({ id }: { id: string }) {
  const f = buscarFuncionario(id)!;
  const cred = useApp((s) => s.credenciais[id]);
  const definirCredencial = useApp((s) => s.definirCredencial);
  const registrarAcesso = useApp((s) => s.registrarAcesso);
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState("");

  return (
    <Card className="p-5">
      <form
        noValidate
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!(await conferirSenha(f.login, atual, cred))) return setErro("A senha atual está incorreta.");
          const problema = validarNovaSenha(nova, confirmacao);
          if (problema) return setErro(problema);
          definirCredencial(id, { hash: await hashSenha(f.login, nova), situacao: "definida", alteradaEm: new Date().toISOString() });
          registrarAcesso(id, "senha_alterada");
          setAtual("");
          setNova("");
          setConfirmacao("");
          setErro("");
          toast.success("Senha alterada.");
        }}
      >
        <h2 className="flex items-center gap-2 font-semibold">
          <KeyRound className="size-4" aria-hidden="true" /> Trocar senha
        </h2>
        <p className="text-xs text-muted-foreground">
          {SITUACAO_SENHA_ROTULO[cred?.situacao ?? "padrao"]}
          {cred?.alteradaEm && ` · alterada em ${formatarDataHora(cred.alteradaEm)}`}. Ninguém vê a sua senha, nem o gestor.
        </p>
        <div className="grid gap-1.5">
          <Label htmlFor="senha-atual">Senha atual</Label>
          <Input id="senha-atual" type="password" autoComplete="current-password" value={atual} maxLength={50} onChange={(e) => setAtual(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="senha-nova">Nova senha (mínimo 6 caracteres)</Label>
          <Input id="senha-nova" type="password" autoComplete="new-password" value={nova} maxLength={50} onChange={(e) => setNova(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="senha-confirmacao">Confirme a nova senha</Label>
          <Input id="senha-confirmacao" type="password" autoComplete="new-password" value={confirmacao} maxLength={50} onChange={(e) => setConfirmacao(e.target.value)} />
        </div>
        {erro && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
            <X className="size-3.5" aria-hidden="true" /> {erro}
          </p>
        )}
        <div className="flex justify-end">
          <Button type="submit" variant="outline" disabled={!atual || !nova || !confirmacao}>
            Alterar senha
          </Button>
        </div>
      </form>
    </Card>
  );
}

