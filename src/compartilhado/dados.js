/* Garagem 46 — dados e regras de negócio (fonte única para o site e o painel).
 * Os IDs RN-xx citados nos comentários estão no BACKLOG.md.
 * Demonstração: tudo fica no localStorage deste navegador (sem backend). */
(function () {
  'use strict';

  const WHATSAPP = '5585985606524';
  const WHATSAPP_EXIBICAO = '(85) 98560-6524';
  const INSTAGRAM = 'GRG46_';

  // RN-05: duração em blocos de 1 h. cc: 'todas' | 'ate500' | 'acima500' (RN-11).
  const SERVICOS = [
    {
      id: 'ducha', nome: 'Ducha', preco: 30, aPartir: false, blocos: 1, cc: 'todas', inclusos: [],
      resumo: 'Tirou a poeira da semana, pronto pra rodar.',
      itens: ['Enxágue e lavagem rápida', 'Secagem'],
    },
    {
      id: 'simples', nome: 'Lavagem Simples', preco: 50, aPartir: false, blocos: 1, cc: 'ate500', inclusos: ['plasticos', 'corrente'],
      resumo: 'O cuidado completo do dia a dia, com cera e proteção.',
      itens: ['Lavagem da motocicleta', 'Cera de carnaúba Plus', 'Pretinho nos pneus', 'Proteção no chassi', 'Condicionamento dos plásticos', 'Limpeza e lubrificação da corrente'],
    },
    {
      id: 'completa', nome: 'Lavagem Completa', preco: 90, aPartir: false, blocos: 2, cc: 'ate500', inclusos: [],
      resumo: 'Lavagem caprichada com mais tempo de bancada.',
      itens: ['Tudo da Lavagem Simples', 'Limpeza técnica de motor e aros', 'Verniz de proteção e brilho'],
    },
    {
      id: 'acima500', nome: 'Lavagem Motos +500cc', preco: 80, aPartir: true, blocos: 2, cc: 'acima500', inclusos: ['plasticos', 'corrente'],
      resumo: 'Feita para as grandes: técnica, ceras premium e verniz.',
      itens: ['Limpeza técnica de motor, aros e comandos', 'Kit transmissão limpo e lubrificado', 'Condicionamento dos plásticos', 'Ceras Premium na pintura', 'Verniz de proteção no motor, aros e chassi', 'Selante de proteção nos pneus'],
    },
    {
      id: 'detalhada', nome: 'Lavagem Detalhada', preco: 140, aPartir: true, blocos: 4, cc: 'todas', inclusos: ['plasticos', 'escape', 'corrente'],
      resumo: 'Desmonta carenagem, limpa por dentro e devolve brilho de nova.',
      itens: ['Desmontagem das carenagens', 'Limpeza interna e completa', 'Pião e corrente com lubrificação', 'Cera Blend', 'Selante nos pneus', 'Verniz no chassi, motor e aros', 'Condicionamento dos plásticos', 'Revitalização de escape'],
    },
  ];

  // RN-13: itens do mesmo grupo são exclusivos entre si. RN-05: polimento soma 1 bloco.
  const ADICIONAIS = [
    { id: 'plasticos', nome: 'Condicionamento nos plásticos', preco: 10, blocos: 0 },
    { id: 'escape', nome: 'Revitalização de escape', preco: 10, blocos: 0 },
    { id: 'corrente', nome: 'Limpeza do pião e corrente com lubrificação', preco: 25, blocos: 0 },
    { id: 'bacalhau', nome: 'Clareamento do bacalhau', preco: 15, blocos: 0 },
    { id: 'polimento1', nome: 'Polimento de 1 etapa', preco: 50, blocos: 1, grupo: 'polimento' },
    { id: 'polimento3', nome: 'Polimento corte, refino e lustre', preco: 80, blocos: 1, grupo: 'polimento' },
  ];

  // RN-02 / RN-03: turnos [início, fim) por dia da semana (0 = domingo).
  const TURNOS = {
    0: [],
    1: [[8, 12], [13, 18]], 2: [[8, 12], [13, 18]], 3: [[8, 12], [13, 18]],
    4: [[8, 12], [13, 18]], 5: [[8, 12], [13, 18]],
    6: [[8, 12]],
  };
  const ANTECEDENCIA_MIN_H = 2; // RN-08
  const JANELA_DIAS = 14; // RN-08
  const TOLERANCIA_MIN = 15; // RN-24
  const STATUS_QUE_OCUPAM = ['pendente', 'confirmado', 'concluido', 'faltou']; // RN-28
  const STATUS = {
    pendente: 'Pendente',
    confirmado: 'Confirmado',
    concluido: 'Concluído',
    cancelado: 'Cancelado',
    faltou: 'Não compareceu',
  };

  const CHAVES = {
    agendamentos: 'g46:agendamentos',
    bloqueios: 'g46:bloqueios',
    precos: 'g46:precos',
    meus: 'g46:meus',
    semeado: 'g46:semeado:v1',
  };

  // ---------- Armazenamento (cai para a memória se o localStorage falhar) ----------
  const memoria = {};
  function ler(chave, padrao) {
    try {
      const t = localStorage.getItem(chave);
      return t === null ? padrao : JSON.parse(t);
    } catch {
      return chave in memoria ? memoria[chave] : padrao;
    }
  }
  function gravar(chave, valor) {
    memoria[chave] = valor;
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* fica em memória */ }
  }
  function avisarMudanca() {
    window.dispatchEvent(new CustomEvent('g46:dados'));
  }

  // ---------- Datas ----------
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const deYmd = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const somarDias = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return r; };
  const hoje = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const DIAS_LONGOS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const hora = (h) => `${pad(h)}:00`;
  const dataCurta = (s) => { const d = deYmd(s); return `${DIAS_CURTOS[d.getDay()]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };

  const reais = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  // ---------- Catálogo com preços editados no painel ----------
  function catalogo() {
    const p = ler(CHAVES.precos, { servicos: {}, adicionais: {} });
    return {
      servicos: SERVICOS.map((s) => ({ ...s, preco: p.servicos?.[s.id] ?? s.preco })),
      adicionais: ADICIONAIS.map((a) => ({ ...a, preco: p.adicionais?.[a.id] ?? a.preco })),
    };
  }
  function salvarPrecos(precos) {
    gravar(CHAVES.precos, precos);
    avisarMudanca();
  }
  const servico = (id) => catalogo().servicos.find((s) => s.id === id);
  const adicional = (id) => catalogo().adicionais.find((a) => a.id === id);

  // RN-11
  function servicoValeParaCc(s, cc) {
    return s.cc === 'todas' || s.cc === cc;
  }

  // RN-12 / RN-14 / RN-15 / RN-05
  function orcamento(servicoId, adicionaisIds) {
    const s = servico(servicoId);
    if (!s) return { total: 0, aPartir: false, blocos: 0, cobrados: [] };
    const cobrados = (adicionaisIds || []).filter((id) => !s.inclusos.includes(id)).map(adicional).filter(Boolean);
    return {
      total: s.preco + cobrados.reduce((t, a) => t + a.preco, 0),
      aPartir: s.aPartir,
      blocos: s.blocos + cobrados.reduce((t, a) => t + a.blocos, 0),
      cobrados,
    };
  }

  // ---------- Agendamentos ----------
  const agendamentos = () => ler(CHAVES.agendamentos, []);
  const bloqueios = () => ler(CHAVES.bloqueios, []);
  function salvarAgendamentos(lista) { gravar(CHAVES.agendamentos, lista); avisarMudanca(); }
  function salvarBloqueios(lista) { gravar(CHAVES.bloqueios, lista); avisarMudanca(); }

  function novoCodigo(existentes) {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c;
    do {
      c = 'G46-' + Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join('');
    } while (existentes.some((a) => a.id === c));
    return c;
  }

  // Horas (início de bloco) ocupadas no dia, por agendamentos ativos e bloqueios.
  function horasOcupadas(data, ignorarId) {
    const ocupadas = new Map();
    for (const a of agendamentos()) {
      if (a.data !== data || a.id === ignorarId || !STATUS_QUE_OCUPAM.includes(a.status)) continue;
      for (let h = a.hora; h < a.hora + a.blocos; h++) ocupadas.set(h, 'ocupado');
    }
    for (const b of bloqueios()) {
      if (b.data !== data) continue;
      if (b.hora === null) {
        for (let h = 0; h < 24; h++) ocupadas.set(h, 'bloqueado');
      } else ocupadas.set(b.hora, 'bloqueado');
    }
    return ocupadas;
  }

  // RN-02/03/06/07/08: horários do dia, cada um com {hora, livre, motivo}.
  function horariosDoDia(data, blocos, agora = new Date()) {
    const d = deYmd(data);
    const turnos = TURNOS[d.getDay()] || [];
    const ocupadas = horasOcupadas(data);
    const limite = new Date(agora.getTime() + ANTECEDENCIA_MIN_H * 3600e3);
    const lista = [];
    for (const [ini, fim] of turnos) {
      for (let h = ini; h < fim; h++) {
        const inicio = new Date(d); inicio.setHours(h, 0, 0, 0);
        let motivo = null;
        if (inicio < limite) motivo = 'passou';
        else if (ocupadas.has(h)) motivo = 'ocupado';
        else if (h + blocos > fim) motivo = 'nao-cabe';
        else {
          for (let k = h; k < h + blocos; k++) if (ocupadas.has(k)) { motivo = 'nao-cabe'; break; }
        }
        lista.push({ hora: h, livre: motivo === null, motivo });
      }
    }
    return lista;
  }

  // RN-02 / RN-08: dias que aparecem no agendamento.
  function diasAgendaveis() {
    const base = hoje();
    const dias = [];
    for (let i = 0; i <= JANELA_DIAS; i++) {
      const d = somarDias(base, i);
      if ((TURNOS[d.getDay()] || []).length) dias.push(ymd(d));
    }
    return dias;
  }

  // Site: entra como "pendente" e vai para a lista do aparelho (meus).
  // Painel (US-31, telefone/balcão): entra "confirmado", sem a antecedência mínima de 2 h (RN-07 vale só para o site).
  function criarAgendamento(dados, { peloPainel = false } = {}) {
    const lista = agendamentos();
    const livre = horariosDoDia(dados.data, dados.blocos, peloPainel ? new Date(0) : undefined).find((h) => h.hora === dados.hora);
    if (!livre || !livre.livre) {
      return { erro: peloPainel ? 'Esse horário não comporta o serviço (ocupado, bloqueado ou passa do fim do turno).' : 'Esse horário acabou de ser ocupado. Escolha outro, por favor.' };
    }
    const ag = {
      ...dados, id: novoCodigo(lista), criadoEm: new Date().toISOString(),
      status: peloPainel ? 'confirmado' : 'pendente', origem: peloPainel ? dados.origem || 'balcao' : 'site',
    };
    lista.push(ag);
    // "meus" antes de salvar: quem ouve o g46:dados já encontra o novo código na lista do aparelho.
    if (!peloPainel) gravar(CHAVES.meus, [...ler(CHAVES.meus, []), ag.id]);
    salvarAgendamentos(lista);
    return { agendamento: ag };
  }

  function mudarStatus(id, status) {
    const lista = agendamentos();
    const a = lista.find((x) => x.id === id);
    if (!a) return null;
    a.status = status;
    a.atualizadoEm = new Date().toISOString();
    salvarAgendamentos(lista);
    return a;
  }

  const meusAgendamentos = () => {
    const ids = ler(CHAVES.meus, []);
    return agendamentos().filter((a) => ids.includes(a.id));
  };

  // ---------- WhatsApp ----------
  const linkWhats = (numero, texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

  function descreverAdicionais(a) {
    const nomes = (a.adicionais || []).map((id) => adicional(id)?.nome).filter(Boolean);
    return nomes.length ? nomes.join(', ') : 'nenhum';
  }
  const textoTotal = (a) => (a.aPartir ? `a partir de ${reais(a.total)}` : reais(a.total));
  const textoCc = (cc) => (cc === 'acima500' ? 'acima de 500cc' : 'até 500cc');

  // RN-21: mensagem do cliente para a Garagem 46.
  function mensagemDoCliente(a) {
    return [
      a.remarcadoDe ? `Olá, Garagem 46! Remarquei o agendamento ${a.remarcadoDe}. Novo horário:` : 'Olá, Garagem 46! Quero confirmar meu agendamento:',
      '',
      `*Código:* ${a.id}`,
      `*Serviço:* ${servico(a.servico)?.nome}`,
      `*Adicionais:* ${descreverAdicionais(a)}`,
      `*Data:* ${dataCurta(a.data)} às ${hora(a.hora)}`,
      `*Moto:* ${a.moto} (${textoCc(a.cc)})${a.placa ? ' · placa ' + a.placa : ''}`,
      `*Nome:* ${a.nome}`,
      `*Total estimado:* ${textoTotal(a)}`,
    ].join('\n');
  }

  // Respostas prontas do painel (da Garagem para o cliente).
  const RESPOSTAS = {
    confirmar: (a) => `Olá, ${primeiroNome(a.nome)}! Aqui é da Garagem 46. Seu agendamento ${a.id} está *confirmado* para ${dataCurta(a.data)} às ${hora(a.hora)} (${servico(a.servico)?.nome}). Temos tolerância de ${TOLERANCIA_MIN} minutos. Até lá! 🏍️`,
    lembrete: (a) => `Oi, ${primeiroNome(a.nome)}! Passando para lembrar do seu horário na Garagem 46: ${dataCurta(a.data)} às ${hora(a.hora)}. Se precisar remarcar, é só avisar com 2 horas de antecedência.`,
    pronta: (a) => `${primeiroNome(a.nome)}, sua ${a.moto} já está pronta e brilhando! Pode vir buscar. Total: ${textoTotal(a)}. Obrigado pela confiança! 🙌`,
    remarcar: (a) => `Olá, ${primeiroNome(a.nome)}! Precisamos remarcar seu horário de ${dataCurta(a.data)} às ${hora(a.hora)}. Qual outro dia fica bom para você?`,
  };
  const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';

  // ---------- Dados de exemplo (para o painel não começar vazio) ----------
  const NOMES = ['Rafael Souza', 'Camila Lima', 'Diego Martins', 'Larissa Rocha', 'Bruno Alves', 'Juliana Costa', 'Thiago Ribeiro', 'Patrícia Gomes', 'Lucas Ferreira', 'Aline Barbosa', 'Marcos Pereira', 'Renata Dias', 'Felipe Carvalho', 'Bianca Nunes', 'Gustavo Melo', 'Natália Freitas', 'Vitor Cardoso', 'Priscila Araújo'];
  const MOTOS = [
    ['Honda CG 160', 'ate500'], ['Yamaha Fazer 250', 'ate500'], ['Honda XRE 300', 'ate500'], ['Honda Biz 125', 'ate500'],
    ['Yamaha NMax 160', 'ate500'], ['Kawasaki Ninja 400', 'ate500'], ['Honda CB 650R', 'acima500'], ['Yamaha MT-07', 'acima500'],
    ['Triumph Street Triple', 'acima500'], ['BMW F 850 GS', 'acima500'],
  ];

  function semear(forcar) {
    if (!forcar && ler(CHAVES.semeado, false)) return;
    let s = 46;
    const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const lista = [];
    const base = hoje();
    const agora = new Date();
    const existentes = [];
    for (let i = -30; i <= 9; i++) {
      const d = somarDias(base, i);
      const turnos = TURNOS[d.getDay()] || [];
      const data = ymd(d);
      const ocup = new Set();
      const ocupacao = i < 0 ? 0.55 : i <= 2 ? 0.5 : 0.3;
      for (const [ini, fim] of turnos) {
        for (let h = ini; h < fim; h++) {
          if (ocup.has(h) || rnd() > ocupacao) continue;
          const [moto, cc] = pick(MOTOS);
          const opcoes = SERVICOS.filter((x) => servicoValeParaCc(x, cc));
          const sv = pick(opcoes);
          const extras = [];
          if (rnd() < 0.35) extras.push(pick(['bacalhau', 'escape', 'plasticos']));
          if (rnd() < 0.12) extras.push(pick(['polimento1', 'polimento3']));
          const adds = [...new Set(extras)];
          const orc = (() => {
            const cobr = adds.filter((id) => !sv.inclusos.includes(id)).map((id) => ADICIONAIS.find((a) => a.id === id));
            return { total: sv.preco + cobr.reduce((t, a) => t + a.preco, 0), blocos: sv.blocos + cobr.reduce((t, a) => t + a.blocos, 0) };
          })();
          if (h + orc.blocos > fim) continue;
          let cabe = true;
          for (let k = h; k < h + orc.blocos; k++) if (ocup.has(k)) cabe = false;
          if (!cabe) continue;
          for (let k = h; k < h + orc.blocos; k++) ocup.add(k);
          const inicio = new Date(d); inicio.setHours(h);
          const passou = inicio < agora;
          const r = rnd();
          const status = passou ? (r < 0.86 ? 'concluido' : r < 0.94 ? 'faltou' : 'cancelado') : (r < 0.6 ? 'confirmado' : 'pendente');
          const nome = pick(NOMES);
          const criado = somarDias(d, -1 - Math.floor(rnd() * 5));
          const ag = {
            id: novoCodigo(existentes), data, hora: h, blocos: orc.blocos, servico: sv.id, adicionais: adds,
            total: orc.total, aPartir: sv.aPartir, nome, whats: '8590000' + String(1000 + Math.floor(rnd() * 8999)),
            moto, cc, placa: '', status, criadoEm: criado.toISOString(), origem: rnd() < 0.7 ? 'site' : 'whatsapp',
          };
          existentes.push(ag);
          lista.push(ag);
        }
      }
    }
    gravar(CHAVES.agendamentos, lista);
    gravar(CHAVES.bloqueios, []);
    gravar(CHAVES.semeado, true);
  }

  function restaurarExemplo() {
    gravar(CHAVES.precos, { servicos: {}, adicionais: {} });
    gravar(CHAVES.meus, []);
    semear(true);
    avisarMudanca();
  }

  semear(false);

  window.G46 = {
    WHATSAPP, WHATSAPP_EXIBICAO, INSTAGRAM, TURNOS, TOLERANCIA_MIN, JANELA_DIAS, ANTECEDENCIA_MIN_H, STATUS,
    catalogo, servico, adicional, salvarPrecos, servicoValeParaCc, orcamento,
    agendamentos, bloqueios, salvarAgendamentos, salvarBloqueios, horariosDoDia, diasAgendaveis,
    criarAgendamento, mudarStatus, meusAgendamentos,
    linkWhats, mensagemDoCliente, RESPOSTAS, descreverAdicionais, textoTotal, textoCc,
    restaurarExemplo,
    util: { pad, ymd, deYmd, somarDias, hoje, hora, dataCurta, reais, DIAS_CURTOS, DIAS_LONGOS, MESES, primeiroNome },
  };
})();
