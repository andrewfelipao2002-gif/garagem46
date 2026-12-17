/* Botão flutuante: aparece depois que a pessoa passou do hero e some quando o agendamento,
 * o rodapé ou a área da equipe estão na tela (nunca cobre o próprio formulário). */
(function () {
  'use strict';
  const { $ } = window.G46ui;
  const botao = $('[data-flutuante]');
  const naTela = new Set();

  const atualizar = () => botao.classList.toggle('escondido', naTela.size > 0);
  const obs = new IntersectionObserver((entradas) => {
    for (const e of entradas) e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target);
    atualizar();
  }, { threshold: 0.02 });

  ['.hero-acoes', '#agendar', '.rodape', '#admin'].forEach((s) => { const el = $(s); if (el) obs.observe(el); });
})();
