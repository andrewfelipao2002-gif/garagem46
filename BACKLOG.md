# Backlog — Site de Agendamento Garagem 46 (Motorcycle Wash)

> **Versão:** 0.2 · **Data:** 17/12/2026 · **Status:** Demo (front-end, sem backend; dados no navegador)
> **Base visual:** template Positivus (Figma Community), adaptado à identidade da Garagem 46.

---

## 1. Visão do produto

Permitir que o cliente da Garagem 46 **escolha o serviço, veja o preço e reserve um horário em menos de 1 minuto**, pelo celular, sem precisar de troca de mensagens para descobrir disponibilidade. O WhatsApp continua sendo o canal de confirmação, mas agora recebe o pedido já completo.

**Objetivos mensuráveis (pós-lançamento)**
| Métrica | Meta |
|---|---|
| Tempo médio para concluir um agendamento | < 60 s |
| % de agendamentos vindos do site (vs. só WhatsApp) | ≥ 40 % em 3 meses |
| Mensagens de "quanto custa / tem horário?" no WhatsApp | −50 % |
| Taxa de não comparecimento (no-show) | < 10 % |

**Personas**
- **Motociclista do dia a dia** (até 500cc): quer preço claro, rapidez e horário perto do trabalho.
- **Entusiasta de moto premium** (+500cc / esportivas): quer detalhamento, cuidado técnico e prova de resultado (antes/depois).
- **Operador da Garagem 46**: precisa ver a agenda do dia sem conflito de horários.

---

## 2. Catálogo de serviços (fonte: materiais de divulgação)

### 2.1 Serviços principais
| Código | Serviço | Preço | Tipo de preço | Itens inclusos |
|---|---|---|---|---|
| SRV-01 | Ducha | R$ 30,00 | Fixo | *A definir com o cliente* |
| SRV-02 | Lavagem Simples | R$ 50,00 | Fixo | Lavagem da motocicleta; cera de carnaúba Plus; pretinho nos pneus; proteção no chassi; condicionamento dos plásticos; limpeza e lubrificação da corrente |
| SRV-03 | Lavagem Completa | R$ 90,00 | Fixo | *A definir com o cliente* |
| SRV-04 | Lavagem Motos +500cc | R$ 80,00 | A partir de | Limpeza técnica de motor, aros e comandos; limpeza do kit transmissão com lubrificação; condicionamento dos plásticos; ceras Premium na pintura; verniz de proteção e brilho no motor, aros e chassi; selante de proteção e brilho nos pneus |
| SRV-05 | Lavagem Detalhada | R$ 140,00 | A partir de | Desmontagem das carenagens; limpeza interna; limpeza completa; limpeza do pião e corrente com lubrificação; cera Blend; selante nos pneus; verniz de proteção e brilho no chassi, motor e aros; condicionamento dos plásticos; revitalização de escape |

### 2.2 Serviços adicionais
| Código | Adicional | Preço |
|---|---|---|
| ADD-01 | Condicionamento nos plásticos | R$ 10,00 |
| ADD-02 | Revitalização de escape | R$ 10,00 |
| ADD-03 | Limpeza do pião e corrente com lubrificação | R$ 25,00 |
| ADD-04 | Clareamento do bacalhau | R$ 15,00 |
| ADD-05 | Polimento de 1 etapa | R$ 50,00 |
| ADD-06 | Polimento corte, refino e lustre | R$ 80,00 |

### 2.3 Contato oficial
- WhatsApp: **(85) 98560-6524** · Instagram: **@GRG46_**
- Funcionamento: **segunda a sábado**, somente com agendamento.

---

## 3. Regras de negócio

> Regras marcadas com **[PREMISSA]** foram assumidas para a demo e **precisam ser validadas com o dono** antes da versão de produção (ver seção 7).

### Agenda e disponibilidade
| ID | Regra |
|---|---|
| **RN-01** | O atendimento é feito **somente com agendamento**. O site não oferece "fila" ou "chegue e espere". |
| **RN-02** | Dias de funcionamento: **segunda a sábado**. Domingos não aparecem como opção de data. |
| **RN-03** | **[PREMISSA]** Horário de atendimento: seg–sex 08:00–12:00 e 13:00–18:00; sábado 08:00–12:00. Intervalo de almoço 12:00–13:00 bloqueado. |
| **RN-04** | A agenda é dividida em **blocos de 1 hora**. |
| **RN-05** | **[PREMISSA]** Duração de cada serviço, em blocos: Ducha 1 · Simples 1 · Completa 2 · +500cc 2 · Detalhada 4. Cada adicional de polimento (ADD-05, ADD-06) soma +1 bloco; os demais adicionais não alteram a duração. |
| **RN-06** | Um horário só é oferecido se **todos os blocos consecutivos** necessários estiverem livres e couberem **dentro do mesmo turno** (não atravessam o almoço nem o fechamento). |
| **RN-07** | **[PREMISSA]** Capacidade: **1 moto por bloco** (um box de lavagem). |
| **RN-08** | **[PREMISSA]** Antecedência mínima de **2 horas**; janela máxima de **14 dias** à frente. Horários do dia atual que já passaram, ou que estão a menos de 2h, ficam indisponíveis. |
| **RN-09** | Horários ocupados aparecem desabilitados (riscados), nunca ocultos — o cliente entende que a agenda é real. |

### Serviços e preço
| ID | Regra |
|---|---|
| **RN-10** | Todo agendamento tem **exatamente 1 serviço principal** e **0 ou mais adicionais**. Não é possível agendar só adicionais. |
| **RN-11** | **[PREMISSA]** Cilindrada define os serviços disponíveis: motos **até 500cc** podem escolher Ducha, Simples, Completa e Detalhada; motos **acima de 500cc** podem escolher Ducha, Lavagem +500cc e Detalhada. Se o cliente trocar a cilindrada e o serviço escolhido deixar de valer, a seleção é limpa e ele é avisado. |
| **RN-12** | Adicional **já incluso** no serviço principal aparece como "Incluso", fica bloqueado e **não soma no total**. (Ex.: Detalhada inclui ADD-01, ADD-02 e ADD-03; Simples inclui ADD-01 e ADD-03; +500cc inclui ADD-01 e ADD-03.) |
| **RN-13** | Os dois polimentos (ADD-05 e ADD-06) são **mutuamente exclusivos**: escolher um desmarca o outro. |
| **RN-14** | Total estimado = preço do serviço principal + soma dos adicionais não inclusos. |
| **RN-15** | Se o serviço principal tem preço "a partir de", o total é exibido como **"a partir de R$ X"** com o aviso: *"Valor final confirmado na avaliação da moto."* |
| **RN-16** | **[PREMISSA]** Pagamento é feito **no local**, após o serviço. O site não processa pagamentos. |

### Dados do cliente e confirmação
| ID | Regra |
|---|---|
| **RN-17** | Campos obrigatórios: nome, WhatsApp, modelo da moto e faixa de cilindrada. Placa é opcional. |
| **RN-18** | WhatsApp deve ter DDD + 9 dígitos (11 dígitos no total), com máscara `(85) 9 0000-0000`. |
| **RN-19** | O cliente precisa aceitar o uso dos dados **apenas para contato sobre o agendamento** (LGPD) antes de confirmar. |
| **RN-20** | Ao confirmar, o agendamento recebe um código único no formato **G46-XXXX** e o status **"Pendente de confirmação"**. |
| **RN-21** | Após confirmar, o site gera uma mensagem pré-preenchida para o WhatsApp da Garagem 46 com: código, serviço, adicionais, data, horário, moto e total estimado. O agendamento só passa a **"Confirmado"** quando a Garagem responde. |
| **RN-22** | O horário reservado fica bloqueado imediatamente para outros clientes (na demo, bloqueado no próprio navegador). |
| **RN-23** | **[PREMISSA]** Cancelamento ou remarcação: até **2 horas antes**. Pelo site (botões em "Meus agendamentos") ou pelo WhatsApp; com menos de 2 h, só pelo WhatsApp. Na remarcação, o horário antigo só é liberado quando o novo é confirmado. |
| **RN-24** | **[PREMISSA]** Tolerância de atraso: **15 minutos**. Após isso, o horário pode ser liberado. Esse aviso aparece na tela de confirmação. |

### Área da equipe (painel)
| ID | Regra |
|---|---|
| **RN-25** | O painel fica no fim da página, atrás de login. **Na demo** as credenciais aparecem na própria tela (`equipe@garagem46.demo` / `demonstracao`) e não protegem nada; na produção o acesso é por conta real. |
| **RN-26** | Sessão de **8 horas**. "Lembrar de mim" mantém a sessão no aparelho; sem ele, ela acaba ao fechar a aba. |
| **RN-27** | Fluxo de status: **Pendente → Confirmado → Concluído**. Pendente ou Confirmado podem ir para **Cancelado**; Confirmado pode ir para **Não compareceu**. Cancelar e "não compareceu" pedem confirmação. |
| **RN-28** | Cancelado libera o horário no site na hora. Concluído e Não compareceu continuam ocupando o horário (já passou). |
| **RN-29** | O operador pode **bloquear um horário** ou **o dia inteiro** (feriado). Bloqueado some do site imediatamente; bloquear um dia com agendamentos ativos avisa que eles continuam valendo. |
| **RN-30** | **Faturamento realizado** soma só agendamentos **Concluídos**; **agendado a receber** soma Pendentes + Confirmados futuros. |
| **RN-31** | Taxa de não comparecimento = Não compareceu ÷ (Concluídos + Não compareceu) no período. Acima de 10% o indicador fica em alerta. |
| **RN-32** | Mudança de preço no painel vale na hora para o site (cards, agendamento e totais). **Agendamentos já feitos mantêm o valor combinado.** |
| **RN-33** | Respostas prontas de WhatsApp por situação: Pendente → "Mandar confirmação"; Confirmado → "Lembrete", "Moto pronta", "Remarcar". |
| **RN-34** | Exportação em CSV com `;` e BOM UTF-8 (abre certo no Excel em português). |
| **RN-35** | Agendamento criado pela equipe (telefone, balcão ou WhatsApp) entra **confirmado**, registra a origem e não exige a antecedência mínima de 2 h (RN-07 vale só para o site). |
| **RN-36** | Toda escolha do cliente é um botão grande (≥ 44 px) com estado visível: *Escolher → Escolhido*, *+ Adicionar → Adicionado*, *Incluso* e *Indisponível*. |

---

## 4. Épicos e histórias de usuário

**Prioridade:** MoSCoW (M = Must, S = Should, C = Could, W = Won't agora)
**Estimativa:** story points (Fibonacci) · **Demo:** ✅ entregue na demo · ⏳ próxima fase

### EP-01 · Landing page e identidade
| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-01 | Como visitante, quero entender em 5 segundos que é um lava-jato **especializado em motos** e como agendar. | M | 3 | ✅ |
| US-02 | Como visitante, quero ver os diferenciais (marcas renomadas, qualidade, agendamento, seg–sáb). | S | 1 | ✅ |
| US-03 | Como entusiasta, quero ver um **antes e depois** real para confiar no resultado. | S | 3 | ✅ |
| US-04 | Como visitante, quero entender o passo a passo do atendimento. | S | 2 | ✅ |
| US-05 | Como visitante, quero acessar Instagram e WhatsApp a partir de qualquer seção. | M | 1 | ✅ |

**Critérios de aceite (US-01)**
- Dado que abro o site no celular, quando a página carrega, então vejo título, subtítulo e o botão "Agendar horário" sem rolar.
- O botão "Agendar horário" leva à seção de agendamento.

**Critérios de aceite (US-03)**
- Existe um comparador antes/depois arrastável (mouse, toque e teclado).
- A imagem tem texto alternativo descrevendo o serviço mostrado.

### EP-02 · Catálogo e preços
| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-06 | Como cliente, quero ver todos os serviços principais com preço e o que está incluso. | M | 3 | ✅ |
| US-07 | Como cliente, quero ver a tabela de adicionais com preços. | M | 2 | ✅ |
| US-08 | Como cliente, quero clicar em "Agendar este" num serviço e já chegar ao formulário com ele selecionado. | S | 2 | ✅ |

**Critérios de aceite (US-06)**
- Cada card mostra nome, preço (com "a partir de" quando aplicável — RN-15) e itens inclusos.
- Preços vêm de uma única fonte de dados no código (não duplicados no HTML).

### EP-03 · Agendamento
| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-09 | Como cliente, quero informar a cilindrada e ver só os serviços válidos para minha moto. | M | 3 | ✅ |
| US-10 | Como cliente, quero adicionar serviços extras e ver o total atualizado na hora. | M | 3 | ✅ |
| US-11 | Como cliente, quero escolher um dia nos próximos 14 dias (sem domingos). | M | 3 | ✅ |
| US-12 | Como cliente, quero ver apenas horários que comportam a duração do meu serviço. | M | 5 | ✅ |
| US-13 | Como cliente, quero preencher meus dados com máscara e validação clara. | M | 3 | ✅ |
| US-14 | Como cliente, quero um resumo fixo (serviço, data, hora, total) enquanto preencho. | S | 2 | ✅ |

**Critérios de aceite (US-11 / US-12)**
- Domingos não aparecem (RN-02). Sábado só tem horários da manhã (RN-03).
- Ao trocar o serviço, os horários são recalculados; se o horário escolhido deixar de caber, ele é limpo e o cliente é avisado (RN-06).
- Horários ocupados aparecem desabilitados (RN-09).
- Horários a menos de 2h do momento atual ficam indisponíveis (RN-08).

**Critérios de aceite (US-10)**
- Adicionais inclusos aparecem como "Incluso" e não somam (RN-12).
- Marcar um polimento desmarca o outro (RN-13).

**Critérios de aceite (US-13)**
- Mensagens de erro aparecem junto ao campo, em português, sem apagar o que foi digitado.
- O botão de confirmar informa o que falta quando o formulário está incompleto.

### EP-04 · Confirmação
| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-15 | Como cliente, quero receber um código do agendamento e um resumo na tela. | M | 2 | ✅ |
| US-16 | Como cliente, quero enviar o pedido pronto para o WhatsApp da Garagem com 1 toque. | M | 2 | ✅ |
| US-17 | Como cliente, quero ver meus agendamentos feitos neste aparelho. | C | 3 | ✅ |
| US-18 | Como cliente, quero adicionar o horário ao meu calendário (Google / .ics). | C | 3 | ✅ (.ics com lembrete 2 h antes) |

### EP-05 · Painel do operador (área da equipe, no fim da página)
Mesmo molde do painel do Abracadabra: login de demonstração, barra de abas embaixo no celular (Início, Agendamentos, Agenda, Relatórios, Mais), menu lateral no computador, selo "dados de exemplo" e "Restaurar dados de exemplo".

| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-19 | Como operador, quero ver o que pede atenção e a agenda do dia logo ao entrar. | M | 8 | ✅ |
| US-20 | Como operador, quero confirmar, concluir, cancelar e marcar "não compareceu" (RN-27). | M | 8 | ✅ |
| US-21 | Como operador, quero bloquear horários e dias inteiros (RN-29). | M | 5 | ✅ |
| US-22 | Como operador, quero editar preços sem mexer no código (RN-32). | S | 5 | ✅ |
| US-23 | Como dono, quero relatório de faturamento, ticket médio, faltas e serviços mais vendidos (RN-30, RN-31). | C | 5 | ✅ |
| US-28 | Como operador, quero mandar a resposta pronta no WhatsApp do cliente com 1 toque (RN-33). | S | 3 | ✅ |
| US-29 | Como operador, quero buscar e filtrar agendamentos e exportar CSV (RN-34). | S | 3 | ✅ |
| US-30 | Como operador, quero remarcar um agendamento escolhendo novo dia/hora. | S | 5 | ⏳ |
| US-31 | Como operador, quero registrar um agendamento feito por telefone/balcão. | S | 3 | ✅ (botão "+ Agendar" no horário livre da Agenda; entra confirmado) |
| US-32 | Como dono, quero editar horários de funcionamento e durações sem mexer no código. | C | 5 | ⏳ |

**Critérios de aceite (US-19)**
- Ao entrar, vejo saudação, data, 4 números (hoje, próximos 7 dias, realizado em 30 dias, a receber) e a lista de pendentes com botão Confirmar.
- Um agendamento feito no site aparece em "Pede atenção" sem recarregar a página.

**Critérios de aceite (US-21)**
- Bloquear um horário o retira do agendamento do site na hora.
- Bloquear o dia com agendamentos ativos pede confirmação e avisa quantos existem.

### EP-06 · Backend e notificações (próxima fase)
| ID | História | Prior. | Pts | Demo |
|---|---|---|---|---|
| US-24 | Persistir agendamentos em banco, com bloqueio de horário transacional (sem reserva dupla). | M | 8 | ⏳ |
| US-25 | Lembrete automático no WhatsApp 24h e 2h antes do horário. | S | 5 | ⏳ |
| US-26 | Link de cancelamento/remarcação pelo próprio cliente, respeitando RN-23. | S | 5 | 🟡 na demo: botões Remarcar/Cancelar em "Meus agendamentos" (mesmo aparelho); link por WhatsApp depende do backend |
| US-27 | Pedido de avaliação no Google após o serviço. | C | 3 | ⏳ |

---

## 5. Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | **Mobile first**: funcionar a partir de 360 px de largura; alvos de toque ≥ 44 px. |
| RNF-02 | **Acessibilidade WCAG 2.1 AA**: contraste mínimo 4.5:1, navegação por teclado, foco visível, `label` em todos os campos. |
| RNF-03 | **Performance**: LCP < 2,5 s em 4G; imagens comprimidas (WebP) e com `loading="lazy"` abaixo da dobra. |
| RNF-04 | **SEO local**: título e descrição com "lava-jato de motos em Fortaleza", dados estruturados `AutoWash` (schema.org), Open Graph para compartilhar no WhatsApp. |
| RNF-05 | **LGPD**: coletar só o necessário; política de privacidade visível; dados usados apenas para o agendamento. |
| RNF-06 | **Fonte única de dados**: serviços, preços, horários e durações em um único objeto de configuração. |
| RNF-07 | Fuso horário `America/Fortaleza` para todos os cálculos de data/hora. |

---

## 6. Design system (adaptado do Positivus)

| Token | Valor | Uso |
|---|---|---|
| `--lime` | `#B9FF66` | Destaques, cards de serviço, botões secundários (já combina com o verde neon da Garagem 46) |
| `--dark` | `#191A23` | Texto, botões primários, blocos escuros |
| `--grey` | `#F3F3F3` | Fundo de cards e formulário |
| Fonte | Space Grotesk 400/500/700 | Toda a interface |
| Raio | 45 px (cards) · 14 px (botões) | |
| Sombra | `0 5px 0 #191A23` | Cards com borda de 1 px escura |
| Título de seção | "tag" com fundo lime + texto de apoio ao lado | Padrão Positivus |

---

## 7. Pendências para validar com o cliente

1. **Horário de funcionamento** real (RN-03) e se há intervalo de almoço.
2. **Duração real** de cada serviço (RN-05) e quantas motos atendem ao mesmo tempo (RN-07).
3. O que está incluso na **Ducha** e na **Lavagem Completa** (R$ 90).
4. Regra de cilindrada (RN-11): a Lavagem +500cc (R$ 80) custa **menos** que a Completa (R$ 90). A +500cc substitui a Completa para motos grandes, ou são serviços diferentes?
5. Telefone: a "Tabela de Valores" mostra **(85) 85606524** e os demais materiais **(85) 98560-6524**. Assumimos o segundo.
6. Política de cancelamento, atraso e no-show (RN-23, RN-24).
7. Formas de pagamento aceitas (RN-16).
8. Endereço e link do Google Maps (não constam nos materiais).
9. Autorização para usar fotos de clientes no antes/depois.

---

## 8. Organização do código

Cada parte da página tem a própria pasta com HTML, CSS e JS:

```
src/
  index.html                 esqueleto: <!-- incluir: nome --> no lugar de cada parte
  compartilhado/             base.css (tokens, botões, campos) · dados.js (catálogo e regras RN-xx) · ui.js (avisos, diálogo)
  partes/
    topo/ hero/ faixa/ servicos/ cta/ resultados/ como-funciona/ adicionais/ agendamento/ rodape/ flutuante/ avisos/ icones/
    painel/                  painel.html · painel.css · painel.js (casca) · login.* · comum.js
      telas/                 inicio.js · agendamentos.js · agenda.js · relatorios.js · mais.js (+ CSS de cada tela)
build.js                     monta o index.html (node build.js · node build.js --watch)
ferramentas/                 sincronizar-marca.js (SVGs da marca → sprite) · marca.html e flyer.html + gerar-imagens.js (PNGs)
```

Regra: uma parte só fala com outra por `window.G46` (dados), `window.G46ui` (interface), atributos `data-*` (ex.: `data-agendar`) e os eventos `g46:dados` (dados mudaram) e `g46:selecao` (o que está escolhido no agendamento).

## 9. Definição de Pronto (DoD)

- [ ] Critérios de aceite da história atendidos e testados em celular (Android/Chrome e iOS/Safari) e desktop.
- [ ] Regras de negócio relacionadas (RN-xx) citadas e cobertas.
- [ ] Sem erros no console; Lighthouse ≥ 90 em Acessibilidade e Boas práticas.
- [ ] Textos revisados em português, sem placeholder esquecido.
- [ ] Revisado por outra pessoa do time.
