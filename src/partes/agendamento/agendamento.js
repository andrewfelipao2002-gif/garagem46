/* Agendamento: assistente em 5 etapas (Moto → Serviço → Adicionais → Data e hora → Seus dados).
 * Regras RN-xx no BACKLOG.md. Também trata os atalhos das outras partes:
 *   [data-agendar="<serviço>"]      "Agendar este" nos cards de serviço
 *   [data-agendar-add="<adicional>"] "+ Adicionar" nos adicionais (com data-ficar: liga/desliga sem rolar a página)
 *                                     e "Quero esse resultado" no antes/depois (leva até o assistente)
 * e avisa as outras partes do que está escolhido com o evento "g46:selecao". */
(function () {
  'use strict';
  const G = window.G46;
  const { $, esc, ico, avisar, perguntar } = window.G46ui;
  const { reais, hora, dataCurta, deYmd, ymd, hoje, DIAS_CURTOS, pad } = G.util;

  const ETAPAS = ['Moto', 'Serviço', 'Adicionais', 'Data e hora', 'Seus dados'];
  const estado = {
    passo: 0, cc: null, moto: '', placa: '', servico: null, adicionais: [], data: null, hora: null,
    nome: '', whats: '', lgpd: false, erros: {}, concluido: null, remarcando: null,
  };

  const raiz = $('[data-agendamento]');
  const form = $('form', raiz);
  const palco = $('[data-palco]', raiz);
  const btVoltar = $('[data-voltar]', raiz);
  const btAvancar = $('[data-avancar]', raiz);
  const aviso = $('[data-aviso]', raiz);

  let salvando = false;
  const soDigitos = (t) => String(t).replace(/\D/g, '');
  const orc = () => G.orcamento(estado.servico, estado.adicionais);
  const totalTexto = () => (estado.servico ? (orc().aPartir ? 'a partir de ' : '') + reais(orc().total) : '—');

  function mostrarAviso(texto) {
    aviso.innerHTML = texto ? `${ico('i-alerta')}<span>${esc(texto)}</span>` : '';
    aviso.hidden = !texto;
  }

  // ---------- Regras ----------
  // RN-06: se o horário escolhido deixou de caber (serviço/adicional mudou), limpa e avisa.
  function revalidarHorario() {
    if (!estado.data || estado.hora === null || !estado.servico) return;
    const h = G.horariosDoDia(estado.data, orc().blocos).find((x) => x.hora === estado.hora);
    if (!h || !h.livre) {
      estado.hora = null;
      mostrarAviso('Com essa escolha o serviço leva mais tempo e o horário marcado não comporta mais. Escolha outro em "Data e hora".');
    }
  }
  // RN-11: a cilindrada pode invalidar o serviço escolhido.
  function definirCc(cc) {
    estado.cc = cc;
    const s = estado.servico && G.servico(estado.servico);
    if (s && !G.servicoValeParaCc(s, cc)) {
      mostrarAviso(`A ${s.nome} não vale para motos ${G.textoCc(cc)}. Escolha outro serviço.`);
      estado.servico = null;
    }
  }
  // RN-12: adicional incluso no serviço não fica como cobrado.
  function definirServico(id) {
    estado.servico = id;
    const s = G.servico(id);
    estado.adicionais = estado.adicionais.filter((a) => !s.inclusos.includes(a));
    revalidarHorario();
  }
  // RN-13: polimentos são exclusivos entre si.
  function alternarAdicional(id, marcado) {
    const a = G.adicional(id);
    let lista = estado.adicionais.filter((x) => x !== id);
    if (marcado) {
      if (a.grupo) lista = lista.filter((x) => G.adicional(x).grupo !== a.grupo);
      lista.push(id);
    }
    estado.adicionais = lista;
    revalidarHorario();
  }

  // RN-17 / RN-18 / RN-19
  function validar(passo) {
    const e = {};
    if (passo === 0) {
      if (!estado.cc) e.cc = 'Escolha a cilindrada da sua moto.';
      if (estado.moto.trim().length < 2) e.moto = 'Informe o modelo da moto (ex.: Honda CG 160).';
    }
    if (passo === 1 && !estado.servico) e.servico = 'Escolha um serviço para continuar.';
    if (passo === 3) {
      if (!estado.data) e.data = 'Escolha um dia.';
      else if (estado.hora === null) e.hora = 'Escolha um horário.';
    }
    if (passo === 4) {
      if (estado.nome.trim().length < 3) e.nome = 'Informe seu nome.';
      if (soDigitos(estado.whats).length !== 11) e.whats = 'WhatsApp com DDD e 9 dígitos, ex.: (85) 9 8888-7777.';
      if (!estado.lgpd) e.lgpd = 'Precisamos do seu aceite para falar com você sobre o agendamento.';
    }
    return e;
  }

  function mascaraWhats(v) {
    const d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : '';
    if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
  }

  // ---------- Etapas ----------
  const erro = (k) => (estado.erros[k] ? `<p class="campo-erro" id="erro-${k}">${esc(estado.erros[k])}</p>` : '');
  const ariaErro = (k) => (estado.erros[k] ? ` aria-invalid="true" aria-describedby="erro-${k}"` : '');

  function etapaMoto() {
    const ccs = [['ate500', 'Até 500cc', 'CG, Fazer, XRE, NMax…'], ['acima500', '+500cc', 'CB 650, MT-07, GS…']];
    return `<div class="etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Qual é a sua moto?</h3><p class="etapa-sub">A cilindrada define quais serviços servem para ela.</p></div>
      <fieldset class="campo"${estado.erros.cc ? ' data-erro' : ''}>
        <legend class="rotulo">Cilindrada</legend>
        <div class="opcoes opcoes-2" style="margin-top:8px">
          ${ccs.map(([v, t, s]) => `<label class="opcao opcao-cc"><input type="radio" name="cc" value="${v}" ${estado.cc === v ? 'checked' : ''}${ariaErro('cc')} />
            <span class="opcao-corpo"><b>${t}</b><small>${s}</small><span class="opcao-acao" aria-hidden="true"></span></span></label>`).join('')}
        </div>${erro('cc')}
      </fieldset>
      <div class="campo"${estado.erros.moto ? ' data-erro' : ''}>
        <label for="f-moto">Modelo da moto</label>
        <input id="f-moto" name="moto" type="text" autocomplete="off" placeholder="Ex.: Yamaha Fazer 250" value="${esc(estado.moto)}"${ariaErro('moto')} />
        ${erro('moto')}
      </div>
      <div class="campo">
        <label for="f-placa">Placa <small>(opcional)</small></label>
        <input id="f-placa" name="placa" type="text" autocomplete="off" placeholder="ABC1D23" maxlength="8" value="${esc(estado.placa)}" style="text-transform:uppercase" />
      </div>
    </div>`;
  }

  function etapaServico() {
    return `<div class="etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Escolha o serviço</h3><p class="etapa-sub">Opções para motos <b>${G.textoCc(estado.cc)}</b>.</p></div>
      <fieldset class="campo"><legend class="visualmente-oculto">Serviço</legend>
        <div class="opcoes">
          ${G.catalogo().servicos.map((s) => {
            const vale = G.servicoValeParaCc(s, estado.cc);
            return `<label class="opcao"><input type="radio" name="servico" value="${s.id}" ${estado.servico === s.id ? 'checked' : ''} ${vale ? '' : 'disabled'}${ariaErro('servico')} />
              <span class="opcao-corpo"><b>${esc(s.nome)}</b>
              <small>${vale ? esc(s.resumo) : s.cc === 'ate500' ? 'Só para motos até 500cc' : 'Só para motos acima de 500cc'}</small>
              <span class="opcao-preco">${s.aPartir ? '<small>a partir de</small>' : ''}${reais(s.preco)}</span>
              <span class="opcao-acao" aria-hidden="true"></span></span></label>`;
          }).join('')}
        </div>${erro('servico')}
      </fieldset>
    </div>`;
  }

  function etapaAdicionais() {
    const s = G.servico(estado.servico);
    return `<div class="etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Quer somar algum adicional?</h3><p class="etapa-sub">Opcional. Os polimentos acrescentam 1 hora ao serviço.</p></div>
      <fieldset class="campo"><legend class="visualmente-oculto">Adicionais</legend>
        <div class="opcoes">
          ${G.catalogo().adicionais.map((a) => {
            const incluso = s.inclusos.includes(a.id);
            const marcado = incluso || estado.adicionais.includes(a.id);
            return `<label class="opcao opcao-add${incluso ? ' opcao-incluso' : ''}"><input type="checkbox" name="adicional" value="${a.id}" ${marcado ? 'checked' : ''} ${incluso ? 'disabled' : ''} />
              <span class="opcao-corpo"><b>${esc(a.nome)}</b>
              <small>${incluso ? `Já vem na ${esc(s.nome)}` : a.grupo ? 'Escolha um tipo de polimento · +1 h' : 'Sem tempo extra'}</small>
              <span class="opcao-preco">${incluso ? 'R$ 0' : '+ ' + reais(a.preco)}</span>
              <span class="opcao-acao" aria-hidden="true"></span></span></label>`;
          }).join('')}
        </div>
      </fieldset>
    </div>`;
  }

  function etapaData() {
    const blocos = orc().blocos;
    const dias = G.diasAgendaveis();
    if (estado.data && !dias.includes(estado.data)) estado.data = null;

    const chips = dias.map((d) => {
      const dt = deYmd(d);
      const livres = G.horariosDoDia(d, blocos).filter((h) => h.livre).length;
      const rotulo = d === ymd(hoje()) ? 'hoje' : DIAS_CURTOS[dt.getDay()];
      const texto = !livres ? 'lotado' : livres === 1 ? '1 livre' : `${livres} livres`;
      return `<label class="opcao data"><input type="radio" name="data" value="${d}" ${estado.data === d ? 'checked' : ''} ${livres ? '' : 'disabled'} aria-label="${dataCurta(d)}, ${texto}" />
        <span class="opcao-corpo"><small>${rotulo}</small><b>${pad(dt.getDate())}</b><span class="livres">${texto}</span></span></label>`;
    }).join('');

    let horarios = '<p class="vazio">Escolha um dia acima para ver os horários.</p>';
    if (estado.data) {
      const lista = G.horariosDoDia(estado.data, blocos);
      const turno = (titulo, itens) => (itens.length ? `<p class="turno-rotulo">${titulo}</p>` + itens.map((h) => {
        const legenda = { passou: 'indisponível', ocupado: 'ocupado', 'nao-cabe': 'não cabe' }[h.motivo] || `até ${hora(h.hora + blocos)}`;
        return `<label class="opcao horario"><input type="radio" name="hora" value="${h.hora}" ${estado.hora === h.hora ? 'checked' : ''} ${h.livre ? '' : 'disabled'} aria-label="${hora(h.hora)}, ${legenda}" />
          <span class="opcao-corpo"><b>${hora(h.hora)}</b><small class="horario-fim">${legenda}</small></span></label>`;
      }).join('') : '');
      horarios = lista.some((h) => h.livre)
        ? `<div class="horarios">${turno('Manhã', lista.filter((h) => h.hora < 12))}${turno('Tarde', lista.filter((h) => h.hora >= 12))}</div>`
        : '<p class="vazio">Esse dia está lotado para o serviço escolhido. Tente outro dia.</p>';
    }

    return `<div class="etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Quando fica bom?</h3><p class="etapa-sub">Seu serviço leva cerca de <b>${blocos} ${blocos > 1 ? 'horas' : 'hora'}</b>. Só mostramos horários que comportam esse tempo.</p></div>
      <fieldset class="campo"><legend class="rotulo">Dia</legend><div class="datas">${chips}</div>${erro('data')}</fieldset>
      <fieldset class="campo"><legend class="rotulo">Horário</legend>${horarios}${erro('hora')}</fieldset>
    </div>`;
  }

  function etapaDados() {
    return `<div class="etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Quase lá! Seus dados</h3><p class="etapa-sub">Usamos só para confirmar o horário com você.</p></div>
      <div class="campo"${estado.erros.nome ? ' data-erro' : ''}>
        <label for="f-nome">Seu nome</label>
        <input id="f-nome" name="nome" type="text" autocomplete="name" value="${esc(estado.nome)}"${ariaErro('nome')} />
        ${erro('nome')}
      </div>
      <div class="campo"${estado.erros.whats ? ' data-erro' : ''}>
        <label for="f-whats">WhatsApp</label>
        <input id="f-whats" name="whats" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="(85) 9 0000-0000" value="${esc(estado.whats)}"${ariaErro('whats')} />
        ${erro('whats')}
      </div>
      <label class="marcar"><input type="checkbox" name="lgpd" ${estado.lgpd ? 'checked' : ''}${ariaErro('lgpd')} />
        <span>Autorizo a Garagem 46 a usar meus dados <b>apenas</b> para falar comigo sobre este agendamento.</span></label>
      ${erro('lgpd')}
      <p class="aviso-info">${ico('i-relogio')} Tolerância de ${G.TOLERANCIA_MIN} min. Para remarcar ou cancelar, avise com 2 h de antecedência. Pagamento no local.</p>
    </div>`;
  }

  function etapaFeito(a) {
    return `<div class="feito etapa" tabindex="-1">
      <div><h3 class="etapa-titulo">Horário reservado!</h3><p class="etapa-sub">Agora é só mandar o pedido para o nosso WhatsApp. A gente responde confirmando.</p></div>
      <p class="feito-codigo"><small>Seu código</small><b>${a.id}</b><small>Status: pendente de confirmação</small></p>
      <dl>
        <dt>Serviço</dt><dd>${esc(G.servico(a.servico).nome)}</dd>
        <dt>Adicionais</dt><dd>${esc(G.descreverAdicionais(a))}</dd>
        <dt>Quando</dt><dd>${dataCurta(a.data)} às ${hora(a.hora)}</dd>
        <dt>Moto</dt><dd>${esc(a.moto)}</dd>
        <dt>Total</dt><dd>${G.textoTotal(a)}</dd>
      </dl>
      ${a.aPartir ? '<p class="aviso-info">Valor final confirmado na avaliação da moto, antes de começar.</p>' : ''}
      <a class="botao botao-lima botao-grande" href="${G.linkWhats(G.WHATSAPP, G.mensagemDoCliente(a))}" target="_blank" rel="noopener">${ico('i-whats')} Enviar pelo WhatsApp</a>
      <div class="feito-botoes">
        <button type="button" class="botao botao-linha" data-ics="${a.id}">${ico('i-cal')} Salvar na agenda</button>
        <a class="botao botao-linha" href="#meus">${ico('i-lista')} Meus agendamentos</a>
      </div>
      <button type="button" class="botao botao-escuro" data-novo>Fazer outro agendamento</button>
    </div>`;
  }

  const ETAPA_RENDER = [etapaMoto, etapaServico, etapaAdicionais, etapaData, etapaDados];

  // ---------- Render ----------
  function renderEtapas() {
    $('[data-etapas]', raiz).innerHTML = ETAPAS.map((nome, i) => {
      const est = estado.concluido || i < estado.passo ? 'feita' : i === estado.passo ? 'atual' : 'futura';
      const pode = !estado.concluido && i < estado.passo;
      return `<li><button type="button" data-ir="${i}" data-estado="${est}" ${pode ? '' : 'disabled'} ${est === 'atual' ? 'aria-current="step"' : ''}>
        <span class="etapa-barra"></span><span class="nome" aria-hidden="true">${i + 1}. ${nome}</span><span class="visualmente-oculto">Etapa ${i + 1} de 5: ${nome}</span></button></li>`;
    }).join('');
  }

  function renderResumo() {
    const s = estado.servico && G.servico(estado.servico);
    const o = orc();
    $('[data-resumo]', raiz).innerHTML = `<h3>Seu agendamento</h3>
      <dl>
        <div><dt>Moto</dt><dd>${estado.moto ? esc(estado.moto) : '—'}${estado.cc ? ` · ${G.textoCc(estado.cc)}` : ''}</dd></div>
        <div><dt>Serviço</dt><dd>${s ? esc(s.nome) : '—'}</dd></div>
        <div><dt>Adicionais</dt><dd>${esc(o.cobrados.map((a) => a.nome).join(', ') || '—')}</dd></div>
        <div><dt>Quando</dt><dd>${estado.data ? dataCurta(estado.data) : '—'}${estado.hora !== null ? ' às ' + hora(estado.hora) : ''}</dd></div>
        ${s ? `<div><dt>Duração estimada</dt><dd>${o.blocos} h</dd></div>` : ''}
      </dl>
      <div class="total"><span>Total estimado</span><b>${totalTexto()}</b>
        <p class="nota">${s && s.aPartir ? 'Valor final confirmado na avaliação da moto.' : 'Pagamento no local, após o serviço.'}</p></div>`;

    window.dispatchEvent(new CustomEvent('g46:selecao', {
      detail: { servico: s ? s.nome : null, inclusos: s ? s.inclusos : [], adicionais: [...estado.adicionais] },
    }));

    const quando = estado.data ? `${dataCurta(estado.data)}${estado.hora !== null ? ' ' + hora(estado.hora) : ''}` : '';
    $('[data-pe-resumo]', raiz).innerHTML = estado.concluido ? ''
      : `<span>${s ? esc(s.nome) : estado.adicionais.length ? `${estado.adicionais.length} ${estado.adicionais.length > 1 ? 'adicionais' : 'adicional'} · falta o serviço` : 'Nenhum serviço ainda'}${quando ? ' · ' + quando : ''}</span><b>${totalTexto()}</b>`;
  }

  function render({ focar = false } = {}) {
    renderEtapas();
    const pe = $('[data-pe]', raiz);
    if (estado.concluido) {
      palco.innerHTML = etapaFeito(estado.concluido);
      pe.hidden = true;
    } else {
      palco.innerHTML = ETAPA_RENDER[estado.passo]();
      pe.hidden = false;
      btVoltar.hidden = estado.passo === 0;
      btAvancar.textContent = estado.passo === 4 ? 'Confirmar agendamento' : estado.passo === 2 && !estado.adicionais.length ? 'Pular' : 'Continuar';
    }
    renderResumo();
    if (focar) {
      $('.etapa', palco)?.focus({ preventScroll: true });
      const topo = raiz.getBoundingClientRect().top;
      if (topo < 0 || topo > innerHeight * 0.5) {
        raiz.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }

  function irPara(passo) {
    estado.passo = passo;
    estado.erros = {};
    render({ focar: true });
  }

  // ---------- Eventos ----------
  palco.addEventListener('change', (e) => {
    const t = e.target;
    mostrarAviso('');
    if (t.name === 'cc') definirCc(t.value);
    if (t.name === 'servico') definirServico(t.value);
    if (t.name === 'adicional') alternarAdicional(t.value, t.checked);
    if (t.name === 'data') { estado.data = t.value; estado.hora = null; }
    if (t.name === 'hora') estado.hora = Number(t.value);
    if (t.name === 'lgpd') { estado.lgpd = t.checked; delete estado.erros.lgpd; }
    if (['cc', 'servico', 'adicional', 'data', 'hora'].includes(t.name)) {
      delete estado.erros[t.name];
      render();
      $(`input[name="${t.name}"][value="${t.value}"]`, palco)?.focus();
    } else renderResumo();
  });
  palco.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'moto') estado.moto = t.value;
    if (t.name === 'placa') estado.placa = t.value.toUpperCase();
    if (t.name === 'nome') estado.nome = t.value;
    if (t.name === 'whats') { t.value = mascaraWhats(t.value); estado.whats = t.value; }
    renderResumo();
  });
  palco.addEventListener('click', (e) => {
    if (!e.target.closest('[data-novo]')) return;
    Object.assign(estado, { passo: 1, servico: null, adicionais: [], data: null, hora: null, lgpd: false, erros: {}, concluido: null, remarcando: null });
    render({ focar: true });
  });
  $('[data-etapas]', raiz).addEventListener('click', (e) => {
    const b = e.target.closest('[data-ir]');
    if (b && !b.disabled) { mostrarAviso(''); irPara(Number(b.dataset.ir)); }
  });
  btVoltar.addEventListener('click', () => { mostrarAviso(''); irPara(Math.max(0, estado.passo - 1)); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    estado.erros = validar(estado.passo);
    if (Object.keys(estado.erros).length) {
      render();
      ($('[aria-invalid="true"]', palco) || $('.etapa', palco))?.focus();
      mostrarAviso(Object.values(estado.erros)[0]);
      return;
    }
    mostrarAviso('');
    // Serviço já escolhido pelo card ("Agendar este"): da etapa Moto vai direto para Adicionais.
    if (estado.passo < 4) return irPara(estado.passo === 0 && estado.servico ? 2 : estado.passo + 1);

    const o = orc();
    // Enquanto salva, o próprio g46:dados deste agendamento não pode "revalidar" o horário (ele ocuparia a si mesmo).
    salvando = true;
    const r = G.criarAgendamento({
      data: estado.data, hora: estado.hora, blocos: o.blocos, servico: estado.servico,
      adicionais: [...estado.adicionais], total: o.total, aPartir: o.aPartir,
      nome: estado.nome.trim(), whats: soDigitos(estado.whats), moto: estado.moto.trim(), cc: estado.cc, placa: estado.placa.trim(),
      ...(estado.remarcando ? { remarcadoDe: estado.remarcando } : {}),
    });
    salvando = false;
    if (r.erro) { estado.hora = null; irPara(3); return mostrarAviso(r.erro); }
    // Remarcação (US-26): o horário antigo só é liberado depois que o novo foi reservado.
    if (estado.remarcando) G.mudarStatus(estado.remarcando, 'cancelado');
    estado.concluido = r.agendamento;
    estado.remarcando = null;
    mostrarAviso('');
    render({ focar: true });
    avisar(r.agendamento.remarcadoDe ? `Remarcado! Novo código ${r.agendamento.id}` : `Agendamento ${r.agendamento.id} reservado!`);
  });

  // Atalhos vindos de outras partes
  document.addEventListener('click', (e) => {
    const bs = e.target.closest('[data-agendar]');
    const ba = e.target.closest('[data-agendar-add]');
    if (!bs && !ba) return;
    e.preventDefault();
    if (ba && ba.hasAttribute('data-ficar')) return alternarDeFora(ba.dataset.agendarAdd);
    if (estado.concluido) Object.assign(estado, { concluido: null, servico: null, adicionais: [], data: null, hora: null, lgpd: false });
    mostrarAviso('');
    const motoOk = () => estado.cc && estado.moto.trim().length >= 2;
    if (bs) {
      const s = G.servico(bs.dataset.agendar);
      if (s.cc !== 'todas') estado.cc = s.cc;
      definirServico(s.id);
      estado.passo = motoOk() ? 2 : 0;
      avisar(`${s.nome} escolhida. Falta pouco!`);
    } else {
      const a = G.adicional(ba.dataset.agendarAdd);
      const s = estado.servico && G.servico(estado.servico);
      if (s && s.inclusos.includes(a.id)) avisar(`${a.nome} já vem na ${s.nome}`);
      else { alternarAdicional(a.id, true); avisar(`${a.nome} adicionado`); }
      estado.passo = !motoOk() ? 0 : !estado.servico ? 1 : 2;
      if (!estado.servico && estado.passo === 1) mostrarAviso('Adicionais precisam de um serviço principal. Escolha o seu.'); // RN-10
    }
    estado.erros = {};
    render({ focar: true });
  });

  // Botão "+ Adicionar" dos cards de adicionais: liga/desliga sem sair do lugar.
  function alternarDeFora(id) {
    const a = G.adicional(id);
    if (estado.concluido) Object.assign(estado, { concluido: null, passo: 1, servico: null, adicionais: [], data: null, hora: null, lgpd: false });
    const s = estado.servico && G.servico(estado.servico);
    if (s && s.inclusos.includes(id)) return avisar(`${a.nome} já vem na ${s.nome}`);
    const marcar = !estado.adicionais.includes(id);
    const antes = [...estado.adicionais];
    alternarAdicional(id, marcar);
    const trocou = antes.find((x) => x !== id && !estado.adicionais.includes(x)); // RN-13
    avisar(!marcar ? `${a.nome} removido` : trocou ? `${a.nome} no lugar de ${G.adicional(trocou).nome}` : `${a.nome} adicionado${estado.servico ? ' · total ' + totalTexto() : ''}`);
    render();
  }

  // ---------- Meus agendamentos (US-17, US-26) ----------
  const inicio = (a) => { const d = deYmd(a.data); d.setHours(a.hora, 0, 0, 0); return d; };
  const ATIVOS = ['pendente', 'confirmado'];
  // RN-23: cancelar ou remarcar pelo site só até 2 h antes.
  const podeAlterar = (a) => ATIVOS.includes(a.status) && inicio(a) - Date.now() >= 2 * 3600e3;

  // Arquivo .ics: no celular abre direto o "adicionar à agenda".
  function baixarIcs(a) {
    const f = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}0000`;
    const fim = new Date(inicio(a)); fim.setHours(fim.getHours() + (a.blocos || 1));
    const txt = (s) => String(s).replace(/[,;\\]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Garagem 46//Agendamento//PT', 'BEGIN:VEVENT',
      `UID:${a.id}@garagem46`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(inicio(a))}`, `DTEND:${f(fim)}`,
      `SUMMARY:${txt('Garagem 46 · ' + (G.servico(a.servico)?.nome || 'Lavagem'))}`,
      `DESCRIPTION:${txt(`Código ${a.id}\nMoto: ${a.moto}\nTotal: ${G.textoTotal(a)}\nTolerância de ${G.TOLERANCIA_MIN} min.`)}`,
      'LOCATION:Garagem 46 · Fortaleza\\, CE', 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Lavagem na Garagem 46', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    link.download = `garagem46-${a.id}.ics`;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    avisar('Evento criado: abra o arquivo para salvar na agenda');
  }

  function remarcar(a) {
    Object.assign(estado, {
      cc: a.cc, moto: a.moto, placa: a.placa || '', servico: a.servico, adicionais: [...(a.adicionais || [])],
      nome: a.nome, whats: mascaraWhats(a.whats), lgpd: true, data: null, hora: null, concluido: null, remarcando: a.id,
    });
    irPara(3);
    mostrarAviso(`Remarcando ${a.id}: escolha o novo dia e horário. O horário atual só é liberado quando você confirmar o novo.`);
  }

  async function cancelar(a) {
    const ok = await perguntar('Cancelar agendamento?', `${a.id} · ${dataCurta(a.data)} às ${hora(a.hora)}. O horário fica livre para outra pessoa.`, 'Sim, cancelar');
    if (!ok) return;
    G.mudarStatus(a.id, 'cancelado');
    avisar(`${a.id} cancelado. Se quiser, avise a garagem pelo WhatsApp.`);
  }

  function renderMeus() {
    const meus = G.meusAgendamentos().sort((a, b) => inicio(b) - inicio(a));
    const futuros = meus.filter((a) => ATIVOS.includes(a.status) && inicio(a) > Date.now()).sort((a, b) => inicio(a) - inicio(b));
    const outros = meus.filter((a) => !futuros.includes(a));
    $('[data-meus]').hidden = !meus.length;
    const item = (a) => {
      const ativo = futuros.includes(a);
      const msgCancel = `Olá, Garagem 46! Cancelei meu agendamento ${a.id} (${dataCurta(a.data)} às ${hora(a.hora)}).`;
      const botoes = ativo ? `
        <a class="botao botao-lima" href="${G.linkWhats(G.WHATSAPP, G.mensagemDoCliente(a))}" target="_blank" rel="noopener">${ico('i-whats')} WhatsApp</a>
        <button type="button" class="botao botao-linha" data-ics="${a.id}">${ico('i-cal')} Agenda</button>
        ${podeAlterar(a) ? `<button type="button" class="botao botao-linha" data-remarcar="${a.id}">${ico('i-relogio')} Remarcar</button>
        <button type="button" class="botao botao-linha botao-perigo" data-cancelar="${a.id}">${ico('i-x')} Cancelar</button>`
          : '<p class="meus-nota">Faltam menos de 2 h: para mudar, fale com a gente pelo WhatsApp.</p>'}`
        : a.status === 'cancelado' ? `<a class="botao botao-linha" href="${G.linkWhats(G.WHATSAPP, msgCancel)}" target="_blank" rel="noopener">${ico('i-whats')} Avisar a garagem</a>` : '';
      return `<li class="${ativo ? 'meus-ativo' : 'meus-passado'}">
        <div class="meus-info">
          <p><b>${a.id}</b> · ${esc(G.servico(a.servico)?.nome)}</p>
          <p>${dataCurta(a.data)} às ${hora(a.hora)} · ${esc(a.moto)}</p>
          <span class="meus-status" data-status="${a.status}">${G.STATUS[a.status]}</span>
        </div>
        ${botoes ? `<div class="meus-botoes">${botoes}</div>` : ''}
      </li>`;
    };
    $('[data-meus-lista]').innerHTML = [...futuros, ...outros].slice(0, 8).map(item).join('');
  }

  // Botões dos meus agendamentos e da tela de concluído
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ics], [data-remarcar], [data-cancelar]');
    if (!b) return;
    const id = b.dataset.ics || b.dataset.remarcar || b.dataset.cancelar;
    const a = G.agendamentos().find((x) => x.id === id);
    if (!a) return;
    if (b.dataset.ics) baixarIcs(a);
    else if (b.dataset.remarcar) podeAlterar(a) ? remarcar(a) : avisar('Faltam menos de 2 h: fale pelo WhatsApp');
    else podeAlterar(a) ? cancelar(a) : avisar('Faltam menos de 2 h: fale pelo WhatsApp');
  });

  // Dados mudaram (painel ou outra aba): atualiza sem tirar o foco de quem está digitando.
  window.addEventListener('g46:dados', () => {
    renderMeus();
    const digitando = document.activeElement?.matches?.('input[type="text"], input[type="tel"]') && palco.contains(document.activeElement);
    if (salvando) return;
    if (estado.concluido || digitando) return renderResumo();
    revalidarHorario();
    render();
  });

  render();
  renderMeus();
})();
