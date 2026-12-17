/* Topo: abre/fecha o menu no celular e marca a borda ao rolar. */
(function () {
  'use strict';
  const { $, ico } = window.G46ui;
  const topo = $('[data-topo]');
  const menu = $('#menu');
  const botao = $('.menu-abrir');

  function definir(aberto) {
    menu.classList.toggle('aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
    botao.innerHTML = ico(aberto ? 'i-x' : 'i-menu');
  }

  botao.addEventListener('click', () => definir(!menu.classList.contains('aberto')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) definir(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('aberto')) { definir(false); botao.focus(); }
  });
  addEventListener('scroll', () => topo.classList.toggle('rolou', scrollY > 8), { passive: true });
})();
