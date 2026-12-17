/* Fonte única da marca: os desenhos em assets/marca/moto-*.svg.
 * Este script copia esses desenhos para dentro de quem precisa deles inline (sprite do site, folha da marca, flyers)
 * e regera o favicon (assets/marca/emblema.svg). Roda sozinho no build e no "npm run marca".
 * Uso:  node ferramentas/sincronizar-marca.js */
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

// Conteúdo de um SVG sem a tag <svg> e sem comentários.
function corpo(rel) {
  return ler(rel)
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n').map((l) => l.trim()).filter(Boolean).join('');
}

const moto = corpo('assets/marca/moto-esportiva.svg');
const street = corpo('assets/marca/moto-street.svg');

// Emblema redondo (favicon, painel, avatar): círculo grafite, aro lima e a moto da logo.
const EMBLEMA_FUNDO = '<circle cx="60" cy="60" r="55" fill="#191A23" stroke="#B9FF66" stroke-width="6" />';
const EMBLEMA_MOTO = { x: 9, y: 33, l: 102 }; // a moto (400 × 220) ocupa 102 de largura
const escala = EMBLEMA_MOTO.l / 400;

const SIMBOLOS = [
  '<!-- marca:inicio (gerado por ferramentas/sincronizar-marca.js a partir de assets/marca/moto-*.svg; não edite aqui) -->',
  `<symbol id="moto" viewBox="0 0 400 220">${moto}</symbol>`,
  `<symbol id="moto-street" viewBox="0 0 400 220">${street}</symbol>`,
  `<symbol id="emblema" viewBox="0 0 120 120">${EMBLEMA_FUNDO}<use href="#moto" x="${EMBLEMA_MOTO.x}" y="${EMBLEMA_MOTO.y}" width="${EMBLEMA_MOTO.l}" height="${(EMBLEMA_MOTO.l * 220) / 400}" /></symbol>`,
  '<!-- marca:fim -->',
].join('\n  ');

const ALVOS = ['src/partes/icones/icones.html', 'ferramentas/marca.html', 'ferramentas/flyer.html'];
const TRECHO = /<!-- marca:inicio[\s\S]*?<!-- marca:fim -->/;

for (const rel of ALVOS) {
  const texto = ler(rel);
  if (!TRECHO.test(texto)) throw new Error(`${rel}: faltam os marcadores <!-- marca:inicio --> ... <!-- marca:fim -->`);
  const novo = texto.replace(TRECHO, () => SIMBOLOS);
  if (novo !== texto) fs.writeFileSync(path.join(RAIZ, rel), novo);
}

// Favicon autônomo (não pode usar <use> de outro arquivo).
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Garagem 46">
  <!-- Gerado por ferramentas/sincronizar-marca.js: emblema redondo com a moto da logo. -->
  ${EMBLEMA_FUNDO}
  <g transform="translate(${EMBLEMA_MOTO.x} ${EMBLEMA_MOTO.y}) scale(${escala})">${moto}</g>
</svg>
`;
fs.writeFileSync(path.join(RAIZ, 'assets/marca/emblema.svg'), favicon);

if (require.main === module) console.log('marca sincronizada · ' + ALVOS.length + ' arquivos + favicon');
