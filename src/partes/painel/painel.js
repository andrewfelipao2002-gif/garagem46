/* Painel · casca: menu lateral (computador), barra de abas (celular), troca de tela e ações comuns.
 * Cada tela (telas/*.js) registra em P.telas[id] = { render(sessao), aoClicar?(alvo), aoEnviar?(form), aoDigitar?(campo) }. */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { $, ico, avisar, perguntar } = window.G46ui;
  const { hora, dataCurta } = G.util;
  let raiz;

  function montarCasca(sessao) {
    const { ui, h } = P;
    const link = (r, cls) => `<a href="#admin" class="${cls}" data-tela="${r.id}" ${ui.tela === r.id ? 'aria-current="page"' : ''}><span class="${cls}-ic">${ico(r.icone)}</span><span>${r.titulo}</span></a>`;
    const rota = P.ROTAS.find((r) => r.id === ui.tela);
    const titulo = ui.tela === 'inicio' ? `${h.saudacao()}, equipe!` : rota.titulo;
    raiz.className = 'painel painel-logado';
    raiz.innerHTML = `
      <aside class="pn-lateral" aria-label="Menu do painel">
        <p class="pn-marca"><svg aria-hidden="true"><use href="#emblema" /></svg><span><b>Painel</b><small>Garagem 46</small></span></p>
        <nav aria-label="Telas do painel">${P.ROTAS.map((r) => link(r, 'pn-link')).join('')}</nav>
        <div class="pn-lateral-pe">
          <a class="pn-link" href="#inicio"><span class="pn-link-ic">${ico('i-seta')}</span><span>Ver o site</span></a>
          <button type="button" class="pn-link" data-sair><span class="pn-link-ic">${ico('i-sair')}</span><span>Sair</span></button>
        </div>
      </aside>
      <div class="pn-corpo">
        <header class="pn-topo">
          <p class="pn-marca"><svg aria-hidden="true"><use href="#emblema" /></svg><b>Painel</b></p>
          <button type="button" class="pn-topo-acao" data-sair>${ico('i-sair')} Sair</button>
        </header>
        <div class="pn-tela">
          <div class="pn-cab"><h2 tabindex="-1">${titulo}</h2><span class="selo-demo">dados de exemplo</span></div>
          <div class="pn-palco">${P.telas[ui.tela].render(sessao)}</div>
        </div>
        <nav class="pn-abas" aria-label="Telas do painel">${P.ROTAS.map((r) => link(r, 'pn-aba')).join('')}</nav>
      </div>`;
  }

  function montar() {
    const s = P.sessao.ler();
    if (s) montarCasca(s);
    else P.montarLogin(raiz, () => { P.ui.tela = 'inicio'; montar(); $('.pn-cab h2', raiz)?.focus(); });
  }
  P.montar = () => montar();

  P.trocarTela = function (id) {
    P.ui.tela = id;
    montar();
    $('.pn-cab h2', raiz)?.focus({ preventScroll: true });
    if (raiz.getBoundingClientRect().top < 0) raiz.scrollIntoView({ block: 'start' });
  };

  // Ações de status, presentes em várias telas (cartões de agendamento).
  async function mudarStatus(id, status) {
    const a = G.agendamentos().find((x) => x.id === id);
    if (!a) return;
    const verbo = { confirmado: 'confirmar', concluido: 'concluir', faltou: 'marcar como não compareceu', cancelado: 'cancelar' }[status];
    if (status === 'cancelado' || status === 'faltou') {
      const ok = await perguntar(
        `${P.h.maiuscula(verbo)} ${a.id}?`,
        `${a.nome} · ${dataCurta(a.data)} às ${hora(a.hora)}. ${status === 'cancelado' ? 'O horário volta a ficar livre no site.' : 'Isso entra na taxa de não comparecimento.'}`,
        P.h.maiuscula(verbo),
      );
      if (!ok) return;
    }
    G.mudarStatus(id, status);
    avisar(`${a.id}: ${G.STATUS[status].toLowerCase()}${status === 'confirmado' ? '. Mande a confirmação no WhatsApp.' : '.'}`);
  }

  function ligarEventos() {
    // Com o login à mostra, os eventos são do próprio formulário de login (login.js).
    const logado = () => raiz.classList.contains('painel-logado');
    raiz.addEventListener('click', async (e) => {
      const t = e.target.closest('button, a');
      if (!t || !raiz.contains(t) || !logado()) return;
      if (t.dataset.tela) { e.preventDefault(); return P.trocarTela(t.dataset.tela); }
      if (t.hasAttribute('data-sair')) { P.sessao.sair(); montar(); return avisar('Você saiu da área da equipe.'); }
      if (t.dataset.irTela) { if (t.dataset.filtro) P.ui.filtro = t.dataset.filtro; return P.trocarTela(t.dataset.irTela); }
      if (t.dataset.acao) return mudarStatus(t.dataset.id, t.dataset.acao);
      P.telas[P.ui.tela]?.aoClicar?.(t, e);
    });
    raiz.addEventListener('input', (e) => { if (logado()) P.telas[P.ui.tela]?.aoDigitar?.(e.target, e); });
    raiz.addEventListener('submit', (e) => {
      if (!logado()) return;
      const tela = P.telas[P.ui.tela];
      if (tela?.aoEnviar) { e.preventDefault(); tela.aoEnviar(e.target, e); }
    });

    // Dados mudaram (no site, no painel ou noutra aba): redesenha mantendo a tela e, se der, o foco.
    window.addEventListener('g46:dados', () => {
      if (!P.sessao.ler()) return;
      const foco = raiz.contains(document.activeElement) ? document.activeElement : null;
      const seletor = foco?.dataset?.id ? `[data-id="${foco.dataset.id}"]` : null;
      montar();
      if (foco) ((seletor && $(seletor, raiz)) || $('.pn-cab h2', raiz))?.focus({ preventScroll: true });
    });
    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('g46:')) window.dispatchEvent(new CustomEvent('g46:dados'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    raiz = $('[data-painel]');
    if (!raiz) return;
    P.raiz = raiz;
    ligarEventos();
    montar();
  });
})();
