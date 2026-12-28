# Ação 3: Implantação (passos 6 e 7 do PDF)

## 1. Preparar o ambiente

1. Instale o **Node.js 20.9+** (LTS) e o **Git** no Windows. Use o **VS Code** como editor.
2. Gere uma chave gratuita do Gemini em **Google AI Studio → Get API key** (https://aistudio.google.com/apikey).
   - No AI Studio, confira qual modelo do plano gratuito está disponível (ex.: um modelo "Flash") e anote o nome exato.
3. No projeto, crie o arquivo de ambiente local:

```bash
cp .env.example .env.local
```

4. Edite `.env.local`:

```
GEMINI_API_KEY=sua_chave_aqui
```

Opcionais (sem elas, valem os padrões do código): `GEMINI_MODEL` (padrão `gemini-3.5-flash-lite`), `GEMINI_MODEL_RESERVA`, `GESTOR_LOGIN` (padrão `Gestor123`), `GESTOR_SENHA` (padrão `1234`), `ADMIN_LOGIN` (padrão `admin`) e `ADMIN_SENHA` (padrão `1234`).

5. Rode localmente e faça uma análise de teste:

```bash
npm install
```

```bash
npm run dev
```

> `.env.local` está no `.gitignore` e **nunca** deve ser enviado ao GitHub.

## 2. Publicar no GitHub

1. Crie um repositório vazio no GitHub (ex.: `delega-ai`), **sem** README, para não dar conflito.
2. Na pasta do projeto:

```bash
git remote add origin https://github.com/SEU_USUARIO/delega-ai.git
```

```bash
git push -u origin main
```

3. No GitHub, confira que **não existe** arquivo `.env.local` no repositório. Só o `.env.example`, sem chave, deve aparecer.

## 3. Publicar na Vercel

1. Entre em https://vercel.com com a conta do GitHub.
2. **Add New → Project →** importe o repositório `delega-ai`. O framework é detectado como Next.js; mantenha os comandos padrão.
3. Antes de clicar em Deploy, abra **Environment Variables** e adicione:
   - `GEMINI_API_KEY` = sua chave (marque *Production* e *Preview*)
   - `GEMINI_MODEL` = opcional (padrão `gemini-3.5-flash-lite`)
   - `GEMINI_MODEL_RESERVA` = `gemini-3.1-flash-lite,gemini-3.5-flash,gemini-flash-lite-latest` (opcional; tentados em ordem se o principal falhar)
   - `GESTOR_LOGIN` e `GESTOR_SENHA` = opcionais, para trocar o login do gestor (padrão `Gestor123` / `1234`)
   - `ADMIN_LOGIN` e `ADMIN_SENHA` = opcionais, para trocar o login do admin (padrão `admin` / `1234`)
4. Clique em **Deploy**. Ao terminar, a Vercel mostra a URL pública (ex.: `https://delega-ai-xxxx.vercel.app`).
5. Se mudar alguma variável depois, faça **Redeploy** (Deployments → ⋯ → Redeploy) para ela valer.

## 4. Conferências pós-deploy

**URL publicada:** https://delega-ai-tau.vercel.app (Vercel, plano Hobby, publicada em 16/12/2026). Conferências feitas na mesma noite, na versão publicada.

| Verificação | Como | Resultado |
|---|---|---|
| App abre na URL pública | Abrir a URL | **OK.** A tela Entrar abre (HTTP 200). O login `Gestor123` / `1234` entra; senha errada mostra "Login ou senha incorretos." |
| IA responde | Nova demanda → "Orçamento urgente" → Analisar | **OK.** 24 análises respondidas, sem nenhum erro (ver `docs/testes.md`) |
| Chave não exposta | No navegador: F12 → Sources/Network → buscar `GEMINI` e `AIza` → nada encontrado | **OK.** Busca automática no HTML de 6 páginas e nos 19 arquivos JS/CSS públicos: nenhum `AIza`, `GEMINI_API_KEY`, `x-goog-api-key`, `Gestor123` ou `GESTOR_SENHA`. A rota `/api/diagnostico` responde 404 em produção. **Atualização (28/12/2026):** a tela Acessos e logins (só do admin) mostra o login padrão `Gestor123`, por isso ele passou a aparecer no código do navegador. Logins não são segredo (estão neste README); as **senhas** continuam só no servidor, e uma nova busca no build não encontrou `AIza`, `GEMINI_API_KEY`, `GESTOR_SENHA` nem `ADMIN_SENHA` |
| Troca de modelo | Quando o modelo principal falha, o reserva responde | **OK.** No comando 4 dos testes, o app respondeu com `gemini-flash-lite-latest` |

## 5. Problemas comuns ao rodar localmente

| Mensagem | Causa provável | O que fazer |
|---|---|---|
| "A IA não está configurada no servidor (chave ausente)" | O arquivo `.env.local` não está na pasta do projeto, ou foi salvo como `.env.local.txt` | Criar com `notepad .env.local` na pasta que tem o `package.json` e reiniciar o `npm run dev` |
| "A IA demorou demais para responder" | Rede lenta ou bloqueando o Google (comum em redes de escola e de empresa) | Testar a rede (comando abaixo). Testar em outra rede ou usar a versão publicada na Vercel |
| "Não foi possível conectar ao serviço de IA" | Sem internet, ou proxy/firewall bloqueando | Mesmo procedimento da linha anterior |
| "Chave da IA inválida" | Chave digitada errada, apagada no AI Studio ou `.env.local` mal formatado | Recriar com `echo GEMINI_API_KEY=SUA_CHAVE> .env.local` e reiniciar o `npm run dev` |
| "verifique GEMINI_MODEL" | Nome de modelo inexistente | Conferir o nome no Google AI Studio e corrigir no `.env.local` |
| `ERR_CONNECTION_REFUSED` no navegador | O `npm run dev` não está rodando | Rodar `npm run dev` e manter a janela aberta |

Teste de rede (Windows, Prompt de Comando):

```
curl -s -o NUL -w "codigo %{http_code} tempo %{time_total}s" --max-time 15 https://generativelanguage.googleapis.com/v1beta/models
```

Uma resposta `codigo 403` ou `400` em poucos segundos indica que a rede alcança o Gemini. Já `codigo 000` ou uma espera de 15 s indicam que a rede está bloqueando o Gemini. Nesse caso, o servidor da Vercel (na nuvem) não sofre esse bloqueio.

**Modelo reserva (decisão de implementação):** se o modelo principal falhar por sobrecarga, cota, demora ou nome inválido, o servidor tenta, em ordem, os modelos de `GEMINI_MODEL_RESERVA`. O Histórico da IA registra qual modelo respondeu.

**Diagnóstico da IA (só com `npm run dev`):** abra http://localhost:3000/api/diagnostico. A página faz 5 chamadas pequenas ao Gemini (simples, reserva, com schema, com raciocínio baixo) e mostra, para cada uma, se funcionou, o tempo e a mensagem do Google. A chave não aparece, só os 4 primeiros caracteres. Na versão publicada, essa página responde 404.
