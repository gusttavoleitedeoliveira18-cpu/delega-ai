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
GEMINI_MODEL=nome-do-modelo-do-ai-studio
```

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
   - `GEMINI_MODEL` = o mesmo modelo usado localmente
4. Clique em **Deploy**. Ao terminar, a Vercel mostra a URL pública (ex.: `https://delega-ai-xxxx.vercel.app`).
5. Se mudar alguma variável depois, faça **Redeploy** (Deployments → ⋯ → Redeploy) para ela valer.

## 4. Conferências pós-deploy

| Verificação | Como | Resultado |
|---|---|---|
| App abre na URL pública | Abrir a URL | pendente |
| IA responde | Nova demanda → "Orçamento urgente" → Analisar | pendente |
| Chave não exposta | No navegador: F12 → Sources/Network → buscar `GEMINI` e `AIza` → nada encontrado | pendente |
| Fallback funciona | Na Vercel, apagar temporariamente `GEMINI_API_KEY` e fazer Redeploy → a tela mostra "Não foi possível analisar" e oferece "Criar manualmente". Depois, restaurar a chave e fazer Redeploy | pendente (opcional) |
| Logs | Vercel → Project → Logs: erros da rota `/api/analisar` aparecem com o status do Gemini | pendente |
