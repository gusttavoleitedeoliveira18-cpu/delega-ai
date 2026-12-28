// Roteiro funcional dos requisitos RF12 a RF17 (perfis, admin, funções do colaborador,
// formulário de conclusão e datas) na versão publicada.
// Uso: node docs/evidencias/funcional-rf12-17.js   (BASE=http://localhost:3000 para testar local)
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'https://delega-ai-tau.vercel.app';
const OUT = process.env.SAIDA || __dirname; // pasta onde salvar prints e resultados
const fs = require('fs');
const path = require('path');
const R = {};
const log = (k, v) => { R[k] = v; console.log(k, '=>', typeof v === 'string' ? v : JSON.stringify(v)); };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
  const p = await ctx.newPage();
  const erros = [];
  const vigiar = (pg) => pg.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && erros.push(m.text().slice(0, 160)));
  vigiar(p);
  const bloqueios = [];
  ctx.on('response', (r) => r.status() === 403 && bloqueios.push(`${r.url().slice(0, 100)} [${r.headers()['server'] || ''} ${r.headers()['x-vercel-mitigated'] || ''}]`));
  // inteira: aumenta a janela até caber a página toda (o menu lateral acompanha a altura)
  const print = async (pg, nome, inteira = false) => {
    // painel aberto: volta ao topo; avisos (toasts) escondidos só durante o print
    await pg.evaluate(() => {
      document.querySelectorAll('[role=dialog], [role=dialog] *').forEach((e) => e.scrollHeight > e.clientHeight && (e.scrollTop = 0));
      document.querySelectorAll('[data-sonner-toaster]').forEach((e) => (e.style.visibility = 'hidden'));
    });
    if (inteira) {
      const h = await pg.evaluate(() => document.documentElement.scrollHeight);
      await pg.setViewportSize({ width: 1440, height: Math.max(900, h) });
    }
    await pg.waitForTimeout(250);
    await pg.screenshot({ path: path.join(OUT, nome) });
    await pg.evaluate(() => document.querySelectorAll('[data-sonner-toaster]').forEach((e) => (e.style.visibility = '')));
    if (inteira) await pg.setViewportSize({ width: 1440, height: 900 });
  };
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { log(nome, 'FALHOU: ' + e.message.split('\n')[0]); } };
  const toast = async () => (await p.locator('[data-sonner-toast][data-index="0"]').innerText()).replace(/\n/g, ' | ');
  const painel = () => p.getByRole('dialog');

  async function entrar(login, senha = '1234') {
    await p.goto(BASE + '/entrar', { waitUntil: 'networkidle' });
    await p.getByLabel('Login').fill(login);
    await p.getByLabel('Senha', { exact: true }).fill(senha);
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.waitForURL((u) => !u.pathname.startsWith('/entrar'), { timeout: 20000 });
    await p.waitForTimeout(600);
  }
  async function sair() {
    await p.locator('header button:has(svg.lucide-chevron-down)').click();
    await p.getByRole('menuitem', { name: 'Sair' }).click();
    await p.waitForURL('**/entrar');
  }
  async function abrirTarefa(titulo) {
    await p.getByRole('button', { name: new RegExp('^' + titulo + ' \\(abrir') }).first().click();
    await painel().waitFor();
  }

  // ---------- RF12: perfil do colaborador ----------
  await passo('RF12 perfil', async () => {
    await entrar('beatriz.sales');
    await p.goto(BASE + '/perfil', { waitUntil: 'networkidle' });
    await p.getByLabel('Sobre mim').fill('Cuido do pós-venda da região centro. Prefiro contato por WhatsApp.');
    await p.getByLabel('Telefone ou ramal').fill('Ramal 214');
    await p.getByRole('button', { name: 'Salvar perfil' }).click();
    log('RF12 salvar perfil', await toast());
    await p.getByLabel('Sugerir nova habilidade').fill('Excel avançado');
    await p.getByRole('button', { name: 'Sugerir' }).click();
    await p.waitForTimeout(400);
    log('RF12 sugestão', (await p.locator('#conteudo').innerText()).includes('Excel avançado') ? 'Excel avançado aparece como aguardando o gestor' : 'não apareceu');
    await print(p, 'rf12-meu-perfil.png', true);
  });

  // ---------- RF14 e RF15: colaborador detalha e usa as funções da tarefa ----------
  await passo('RF14/15 colaborador', async () => {
    await p.goto(BASE + '/minhas-tarefas', { waitUntil: 'networkidle' });
    await abrirTarefa('Responder reclamação de atraso de entrega');
    const d = painel();
    await d.getByPlaceholder(/o que já foi feito/).fill('Liguei para a Ótica Visão: o pedido 4471 saiu ontem, previsão de entrega amanhã.');
    await d.getByRole('button', { name: 'Adicionar detalhe' }).click();
    log('RF14 detalhe', await toast());
    log('RF14 descrição do gestor intacta', (await d.innerText()).includes('Cliente Ótica Visão relatou atraso no pedido.'));
    for (const passoTxt of ['Ligar para o cliente', 'Confirmar rastreio com a transportadora']) {
      await d.getByPlaceholder('Novo passo').fill(passoTxt);
      await d.getByPlaceholder('Novo passo').press('Enter');
    }
    await d.getByRole('checkbox', { name: 'Ligar para o cliente' }).check();
    log('RF15 checklist', await d.getByRole('heading', { name: /Checklist/ }).innerText());
    await d.getByPlaceholder('Nome (ex.: Orçamento v2)').fill('Rastreio do pedido');
    await d.getByPlaceholder('https://…').fill('https://example.com/rastreio/4471');
    await d.getByPlaceholder('https://…').press('Enter');
    log('RF15 link', await d.getByRole('heading', { name: /Links e arquivos/ }).innerText());
    await d.locator('textarea').nth(1).fill('Gestor, o cliente pediu desconto no frete. Posso oferecer 10%?');
    await d.getByRole('button', { name: 'Comentar' }).click();
    log('RF15 comentário', await d.getByRole('heading', { name: /Comentários/ }).innerText());
    await d.getByRole('button', { name: 'Estou bloqueado' }).click();
    await d.getByRole('button', { name: 'Marcar como bloqueada' }).click();
    log('RF15 bloqueio sem motivo', await d.locator('p[role=alert]').innerText());
    await d.getByLabel(/O que está impedindo/).fill('Aguardando a transportadora confirmar a nova data.');
    await d.getByRole('button', { name: 'Marcar como bloqueada' }).click();
    await p.waitForTimeout(300);
    await d.getByRole('button', { name: 'Pedir mais prazo' }).click();
    const amanha = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
    await d.getByLabel('Nova data').fill(amanha);
    await d.getByLabel(/Por que precisa de mais prazo/).fill('A transportadora só confirma a entrega em 3 dias.');
    await d.getByRole('button', { name: 'Enviar pedido' }).click();
    await p.waitForTimeout(400);
    log('RF15 alertas no painel', (await d.innerText()).match(/Tarefa bloqueada|Pedido de novo prazo[^\n]*/g));
    await print(p, 'rf14-15-painel-colaborador.png');
    await p.keyboard.press('Escape');
    await sair();
  });

  await passo('RF15 devolver', async () => {
    await entrar('matheus.vieira');
    await abrirTarefa('Visitar cliente Mercado Bom Preço');
    const d = painel();
    await d.getByRole('button', { name: 'Devolver tarefa' }).click();
    await d.getByLabel(/Por que está devolvendo/).fill('Estarei em viagem até sexta; outra pessoa de vendas pode visitar antes.');
    await d.getByRole('button', { name: 'Devolver ao gestor' }).click();
    await p.waitForTimeout(400);
    log('RF15 devolução', await toast());
    await p.keyboard.press('Escape');
    await sair();
  });

  // ---------- Gestor decide nas Pendências ----------
  await passo('RF15 gestor pendências', async () => {
    await entrar('Gestor123');
    log('notificações do gestor', await p.getByRole('button', { name: /^Notificações/ }).getAttribute('aria-label'));
    await p.goto(BASE + '/pendencias', { waitUntil: 'networkidle' });
    await p.waitForTimeout(400);
    await print(p, 'rf15-pendencias-gestor.png', true);
    log('pendências', (await p.locator('#conteudo h2').allInnerTexts()).join(' | '));
    await p.getByRole('button', { name: 'Aprovar' }).first().click();
    log('habilidade aprovada', await toast());
    await p.goto(BASE + '/quadro', { waitUntil: 'networkidle' });
    await abrirTarefa('Responder reclamação de atraso de entrega');
    await painel().getByRole('button', { name: 'Aprovar novo prazo' }).click();
    await painel().getByRole('button', { name: 'Marcar bloqueio como resolvido' }).click();
    await p.waitForTimeout(300);
    log('prazo e bloqueio resolvidos', !(await painel().innerText()).includes('Tarefa bloqueada'));
    await p.keyboard.press('Escape');
    await abrirTarefa('Visitar cliente Mercado Bom Preço');
    await painel().getByLabel('Reatribuir para').selectOption('f2');
    await painel().getByRole('button', { name: 'Reatribuir' }).click();
    await p.waitForTimeout(300);
    log('reatribuição', await toast());
    await p.keyboard.press('Escape');
    await p.goto(BASE + '/equipe', { waitUntil: 'networkidle' });
    log('RF12 habilidade aprovada na Equipe', (await p.locator('#conteudo').innerText()).includes('Excel avançado'));
    await p.goto(BASE + '/acessos', { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    log('RF13 gestor em /acessos', (await p.locator('#conteudo').innerText()).split('\n')[0]);
    await sair();
  });

  // ---------- RF16 e RF17: formulário de conclusão e datas ----------
  await passo('RF16/17 conclusão', async () => {
    await entrar('kaick.moreira');
    await p.getByRole('button', { name: 'Concluir: Montar orçamento para a Padaria Aurora' }).click();
    const f = painel();
    await f.getByRole('button', { name: 'Concluir tarefa' }).click();
    log('RF16 sem descrição', (await f.locator('#' + (await f.locator('textarea').getAttribute('aria-describedby'))).innerText()).split('\n')[0]);
    log('RF16 colaborador no formulário', await f.getByLabel('Colaborador').inputValue());
    await f.locator('textarea').fill('Orçamento dos 3 itens enviado por e-mail, com frete incluso. Cliente vai responder até sexta.');
    await f.locator('figure img').evaluate((i) => i.decode());
    await print(p, 'rf16-formulario-conclusao.png');
    await f.getByRole('button', { name: 'Concluir tarefa' }).click();
    await p.waitForTimeout(400);
    log('RF17 aviso', await toast());
    await p.getByRole('button', { name: /^Concluídas/ }).click();
    await p.waitForTimeout(300);
    log('RF17 cartão', (await p.locator('article', { hasText: 'Padaria Aurora' }).innerText()).match(/Pegou a tarefa:[\s\S]*?Concluiu:\s*\n?[^\n]+/)?.[0].replace(/\n/g, ' '));
    await abrirTarefa('Montar orçamento para a Padaria Aurora');
    log('RF17 painel', (await painel().locator('section', { hasText: 'Tempo de execução' }).first().innerText()).split('\n').filter(Boolean).slice(0, 9).join(' | '));
    await painel().locator('figure img').evaluate((i) => i.decode());
    await print(p, 'rf17-painel-conclusao.png');
    await p.keyboard.press('Escape');
    await sair();
    await entrar('Gestor123');
    await p.goto(BASE + '/quadro', { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    await print(p, 'rf17-quadro-datas.png', true);
    await sair();
  });

  // ---------- RF13: admin ----------
  await passo('RF13 admin', async () => {
    await entrar('admin');
    log('RF13 admin entra em', new URL(p.url()).pathname);
    log('RF13 menu do admin', (await p.locator('aside nav').innerText()).replace(/\n/g, ' | '));
    await print(p, 'rf13-acessos-admin.png', true);
    const [aba] = await Promise.all([ctx.waitForEvent('page'), p.getByRole('button', { name: /Entrar como.*Beatriz Sales/ }).click()]);
    vigiar(aba);
    await aba.waitForURL('**/minhas-tarefas', { timeout: 20000 });
    await aba.waitForTimeout(600);
    log('RF13 nova aba', (await aba.locator('[role=status]').first().innerText()).split('\n')[0]);
    await print(aba, 'rf13-entrar-como-nova-aba.png');
    await aba.getByRole('button', { name: 'Sair e fechar esta aba' }).click();
    await p.getByRole('button', { name: 'Redefinir senha de Alissa Reis' }).click();
    await p.getByRole('button', { name: 'Gerar senha temporária' }).click();
    const temp = await p.getByRole('dialog').locator('code').innerText();
    log('RF13 senha temporária', `${temp.length} caracteres (mostrada só uma vez)`);
    await p.getByRole('button', { name: 'Concluir' }).click();
    await p.reload({ waitUntil: 'networkidle' });
    const registro = (await p.locator('#conteudo').innerText()).split('Registro de acessos')[1];
    log('RF13 registro de acessos', { 'Admin entrou como': registro.includes('Admin entrou como'), 'Admin redefiniu a senha': registro.includes('Admin redefiniu a senha') });
    await print(p, 'rf13-registro-acessos.png', true);
    await sair();
    // a colaboradora entra com a senha temporária e é obrigada a trocar
    await p.getByLabel('Login').fill('alissa.reis');
    await p.getByLabel('Senha', { exact: true }).fill(temp);
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
    await p.getByLabel('Nova senha (mínimo 6 caracteres)').waitFor();
    log('RF13 troca obrigatória', 'tela "nova senha" apareceu');
    await p.getByLabel('Nova senha (mínimo 6 caracteres)').fill('Alissa2026');
    await p.getByLabel('Confirme a nova senha').fill('Alissa2026');
    await p.getByRole('button', { name: 'Salvar e entrar' }).click();
    await p.waitForURL('**/minhas-tarefas');
    log('RF13 depois da troca', await p.locator('#conteudo h1').innerText());
  });

  if (bloqueios.length) console.log('403:', bloqueios.slice(0, 5));
  log('erros de console (fora o 401 esperado)', erros.length ? erros : 'nenhum');
  fs.writeFileSync(path.join(OUT, 'resultados-rf12-17.json'), JSON.stringify({ base: BASE, em: new Date().toISOString(), ...R }, null, 2));
  await b.close();
})();
