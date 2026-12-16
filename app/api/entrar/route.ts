import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

/*
 * Login do gestor (demonstração, sem banco de dados). A senha é conferida aqui no
 * servidor, para não ir no código que o navegador baixa. Login e senha podem ser
 * trocados pelas variáveis GESTOR_LOGIN e GESTOR_SENHA (ex.: na Vercel).
 */
const LOGIN_PADRAO = "Gestor123";
const SENHA_PADRAO = "1234";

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

function responder(corpo: { ok: boolean; mensagem?: string }, status = 200) {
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

  const login = (process.env.GESTOR_LOGIN?.trim() || LOGIN_PADRAO).toLowerCase();
  const senha = process.env.GESTOR_SENHA || SENHA_PADRAO;
  // Compara os dois campos sempre, para o tempo de resposta não revelar qual errou.
  const loginOk = iguais(dados.data.login.toLowerCase(), login);
  const senhaOk = iguais(dados.data.senha, senha);
  if (!(loginOk && senhaOk)) {
    return responder({ ok: false, mensagem: "Login ou senha incorretos." }, 401);
  }
  return responder({ ok: true });
}
