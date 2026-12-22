"use client";

import { SENHA_INICIAL_COLABORADOR } from "./equipe";
import type { Credencial } from "./tipos";

/*
 * Senhas dos colaboradores (demonstração sem banco de dados).
 * A senha nunca é guardada nem mostrada: só o hash SHA-256 com sal (login), no localStorage.
 * Nem o gestor consegue ver a senha; ele só pode gerar uma senha temporária.
 */

export async function hashSenha(login: string, senha: string) {
  const dados = new TextEncoder().encode(`delega-ai:${login.toLowerCase()}:${senha}`);
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", dados));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Confere a senha. Sem credencial salva, vale a senha inicial da demonstração. */
export async function conferirSenha(login: string, senha: string, cred: Credencial | undefined) {
  if (!cred) return senha === SENHA_INICIAL_COLABORADOR;
  return (await hashSenha(login, senha)) === cred.hash;
}

/** Regra da senha escolhida pelo colaborador. Retorna a mensagem de erro ou "". */
export function validarNovaSenha(senha: string, confirmacao: string) {
  if (senha.length < 6) return "A nova senha precisa ter pelo menos 6 caracteres.";
  if (senha === SENHA_INICIAL_COLABORADOR) return "Escolha uma senha diferente da senha inicial.";
  if (senha !== confirmacao) return "A confirmação não é igual à nova senha.";
  return "";
}

/** Senha temporária de 8 caracteres, sem letras ambíguas (0/O, 1/l). */
export function gerarSenhaTemporaria() {
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const aleatorio = crypto.getRandomValues(new Uint32Array(8));
  return Array.from(aleatorio, (n) => alfabeto[n % alfabeto.length]).join("");
}
