# Delega.AI

Plataforma web em que o gestor escreve um pedido em linguagem natural e a IA transforma o pedido em tarefa (título, descrição, prazo, prioridade e categoria) e sugere o funcionário mais adequado, explicando o motivo. A decisão final é sempre do gestor.

Projeto final do **Desafio 08: Projeto Integrador, Desenvolvimento de Aplicação com IA** (SENAI). Organização de exemplo: **Vértice Comercial Ltda.**, distribuidora de materiais de escritório e papelaria. Empresa, pessoas e tarefas são **fictícias**.

**Aplicação publicada:** https://delega-ai-tau.vercel.app (admin: `admin` / `1234`; gestor: `Gestor123` / `1234`; colaboradores: `matheus.vieira`, `kaick.moreira`, `alissa.reis`, `beatriz.sales`, `joao.pacheco`, `gustavo.oliveira`, senha inicial `1234`)

## Funcionalidades

| Tela | O que faz |
|---|---|
| **Nova demanda** (gestor) | Campo de comando, exemplos prontos, análise pela IA, prévia com justificativa e confiança, botões Confirmar / Trocar responsável / Editar / Descartar, criação manual |
| **Quadro de tarefas** | Kanban com 3 colunas (A fazer, Em andamento, Concluída), filtros por pessoa e prioridade, mover/editar/excluir pelo menu (teclado) |
| **Equipe** | Cards com função, habilidades e barra de carga de trabalho |
| **Minhas tarefas** (colaborador) | Lista com Iniciar → Concluir → Reabrir. **Concluir exige o formulário de conclusão** (descrição do que foi feito; a imagem de exemplo vai junto). O cartão mostra quando o colaborador pegou e quando concluiu a tarefa. Clicar no título abre o painel da tarefa |
| **Painel da tarefa** | Descrição do gestor, **detalhes do colaborador**, checklist, links, comentários, **Estou bloqueado**, **Pedir mais prazo**, **Devolver tarefa** e histórico completo |
| **Meu perfil** (colaborador) | "Sobre mim", telefone, sugestão de habilidades (aprovadas pelo gestor) e troca de senha |
| **Pendências** (gestor) | Pedidos de prazo, bloqueios, devoluções e habilidades sugeridas, com aprovar / recusar / reatribuir |
| **Acessos e logins** (admin) | Todas as contas, situação da senha, último acesso, **Entrar como** o gestor ou um colaborador (abre numa nova aba do navegador), **Redefinir senha** (senha temporária) e registro de acessos |
| **Notificações** | Sino no topo com os avisos de cada perfil |
| **Histórico da IA** (gestor) | Registro de cada análise (comando, sugerido, decisão, confiança, tempo), taxa de aceitação, tempo médio e exportação CSV |
| **Entrar** | Um formulário de login e senha para todos. Admin: **admin** / **1234** e gestor: **Gestor123** / **1234**, conferidos no servidor. Colaboradores: login próprio, senha inicial **1234** (clicar no nome preenche o login). Senha temporária obriga a troca antes de entrar. O menu do usuário, no topo, tem a opção Sair |

Regras completas de perfis, acessos e permissões: [`docs/perfis-e-permissoes.md`](docs/perfis-e-permissoes.md).

Pedido vago: a IA lista o que falta e não cria tarefa. Pedido sem prazo: a tarefa só é confirmada depois que o gestor define o prazo. IA indisponível: o gestor cria a tarefa manualmente.

## Arquitetura

```mermaid
flowchart TB
  subgraph Navegador["Navegador (Next.js / React)"]
    direction TB
    Login["Entrar<br/>(admin, gestor ou colaborador)"]
    Gestor["Gestor: Nova demanda, Quadro,<br/>Equipe, Pendências, Histórico da IA"]
    Colab["Colaborador: Minhas tarefas, painel da tarefa,<br/>formulário de conclusão, Meu perfil"]
    Admin["Admin: Acessos e logins,<br/>Entrar como (nova aba), redefinir senha"]
    Store["Estado (Zustand) no localStorage:<br/>tarefas, histórico, perfis, senhas (hash),<br/>acessos, notificações"]
    Sessao["Sessão de cada aba<br/>(sessionStorage)"]
    Login --> Gestor & Colab & Admin
    Gestor & Colab & Admin <--> Store
    Login <--> Sessao
  end
  subgraph Vercel["Servidor (Vercel Functions)"]
    direction LR
    API["POST /api/analisar<br/>valida entrada (zod) · monta prompt<br/>valida saída (zod) · aplica a regra<br/>'menor carga entre os aptos' · mede tempo"]
    Entrar["POST /api/entrar<br/>confere login e senha do admin e do gestor<br/>(variáveis de ambiente, limite por IP)"]
  end
  Gemini["Google Gemini API<br/>(saída JSON com schema)"]
  Gestor -- "comando + nº de tarefas abertas por pessoa<br/>+ habilidades aprovadas" --> API
  API -- "instrução + equipe (id, função, habilidades)" --> Gemini
  Gemini -- "JSON: tarefa, pessoas aptas com motivo, confiança" --> API
  API -- "tarefa + responsável escolhido + justificativa<br/>(ou erro tratado)" --> Gestor
  Login -- "login e senha (admin / gestor)" --> Entrar
  Entrar -- "ok + perfil" --> Login
```

**Perfis e dados (sem IA):** as senhas dos colaboradores são conferidas no navegador (hash SHA-256 com sal). Tudo o que o colaborador faz (detalhes, checklist, links, comentários, bloqueio, pedido de prazo, devolução e o formulário de conclusão com as datas) fica no estado local e aparece para o gestor no Quadro e nas Pendências. Detalhes em [`docs/perfis-e-permissoes.md`](docs/perfis-e-permissoes.md).

1. O navegador envia ao servidor o comando e a **contagem de tarefas abertas** de cada pessoa (as tarefas ficam no localStorage).
2. O servidor valida a entrada, monta o prompt com a equipe (só **id, função e habilidades**, sem nomes) e chama o Gemini pedindo resposta em JSON com schema.
3. A IA estrutura a tarefa e lista as pessoas **aptas** (por função e habilidades), com o motivo de cada uma.
4. A resposta é validada com zod (formato, prioridade, categoria, data e ids existentes, sem repetição).
5. O servidor aplica a regra **"menor carga entre os aptos"**: entre os aptos, escolhe quem tem menos tarefas abertas (no empate, o mais aderente segundo a IA) e monta a justificativa com as cargas comparadas. A IA julga a aptidão e o código aplica a carga, por isso a regra é sempre cumprida e pode ser auditada.
6. Se algo falhar, o navegador recebe um erro claro e oferece a criação manual.
7. O gestor revisa e decide. A decisão (aceitou ou trocou) fica registrada no histórico.

## Tecnologias e papel de cada uma

| Tecnologia | Papel |
|---|---|
| **Next.js 16 (App Router)** | Front-end (React) e back-end (Route Handler `/api/analisar`) no mesmo projeto |
| **TypeScript** | Tipagem de ponta a ponta (tarefa, registro da IA, resposta da rota) |
| **Google Gemini** (`@google/genai`) | Ferramenta de IA ("equivalente" às citadas no PDF). Chamado **só no servidor**, com `responseMimeType: application/json` e `responseJsonSchema` |
| **zod** | Valida a entrada da rota e a saída do modelo antes de chegar à tela |
| **Tailwind CSS 4** | Estilos, tema claro/escuro e responsividade |
| **Componentes no padrão shadcn/ui** (Radix UI + class-variance-authority) | Diálogos, menus e grupos de opção acessíveis (teclado, foco, ARIA). Os arquivos de `components/ui` foram escritos à mão no formato shadcn |
| **Motion (Framer Motion)** | Microanimações; respeita `prefers-reduced-motion` |
| **Lucide** | Ícones |
| **Inter** (`@fontsource-variable/inter`) | Tipografia, servida pelo próprio app |
| **next-themes** | Modo escuro |
| **sonner** | Toasts de confirmação |
| **Zustand** | Estado global persistido no localStorage |
| **GitHub** | Repositório e versionamento |
| **Vercel** | Hospedagem, funções serverless e variáveis de ambiente |

## Ética, segurança e governança

- Chave da API só em variável de ambiente do servidor (`GEMINI_API_KEY`), fora do repositório (`.env*` no `.gitignore`). O SDK do Gemini não vai para o navegador.
- Aviso visível de que as sugestões são geradas por IA e podem errar. A decisão final é do gestor, e nada é salvo sem confirmação.
- A IA sempre mostra a justificativa e uma confiança declarada.
- Critérios de escolha: aptidão por função e habilidades (julgada pela IA) e, entre os aptos, menor carga de trabalho (aplicada pelo código). Nomes e dados pessoais **não** são enviados ao modelo.
- Somente dados fictícios: o plano gratuito do Gemini pode usar os dados enviados para melhorar os produtos do Google.
- Histórico de todas as análises (inclusive erros e pedidos incompletos) para auditoria, exportável em CSV.
- Proteções: limite de 500 caracteres por comando, limite de 10 análises por minuto por IP, tempo limite de 27 s no total (12 s por tentativa, com até 3 modelos reserva), validação de schema e instrução contra comandos que tentem mudar as regras.

## Limitações conhecidas

- **Sem banco de dados**: tarefas, histórico, perfis, senhas dos colaboradores, acessos e notificações ficam no localStorage de cada navegador. O que um colaborador faz só aparece para o gestor no mesmo navegador.
- **Login simplificado**: as senhas do admin e do gestor são conferidas no servidor, mas há um só de cada, sem cadastro nem recuperação de senha. As senhas dos colaboradores são conferidas no navegador (hash SHA-256 com sal), o que impede que sejam vistas, mas não substitui um servidor de autenticação. A sessão fica só na aba do navegador. Não há tela para cadastrar ou desativar pessoas.
- O limite de requisições por IP fica em memória (melhor esforço em ambiente serverless).
- A confiança é **declarada pelo próprio modelo**, não é uma probabilidade calibrada.
- O plano gratuito do Gemini tem cota. Quando ela acaba, o app mostra o erro e oferece a criação manual.

## Como rodar localmente

Requisitos: Node.js 20.9 ou superior e uma chave gratuita do Gemini ([Google AI Studio](https://aistudio.google.com/apikey)).

```bash
npm install
```

```bash
cp .env.example .env.local
```

Edite `.env.local`, preencha `GEMINI_API_KEY` e confira em `GEMINI_MODEL` um modelo disponível no seu plano.

```bash
npm run dev
```

Abra http://localhost:3000.

Para conferir antes de publicar:

```bash
npm run lint
```

```bash
npm run build
```

## Implantação (GitHub + Vercel)

Passo a passo completo em [`docs/implantacao.md`](docs/implantacao.md).

## Documentação do projeto

- [`docs/planejamento.md`](docs/planejamento.md): Ação 1 (problema, requisitos, proposta e cronograma)
- [`docs/perfis-e-permissoes.md`](docs/perfis-e-permissoes.md): perfis, acessos, funções do colaborador e quem pode fazer o quê
- [`docs/implantacao.md`](docs/implantacao.md): Ação 3 (ambiente, publicação e variáveis)
- [`docs/testes.md`](docs/testes.md): Ação 3 (validação de funcionamento, desempenho e acessibilidade: 15/15 acertos, tempo médio da IA 3,1 s, Lighthouse desktop 100, e o roteiro das funções novas RF12 a RF17, todas OK)
- [`docs/apresentacao.md`](docs/apresentacao.md): Ação 5 (roteiro da apresentação: problema, demonstração, resultados e evolução)
- [`docs/evidencias/`](docs/evidencias/): prints, CSV do histórico, relatórios do Lighthouse e scripts usados nos testes
