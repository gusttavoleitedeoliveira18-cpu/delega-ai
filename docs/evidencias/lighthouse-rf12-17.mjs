import puppeteer from 'puppeteer-core';
import { navigation, snapshot } from 'lighthouse';
import desktop from 'lighthouse/core/config/desktop-config.js';
import fs from 'fs';
const BASE = process.env.BASE || 'http://localhost:3100';
const OUT = process.env.SAIDA;
const browser = await puppeteer.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', headless: true, args: ['--no-sandbox'] });
const resultados = {};
async function entrar(page, login) {
  await page.goto(BASE + '/entrar', { waitUntil: 'networkidle0' });
  await page.type('#login', login); await page.type('#senha', '1234');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}), page.click('button[type=submit]')]);
  await new Promise((r) => setTimeout(r, 1500));
}
const notas = (lhr) => Object.fromEntries(Object.entries(lhr.categories).map(([k, c]) => [k, Math.round(c.score * 100)]));
const falhas = (lhr) => Object.values(lhr.audits).filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary').map((a) => a.id);
for (const [modo, cfg] of [['desktop', desktop], ['mobile', undefined]]) {
  for (const [login, rotas] of [['admin', ['/acessos']], ['Gestor123', ['/pendencias']], ['beatriz.sales', ['/minhas-tarefas', '/perfil']]]) {
    const page = await browser.newPage();
    await entrar(page, login);
    for (const rota of rotas) {
      const r = await navigation(page, BASE + rota, { config: cfg, flags: { disableStorageReset: true, onlyCategories: ['performance', 'accessibility', 'best-practices'] } });
      resultados[`${modo} ${rota}`] = { ...notas(r.lhr), url_final: r.lhr.finalDisplayedUrl.replace(BASE, ''), LCP: r.lhr.audits['largest-contentful-paint'].displayValue, CLS: r.lhr.audits['cumulative-layout-shift'].displayValue, falhas: falhas(r.lhr) };
      if (rota === '/acessos') fs.writeFileSync(`${OUT}/lighthouse-acessos-${modo}.html`, r.report);
      console.log(modo, rota, JSON.stringify(resultados[`${modo} ${rota}`]));
    }
    if (login === 'beatriz.sales' && modo === 'desktop') {
      // formulário de conclusão aberto (acessibilidade do diálogo)
      await page.goto(BASE + '/minhas-tarefas', { waitUntil: 'networkidle0' });
      await page.click('button[aria-label^="Iniciar: "]');
      await new Promise((r) => setTimeout(r, 500));
      await page.click('button[aria-label^="Concluir: "]');
      await new Promise((r) => setTimeout(r, 800));
      const s = await snapshot(page, { config: cfg, flags: { onlyCategories: ['accessibility', 'best-practices'] } });
      resultados['desktop formulário de conclusão (snapshot)'] = { ...notas(s.lhr), falhas: falhas(s.lhr) };
      fs.writeFileSync(`${OUT}/lighthouse-formulario-conclusao.html`, s.report);
      console.log('formulário', JSON.stringify(resultados['desktop formulário de conclusão (snapshot)']));
    }
    await page.close();
  }
}
fs.writeFileSync(`${OUT}/lighthouse-rf12-17.json`, JSON.stringify(resultados, null, 2));
await browser.close();
