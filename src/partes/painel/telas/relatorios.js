/* Painel · Relatórios: faturamento realizado, ticket médio, faltas, serviços e adicionais mais vendidos, origem. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { $, esc } = window.G46ui;
  const { reais, ymd, deYmd, hoje, somarDias, DIAS_CURTOS } = G.util;

  // Barras horizontais simples, com o valor escrito (o gráfico nunca é a única fonte do número).
  function hbarras(itens, valor, rotulo) {
    const max = Math.max(1, ...itens.map(valor));
    return `<ul class="hbarras">${itens.map((x) => `<li>
      <span class="hb-nome">${esc(x.nome)}</span>
      <span class="hb-trilho"><span style="width:${(valor(x) / max) * 100}%"></span></span>
      <span class="hb-valor">${rotulo(x)}</span></li>`).join('')}</ul>`;
  }

  P.telas.relatorios = {
    render() {
      const { ui } = P;
      const ate = ymd(hoje());
      const de = ymd(somarDias(hoje(), -ui.periodo + 1));
      const noPeriodo = G.agendamentos().filter((a) => a.data >= de && a.data <= ate);
      const concl = noPeriodo.filter((a) => a.status === 'concluido');
      const faltas = noPeriodo.filter((a) => a.status === 'faltou').length;
      const fat = concl.reduce((t, a) => t + a.total, 0);
      const ticket = concl.length ? fat / concl.length : 0;
      const taxaFalta = concl.length + faltas ? (faltas / (concl.length + faltas)) * 100 : 0;

      const { servicos, adicionais } = G.catalogo();
      const porServico = servicos.map((s) => {
        const desse = concl.filter((a) => a.servico === s.id);
        return { nome: s.nome, v: desse.reduce((t, a) => t + a.total, 0), n: desse.length };
      }).sort((a, b) => b.v - a.v);
      const porAdicional = adicionais.map((x) => ({
        nome: x.nome,
        n: concl.filter((a) => (a.adicionais || []).includes(x.id) && !G.servico(a.servico).inclusos.includes(x.id)).length,
      })).sort((a, b) => b.n - a.n);
      const porDia = [1, 2, 3, 4, 5, 6].map((w) => ({ nome: DIAS_CURTOS[w], n: concl.filter((a) => deYmd(a.data).getDay() === w).length }));
      const maxDia = Math.max(1, ...porDia.map((x) => x.n));
      const doSite = noPeriodo.filter((a) => a.origem === 'site').length;
      const pctSite = noPeriodo.length ? Math.round((doSite / noPeriodo.length) * 100) : 0;

      return `
        <div class="filtros" aria-label="Período">
          ${[7, 30, 90].map((p) => `<button class="chip" aria-pressed="${ui.periodo === p}" data-periodo="${p}">Últimos ${p} dias</button>`).join('')}
        </div>
        <div class="kpis">
          <div class="kpi kpi-lima"><span>Faturamento realizado</span><b>${reais(fat)}</b><small>só lavagens concluídas</small></div>
          <div class="kpi"><span>Lavagens concluídas</span><b>${concl.length}</b><small>no período</small></div>
          <div class="kpi"><span>Ticket médio</span><b>${reais(ticket)}</b><small>por moto</small></div>
          <div class="kpi ${taxaFalta > 10 ? 'kpi-alerta' : ''}"><span>Não compareceram</span><b>${taxaFalta.toFixed(0)}%</b><small>meta: abaixo de 10%</small></div>
        </div>
        <div class="pn-grade">
          <section class="pn-card"><div class="pn-card-topo"><h3>Faturamento por serviço</h3></div>
            ${hbarras(porServico, (x) => x.v, (x) => `${reais(x.v).replace(',00', '')} · ${x.n}`)}</section>
          <section class="pn-card"><div class="pn-card-topo"><h3>Adicionais mais vendidos</h3></div>
            ${hbarras(porAdicional, (x) => x.n, (x) => x.n)}</section>
          <section class="pn-card"><div class="pn-card-topo"><h3>Movimento por dia da semana</h3></div>
            <div class="barras barras-baixas">${porDia.map((x) => `<div class="barra-col"><span class="barra-valor">${x.n}</span><span class="barra" style="--h:${(x.n / maxDia) * 100}%"></span><span class="barra-rotulo">${x.nome}</span></div>`).join('')}</div>
          </section>
          <section class="pn-card"><div class="pn-card-topo"><h3>De onde vêm os agendamentos</h3></div>
            <div class="origem">
              <div class="origem-anel" style="--p:${pctSite}"><b>${pctSite}%</b><small>pelo site</small></div>
              <ul><li><i class="leg leg-lima"></i> Site: ${doSite}</li><li><i class="leg leg-escura"></i> WhatsApp: ${noPeriodo.length - doSite}</li></ul>
            </div>
            <p class="pn-card-sub">Meta do projeto: 40% pelo site em 3 meses.</p>
          </section>
        </div>`;
    },

    aoClicar(t) {
      if (!t.dataset.periodo) return;
      P.ui.periodo = Number(t.dataset.periodo);
      P.montar();
      $(`[data-periodo="${t.dataset.periodo}"]`, P.raiz)?.focus();
    },
  };
})();
