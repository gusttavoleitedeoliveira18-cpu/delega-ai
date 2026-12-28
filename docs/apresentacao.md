# Ação 5: Roteiro da apresentação (passos 12, 13 e 14 do PDF)

**Duração sugerida:** 10 a 12 minutos, com 3 a 5 minutos de perguntas.
**Site:** https://delega-ai-tau.vercel.app · **Repositório:** https://github.com/gusttavoleitedeoliveira18-cpu/delega-ai

| Parte | Passo do PDF | Tempo |
|---|---|---|
| 1. O problema | 12. Apresente o problema identificado | 1,5 min |
| 2. A solução e a arquitetura | 13. Demonstre a solução desenvolvida | 1,5 min |
| 3. Demonstração ao vivo | 13. Demonstre a solução desenvolvida | 5 a 6 min |
| 4. Resultados, ética e evolução | 14. Explique os resultados e as oportunidades de evolução | 2 a 3 min |

## Antes de começar (5 minutos antes)

1. Use **um navegador só** (Chrome ou Edge), com pop-ups permitidos para o site. Os dados ficam no navegador, então o gestor só vê o que o colaborador fez se for o mesmo navegador.
2. Abra o site e entre como `Gestor123` / `1234`. Clique em **Redefinir demonstração** (menu lateral), para começar da carga conhecida.
3. Abra uma **segunda aba** e entre como `admin` / `1234`. Deixe as duas abas abertas: aba 1 = gestor, aba 2 = admin.
4. Faça uma análise de teste em Nova demanda e clique em **Descartar**. Isso "acorda" o servidor e confirma que a IA está respondendo.
5. **Plano B:** se a IA ou a internet falharem, mostre a criação manual (o app oferece sozinho) e os prints de `docs/evidencias/`.

## 1. O problema (passo 12)

**Fala sugerida:**
> A Vértice Comercial é uma distribuidora pequena (empresa fictícia), com um gestor e seis colaboradores. As demandas chegam soltas, por conversa, mensagem ou e-mail. O gestor perde tempo transformando cada pedido em tarefa e decidindo quem vai fazer. O resultado é tarefa sem dono, sem prazo claro ou sempre com as mesmas pessoas. E, depois de distribuir, ele não sabe se a tarefa foi feita, quando foi pega e quando terminou.

**Mostre:** a tela **Equipe**, com as funções, as habilidades e a barra de carga de cada pessoa.

## 2. A solução e a arquitetura (passo 13)

**Fala sugerida:**
> O Delega.AI recebe o pedido em linguagem natural. A IA, o Google Gemini, monta a tarefa e indica quem está apto pela função e pelas habilidades. O sistema escolhe, entre os aptos, quem tem menos tarefas abertas. A IA julga a aptidão e o código aplica a carga, por isso a regra sempre é cumprida e dá para auditar. O gestor sempre decide no final.

**Mostre:** o diagrama do README (seção Arquitetura) e cite as tecnologias: Next.js com TypeScript, Gemini chamado só no servidor, zod para validar a resposta da IA e Vercel para publicar.

## 3. Demonstração ao vivo (passo 13)

| # | Aba | O que fazer | O que destacar |
|---|---|---|---|
| 1 | Gestor | **Nova demanda** → exemplo **"Orçamento urgente"** → **Analisar com IA** | A prévia mostra título, prazo em data, prioridade, categoria, responsável, **justificativa com as cargas** e confiança |
| 2 | Gestor | **Trocar responsável** (mostra a carga de cada um) e depois **Confirmar** | A decisão final é do gestor |
| 3 | Gestor | Exemplo **"Pedido vago"** → Analisar | A IA não inventa dados: lista o que falta e não cria tarefa |
| 4 | Gestor | **Quadro de tarefas**: filtrar por pessoa | Kanban com A fazer, Em andamento e Concluída |
| 5 | Admin | **Acessos e logins**: mostrar a lista de contas | O admin vê todas as contas e o último acesso, mas nunca as senhas |
| 6 | Admin | **Entrar como** Kaick Moreira (abre a aba 3) | Faixa amarela: tudo fica registrado como "Admin (como Kaick)" |
| 7 | Kaick | **Minhas tarefas** → clicar no título de uma tarefa | Painel: detalhes do colaborador, checklist, links, comentários |
| 8 | Kaick | **Pedir mais prazo** com uma nova data e o motivo | O pedido vai para as Pendências do gestor |
| 9 | Kaick | **Iniciar** uma tarefa e depois **Concluir**. Clicar em "Concluir tarefa" com a descrição vazia | O formulário é obrigatório: mostra o erro |
| 10 | Kaick | Escrever a descrição e concluir | O nome do colaborador vem preenchido e a imagem de exemplo vai junto. O cartão mostra **Pegou a tarefa**, **Concluída por** e **Concluiu** |
| 11 | Gestor | Voltar à aba 1 → sino e **Pendências** → aprovar o prazo | O gestor recebe o aviso e decide |
| 12 | Gestor | **Quadro** → abrir a tarefa concluída | Painel de conclusão: datas, tempo de execução, descrição e imagem |
| 13 | Gestor | **Histórico da IA** | Cada análise registrada (aceitou ou trocou, confiança, tempo), taxa de aceitação e exportação em CSV |

Se o tempo estiver curto, pule os passos 3, 4 e 8.

## 4. Resultados, ética e evolução (passo 14)

**Resultados medidos** (detalhes em `docs/testes.md`):
- **15 de 15** comandos com o responsável certo (100%), com confiança média de 97%.
- Tempo médio da IA de **3,1 s** (mediana 1,7 s). Quando o modelo principal falhou, o reserva respondeu sozinho.
- A IA não obedeceu a um comando que tentava mudar as regras e não inventou dados em pedidos vagos.
- **Lighthouse:** acessibilidade **100** em todas as telas medidas, desempenho 94 a 100.
- Funções novas (perfis, admin, pedidos do colaborador, formulário de conclusão e datas): **todas OK** no roteiro automatizado.

**Ética e boas práticas:**
- A IA só sugere: o gestor confirma, troca ou edita. Há um aviso visível de que a sugestão é da IA e pode errar.
- A IA recebe só id, função e habilidades, **sem nomes**. Todos os dados são fictícios.
- Toda sugestão tem justificativa e fica no histórico, para auditoria.
- A chave da IA fica só no servidor. As senhas ficam guardadas como hash, e ninguém as vê, nem o admin.

**Limitações (fale com naturalidade, mostra maturidade):**
- Não há banco de dados: os dados ficam no navegador. Por isso a demonstração usa um navegador só.
- O login é simplificado: há um admin e um gestor fixos, e as senhas dos colaboradores são conferidas no navegador.
- A confiança é declarada pelo próprio modelo, não é uma probabilidade calibrada.

**Oportunidades de evolução:**
1. **Banco de dados e login de verdade** (ex.: PostgreSQL com um serviço de autenticação), para várias pessoas usarem em computadores diferentes.
2. **Envio real de comprovantes** (foto ou arquivo) guardados num armazenamento na nuvem.
3. **Avisos por e-mail ou WhatsApp** quando chega uma tarefa, um pedido ou uma decisão.
4. **Painel de indicadores**: tempo médio de execução por pessoa e por categoria e tarefas atrasadas, usando as datas "pegou" e "concluiu".
5. **A IA aprendendo com as decisões do gestor**: usar as trocas registradas no histórico para melhorar as sugestões.
6. **IA também para o colaborador**: resumir as tarefas do dia ou sugerir um prazo realista com base no histórico.

**Fechamento:**
> Em resumo, o Delega.AI transforma um pedido solto numa tarefa com dono, prazo e justificativa em poucos segundos, e acompanha a tarefa até a conclusão, com data e comprovação, sempre com o gestor no controle.

## Perguntas prováveis

| Pergunta | Resposta curta |
|---|---|
| Por que o Gemini e não a OpenAI? | O PDF aceita "ou equivalente". O Gemini tem plano gratuito, saída em JSON com schema e modelos reserva |
| E se a IA errar? | O gestor revisa antes de salvar, e a criação manual está sempre disponível. O histórico mostra a taxa de aceitação |
| A IA pode ser enviesada na escolha? | Ela só julga a aptidão por função e habilidades, sem nomes. A carga é aplicada pelo código, com regra fixa |
| Os dados estão seguros? | São fictícios. A chave da IA fica no servidor, as senhas viram hash e o admin nunca vê senha. Para uso real, falta banco de dados e autenticação no servidor |
| Por que o colaborador não envia foto? | Foi uma decisão para a demonstração: a imagem de exemplo comprova o fluxo sem guardar arquivos no navegador. O envio real está na evolução |
