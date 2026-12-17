/* Grava o vídeo de demonstração (1920 × 1080, 30 fps, MP4 H.264) usando o site de verdade:
 * um cliente agenda pelo celular e a equipe confirma e organiza a agenda pelo painel no computador.
 *
 * Como funciona: o palco (palco.html) mostra o site em dois iframes (celular e janela de navegador);
 * o roteiro abaixo dirige o site com o Playwright e o "screencast" do Chrome captura cada quadro com o horário.
 * No fim, os quadros viram um vídeo de 30 fps constantes no ffmpeg (sem engasgos de gravação em tempo real).
 *
 * Precisa: Playwright (npm i -D playwright && npx playwright install chromium) e um ffmpeg com libx264.
 * Uso:  node ferramentas/video/gravar-video.js            → video/garagem46-demo.mp4
 *       FFMPEG=C:/caminho/ffmpeg.exe node ferramentas/video/gravar-video.js */
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const RAIZ = path.join(__dirname, '..', '..');
const SAIDA = path.join(RAIZ, 'video', 'garagem46-demo.mp4');
const QUADROS = path.join(require('os').tmpdir(), 'g46-quadros');
const FPS = 30;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

// ---------- Servidor estático (o site precisa de http para o localStorage ser comum aos dois iframes) ----------
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
function servir() {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    const arq = path.join(RAIZ, rel === '/' ? 'index.html' : rel);
    if (!arq.startsWith(RAIZ) || !fs.existsSync(arq) || fs.statSync(arq).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arq)] || 'application/octet-stream' });
    fs.createReadStream(arq).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const srv = await servir();
  const BASE = `http://127.0.0.1:${srv.address().port}`;
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: 'pt-BR' });
  const pagina = await contexto.newPage();
  pagina.on('pageerror', (e) => console.error('erro na página:', e.message));

  await pagina.goto(`${BASE}/ferramentas/video/palco.html`);
  const frameDe = async (sel) => (await pagina.$(sel)).contentFrame();
  await pagina.$eval('[data-cel]', (f, u) => { f.src = u; }, `${BASE}/index.html`);
  await pagina.$eval('[data-pc]', (f, u) => { f.src = u; }, `${BASE}/index.html#admin`);
  await pagina.waitForTimeout(1500);
  const cel = await frameDe('[data-cel]');
  const pc = await frameDe('[data-pc]');
  for (const f of [pagina, cel, pc]) await f.evaluate(() => document.fonts.ready);
  await pc.evaluate(() => document.querySelector('#admin').scrollIntoView());

  const V = (fn, ...args) => pagina.evaluate(([f, a]) => window.V[f](...a), [fn, args]);

  // ---------- Ações com "dedo"/cursor visível ----------
  async function rolarAte(frame, alvo, ms = 750, folga = 0.38) {
    await frame.evaluate(([sel, ms, folga]) => new Promise((ok) => {
      const el = typeof sel === 'string' ? document.querySelector(sel) : null;
      const destino = el ? scrollY + el.getBoundingClientRect().top - innerHeight * folga : sel;
      const de = scrollY, t0 = performance.now();
      const passo = (t) => {
        const p = Math.min(1, (t - t0) / ms);
        const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        scrollTo({ top: de + (destino - de) * e, behavior: 'instant' });
        p < 1 ? requestAnimationFrame(passo) : ok();
      };
      requestAnimationFrame(passo);
    }), [alvo, ms, folga]);
  }

  // Deixa o elemento numa área confortável (fora do cabeçalho e do pé fixo do agendamento).
  async function mostrar(frame, loc) {
    const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, h: innerHeight }; });
    if (r.top < 110 || r.bottom > r.h - 190) {
      const y = await loc.evaluate((el) => scrollY + el.getBoundingClientRect().top + el.offsetHeight / 2);
      await rolarAte(frame, Math.max(0, y - r.h * 0.42), 520);
      await espera(120);
    }
  }

  async function tocar(frame, loc, { antes = 380, depois = 420 } = {}) {
    await mostrar(frame, loc);
    const b = await loc.boundingBox();
    await V('toque', b.x + b.width / 2, b.y + b.height / 2);
    await espera(antes);
    await V('aperta');
    await loc.click();
    await espera(depois);
  }

  async function digitar(frame, loc, texto) {
    await tocar(frame, loc, { antes: 300, depois: 120 });
    await loc.pressSequentially(texto, { delay: 38 });
    await espera(180);
  }

  // ---------- Captura dos quadros ----------
  fs.rmSync(QUADROS, { recursive: true, force: true });
  fs.mkdirSync(QUADROS, { recursive: true });
  const quadros = [];
  const cdp = await contexto.newCDPSession(pagina);
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const arq = path.join(QUADROS, `q${String(quadros.length).padStart(5, '0')}.jpg`);
    fs.writeFileSync(arq, Buffer.from(data, 'base64'));
    quadros.push({ ts: metadata.timestamp, arq });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const inicio = Date.now();
  console.log('gravando…');

  // ================= ROTEIRO =================
  // Abertura
  await espera(300);
  await V('cena', 'abertura', true);
  await espera(2600);
  await V('cena', 'abertura', false);
  await V('classe', 'com-canto');
  await V('legenda', 'Cliente', 'Abre o site<br /><em>no celular</em>', 'Preços claros e o botão de agendar sempre à mão.');
  await V('classe', 'mostra-celular');
  await espera(1500);

  // Passeio rápido pelo site
  await rolarAte(cel, '#servicos', 900, 0.02);
  await V('legenda', 'Cliente', 'Cada serviço com<br /><em>preço e botão</em>', 'O que está incluso, cilindrada e “Agendar este serviço”.');
  await espera(1300);
  await rolarAte(cel, '#resultados', 900, 0.02);
  await espera(900);

  // Agendamento
  await V('legenda', 'Agendamento · 1/5', 'Qual é<br /><em>a moto?</em>', 'Cilindrada em um toque e o modelo.');
  await V('classe', 'com-etapas'); await V('etapas', 5, 0);
  await tocar(cel, cel.locator('[data-flutuante]'), { depois: 900 });
  await tocar(cel, cel.locator('label.opcao-cc').first());
  await digitar(cel, cel.locator('#f-moto'), 'Honda CG 160');
  await tocar(cel, cel.locator('[data-avancar]'), { depois: 650 });

  await V('legenda', 'Agendamento · 2/5', 'Escolhe o<br /><em>serviço</em>', 'Só aparece o que serve para a moto dele.'); await V('etapas', 5, 1);
  await tocar(cel, cel.locator('label.opcao:has(input[value="simples"])'), { depois: 650 });
  await tocar(cel, cel.locator('[data-avancar]'), { depois: 650 });

  await V('legenda', 'Agendamento · 3/5', 'Soma<br /><em>adicionais</em>', 'O total atualiza na hora, no rodapé.'); await V('etapas', 5, 2);
  await tocar(cel, cel.locator('label.opcao:has(input[value="escape"])'), { depois: 500 });
  await tocar(cel, cel.locator('label.opcao:has(input[value="polimento1"])'), { depois: 700 });
  await tocar(cel, cel.locator('[data-avancar]'), { depois: 650 });

  await V('legenda', 'Agendamento · 4/5', 'Dia e<br /><em>horário</em>', 'Só horários livres que comportam o serviço.'); await V('etapas', 5, 3);
  const dia = cel.locator('label.data:has(input:not([disabled]))').nth(1);
  const dataEscolhida = await dia.locator('input').getAttribute('value');
  await tocar(cel, dia, { depois: 550 });
  await tocar(cel, cel.locator('label.horario:has(input:not([disabled]))').first(), { depois: 550 });
  await tocar(cel, cel.locator('[data-avancar]'), { depois: 650 });

  await V('legenda', 'Agendamento · 5/5', 'Nome e<br /><em>WhatsApp</em>', 'Com máscara e validação. Pronto.'); await V('etapas', 5, 4);
  await digitar(cel, cel.locator('#f-nome'), 'Rafael Lima');
  await digitar(cel, cel.locator('#f-whats'), '85999990046');
  await tocar(cel, cel.locator('label.marcar:has(input[name="lgpd"])'), { depois: 300 });
  await tocar(cel, cel.locator('[data-avancar]'), { depois: 900 });
  await V('etapas', 5, 5);
  const codigo = (await cel.locator('.feito-codigo b').textContent()).trim();

  await V('legenda', 'Pronto', 'Horário<br /><em>reservado</em>', `Código ${codigo} e o pedido pronto para enviar no WhatsApp.`);
  await V('escondeToque');
  await espera(1600);
  await rolarAte(cel, '#meus', 900, 0.12);
  await V('legenda', 'Pronto', 'Remarca ou<br /><em>cancela</em>', 'Salva na agenda do celular, remarca ou cancela com botões.');
  await espera(1800);

  // Equipe
  await V('classe', 'com-etapas', false);
  await V('classe', 'sai-celular');
  await V('classe', 'modo-pc');
  await V('legenda', 'Equipe', 'O pedido chega<br /><em>no painel</em>', 'Área da equipe no fim do site, no celular ou no computador.', { pc: true });
  await espera(350);
  await V('classe', 'mostra-janela');
  await espera(1100);
  await tocar(pc, pc.locator('[data-preencher]'), { depois: 350 });
  await tocar(pc, pc.locator('.login-form button[type="submit"]'), { depois: 900 });

  await V('legenda', 'Equipe', 'Confirma com<br /><em>1 clique</em>', 'E manda a confirmação pronta no WhatsApp do cliente.', { pc: true });
  await tocar(pc, pc.locator(`.ag:has-text("${codigo}") [data-acao="confirmado"]`).first(), { depois: 1300 });

  await V('legenda', 'Equipe', 'Agenda do dia,<br /><em>hora a hora</em>', 'Cliente ligou ou chegou no balcão? “+ Agendar” no horário livre.', { pc: true });
  await tocar(pc, pc.locator('.pn-lateral [data-tela="agenda"]'), { depois: 500 });
  await tocar(pc, pc.locator(`[data-dia="${dataEscolhida}"]`), { depois: 600 });
  await tocar(pc, pc.locator('[data-novo-em]').first(), { depois: 400 });
  await digitar(pc, pc.locator('[data-novo-form] input[name="nome"]'), 'Bruno Sales');
  await digitar(pc, pc.locator('[data-novo-form] input[name="whats"]'), '85988880046');
  await digitar(pc, pc.locator('[data-novo-form] input[name="moto"]'), 'Yamaha Fazer 250');
  await tocar(pc, pc.locator('.pill-op:has(input[value="balcao"])'), { depois: 250 });
  await tocar(pc, pc.locator('.pill-op:has(input[value="completa"])'), { depois: 450 });
  await tocar(pc, pc.locator('[data-novo-form] button[type="submit"]'), { depois: 1300 });

  await V('legenda', 'Equipe', 'Faturamento e<br /><em>relatórios</em>', 'Ticket médio, faltas e serviços mais vendidos.', { pc: true });
  await tocar(pc, pc.locator('.pn-lateral [data-tela="relatorios"]'), { depois: 700 });
  await rolarAte(pc, '.pn-cab', 600, 0.05);
  await espera(1400);
  await V('escondeToque');

  // Encerramento
  await V('cena', 'fim', true);
  await espera(3300);
  // ================= FIM DO ROTEIRO =================

  await cdp.send('Page.stopScreencast');
  await espera(200);
  console.log(`${quadros.length} quadros em ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
  await navegador.close();
  srv.close();

  // ---------- Quadros → MP4 com 30 fps constantes ----------
  fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
  const t0 = quadros[0].ts, tFim = quadros[quadros.length - 1].ts + 0.3;
  const ff = spawn(FFMPEG, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    // JPEG do Chrome é "full range": converte para o padrão de vídeo (yuv420p, BT.709) que WhatsApp, Instagram e QuickTime esperam.
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-profile:v', 'high', '-color_range', 'tv',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] });
  let i = 0, n = 0;
  for (let t = t0; t <= tFim; t += 1 / FPS) {
    while (i + 1 < quadros.length && quadros[i + 1].ts <= t) i++;
    if (!ff.stdin.write(fs.readFileSync(quadros[i].arq))) await new Promise((r) => ff.stdin.once('drain', r));
    n++;
  }
  ff.stdin.end();
  await new Promise((ok, erro) => ff.on('close', (c) => (c === 0 ? ok() : erro(new Error('ffmpeg saiu com ' + c)))));
  fs.rmSync(QUADROS, { recursive: true, force: true });
  console.log(`${path.relative(RAIZ, SAIDA)} · ${(n / FPS).toFixed(1)} s · ${(fs.statSync(SAIDA).size / 1e6).toFixed(1)} MB`);
})().catch((e) => { console.error(e); process.exit(1); });
