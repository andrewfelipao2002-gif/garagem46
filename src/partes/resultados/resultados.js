/* Antes e depois: o range invisível por cima da foto move a divisória (mouse, toque e teclado). */
(function () {
  'use strict';
  const { $ } = window.G46ui;
  const comparador = $('[data-comparador]');
  const controle = $('.comparador-controle', comparador);
  controle.addEventListener('input', () => comparador.style.setProperty('--pos', controle.value + '%'));
})();
