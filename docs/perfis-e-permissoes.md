# Perfis, acessos e funções do colaborador

Este documento diz **quem pode fazer o quê** no Delega.AI. Cada regra abaixo está implementada no código. As regras de permissão ficam em [`lib/permissoes.ts`](../lib/permissoes.ts), num lugar só.

## 1. Perfis

O sistema tem **três perfis**.

| Perfil | Quem é | Quantos | Como entra |
|---|---|---|---|
| **Admin** | Quem administra os acessos. Não distribui tarefas | 1 | Login e senha conferidos **no servidor** (`/api/entrar`). Padrão: `admin` / `1234`, trocável pelas variáveis `ADMIN_LOGIN` e `ADMIN_SENHA` |
| **Gestor** | Quem distribui o trabalho | 1 | Login e senha conferidos **no servidor**. Padrão: `Gestor123` / `1234`, trocável pelas variáveis `GESTOR_LOGIN` e `GESTOR_SENHA` |
| **Colaborador** | Cada funcionário da equipe | 6 | Login próprio (ex.: `matheus.vieira`) e senha. Senha inicial da demonstração: `1234` |

O mesmo formulário da tela **Entrar** serve para os três perfis. Na lista de colaboradores, clicar no nome só preenche o login; a senha é sempre exigida.

## 2. Dados do perfil do colaborador

| Campo | Quem define | Quem pode mudar | Onde aparece |
|---|---|---|---|
| Nome, função, login, e-mail, "na empresa desde" | Cadastro (`lib/equipe.ts`) | Ninguém pela tela (cadastro fixo da demonstração) | Equipe, Meu perfil, Acessos |
| Habilidades do cadastro | Cadastro | Ninguém pela tela | Equipe, Meu perfil; enviadas à IA |
| **Sobre mim** (até 400 caracteres) | Colaborador | Colaborador, em **Meu perfil** | Equipe (para todos) |
| **Telefone ou ramal** (até 30 caracteres) | Colaborador | Colaborador, em **Meu perfil** | Equipe (para todos) |
| **Habilidades extras** (até 8) | Colaborador **sugere** | Gestor **aprova ou recusa**, em **Pendências** | Equipe (em verde); enviadas à IA **só depois de aprovadas** |
| Senha | Colaborador | Colaborador (Meu perfil) ou admin (gera senha temporária) | Nunca aparece para ninguém |

**Por que a habilidade precisa de aprovação?** A IA usa função e habilidades para decidir quem está apto para cada tarefa. Se o colaborador pudesse mudar as próprias habilidades sozinho, ele mudaria a distribuição das tarefas.

## 3. Acesso a todos os logins (tela "Acessos e logins", só admin)

O **admin** tem acesso a **todas as contas** (gestor e colaboradores), mas **nunca vê senhas**. O gestor não tem essa tela. As senhas são guardadas só como hash SHA-256 com sal, então nem o sistema consegue mostrá-las.

| O que o admin faz | Como funciona |
|---|---|
| **Ver todas as contas** | Tabela com pessoa, login, perfil, situação da senha e último acesso |
| **Entrar como** o gestor ou um colaborador | Abre a conta numa **nova aba do navegador**, exatamente como a pessoa vê; a aba do admin continua aberta na conta admin. Uma faixa amarela avisa o tempo todo na aba nova. Tudo o que for feito ali fica registrado como **"Admin (como Nome)"**. O botão **Sair e fechar esta aba** encerra o modo. O link da aba nova vale uma única vez e por 1 minuto |
| **Redefinir senha** de um colaborador | Gera uma **senha temporária** de 8 caracteres, mostrada **uma única vez**. A senha antiga deixa de funcionar. No próximo login, o colaborador é **obrigado** a escolher uma senha nova (mínimo 6 caracteres) antes de entrar |
| **Ver o registro de acessos** | Cada entrada, "Entrar como", senha redefinida, senha alterada e tentativa com senha errada, com data e hora e filtro por pessoa |

Situações da senha mostradas na tabela:

| Situação | Significa |
|---|---|
| Senha inicial da demonstração | O colaborador ainda usa `1234` |
| Senha temporária (troca obrigatória) | O admin redefiniu; o colaborador ainda não entrou para trocar |
| Senha definida pelo colaborador | O colaborador escolheu a própria senha |

As senhas do admin e do gestor ficam no servidor e não são redefinidas pela tela.

Proteção contra tentativas: após 5 senhas erradas seguidas, o login do colaborador fica bloqueado por 30 segundos naquela aba.

## 4. Descrição da tarefa: o que o colaborador pode detalhar

- **Descrição do gestor**: o texto original da tarefa. **Só o gestor edita** (menu da tarefa no Quadro > Editar). O colaborador **não altera nem apaga** esse texto.
- **Detalhes do colaborador**: área própria em que o **responsável pela tarefa** acrescenta informações (até 600 caracteres cada), como o que já foi feito, um contato ou um dado que faltava. Cada detalhe mostra **quem escreveu e quando** e não pode ser apagado. O gestor recebe uma notificação.

Assim fica sempre claro o que foi pedido e o que foi acrescentado depois.

## 5. Funções do colaborador dentro do site

Tudo fica no **painel da tarefa**: basta clicar no título da tarefa (em Minhas tarefas, no Quadro ou em Pendências).

| Função | Quem pode | Regras | Quem é avisado |
|---|---|---|---|
| Iniciar (pegar a tarefa) | Responsável | Botão em Minhas tarefas. Registra a data e a hora em que pegou | — |
| **Concluir** | Responsável | **Só com o formulário de conclusão preenchido** (ver seção 5.1) | Gestor |
| Reabrir | Responsável | Volta para Em andamento e apaga a conclusão anterior; ao concluir de novo, o formulário é exigido outra vez | — |
| Detalhar a tarefa | Responsável | Texto de 2 a 600 caracteres; não pode ser apagado | Gestor |
| Checklist | Responsável e gestor | Até 30 passos; marcar, desmarcar e remover | — |
| Links e arquivos | Responsável e gestor | Até 30 links; precisa começar com `http://` ou `https://`. O arquivo fica no serviço de origem (ex.: Google Drive), não no Delega.AI | — |
| Comentar | Responsável e gestor | Texto de 2 a 600 caracteres | A outra parte |
| **Estou bloqueado** | Responsável, tarefa aberta | Motivo obrigatório (mín. 5 caracteres). A tarefa ganha a etiqueta "Bloqueada" | Gestor |
| Desbloquear | Responsável ou gestor | — | A outra parte |
| **Pedir mais prazo** | Responsável, tarefa aberta | Nova data **depois** do prazo atual e motivo obrigatório. Um pedido por vez | Gestor |
| **Devolver tarefa** | Responsável, tarefa aberta | Motivo obrigatório. A tarefa sai de Minhas tarefas e **deixa de contar na carga** da pessoa até o gestor decidir | Gestor |
| Editar o próprio perfil | Colaborador | Sobre mim, telefone, sugerir habilidade | Gestor (habilidade) |
| Trocar a própria senha | Colaborador | Exige a senha atual; nova senha com 6 ou mais caracteres e diferente de `1234` | — |

### 5.1 Formulário de conclusão (obrigatório)

Ao clicar em **Concluir**, abre o formulário. A tarefa só é concluída quando os dois campos estão preenchidos:

| Campo | Regra |
|---|---|
| **Colaborador** | Preenchido automaticamente com o nome e a função de quem está logado; não pode ser alterado |
| **Descrição do que foi feito** | Obrigatória, de 10 a 600 caracteres |
| **Imagem de comprovação** | Obrigatória. **Enviar foto** (JPG, PNG ou WEBP, até 10 MB; o sistema reduz para no máximo 800 px) ou **Usar imagem de exemplo** (para a demonstração) |

Ao concluir, ficam registradas e visíveis no cartão e no painel da tarefa:

- **Pegou a tarefa**: data e hora em que o colaborador clicou em Iniciar (a primeira vez);
- **Concluiu**: data e hora do envio do formulário;
- **Tempo de execução**: a diferença entre as duas;
- **quem preencheu o formulário** (nome do colaborador, ou "Admin (como Nome)" se foi o admin usando "Entrar como"), também no cartão como "Concluída por";
- a descrição e a imagem enviadas.

Tarefas concluídas antes desta versão: as datas são recuperadas do histórico da tarefa quando ele existe; se não existir, o cartão mostra **"não registrado"**.

Se o gestor mover a tarefa para Concluída pelo Quadro, as datas também ficam registradas, mas sem formulário (o painel mostra "Concluída pelo gestor no Quadro, sem formulário de conclusão"). Se a tarefa for reatribuída para outra pessoa, as datas recomeçam para ela.

Outros colaboradores **veem** as tarefas no Quadro (somente leitura) e podem abrir o painel, mas **não** comentam, detalham nem agem na tarefa de outra pessoa.

## 6. Decisões do gestor (tela "Pendências")

A tela **Pendências** reúne tudo o que espera o gestor. O número ao lado do menu mostra quantos pedidos há.

| Pedido | O que o gestor pode fazer |
|---|---|
| Pedido de prazo | **Aprovar** (o prazo muda para a data pedida) ou **Recusar** (motivo opcional) |
| Tarefa bloqueada | **Marcar bloqueio como resolvido** (ou responder nos comentários) |
| Tarefa devolvida | **Reatribuir** para outra pessoa (a lista mostra a carga de cada uma) ou para a mesma pessoa, o que recusa a devolução. A tarefa volta para "A fazer" |
| Habilidade sugerida | **Aprovar** (passa a contar na IA) ou **Recusar** |

Toda decisão vira notificação para o colaborador e fica no **Histórico completo** da tarefa.

## 7. Notificações

O sino no topo mostra as notificações de quem está logado. A bolinha vermelha conta as não lidas; ao fechar a lista, todas ficam lidas.

| Evento | Quem recebe |
|---|---|
| Tarefa nova ou reatribuída para a pessoa | Colaborador |
| Gestor editou título, descrição, prazo, prioridade ou categoria | Colaborador responsável |
| Colaborador concluiu, detalhou, comentou, bloqueou, desbloqueou, pediu prazo ou devolveu | Gestor |
| Gestor comentou, aprovou ou recusou prazo, desbloqueou, manteve a tarefa com a pessoa | Colaborador responsável |
| Habilidade sugerida | Gestor |
| Habilidade aprovada ou recusada | Colaborador |

## 8. Tabela resumo de permissões

| Ação | Admin | Gestor | Colaborador (responsável) | Outro colaborador |
|---|:-:|:-:|:-:|:-:|
| Criar demanda com IA / criar tarefa | — | ✔ | — | — |
| Editar, mover e excluir qualquer tarefa | — | ✔ | — | — |
| Ver o Quadro e a Equipe | Só Equipe | ✔ | ✔ | ✔ |
| Abrir o painel da tarefa | — | ✔ | ✔ | ✔ (leitura) |
| Iniciar a tarefa | — | ✔ (pelo Quadro) | ✔ | — |
| Concluir a tarefa | — | ✔ (pelo Quadro, sem formulário) | ✔ (formulário obrigatório) | — |
| Detalhar a tarefa | — | — (edita a descrição) | ✔ | — |
| Checklist e links | — | ✔ | ✔ | — |
| Comentar | — | ✔ | ✔ | — |
| Bloquear, pedir prazo, devolver | — | — | ✔ | — |
| Aprovar prazo, resolver bloqueio, reatribuir | — | ✔ | — | — |
| Aprovar habilidades | — | ✔ | — | — |
| Ver Acessos e logins, Entrar como, Redefinir senha | ✔ | — | — | — |
| Ver Histórico da IA | — | ✔ | — | — |
| Editar Meu perfil e trocar a própria senha | — | — | ✔ | ✔ (o próprio) |
| Ver a senha de alguém | ✘ | ✘ | ✘ | ✘ |

## 9. Limites desta versão (o que dizer na apresentação)

- **Cada aba do navegador tem a própria sessão**: dá para deixar o admin numa aba e o colaborador em outra. As abas do mesmo navegador compartilham os dados e se atualizam quando uma delas salva.
- **Os dados ficam no navegador** (localStorage), como no resto do protótipo. O que um colaborador faz num computador só aparece para o gestor **no mesmo navegador**. Para uso real, com várias pessoas em computadores diferentes, é preciso um banco de dados no servidor.
- As senhas dos colaboradores são conferidas **no navegador** (hash SHA-256 com sal). Isso impede que alguém as veja, mas não substitui um servidor de autenticação. As senhas do admin e do gestor continuam conferidas no servidor.
- As imagens de conclusão ficam no navegador, reduzidas. Se o espaço do navegador acabar, o sistema avisa e a última alteração não é salva.
- Nome, função, login e e-mail dos colaboradores vêm do cadastro fixo da demonstração; não há tela para cadastrar ou desativar pessoas.
- Links são só endereços: o arquivo não é enviado ao Delega.AI.
- "Redefinir demonstração" (gestor ou admin) apaga tarefas, histórico, perfis, senhas, acessos e notificações deste navegador.
