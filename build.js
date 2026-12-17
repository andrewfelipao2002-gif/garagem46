/* Monta o index.html a partir das partes.
 *
 *   src/index.html                 esqueleto da página, com <!-- incluir: nome --> no lugar de cada parte
 *   src/partes/<nome>/<nome>.html  HTML da parte
 *   src/partes/<nome>/**.css       CSS da parte  → entra no <head>, onde está <!-- estilos-das-partes -->
 *   src/partes/<nome>/**.js        JS da parte   → entra no fim, onde está <!-- scripts-das-partes -->
 *
 * Uso:  node build.js            gera index.html uma vez
 *       node build.js --watch    gera de novo a cada arquivo salvo em src/
 *
 * Os CSS e JS são ligados pelos próprios arquivos (sem juntar), então o que você edita é o que o navegador carrega.
 * Os scripts das partes não dependem da ordem entre si: cada um só usa window.G46 / window.G46ui (carregados antes,
 * em src/compartilhado) e o que precisa rodar depois de tudo espera o DOMContentLoaded. */
'use strict';
const fs = require('fs');
const path = require('path');

// A marca (motos e emblema) é copiada de assets/marca/*.svg para o sprite antes de montar.
require('./ferramentas/sincronizar-marca.js');

const RAIZ = __dirname;
const SRC = path.join(RAIZ, 'src');
const PARTES = path.join(SRC, 'partes');
const SAIDA = path.join(RAIZ, 'index.html');
const INCLUIR = /^([ \t]*)<!--\s*incluir:\s*([a-z0-9-]+)\s*-->/gim;

// Arquivos com a extensão, dentro da pasta (e subpastas), em ordem alfabética: primeiro os da raiz da parte.
function listar(pasta, ext) {
  if (!fs.existsSync(pasta)) return [];
  const itens = fs.readdirSync(pasta, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const arquivos = itens.filter((i) => i.isFile() && i.name.endsWith(ext)).map((i) => path.join(pasta, i.name));
  const subpastas = itens.filter((i) => i.isDirectory()).flatMap((i) => listar(path.join(pasta, i.name), ext));
  return [...arquivos, ...subpastas];
}

const relativo = (arquivo) => path.relative(RAIZ, arquivo).split(path.sep).join('/');
const recuar = (texto, recuo) => texto.trimEnd().split('\n').map((l) => (l ? recuo + l : l)).join('\n');

function montar() {
  const esqueleto = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
  const usadas = [];

  const corpo = esqueleto.replace(INCLUIR, (_, recuo, nome) => {
    const arquivo = path.join(PARTES, nome, `${nome}.html`);
    if (!fs.existsSync(arquivo)) throw new Error(`Parte "${nome}" sem ${relativo(arquivo)}`);
    usadas.push(nome);
    return `${recuo}<!-- parte: ${nome} -->\n${recuar(fs.readFileSync(arquivo, 'utf8'), recuo)}`;
  });

  const estilos = usadas.flatMap((n) => listar(path.join(PARTES, n), '.css'));
  const scripts = usadas.flatMap((n) => listar(path.join(PARTES, n), '.js'));

  const html = corpo
    .replace(/^([ \t]*)<!--\s*estilos-das-partes\s*-->/m, (_, r) => estilos.map((f) => `${r}<link rel="stylesheet" href="${relativo(f)}" />`).join('\n'))
    .replace(/^([ \t]*)<!--\s*scripts-das-partes\s*-->/m, (_, r) => scripts.map((f) => `${r}<script src="${relativo(f)}"></script>`).join('\n'))
    .replace(/<!doctype html>/i, '<!doctype html>\n<!-- GERADO por build.js a partir de src/. Não edite aqui: edite src/ e rode "node build.js". -->');

  fs.writeFileSync(SAIDA, html);
  console.log(`index.html gerado · ${usadas.length} partes · ${estilos.length} CSS · ${scripts.length} JS`);
}

montar();

if (process.argv.includes('--watch')) {
  let timer;
  console.log('Observando src/ … (Ctrl+C para sair)');
  fs.watch(SRC, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { montar(); } catch (e) { console.error('Erro:', e.message); }
    }, 120);
  });
}
