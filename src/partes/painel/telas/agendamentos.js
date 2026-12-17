/* Painel · Agendamentos: filtros por situação, busca, cartões com ações e respostas prontas, exportar CSV. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { $, esc, ico, avisar } = window.G46ui;
  const { ymd, hoje, hora } = G.util;
  const LIMITE = 60;

  const FILTROS = [
    ['pendente', 'Pendentes', (a) => a.status === 'pendente'],
    ['confirmado', 'Confirmados', (a) => a.status === 'confirmado'],
    ['hoje', 'Hoje', (a) => a.data === ymd(hoje())],
    ['concluido', 'Concluídos', (a) => a.status === 'concluido'],
    ['perdidos', 'Cancelados e faltas', (a) => a.status === 'cancelado' || a.status === 'faltou'],
    ['todos', 'Todos', () => true],
  ];

  function exportarCsv() {
    const { h } = P;
    const cab = ['codigo', 'data', 'hora', 'cliente', 'whatsapp', 'moto', 'cilindrada', 'servico', 'adicionais', 'total', 'a_partir_de', 'status', 'origem'];
    const cel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const linhas = G.agendamentos().sort((a, b) => h.chave(a).localeCompare(h.chave(b))).map((a) => [
      a.id, a.data, hora(a.hora), a.nome, a.whats, a.moto, G.textoCc(a.cc), h.nomeServico(a.servico), G.descreverAdicionais(a),
      String(a.total).replace('.', ','), a.aPartir ? 'sim' : 'não', G.STATUS[a.status], a.origem,
    ].map(cel).join(';'));
    // ";" e BOM: abre certo no Excel em português.
    const blob = new Blob(['﻿' + [cab.join(';'), ...linhas].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: `agendamentos-garagem46-${ymd(new Date())}.csv` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    avisar('CSV gerado.');
  }

  P.telas.agendamentos = {
    render() {
      const { ui, h } = P;
      const lista = G.agendamentos();
      const filtro = (FILTROS.find((f) => f[0] === ui.filtro) || FILTROS[0])[2];
      const termo = ui.busca.trim().toLowerCase();
      const achados = lista.filter(filtro).filter((a) => !termo || [a.id, a.nome, a.moto, a.whats, h.nomeServico(a.servico)].join(' ').toLowerCase().includes(termo));
      const proximosPrimeiro = ['pendente', 'confirmado', 'hoje'].includes(ui.filtro);
      achados.sort((a, b) => (proximosPrimeiro ? 1 : -1) * h.chave(a).localeCompare(h.chave(b)));

      return `
        <div class="filtros" aria-label="Filtrar agendamentos">
          ${FILTROS.map(([id, nome, f]) => `<button class="chip" aria-pressed="${ui.filtro === id}" data-filtro="${id}">${nome} <span>${lista.filter(f).length}</span></button>`).join('')}
        </div>
        <div class="pn-barra-ferr">
          <label class="busca">${ico('i-lupa')}<span class="visualmente-oculto">Buscar agendamento</span>
            <input type="search" placeholder="Nome, moto, código…" value="${esc(ui.busca)}" data-busca /></label>
          <button class="bt bt-lima" data-ir-tela="agenda">+ Novo agendamento</button>
          <button class="bt" data-csv>${ico('i-baixar')} Exportar CSV</button>
        </div>
        <p class="pn-sub" aria-live="polite">${achados.length} ${achados.length === 1 ? 'agendamento' : 'agendamentos'}</p>
        <div class="ag-lista ag-lista-grade">${achados.slice(0, LIMITE).map((a) => h.cartao(a)).join('') || '<p class="pn-vazio">Nada por aqui com esse filtro.</p>'}</div>
        ${achados.length > LIMITE ? `<p class="pn-sub">Mostrando os ${LIMITE} primeiros. Use a busca para refinar.</p>` : ''}`;
    },

    aoClicar(t) {
      if (t.matches('.chip[data-filtro]')) { P.ui.filtro = t.dataset.filtro; P.montar(); $(`[data-filtro="${t.dataset.filtro}"]`, P.raiz)?.focus(); }
      if (t.hasAttribute('data-csv')) exportarCsv();
    },

    aoDigitar(campo) {
      if (!campo.matches('[data-busca]')) return;
      P.ui.busca = campo.value;
      const pos = campo.selectionStart;
      P.montar();
      const novo = $('[data-busca]', P.raiz);
      novo.focus();
      novo.setSelectionRange(pos, pos);
    },
  };
})();
