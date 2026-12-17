/* Como funciona: só um passo aberto por vez. */
(function () {
  'use strict';
  const { $$ } = window.G46ui;
  const passos = $$('[data-passos] details');
  passos.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) passos.forEach((outro) => { if (outro !== d) outro.open = false; });
  }));
})();
