// Roteiro funcional (RF) e itens de teclado na versão publicada, com o Gemini real.
const { chromium } = require('playwright');
const BASE = 'https://delega-ai-tau.vercel.app';
const OUT = process.env.SAIDA || __dirname; // pasta onde salvar prints e resultados
const R = {};
const log = (k, v) => { R[k] = v; console.log(k, '=>', typeof v === 'string' ? v : JSON.stringify(v)); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const erros = []; p.on('console', (m) => m.type() === 'error' && !/401/.test(m.text()) && erros.push(m.text().slice(0, 160)));
  const passo = async (nome, fn) => { try { await fn(); } catch (e) { log(nome, 'FALHOU: ' + e.message.split('\n')[0]); } };
  async function entrarGestor(senha = '1234') {
    await p.goto(BASE + '/entrar', { waitUntil: 'networkidle' });
    await p.getByLabel('Login').fill('Gestor123'); await p.getByLabel('Senha', { exact: true }).fill(senha);
    await p.getByRole('button', { name: 'Entrar', exact: true }).click();
  }
  async function sair() {
    await p.getByRole('button', { name: /Gestor|Pacheco/ }).first().click();
    await p.getByRole('menuitem', { name: 'Sair' }).click(); await p.waitForURL('**/entrar');
  }
  async function analisarExemplo(nome) {
    const [resp] = await Promise.all([
      p.waitForResponse((r) => r.url().includes('/api/analisar'), { timeout: 70000 }),
      (async () => { await p.getByRole('button', { name: nome, exact: true }).click(); await p.getByRole('button', { name: 'Analisar com IA' }).click(); })(),
    ]);
    const j = await resp.json(); await p.waitForTimeout(800); return j;
  }

  await passo('RF10 senha errada', async () => {
    await entrarGestor('0000'); await p.waitForTimeout(1200);
    log('RF10 senha errada', `${await p.locator('#erro-login').innerText()} | continua em ${new URL(p.url()).pathname}`);
  });
  await passo('RF10 senha certa', async () => {
    await entrarGestor(); await p.waitForURL('**/nova-demanda'); log('RF10 senha certa', new URL(p.url()).pathname);
    await p.getByRole('button', { name: /Redefinir demonstração/ }).click();
    await p.getByRole('button', { name: 'Redefinir', exact: true }).click(); await p.waitForTimeout(800);
  });
  await passo('Pular para o conteúdo', async () => {
    await p.reload({ waitUntil: 'networkidle' }); await p.keyboard.press('Tab');
    const t = await p.evaluate(() => document.activeElement && document.activeElement.textContent.trim());
    const vis = await p.getByText('Pular para o conteúdo').isVisible();
    await p.screenshot({ path: `${OUT}/pular-conteudo.png` });
    log('Pular para o conteúdo', `1º Tab focou "${t}", visível: ${vis}`);
  });
  await passo('RF01/02/03', async () => {
    const j = await analisarExemplo('Orçamento urgente');
    const campo = await p.locator('#comando').inputValue();
    const conf = await p.getByRole('meter', { name: 'Confiança declarada pela IA' }).getAttribute('aria-valuenow');
    log('RF01', `campo preenchido: "${campo}" | análise: ${j.ok ? j.situacao : 'erro ' + j.mensagem}`);
    log('RF02/03', j.ok && j.tarefa ? { titulo: j.tarefa.titulo, prazo: j.tarefa.prazo, prioridade: j.tarefa.prioridade, categoria: j.tarefa.categoria, sugerido: j.sugestao.responsavelId, justificativa: !!j.sugestao.justificativa, confiancaNaTela: conf } : j);
  });
  await passo('RF05 trocar', async () => {
    await p.getByRole('button', { name: 'Trocar responsável' }).click();
    await p.getByRole('radio', { name: /João Pacheco/ }).click();
    await p.getByRole('button', { name: 'Usar este responsável' }).click(); await p.waitForTimeout(400);
    await p.getByRole('button', { name: 'Confirmar', exact: true }).click(); await p.waitForTimeout(800);
    log('RF05 trocar', `toast: ${await p.getByText('Tarefa criada').count() ? 'Tarefa criada' : 'não apareceu'}`);
  });
  await passo('RF05 editar', async () => {
    const j = await analisarExemplo('Post de Natal');
    log('RF05 editar análise', j.ok ? `${j.situacao} ${j.sugestao && j.sugestao.responsavelId} prazo ${j.tarefa && j.tarefa.prazo}` : j.mensagem);
    await p.getByRole('button', { name: 'Editar', exact: true }).click();
    await p.getByLabel('Título').fill('Posts de Natal no Instagram (editado)');
    const prazo = p.getByLabel('Prazo'); if (!(await prazo.inputValue())) await prazo.fill('2026-12-21');
    await p.getByRole('button', { name: 'Aplicar alterações' }).click(); await p.waitForTimeout(400);
    await p.getByRole('button', { name: 'Confirmar', exact: true }).click(); await p.waitForTimeout(800);
    log('RF05 editar', `toast: ${await p.getByText('Tarefa criada').count() ? 'Tarefa criada' : 'não apareceu'}`);
  });
  await passo('RF09', async () => {
    await p.goto(BASE + '/historico', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    const trocou = await p.getByText('Trocou', { exact: true }).count();
    const editou = await p.getByText('Aceitou (editou campos)').count();
    const cards = (await p.locator('main').innerText()).split('\n').slice(0, 20).join(' | ');
    await p.screenshot({ path: `${OUT}/historico-decisoes.png`, fullPage: true });
    log('RF09', { trocou, editou, cards });
  });
  await passo('RF06', async () => {
    await p.goto(BASE + '/quadro', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    const cont = () => p.getByText(/\d+ de \d+ tarefas/).innerText();
    const antes = await cont();
    await p.locator('#filtro-pessoa').selectOption({ label: 'João Pacheco' }); const pessoa = await cont();
    await p.locator('#filtro-prioridade').selectOption({ label: 'Urgente' }); const ambos = await cont();
    await p.getByRole('button', { name: 'Limpar filtros' }).click(); const limpo = await cont();
    const titulo = 'Posts de Natal no Instagram (editado)';
    await p.getByRole('button', { name: `Ações da tarefa ${titulo}` }).click();
    await p.getByRole('menuitem', { name: 'Em andamento' }).click(); await p.waitForTimeout(500);
    const col = await p.locator('section', { has: p.getByRole('heading', { name: /Em andamento/ }) }).getByText(titulo).count();
    await p.screenshot({ path: `${OUT}/quadro.png`, fullPage: true });
    log('RF06', { antes, pessoa, pessoaEUrgente: ambos, limpo, movidaParaEmAndamento: col > 0 });
  });
  await passo('RF07', async () => {
    await p.goto(BASE + '/equipe', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    const m = await p.getByRole('meter', { name: 'Carga de trabalho' }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-valuetext')));
    await p.screenshot({ path: `${OUT}/equipe.png`, fullPage: true });
    log('RF07', m);
  });
  await passo('RF08', async () => {
    await sair();
    await p.getByRole('button', { name: /João Pacheco/ }).click(); await p.waitForURL('**/minhas-tarefas');
    const t = 'Posts de Natal no Instagram (editado)';
    const ini = p.getByRole('button', { name: `Iniciar: ${t}` });
    if (await ini.count()) { await ini.click(); await p.waitForTimeout(400); }
    await p.getByRole('button', { name: `Concluir: ${t}` }).click(); await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/minhas-tarefas.png`, fullPage: true });
    await p.goto(BASE + '/historico', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    const bloqueado = (await p.getByText('Área do gestor').count()) > 0;
    await sair(); await entrarGestor(); await p.waitForURL('**/nova-demanda');
    await p.goto(BASE + '/quadro', { waitUntil: 'networkidle' }); await p.waitForTimeout(600);
    const conc = await p.locator('section', { has: p.getByRole('heading', { name: /Concluída/ }) }).getByText(t).count();
    log('RF08', { concluidaNoQuadroDoGestor: conc > 0, funcionarioEmHistoricoBloqueado: bloqueado });
  });
  log('erros de console', erros);
  await b.close();
})().catch((e) => { console.error('FALHOU:', e.message); process.exit(1); });
