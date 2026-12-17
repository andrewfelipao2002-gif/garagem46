/* Utilitários de interface compartilhados pelas partes (site e painel): escapar HTML, ícones, aviso flutuante,
 * diálogo de confirmação e preços espalhados pela página ([data-preco], [data-preco-add]).
 * O HTML do aviso e do diálogo está na parte "avisos". */
(function () {
  'use strict';
  const G = window.G46;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ico = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}" /></svg>`;
  const precoCurto = (n) => (Number.isInteger(n) ? `R$ ${n}` : G.util.reais(n));

  let timerAviso;
  function avisar(texto) {
    const el = $('[data-toast]');
    if (!el) return;
    el.textContent = texto;
    el.hidden = false;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(() => { el.hidden = true; }, 3800);
  }

  // Sem window.confirm: no navegador interno do Instagram/WhatsApp ele pode devolver false sem mostrar nada.
  function perguntar(titulo, texto, sim = 'Confirmar') {
    const d = $('[data-dialogo]');
    if (!d || typeof d.showModal !== 'function') return Promise.resolve(true);
    $('[data-dialogo-titulo]', d).textContent = titulo;
    $('[data-dialogo-texto]', d).textContent = texto;
    $('[data-dialogo-sim]', d).textContent = sim;
    d.returnValue = '';
    d.showModal();
    return new Promise((ok) => d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true }));
  }

  // Preços citados em textos de várias partes seguem a tabela (que o painel pode editar).
  function atualizarPrecos() {
    const { servicos, adicionais } = G.catalogo();
    for (const el of $$('[data-preco]')) {
      const s = servicos.find((x) => x.id === el.dataset.preco);
      if (s) el.textContent = precoCurto(s.preco);
    }
    for (const el of $$('[data-preco-add]')) {
      const a = adicionais.find((x) => x.id === el.dataset.precoAdd);
      if (a) el.textContent = G.util.reais(a.preco);
    }
  }
  window.addEventListener('g46:dados', atualizarPrecos);
  document.addEventListener('DOMContentLoaded', atualizarPrecos);

  window.G46ui = { $, $$, esc, ico, precoCurto, avisar, perguntar };
})();
