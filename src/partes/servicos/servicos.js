/* Serviços: gera os 5 cards de serviço + o card de adicionais a partir da tabela de preços.
 * O clique em "Agendar este serviço" ([data-agendar]) é tratado pela parte agendamento. */
(function () {
  'use strict';
  const G = window.G46;
  const { $, esc, ico, precoCurto } = window.G46ui;
  const CORES = ['cor-cinza', 'cor-lima', 'cor-escura', 'cor-cinza', 'cor-lima', 'cor-escura'];
  const CC = { todas: 'Todas as cilindradas', ate500: 'Motos até 500cc', acima500: 'Motos acima de 500cc' };

  function titulo(nome) {
    const [primeira, ...resto] = nome.split(' ');
    return resto.length ? `<span>${esc(primeira)}</span><br /><span>${esc(resto.join(' '))}</span>` : `<span>${esc(nome)}</span>`;
  }

  function render() {
    const { servicos, adicionais } = G.catalogo();
    const cards = servicos.map((s, i) => `
      <article class="servico ${CORES[i]}">
        <div class="servico-topo">
          <div><h3>${titulo(s.nome)}</h3><span class="servico-cc">${CC[s.cc]}</span></div>
          <p class="servico-preco"><small>${s.aPartir ? 'a partir de' : 'por'}</small><b>${precoCurto(s.preco)}</b></p>
        </div>
        <p class="servico-resumo">${esc(s.resumo)}</p>
        <details><summary>O que está incluso</summary><ul>${s.itens.map((t) => `<li>${ico('i-check')}${esc(t)}</li>`).join('')}</ul></details>
        <a class="botao botao-grande servico-botao ${i % 3 === 2 ? 'botao-lima' : 'botao-escuro'}" href="#agendar" data-agendar="${s.id}" aria-label="Agendar ${esc(s.nome)}">${ico('i-cal')} Agendar este serviço</a>
      </article>`);

    const menor = Math.min(...adicionais.map((a) => a.preco));
    cards.push(`
      <article class="servico ${CORES[5]}">
        <div class="servico-topo">
          <div><h3><span>Serviços</span><br /><span>adicionais</span></h3><span class="servico-cc">Somam a qualquer lavagem</span></div>
          <p class="servico-preco"><small>a partir de</small><b>${precoCurto(menor)}</b></p>
        </div>
        <p class="servico-resumo">Polimento, clareamento do bacalhau, revitalização de escape e mais.</p>
        <a class="botao botao-grande servico-botao botao-lima" href="#adicionais">Ver e somar adicionais ${ico('i-seta')}</a>
      </article>`);

    $('[data-servicos]').innerHTML = cards.join('');
  }

  window.addEventListener('g46:dados', render);
  render();
})();
