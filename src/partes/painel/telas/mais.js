/* Painel · Mais: tabela de preços editável (reflete no site na hora), regras da agenda, restaurar dados e sair. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { esc, ico, avisar, perguntar } = window.G46ui;

  const campo = (tipo, x) => `<label class="preco-campo">
    <span>${esc(x.nome)}${x.aPartir ? ' <small>(a partir de)</small>' : ''}</span>
    <span class="preco-input">R$ <input type="number" min="0" step="1" inputmode="numeric" name="${tipo}:${x.id}" value="${x.preco}" /></span></label>`;

  P.telas.mais = {
    render(sessao) {
      const { servicos, adicionais } = G.catalogo();
      return `
        <div class="pn-grade">
          <section class="pn-card pn-card-largo">
            <div class="pn-card-topo"><h3>Tabela de preços</h3></div>
            <p class="pn-card-sub">Mudou aqui, muda na hora no site (cards, agendamento e totais). Agendamentos já feitos mantêm o valor combinado.</p>
            <form class="precos" data-precos>
              <fieldset><legend>Serviços</legend>${servicos.map((s) => campo('servicos', s)).join('')}</fieldset>
              <fieldset><legend>Adicionais</legend>${adicionais.map((a) => campo('adicionais', a)).join('')}</fieldset>
              <div class="precos-botoes">
                <button class="bt bt-escuro" type="submit">Salvar preços</button>
                <button class="bt" type="button" data-precos-padrao>Voltar aos preços originais</button>
              </div>
            </form>
          </section>
          <section class="pn-card">
            <div class="pn-card-topo"><h3>Regras da agenda</h3></div>
            <ul class="regras">
              <li><b>Funcionamento:</b> seg–sex 8h–12h e 13h–18h; sáb 8h–12h</li>
              <li><b>Antecedência mínima:</b> ${G.ANTECEDENCIA_MIN_H} h · <b>janela:</b> ${G.JANELA_DIAS} dias</li>
              <li><b>Capacidade:</b> 1 moto por horário</li>
              <li><b>Duração:</b> ${servicos.map((s) => `${s.nome.replace('Lavagem ', '')} ${s.blocos} h`).join(' · ')} · polimento +1 h</li>
              <li><b>Tolerância de atraso:</b> ${G.TOLERANCIA_MIN} min</li>
            </ul>
            <p class="pn-card-sub">Na versão final estas regras ficam editáveis aqui.</p>
          </section>
          <section class="pn-card">
            <div class="pn-card-topo"><h3>Dados de exemplo</h3></div>
            <p class="pn-card-sub">Apaga o que foi feito nesta demonstração (agendamentos, bloqueios e preços) e volta ao começo.</p>
            <button class="bt" data-restaurar>Restaurar dados de exemplo</button>
            <hr />
            <p class="pn-card-sub">Conectado como <b>${esc(sessao.email)}</b></p>
            <button class="bt" data-sair>${ico('i-sair')} Sair</button>
          </section>
        </div>`;
    },

    async aoClicar(t) {
      if (t.hasAttribute('data-precos-padrao')) {
        if (!(await perguntar('Voltar aos preços originais?', 'Os preços dos materiais de divulgação voltam a valer no site.', 'Voltar'))) return;
        G.salvarPrecos({ servicos: {}, adicionais: {} });
        avisar('Preços originais restaurados.');
      }
      if (t.hasAttribute('data-restaurar')) {
        if (!(await perguntar('Restaurar os dados de exemplo?', 'Agendamentos, bloqueios e preços desta demonstração voltam ao começo.', 'Restaurar'))) return;
        G.restaurarExemplo();
        avisar('Dados de exemplo restaurados.');
      }
    },

    aoEnviar(form) {
      if (!form.matches('[data-precos]')) return;
      const precos = { servicos: {}, adicionais: {} };
      for (const inp of form.querySelectorAll('input')) {
        const [tipo, id] = inp.name.split(':');
        const v = Math.round(Number(inp.value));
        if (Number.isFinite(v) && v >= 0) precos[tipo][id] = v;
      }
      G.salvarPrecos(precos);
      avisar('Preços salvos. O site já mostra os novos valores.');
    },
  };
})();
