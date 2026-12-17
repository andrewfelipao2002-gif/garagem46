/* Painel · login de demonstração (credenciais na tela, como no Abracadabra). */
(function () {
  'use strict';
  const P = (window.G46painel = window.G46painel || { telas: {} });
  const { $, ico } = window.G46ui;

  P.montarLogin = function (raiz, aoEntrar) {
    const C = P.CREDENCIAIS;
    raiz.className = 'painel painel-deslogado';
    raiz.innerHTML = `
      <div class="login">
        <div class="login-marca">
          <svg class="login-moto" viewBox="0 0 400 220" aria-hidden="true"><use href="#moto" /></svg>
          <h2>Painel da equipe</h2>
          <p>Agenda do dia, confirmações, bloqueios de horário, preços e relatórios num só lugar, no celular ou no computador.</p>
          <ul>
            <li>${ico('i-check')} Confirme com resposta pronta no WhatsApp</li>
            <li>${ico('i-check')} Bloqueie horários e feriados</li>
            <li>${ico('i-check')} Mude preços e o site atualiza na hora</li>
          </ul>
        </div>
        <form class="login-form" novalidate>
          <h3>Entrar</h3>
          <p class="login-demo">${ico('i-alerta')}<span><b>Demonstração:</b> e-mail <code>${C.email}</code> e senha <code>${C.senha}</code>.
            <button type="button" class="bt-link" data-preencher>Preencher para mim</button></span></p>
          <div class="campo"><label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username" required /></div>
          <div class="campo"><label for="l-senha">Senha</label><input id="l-senha" type="password" autocomplete="current-password" required /></div>
          <label class="marcar"><input type="checkbox" id="l-lembrar" /> <span>Lembrar de mim neste aparelho</span></label>
          <p class="campo-erro" role="alert" data-login-erro></p>
          <button class="botao botao-escuro" type="submit">Entrar no painel</button>
        </form>
      </div>`;

    $('[data-preencher]', raiz).addEventListener('click', () => {
      $('#l-email', raiz).value = C.email;
      $('#l-senha', raiz).value = C.senha;
      $('#l-senha', raiz).focus();
    });
    $('form', raiz).addEventListener('submit', (e) => {
      e.preventDefault();
      const email = $('#l-email', raiz).value.trim().toLowerCase();
      if (email !== C.email || $('#l-senha', raiz).value !== C.senha) {
        $('[data-login-erro]', raiz).textContent = 'E-mail ou senha não conferem. Use as credenciais de demonstração acima.';
        return;
      }
      P.sessao.entrar(email, $('#l-lembrar', raiz).checked);
      aoEntrar();
    });
  };
})();
