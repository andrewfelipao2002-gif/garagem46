/* Gera os PNGs da marca (assets/marca/) e dos flyers (assets/flyers/) a partir de ferramentas/marca.html e flyer.html.
 * Precisa do Playwright:  npm i -D playwright && npx playwright install chromium
 * Uso:  node ferramentas/gerar-imagens.js */
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
require('./sincronizar-marca.js'); // garante que a folha e os flyers estão com a marca atual

const RAIZ = path.join(__dirname, '..');
const url = (arquivo, busca = '') => 'file:///' + path.join(__dirname, arquivo).split(path.sep).join('/') + busca;

(async () => {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ deviceScaleFactor: 2, viewport: { width: 1400, height: 1000 } });

  // Marca
  fs.mkdirSync(path.join(RAIZ, 'assets/marca'), { recursive: true });
  await pagina.goto(url('marca.html'));
  await pagina.evaluate(() => document.fonts.ready);
  for (const peca of await pagina.locator('[data-exportar]').all()) {
    const nome = await peca.getAttribute('data-exportar');
    const transparente = (await peca.getAttribute('data-transparente')) !== null;
    await peca.screenshot({ path: path.join(RAIZ, `assets/marca/${nome}.png`), omitBackground: transparente });
    console.log(`assets/marca/${nome}.png`);
  }

  // Flyers (A4 em 2×: 2160 × 3056)
  fs.mkdirSync(path.join(RAIZ, 'assets/flyers'), { recursive: true });
  for (const f of ['detalhada', 'simples', 'acima500']) {
    await pagina.goto(url('flyer.html', `?f=${f}`));
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForTimeout(200);
    await pagina.locator('[data-flyer]').screenshot({ path: path.join(RAIZ, `assets/flyers/flyer-${f}.png`) });
    console.log(`assets/flyers/flyer-${f}.png`);
  }

  await navegador.close();
})();
