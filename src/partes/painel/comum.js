/* Painel · comum: espaço de nomes, sessão de demonstração e ajudantes usados por todas as telas.
 * As telas (telas/*.js) se registram em P.telas; a casca (painel.js) monta tudo no DOMContentLoaded. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { esc, ico } = window.G46ui;
  const { hora, dataCurta, ymd, deYmd, hoje, DIAS_LONGOS, MESES, pad } = G.util;

  // DEMONSTRAÇÃO: as credenciais aparecem na própria tela de login. Não protegem nada; o acesso real vem com o backend.
  P.CREDENCIAIS = Object.freeze({ email: 'equipe@garagem46.demo', senha: 'demonstracao' });
  const CHAVE_SESSAO = 'g46:sessao';
  const DURACAO_SESSAO_MS = 8 * 3600e3;

  // Estado de navegação do painel (não vai para a URL: o painel vive dentro da página do site).
  P.ui = { tela: 'inicio', filtro: 'pendente', busca: '', diaAgenda: ymd(hoje()), periodo: 30 };

  P.ROTAS = [
    { id: 'inicio', titulo: 'Início', icone: 'i-casa' },
    { id: 'agendamentos', titulo: 'Agendamentos', icone: 'i-lista' },
    { id: 'agenda', titulo: 'Agenda', icone: 'i-cal' },
    { id: 'relatorios', titulo: 'Relatórios', icone: 'i-grafico' },
    { id: 'mais', titulo: 'Mais', icone: 'i-pontos' },
  ];

  // ---------- Sessão: 8 h; "lembrar de mim" grava no localStorage, senão no sessionStorage ----------
  P.sessao = {
    ler() {
      for (const loja of [localStorage, sessionStorage]) {
        try {
          const s = JSON.parse(loja.getItem(CHAVE_SESSAO));
          if (s && s.email && Date.parse(s.expiraEm) > Date.now()) return s;
        } catch { /* ignora */ }
      }
      return null;
    },
    entrar(email, lembrar) {
      const s = { email, expiraEm: new Date(Date.now() + DURACAO_SESSAO_MS).toISOString() };
      try { (lembrar ? localStorage : sessionStorage).setItem(CHAVE_SESSAO, JSON.stringify(s)); } catch { /* ignora */ }
      return s;
    },
    sair() {
      try { localStorage.removeItem(CHAVE_SESSAO); sessionStorage.removeItem(CHAVE_SESSAO); } catch { /* ignora */ }
    },
  };

  // ---------- Ajudantes ----------
  const h = {};
  h.maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  h.chave = (a) => a.data + pad(a.hora);
  h.inicioDe = (a) => { const d = deYmd(a.data); d.setHours(a.hora); return d; };
  h.nomeServico = (id) => G.servico(id)?.nome ?? id;
  h.telefone = (d) => (d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}` : d);
  h.origem = (o) => ({ whatsapp: 'via WhatsApp', telefone: 'por telefone', balcao: 'no balcão' }[o] || 'via site');
  h.pill = (status) => `<span class="pill pill-${status}">${G.STATUS[status]}</span>`;
  h.saudacao = () => {
    const hr = new Date().getHours();
    return hr >= 5 && hr < 12 ? 'Bom dia' : hr >= 12 && hr < 18 ? 'Boa tarde' : 'Boa noite';
  };
  h.dataPorExtenso = (d = new Date()) => `${h.maiuscula(DIAS_LONGOS[d.getDay()])}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;

  // US-20: pendente → confirmar/cancelar; confirmado → concluir/não veio/cancelar.
  h.acoes = (a) => {
    const b = [];
    if (a.status === 'pendente') {
      b.push(`<button class="bt bt-lima" data-acao="confirmado" data-id="${a.id}">${ico('i-check')} Confirmar</button>`);
      b.push(`<button class="bt" data-acao="cancelado" data-id="${a.id}">Cancelar</button>`);
    }
    if (a.status === 'confirmado') {
      b.push(`<button class="bt bt-escuro" data-acao="concluido" data-id="${a.id}">${ico('i-check')} Concluir</button>`);
      b.push(`<button class="bt" data-acao="faltou" data-id="${a.id}">Não veio</button>`);
      b.push(`<button class="bt" data-acao="cancelado" data-id="${a.id}">Cancelar</button>`);
    }
    return b.join('');
  };

  // Respostas prontas para o WhatsApp do cliente.
  h.respostas = (a) => {
    const tipos = a.status === 'pendente' ? [['confirmar', 'Mandar confirmação']]
      : a.status === 'confirmado' ? [['lembrete', 'Lembrete'], ['pronta', 'Moto pronta'], ['remarcar', 'Remarcar']] : [];
    return tipos.map(([t, n]) => `<a class="bt bt-whats" href="${G.linkWhats('55' + a.whats, G.RESPOSTAS[t](a))}" target="_blank" rel="noopener">${ico('i-whats')} ${n}</a>`).join('');
  };

  h.cartao = (a, { compacto = false } = {}) => {
    const adds = (a.adicionais || []).map((id) => G.adicional(id)?.nome).filter(Boolean);
    return `<article class="ag ${compacto ? 'ag-compacto' : ''}">
      <div class="ag-topo"><span class="ag-hora">${compacto ? hora(a.hora) : `${dataCurta(a.data)} · ${hora(a.hora)}`}</span>${h.pill(a.status)}</div>
      <p class="ag-nome"><b>${esc(a.nome)}</b> <span>· ${esc(a.moto)}</span></p>
      <p class="ag-servico">${esc(h.nomeServico(a.servico))}${adds.length ? ` <span>+ ${esc(adds.join(', '))}</span>` : ''}</p>
      <p class="ag-rodape"><span>${a.id} · ${a.blocos} h · ${h.origem(a.origem)}</span><b>${G.textoTotal(a)}</b></p>
      ${compacto ? '' : `<p class="ag-fone">${ico('i-whats')} ${h.telefone(a.whats)}</p>`}
      <div class="ag-acoes">${h.acoes(a)}${compacto ? '' : h.respostas(a)}</div>
    </article>`;
  };

  P.h = h;
})();
