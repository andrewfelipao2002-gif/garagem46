/* Painel · Agenda: hora a hora do dia escolhido, com bloqueio de horário e do dia inteiro (US-21)
 * e agendamento feito por telefone/balcão direto no horário livre (US-31). */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const G = window.G46;
  const { $, esc, ico, avisar, perguntar } = window.G46ui;
  const { hora, ymd, deYmd, hoje, somarDias, DIAS_CURTOS, DIAS_LONGOS, MESES } = G.util;
  const NA_AGENDA = ['pendente', 'confirmado', 'concluido', 'faltou'];
  const ORIGENS = [['telefone', 'Telefone'], ['balcao', 'Balcão'], ['whatsapp', 'WhatsApp']];
  const soDigitos = (t) => String(t).replace(/\D/g, '');
  function mascara(v) {
    const d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
  }
  const pills = (nome, itens, marcado) => `<div class="pills" role="radiogroup">${itens.map(([v, t]) =>
    `<label class="pill-op"><input type="radio" name="${nome}" value="${v}" ${v === marcado ? 'checked' : ''} /><span>${t}</span></label>`).join('')}</div>`;

  // Formulário de novo agendamento dentro do horário livre.
  function formNovo(hr) {
    const { servicos } = G.catalogo();
    return `<form class="novo-ag" data-novo-form data-hora="${hr}" novalidate>
      <p class="novo-titulo">Novo agendamento · ${hora(hr)}</p>
      <fieldset><legend>Origem</legend>${pills('origem', ORIGENS, 'telefone')}</fieldset>
      <label class="novo-campo">Nome do cliente<input name="nome" autocomplete="off" required /></label>
      <label class="novo-campo">WhatsApp<input name="whats" type="tel" inputmode="numeric" placeholder="(85) 9 0000-0000" /></label>
      <label class="novo-campo">Moto<input name="moto" autocomplete="off" placeholder="Ex.: Honda CG 160" /></label>
      <fieldset><legend>Cilindrada</legend>${pills('cc', [['ate500', 'Até 500cc'], ['acima500', '+500cc']], 'ate500')}</fieldset>
      <fieldset><legend>Serviço</legend>${pills('servico', servicos.map((s) => [s.id, `${esc(s.nome)} · ${G.util.reais(s.preco).replace(',00', '')}`]), null)}</fieldset>
      <p class="novo-total" data-novo-total>Escolha o serviço</p>
      <div class="ag-acoes"><button type="submit" class="bt bt-lima">${ico('i-check')} Salvar agendamento</button><button type="button" class="bt" data-novo-fechar>Fechar</button></div>
    </form>`;
  }

  P.telas.agenda = {
    render() {
      const { ui, h } = P;
      const dias = Array.from({ length: 18 }, (_, i) => ymd(somarDias(hoje(), i - 3)));
      const d = ui.diaAgenda;
      const dt = deYmd(d);
      const turnos = G.TURNOS[dt.getDay()] || [];
      const doDia = G.agendamentos().filter((a) => a.data === d && NA_AGENDA.includes(a.status));
      const bloq = G.bloqueios().filter((b) => b.data === d);
      const diaTodo = bloq.some((b) => b.hora === null);

      let linhas = '';
      if (!turnos.length) linhas = '<p class="pn-vazio">Fechado aos domingos.</p>';
      for (const [ini, fim] of turnos) {
        for (let hr = ini; hr < fim; hr++) {
          const comeca = doDia.find((a) => a.hora === hr);
          const cobre = doDia.find((a) => a.hora < hr && a.hora + a.blocos > hr);
          const bloqueado = diaTodo || bloq.some((b) => b.hora === hr);
          let conteudo;
          if (comeca) conteudo = h.cartao(comeca, { compacto: true });
          else if (cobre) conteudo = `<p class="slot-cont">↳ continuação · ${esc(cobre.nome)} (${esc(h.nomeServico(cobre.servico))})</p>`;
          else if (bloqueado) conteudo = `<div class="slot-livre slot-bloq"><span>${ico('i-cadeado')} Bloqueado</span>${diaTodo ? '' : `<button class="bt" data-liberar="${hr}">Liberar</button>`}</div>`;
          else if (ui.novoEm === hr) conteudo = formNovo(hr);
          else conteudo = `<div class="slot-livre"><span>Livre</span><span class="slot-botoes"><button class="bt bt-lima" data-novo-em="${hr}">+ Agendar</button><button class="bt" data-bloquear="${hr}">Bloquear</button></span></div>`;
          linhas += `<div class="slot"><span class="slot-hora">${hora(hr)}</span><div class="slot-corpo">${conteudo}</div></div>`;
        }
        if (fim === 12 && turnos.length > 1) linhas += '<div class="slot slot-almoco"><span class="slot-hora">12:00</span><div class="slot-corpo"><p>Almoço</p></div></div>';
      }

      const ocupadas = doDia.reduce((t, a) => t + a.blocos, 0);
      const capacidade = turnos.reduce((t, [i, f]) => t + (f - i), 0);
      return `
        <div class="dias" aria-label="Escolher dia">
          ${dias.map((x) => {
            const y = deYmd(x);
            return `<button class="dia" aria-pressed="${x === d}" data-dia="${x}"><small>${x === ymd(hoje()) ? 'hoje' : DIAS_CURTOS[y.getDay()]}</small><b>${y.getDate()}</b></button>`;
          }).join('')}
        </div>
        <div class="pn-barra-ferr">
          <p><b>${h.maiuscula(DIAS_LONGOS[dt.getDay()])}, ${dt.getDate()} de ${MESES[dt.getMonth()]}</b><br />
            <span class="pn-sub">${capacidade ? `${ocupadas} de ${capacidade} horas ocupadas` : 'Sem expediente'}</span></p>
          ${turnos.length ? `<button class="bt ${diaTodo ? 'bt-lima' : ''}" data-dia-todo>${ico('i-cadeado')} ${diaTodo ? 'Liberar o dia' : 'Bloquear o dia (feriado)'}</button>` : ''}
        </div>
        <div class="ocupacao" aria-hidden="true"><span style="width:${capacidade ? Math.min(100, (ocupadas / capacidade) * 100) : 0}%"></span></div>
        <div class="slots">${linhas}</div>`;
    },

    aoDigitar(t) {
      const form = t.closest('[data-novo-form]');
      if (!form) return;
      if (t.name === 'whats') t.value = mascara(t.value);
      const s = form.elements.servico.value;
      if (s) {
        const o = G.orcamento(s, []);
        $('[data-novo-total]', form).innerHTML = `<b>${o.aPartir ? 'a partir de ' : ''}${G.util.reais(o.total)}</b> · ${o.blocos} h (${hora(Number(form.dataset.hora))} às ${hora(Number(form.dataset.hora) + o.blocos)})`;
      }
    },

    aoEnviar(form) {
      if (!form.matches('[data-novo-form]')) return;
      const { ui } = P;
      const v = (n) => form.elements[n].value.trim();
      const s = G.servico(v('servico'));
      const erro = v('nome').length < 2 ? 'Informe o nome do cliente.'
        : soDigitos(v('whats')).length !== 11 ? 'WhatsApp com DDD e 9 dígitos.'
        : v('moto').length < 2 ? 'Informe a moto.'
        : !s ? 'Escolha o serviço.'
        : !G.servicoValeParaCc(s, v('cc')) ? `${s.nome} não vale para motos ${G.textoCc(v('cc'))}.` : null;
      if (erro) return avisar(erro);
      const o = G.orcamento(s.id, []);
      const hr = Number(form.dataset.hora);
      ui.novoEm = null;
      const r = G.criarAgendamento({
        data: ui.diaAgenda, hora: hr, blocos: o.blocos, servico: s.id, adicionais: [], total: o.total, aPartir: o.aPartir,
        nome: v('nome'), whats: soDigitos(v('whats')), moto: v('moto'), cc: v('cc'), placa: '', origem: v('origem'),
      }, { peloPainel: true });
      if (r.erro) { ui.novoEm = hr; return avisar(r.erro); }
      avisar(`${r.agendamento.id} agendado para ${hora(hr)} e já confirmado.`);
    },

    async aoClicar(t) {
      const { ui } = P;
      if (t.dataset.novoEm !== undefined) {
        ui.novoEm = Number(t.dataset.novoEm);
        P.montar();
        return $('[data-novo-form] input[name="nome"]', P.raiz)?.focus();
      }
      if (t.hasAttribute('data-novo-fechar')) { ui.novoEm = null; return P.montar(); }
      if (t.dataset.dia) {
        ui.novoEm = null;
        ui.diaAgenda = t.dataset.dia;
        P.montar();
        return $(`[data-dia="${t.dataset.dia}"]`, P.raiz)?.focus();
      }
      if (t.dataset.bloquear !== undefined) {
        G.salvarBloqueios([...G.bloqueios(), { data: ui.diaAgenda, hora: Number(t.dataset.bloquear) }]);
        return avisar(`${hora(Number(t.dataset.bloquear))} bloqueado. Já sumiu do site.`);
      }
      if (t.dataset.liberar !== undefined) {
        G.salvarBloqueios(G.bloqueios().filter((b) => !(b.data === ui.diaAgenda && b.hora === Number(t.dataset.liberar))));
        return avisar(`${hora(Number(t.dataset.liberar))} liberado.`);
      }
      if (t.hasAttribute('data-dia-todo')) {
        const todos = G.bloqueios();
        const tem = todos.some((b) => b.data === ui.diaAgenda && b.hora === null);
        if (!tem) {
          const ativos = G.agendamentos().filter((a) => a.data === ui.diaAgenda && ['pendente', 'confirmado'].includes(a.status)).length;
          const ok = await perguntar(
            'Bloquear o dia inteiro?',
            ativos ? `Já existem ${ativos} agendamentos neste dia. Eles continuam valendo: avise os clientes se for remarcar.` : 'Nenhum horário deste dia vai aparecer no site.',
            'Bloquear',
          );
          if (!ok) return;
        }
        G.salvarBloqueios(tem
          ? todos.filter((b) => !(b.data === ui.diaAgenda && b.hora === null))
          : [...todos.filter((b) => b.data !== ui.diaAgenda), { data: ui.diaAgenda, hora: null }]);
        avisar(tem ? 'Dia liberado.' : 'Dia bloqueado.');
      }
    },
  };
})();
