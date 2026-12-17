/* Adicionais: cards gerados da tabela de preços (que o painel pode editar).
 * Cada card tem um botão liga/desliga ([data-agendar-add] + data-ficar) tratado pela parte agendamento,
 * que avisa o que está escolhido pelo evento "g46:selecao" (assim o botão mostra "Adicionado"). */
(function () {
  'use strict';
  const G = window.G46;
  const { $, esc, ico } = window.G46ui;
  let selecao = { adicionais: [], inclusos: [], servico: null };

  function render() {
    $('[data-adicionais]').innerHTML = G.catalogo().adicionais.map((a) => {
      const incluso = selecao.inclusos.includes(a.id);
      const marcado = selecao.adicionais.includes(a.id);
      const rotulo = incluso ? `${ico('i-check')} Já incluso na ${esc(selecao.servico)}` : marcado ? `${ico('i-check')} Adicionado` : '+ Adicionar';
      return `
      <article class="adicional${marcado ? ' adicional-marcado' : ''}">
        <p class="adicional-preco">${G.util.reais(a.preco).replace(',00', '')}</p>
        <h3>${esc(a.nome)}</h3>
        <button type="button" class="botao adicional-botao ${marcado || incluso ? 'botao-linha' : 'botao-escuro'}" data-agendar-add="${a.id}" data-ficar aria-label="${marcado ? 'Remover' : 'Adicionar'} ${esc(a.nome)}"
          aria-pressed="${marcado}" ${incluso ? 'disabled' : ''}>${rotulo}</button>
      </article>`;
    }).join('');
  }

  window.addEventListener('g46:selecao', (e) => { selecao = e.detail; render(); });
  window.addEventListener('g46:dados', render);
  render();
})();
