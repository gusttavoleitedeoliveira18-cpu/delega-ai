# Ação 1: Planejamento da solução

> Legenda de origem: **[PDF]** = exigido pelo enunciado do Desafio 08 · **[Decisão]** = decisão de implementação do autor.

## Passo 1: Problema de negócio

**Cenário [PDF]:** uma organização quer melhorar um processo interno com IA para aumentar a eficiência, reduzir custos, automatizar atividades ou melhorar a experiência dos usuários.

**Organização de exemplo [Decisão]:** Vértice Comercial Ltda., distribuidora de materiais de escritório e papelaria de pequeno porte (empresa fictícia), com 1 gestor e 6 funcionários (vendas externas, orçamentos, administrativo-financeiro, atendimento/pós-venda, marketing e compras/logística).

**Problema:** as demandas chegam ao gestor soltas (conversa, mensagem, e-mail). Ele gasta tempo para transformá-las em tarefas e decidir quem vai executar cada uma. O resultado é tarefa sem dono, sem prazo claro ou concentrada sempre nas mesmas pessoas.

**Solução proposta:** o Delega.AI. O gestor escreve o pedido em linguagem natural e a IA gera a tarefa estruturada e sugere o responsável com base em função, habilidades e carga de trabalho, explicando o motivo. O gestor confirma, troca ou edita.

**Ganhos esperados (ligados ao cenário do PDF):**
- *Eficiência / automação:* a triagem e a distribuição passam a ser feitas a partir de um único comando.
- *Experiência:* o gestor tem uma prévia pronta para decidir e o funcionário vê suas tarefas com prazo e prioridade.
- *Custos:* menos tempo do gestor em tarefas operacionais (não foi medido em valores; ver Limitações).

**Indicadores medidos:** acerto do responsável em 15 comandos de teste, taxa de aceitação das sugestões, tempo médio de resposta da IA e notas do Lighthouse (desempenho e acessibilidade).

## Passo 2: Requisitos

### Funcionais

| ID | Requisito |
|---|---|
| RF01 | O gestor digita um comando livre (com exemplos prontos clicáveis) |
| RF02 | A IA gera título, descrição, prazo (data absoluta), prioridade (baixa/média/alta/urgente) e categoria |
| RF03 | Sugestão de 1 responsável pela regra "menor carga entre os aptos": a IA indica quem está apto (função e habilidades) e, entre os aptos, o sistema escolhe quem tem menos tarefas abertas. Mostra justificativa e confiança (0–100%) |
| RF04 | Comando vago: a IA lista o que falta e não cria tarefa nem inventa dados |
| RF05 | O gestor confirma, troca o responsável (lista com a carga de cada pessoa) ou edita os campos antes de salvar |
| RF06 | Quadro kanban com 3 colunas (A fazer / Em andamento / Concluída) e filtros por pessoa e prioridade |
| RF07 | Página Equipe com função, habilidades e barra de carga |
| RF08 | Minhas tarefas (funcionário): lista com mudança de status |
| RF09 | Histórico da IA: comando, sugerido, final, aceitou/trocou, confiança, tempo de resposta e taxa de aceitação |
| RF10 | Tela de entrada: login e senha para o admin e o gestor (conferidos no servidor) e para cada colaborador (clicar no nome preenche o login); opção Sair. **Decisão:** substitui o seletor "Ver como" do briefing inicial, para parecer um sistema real |
| RF11 | Criação manual de tarefa quando a IA falha ou quando o gestor prefere |
| RF12 | Perfis detalhados: cada colaborador tem login, e-mail, função, "na empresa desde", "Sobre mim", telefone e habilidades. O colaborador sugere habilidades e o gestor aprova; só as aprovadas entram na análise da IA |
| RF13 | Acesso a todos os logins (conta **admin**, `admin` / `1234`, separada do gestor): lista de contas, situação da senha, último acesso, "Entrar como" um colaborador (com registro), redefinir senha com senha temporária e registro de acessos. Ninguém vê senhas |
| RF14 | O colaborador detalha a tarefa numa área própria ("Detalhes do colaborador"), sem alterar a descrição do gestor |
| RF15 | Funções do colaborador: checklist, links de arquivos, comentários, "Estou bloqueado", "Pedir mais prazo" e "Devolver tarefa" (motivo obrigatório), com tela de Pendências para o gestor decidir e notificações para os dois lados |
| RF16 | Formulário de conclusão obrigatório para o colaborador concluir: nome do colaborador (preenchido automaticamente), descrição do que foi feito (10 a 600 caracteres) e imagem de exemplo anexada automaticamente (sem envio de foto) |
| RF17 | Ao concluir, mostrar quando o colaborador pegou a tarefa (Iniciar), quando concluiu e o tempo de execução |

### Não funcionais

| ID | Requisito |
|---|---|
| RNF01 Segurança | Chave da IA só no servidor (variável de ambiente), fora do repositório e do código do navegador |
| RNF02 Confiabilidade | Saída da IA validada (zod), id de funcionário conferido, tempo limite de 27 s no total (12 s por tentativa, com modelos reserva), erro tratado com alternativa manual |
| RNF03 Desempenho | Meta: Lighthouse Performance ≥ 90 (desktop). Tempo médio da IA medido e registrado |
| RNF04 Acessibilidade | Meta: Lighthouse Accessibility ≥ 95. Foco visível, teclado, rótulos, contraste AA, movimento reduzido |
| RNF05 Usabilidade | Visual de produto SaaS, responsivo (celular a desktop) e modo escuro |
| RNF06 Ética/privacidade | Só dados fictícios. A IA recebe apenas função e habilidades (a carga é aplicada pelo servidor). Aviso de IA visível |
| RNF07 Auditabilidade | Toda análise fica registrada no histórico e pode ser exportada em CSV. Cada tarefa guarda o histórico de quem fez o quê e quando, e os acessos ficam registrados |
| RNF08 Segurança dos acessos | Senhas dos colaboradores guardadas só como hash SHA-256 com sal; senha temporária com troca obrigatória; limite de 5 tentativas erradas seguidas |

## Passo 3: Proposta da solução e planejamento

**Arquitetura:** ver o diagrama no [README](../README.md#arquitetura).

**Tecnologias [Decisão, dentro do que o PDF permite]:**
- Ferramenta de IA: Google Gemini. O PDF cita "Amazon Bedrock, OpenAI, Azure AI ou equivalente".
- Plataforma de implantação: Vercel, citada no PDF.
- Ambiente de desenvolvimento: VS Code, citado no PDF.
- Demais tecnologias: Next.js, TypeScript, Tailwind, componentes no padrão shadcn/ui, Motion, zod, Zustand, GitHub.

**Cronograma (o prazo de entrega é informado no AVA):**

| Etapa | Entregável | Duração estimada | Situação |
|---|---|---|---|
| Ação 1 | Planejamento validado | 0,5 dia | Concluída |
| Ação 2 | Aplicação funcional com integração real com a IA | 2–3 dias | Concluída |
| Ação 3 | GitHub, Vercel e validação (funcionamento, desempenho, acessibilidade) | 1 dia | Concluída (ver `docs/testes.md`) |
| Ação 4 | Documento técnico em PDF com evidências | 1 dia | Concluída e atualizada em 28/12/2026 com RF12 a RF17 (o PDF vai no envio do AVA e não fica no repositório) |
| Ação 5 | Roteiro de apresentação | 0,5 dia | Concluída (ver `docs/apresentacao.md`; o formato final da apresentação é confirmado com o docente) |
| Ação 6 | Envio no AVA: link da aplicação, link do repositório e `gustavoleitedeoliveira_desafiosprint08.pdf` | — | Pendente |
