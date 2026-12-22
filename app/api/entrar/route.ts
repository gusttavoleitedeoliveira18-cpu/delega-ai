import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

/*
 * Login do gestor e do admin (demonstração, sem banco de dados). As senhas são conferidas
 * aqui no servidor, para não irem no código que o navegador baixa. Podem ser trocadas pelas
 * variáveis GESTOR_LOGIN / GESTOR_SENHA e ADMIN_LOGIN / ADMIN_SENHA (ex.: na Vercel).
 * - gestor: distribui as tarefas.
 * - admin: administra os acessos (vê todas as contas, entra como qualquer uma, redefine senhas).
 */
const CONTAS = [
  { perfil: "gestor" as const, login: () => process.env.GESTOR_LOGIN?.trim() || "Gestor123", senha: () => process.env.GESTOR_SENHA || "1234" },
  { perfil: "admin" as const, login: () => process.env.ADMIN_LOGIN?.trim() || "admin", senha: () => process.env.ADMIN_SENHA || "1234" },
];

/* Limite de tentativas por IP (memória da instância; best effort em ambiente serverless). */
const JANELA_MS = 60_000;
const MAX_TENTATIVAS = 5;
const tentativas = new Map<string, number[]>();

function excedeuLimite(ip: string) {
  const agora = Date.now();
  const recentes = (tentativas.get(ip) ?? []).filter((t) => agora - t < JANELA_MS);
  recentes.push(agora);
  tentativas.set(ip, recentes);
  return recentes.length > MAX_TENTATIVAS;
}

const credenciaisSchema = z.object({
  login: z.string().trim().min(1).max(50),
  senha: z.string().min(1).max(50),
});

function iguais(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function responder(corpo: { ok: boolean; perfil?: "gestor" | "admin"; mensagem?: string }, status = 200) {
  return NextResponse.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (excedeuLimite(ip)) {
    return responder({ ok: false, mensagem: "Muitas tentativas. Aguarde um minuto e tente de novo." }, 429);
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return responder({ ok: false, mensagem: "Requisição inválida." }, 400);
  }
  const dados = credenciaisSchema.safeParse(json);
  if (!dados.success) {
    return responder({ ok: false, mensagem: "Preencha o login e a senha." }, 400);
  }

  // Compara login e senha de todas as contas, sempre, para o tempo de resposta não revelar o que errou.
  let encontrada: (typeof CONTAS)[number]["perfil"] | null = null;
  for (const conta of CONTAS) {
    const loginOk = iguais(dados.data.login.toLowerCase(), conta.login().toLowerCase());
    const senhaOk = iguais(dados.data.senha, conta.senha());
    if (loginOk && senhaOk && !encontrada) encontrada = conta.perfil;
  }
  if (!encontrada) {
    return responder({ ok: false, mensagem: "Login ou senha incorretos." }, 401);
  }
  return responder({ ok: true, perfil: encontrada });
}
