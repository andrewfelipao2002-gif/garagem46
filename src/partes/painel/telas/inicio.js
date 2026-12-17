/* Painel · Início: o que pede atenção, agenda de hoje, números do momento e faturamento dos últimos 7 dias. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { ico } = window.G46ui;
  const { reais, ymd, deYmd, hoje, somarDias, dataCurta, DIAS_CURTOS } = G.util;
  const ATIVOS = ['pendente', 'confirmado'];

  P.telas.inicio = {
    render() {
      const { h } = P;
      const lista = G.agendamentos();
      const agora = new Date();
      const hj = ymd(hoje());
      const em7 = ymd(somarDias(hoje(), 7));
      const ha30 = ymd(somarDias(hoje(), -30));

      const pendentes = lista.filter((a) => a.status === 'pendente' && a.data >= hj).sort((a, b) => h.chave(a).localeCompare(h.chave(b)));
      const deHoje = lista.filter((a) => a.data === hj && a.status !== 'cancelado').sort((a, b) => a.hora - b.hora);
      const proximos = lista.filter((a) => a.data > hj && a.data <= em7 && ATIVOS.includes(a.status));
      const realizado = lista.filter((a) => a.status === 'concluido' && a.data >= ha30 && a.data <= hj).reduce((t, a) => t + a.total, 0);
      const agendado = lista.filter((a) => ATIVOS.includes(a.status) && h.inicioDe(a) >= agora).reduce((t, a) => t + a.total, 0);

      const porDia = Array.from({ length: 7 }, (_, i) => {
        const d = ymd(somarDias(hoje(), i - 6));
        return { d, v: lista.filter((a) => a.data === d && a.status === 'concluido').reduce((t, a) => t + a.total, 0) };
      });
      const max = Math.max(1, ...porDia.map((x) => x.v));

      return `
        <p class="pn-sub">${h.dataPorExtenso()}</p>
        <div class="kpis">
          <div class="kpi"><span>Hoje</span><b>${deHoje.length}</b><small>agendamentos</small></div>
          <div class="kpi"><span>Próximos 7 dias</span><b>${proximos.length}</b><small>pendentes + confirmados</small></div>
          <div class="kpi kpi-lima"><span>Realizado (30 dias)</span><b>${reais(realizado)}</b><small>lavagens concluídas</small></div>
          <div class="kpi"><span>Agendado a receber</span><b>${reais(agendado)}</b><small>valor estimado</small></div>
        </div>
        <div class="pn-grade">
          <section class="pn-card ${pendentes.length ? 'pn-card-atencao' : ''}">
            <div class="pn-card-topo"><h3>${ico('i-alerta')} Pede atenção</h3><span class="contador">${pendentes.length}</span></div>
            <p class="pn-card-sub">${pendentes.length ? 'Agendamentos esperando a sua confirmação.' : 'Nada pendente. Tudo confirmado!'}</p>
            <div class="ag-lista">${pendentes.slice(0, 4).map((a) => h.cartao(a)).join('')}</div>
            ${pendentes.length > 4 ? `<button class="bt bt-link" data-ir-tela="agendamentos" data-filtro="pendente">Ver todos os ${pendentes.length} pendentes</button>` : ''}
          </section>
          <section class="pn-card">
            <div class="pn-card-topo"><h3>${ico('i-cal')} Agenda de hoje</h3><span class="contador">${deHoje.length}</span></div>
            ${deHoje.length ? `<div class="ag-lista">${deHoje.map((a) => h.cartao(a, { compacto: true })).join('')}</div>` : '<p class="pn-vazio">Nenhuma moto marcada para hoje.</p>'}
            <button class="bt bt-link" data-ir-tela="agenda">Abrir a agenda</button>
          </section>
          <section class="pn-card pn-card-largo">
            <div class="pn-card-topo"><h3>${ico('i-grafico')} Faturamento realizado · últimos 7 dias</h3></div>
            <div class="barras" role="img" aria-label="Faturamento por dia: ${porDia.map((x) => `${dataCurta(x.d)} ${reais(x.v)}`).join('; ')}">
              ${porDia.map((x) => {
                const d = deYmd(x.d);
                return `<div class="barra-col"><span class="barra-valor">${x.v ? reais(x.v).replace(',00', '') : ''}</span><span class="barra" style="--h:${(x.v / max) * 100}%"></span><span class="barra-rotulo">${DIAS_CURTOS[d.getDay()]}<br />${d.getDate()}</span></div>`;
              }).join('')}
            </div>
          </section>
        </div>`;
    },
  };
})();
