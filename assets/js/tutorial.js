/**
 * PIPOCAFLIX — tutorial.js  (tour guiado "como usar o app")
 *
 * Mostra, na primeira visita, um passo a passo que DESTACA os botões de verdade da tela e explica
 * pra que serve cada um. Funciona no PC e no celular (os passos se adaptam ao que está visível).
 *
 * COMO LEMBRA QUEM JÁ FEZ
 *   Cada navegador/celular guarda a própria marca: localStorage ("pflix_tutorial_v1") + um cookie de
 *   reserva ("pflix_tut_v1") — se a pessoa limpar um dos dois, o outro ainda segura. Terminou, pulou
 *   ou apertou Esc = não aparece mais naquele aparelho. (Não depende de login.)
 *
 * QUANDO APARECE
 *   Só na home (index.html), depois que as capas carregaram e SEM nada bloqueando a tela (o aviso de
 *   acesso/teste do acesso-vip.js tem prioridade). Pra rever: index.html?tutorial=1
 *   (o botão "Fazer o tour guiado" em como-usar.html leva pra lá), ou PipocaTutorial.abrir().
 *
 * Incluir com:  <script src="assets/js/tutorial.js" defer></script>
 */
(function () {
  'use strict';
  if (window.PipocaTutorial) return;

  var KEY = 'pflix_tutorial_v1', COOKIE = 'pflix_tut_v1';

  /* ───────── memória (por navegador) ───────── */
  function jaFez() {
    try { if (localStorage.getItem(KEY)) return true; } catch (e) {}
    return document.cookie.indexOf(COOKIE + '=1') !== -1;
  }
  function marcarFeito(como) {
    try { localStorage.setItem(KEY, JSON.stringify({ feito: 1, como: como, em: Date.now() })); } catch (e) {}
    try { document.cookie = COOKIE + '=1; max-age=31536000; path=/; SameSite=Lax'; } catch (e) {}
  }

  /* ───────── passos ───────── */
  // alvo: lista de seletores — vale o primeiro que estiver visível na tela (assim o mesmo passo serve PC e celular).
  // Sem nenhum alvo visível, o passo é pulado; passos sem "alvo" ficam no centro da tela.
  var PASSOS = [
    { titulo: 'Bem-vindo ao PipocaFlix! 🍿', texto: 'Vou te mostrar em 1 minutinho onde fica cada coisa. Você pode pular quando quiser.' },
    { alvo: ['#mainHeader .nav'], titulo: 'Menu principal', texto: 'Aqui você vai para Início, Filmes, Séries e Canais ao vivo. Em “Mais” ficam Pedidos, Suporte e o “Como Usar”.' },
    { alvo: ['#bottomNavMobile'], titulo: 'Menu de baixo', texto: 'Use estes botões para ir ao Início, Filmes, Séries, TV Online e Shorts — com o dedão, de qualquer lugar.' },
    { alvo: ['#hamburgerBtn'], titulo: 'Mais opções ☰', texto: 'Aqui dentro ficam seus Pedidos, o Suporte, o “Como Usar” e outras páginas.' },
    { alvo: ['.search-wrapper', '#mobileSearchToggle'], titulo: 'Busca', texto: 'Procure qualquer filme ou série pelo nome. Dá até pra buscar falando, no botão do microfone 🎤.' },
    { alvo: ['#filmesTrack .card', '.carousel-track .card'], titulo: 'As capas', texto: { pc: 'Passe o mouse numa capa para ver o trailer e clique para abrir. O ❤️ salva na sua Minha Lista.', cel: 'Toque numa capa para abrir o filme ou a série. O ❤️ salva na sua Minha Lista.' } },
    { alvo: ['#elencoHomeSection'], titulo: 'Elenco 🎭', texto: 'Toque num ator para ver todos os filmes e séries dele que estão aqui no site.' },
    { alvo: ['#authBtn'], titulo: 'Sua conta', texto: 'Entre com o Google para guardar favoritos, o que você já assistiu e o ponto onde parou — tudo sincroniza entre seus aparelhos.' },
    { alvo: ['#notifBell'], titulo: 'Notificações 🔔', texto: 'Quando um pedido seu for atendido ou o suporte responder um ticket, o aviso aparece aqui.' },
    { alvo: ['.vip-btn-header', '#pfxTrialPill'], titulo: 'Teste grátis e VIP ⭐', texto: 'Você pode testar de graça por 24 horas. Depois, o VIP libera tudo, sem limite de tempo.' },
    { alvo: ['#themeToggle'], titulo: 'Tema claro ou escuro', texto: 'Troque o visual do site quando quiser — fica salvo neste aparelho.' },
    { titulo: 'Tudo pronto! 🎬', texto: 'Dica: em Filmes e Séries dá pra filtrar por ano, duração, nota, dublado/legendado e categoria. Para rever este tour, abra “Como Usar”.', final: true }
  ];

  /* ───────── estilo ───────── */
  function injetarEstilo() {
    if (document.getElementById('pfxTutCss')) return;
    var s = document.createElement('style');
    s.id = 'pfxTutCss';
    s.textContent = [
      '.pfx-tut{position:fixed;inset:0;z-index:10000;font-family:var(--font-body,system-ui,sans-serif)}',
      '.pfx-tut-bloq{position:absolute;inset:0;background:transparent}',
      '.pfx-tut.centro .pfx-tut-bloq{background:rgba(5,5,12,.82)}',
      '.pfx-tut-furo{position:fixed;border-radius:14px;pointer-events:none;box-shadow:0 0 0 100vmax rgba(5,5,12,.8),0 0 0 3px var(--red,#ff2d43),0 0 26px 4px var(--red-glow,rgba(255,45,67,.5));transition:top .28s ease,left .28s ease,width .28s ease,height .28s ease}',
      '.pfx-tut.centro .pfx-tut-furo{display:none}',
      '.pfx-tut-card{position:fixed;width:min(380px,calc(100vw - 24px));box-sizing:border-box;padding:18px 18px 14px;border-radius:18px;background:var(--panel,#16161f);color:var(--text-1,#fff);border:1px solid var(--border-light,rgba(255,255,255,.16));box-shadow:0 22px 60px rgba(0,0,0,.6)}',
      '.pfx-tut.centro .pfx-tut-card{left:50%;top:50%;transform:translate(-50%,-50%)}',
      '.pfx-tut-n{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-3,#8a8a9c);margin:0 0 6px}',
      '.pfx-tut-t{margin:0 0 6px;font:800 1.15rem/1.25 var(--font-display,var(--font-body,system-ui))}',
      '.pfx-tut-x{margin:0 0 14px;font-size:.92rem;line-height:1.55;color:var(--text-2,#c4c4d2)}',
      '.pfx-tut-bar{height:4px;border-radius:9px;background:var(--border-light,rgba(255,255,255,.14));overflow:hidden;margin:0 0 14px}',
      '.pfx-tut-bar i{display:block;height:100%;background:var(--red,#ff2d43);border-radius:9px;transition:width .3s ease}',
      '.pfx-tut-btns{display:flex;align-items:center;gap:8px}',
      '.pfx-tut-btns .esp{flex:1}',
      '.pfx-tut-b{min-height:44px;padding:0 18px;border-radius:999px;border:1px solid var(--border-light,rgba(255,255,255,.2));background:transparent;color:var(--text-1,#fff);font:700 .88rem var(--font-body,system-ui);cursor:pointer}',
      '.pfx-tut-b:hover{border-color:var(--red,#ff2d43)}',
      '.pfx-tut-b.pri{background:var(--red,#ff2d43);border-color:var(--red,#ff2d43);color:#fff}',
      '.pfx-tut-b.pri:hover{filter:brightness(1.1)}',
      '.pfx-tut-b.pular{border:0;color:var(--text-3,#8a8a9c);padding:0 8px;font-weight:600}',
      '.pfx-tut-b.pular:hover{color:var(--text-1,#fff)}',
      '.pfx-tut-b:focus-visible{outline:3px solid #fff;outline-offset:2px}',
      '@media (prefers-reduced-motion:reduce){.pfx-tut-furo,.pfx-tut-bar i{transition:none}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ───────── motor do tour ───────── */
  var estado = null;   // { passos, i, el, furo, card, ... }

  function visivel(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function achar(sels) {
    for (var i = 0; i < sels.length; i++) {
      var els = document.querySelectorAll(sels[i]);
      for (var j = 0; j < els.length; j++) if (visivel(els[j])) return els[j];
    }
    return null;
  }
  function eCelular() { return window.matchMedia('(max-width: 768px)').matches; }

  function montarPassos() {
    return PASSOS.map(function (p) { return { p: p, alvo: p.alvo ? achar(p.alvo) : null }; })
      .filter(function (x) { return !x.p.alvo || x.alvo; });          // sem alvo visível → pula o passo
  }

  function abrir(forcado) {
    if (estado) return;
    var passos = montarPassos();
    if (passos.length < 2) return;
    injetarEstilo();

    var raiz = document.createElement('div');
    raiz.className = 'pfx-tut'; raiz.id = 'pfxTut';
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-labelledby', 'pfxTutT');
    raiz.innerHTML = '<div class="pfx-tut-bloq"></div><div class="pfx-tut-furo"></div>' +
      '<div class="pfx-tut-card" aria-live="polite">' +
        '<p class="pfx-tut-n"></p><h2 class="pfx-tut-t" id="pfxTutT"></h2><p class="pfx-tut-x"></p>' +
        '<div class="pfx-tut-bar"><i></i></div>' +
        '<div class="pfx-tut-btns"><button type="button" class="pfx-tut-b pular">Pular</button><span class="esp"></span>' +
        '<button type="button" class="pfx-tut-b voltar">Voltar</button><button type="button" class="pfx-tut-b pri prox">Próximo</button></div>' +
      '</div>';
    document.body.appendChild(raiz);

    estado = {
      passos: passos, i: 0, raiz: raiz,
      furo: raiz.querySelector('.pfx-tut-furo'), card: raiz.querySelector('.pfx-tut-card'),
      overflowAntes: document.documentElement.style.overflow, foco: document.activeElement
    };
    document.documentElement.style.overflow = 'hidden';

    raiz.querySelector('.pular').addEventListener('click', function () { fechar('pulou'); });
    raiz.querySelector('.voltar').addEventListener('click', function () { ir(estado.i - 1); });
    raiz.querySelector('.prox').addEventListener('click', function () {
      if (estado.i >= estado.passos.length - 1) fechar('concluiu'); else ir(estado.i + 1);
    });
    document.addEventListener('keydown', teclas, true);
    window.addEventListener('resize', reposicionar);
    window.addEventListener('scroll', reposicionar, true);
    ir(0);
  }

  function ir(n) {
    if (!estado) return;
    n = Math.max(0, Math.min(n, estado.passos.length - 1));
    estado.i = n;
    var x = estado.passos[n], p = x.p, raiz = estado.raiz;
    // o elemento pode ter sido recriado desde que montamos a lista: acha de novo
    x.alvo = p.alvo ? achar(p.alvo) : null;

    var txt = typeof p.texto === 'object' ? (eCelular() ? p.texto.cel : p.texto.pc) : p.texto;
    raiz.querySelector('.pfx-tut-n').textContent = p.final || n === 0 ? '' : 'Passo ' + n + ' de ' + (estado.passos.length - 2);
    raiz.querySelector('.pfx-tut-t').textContent = p.titulo;
    raiz.querySelector('.pfx-tut-x').textContent = txt;
    raiz.querySelector('.pfx-tut-bar i').style.width = Math.round(((n + 1) / estado.passos.length) * 100) + '%';
    raiz.querySelector('.voltar').style.display = n === 0 ? 'none' : '';
    raiz.querySelector('.pular').style.display = p.final ? 'none' : '';
    var prox = raiz.querySelector('.prox');
    prox.textContent = n === 0 ? 'Começar' : (p.final ? 'Concluir' : 'Próximo');
    raiz.classList.toggle('centro', !x.alvo);

    if (x.alvo) {
      // alvos fixos (cabeçalho, barra de baixo) não precisam rolar; o resto vem pro meio da tela
      var fixo = !!x.alvo.closest('#mainHeader, #bottomNavMobile');
      if (!fixo) x.alvo.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });   // instantâneo: o scroll suave da página atrasaria o destaque
    }
    setTimeout(function () { reposicionar(); prox.focus({ preventScroll: true }); }, x.alvo && !x.alvo.closest('#mainHeader, #bottomNavMobile') ? 260 : 20);
    reposicionar();
  }

  function reposicionar() {
    if (!estado) return;
    var x = estado.passos[estado.i], card = estado.card, furo = estado.furo;
    var vw = window.innerWidth, vh = window.innerHeight, M = 12;
    if (!x.alvo || !document.contains(x.alvo)) { card.style.left = card.style.top = card.style.transform = ''; return; }   // passo central: o CSS (.centro) manda
    var r = x.alvo.getBoundingClientRect(), pad = 6;
    var fx = Math.max(r.left - pad, 4), fy = Math.max(r.top - pad, 4);
    var fw = Math.min(r.width + pad * 2, vw - fx - 4), fh = Math.min(r.height + pad * 2, vh - fy - 4);
    furo.style.left = fx + 'px'; furo.style.top = fy + 'px'; furo.style.width = fw + 'px'; furo.style.height = fh + 'px';

    // balão: do lado com mais espaço (embaixo ou em cima do destaque), sempre dentro da tela
    var cw = card.offsetWidth, ch = card.offsetHeight;
    var abaixo = vh - (fy + fh) - M, acima = fy - M;
    var top = abaixo >= ch || abaixo >= acima ? fy + fh + M : fy - ch - M;
    top = Math.max(M, Math.min(top, vh - ch - M));
    var left = Math.max(M, Math.min(fx + fw / 2 - cw / 2, vw - cw - M));
    card.style.transform = 'none';
    card.style.top = top + 'px'; card.style.left = left + 'px';
  }

  function teclas(e) {
    if (!estado) return;
    if (e.key === 'Escape') { e.preventDefault(); fechar('esc'); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); estado.raiz.querySelector('.prox').click(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); if (estado.i > 0) ir(estado.i - 1); return; }
    if (e.key === 'Tab') {                                   // mantém o foco dentro do balão
      var bs = Array.prototype.filter.call(estado.card.querySelectorAll('button'), function (b) { return b.style.display !== 'none'; });
      if (!bs.length) return;
      var primeiro = bs[0], ultimo = bs[bs.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
      else if (!estado.card.contains(document.activeElement)) { e.preventDefault(); primeiro.focus(); }
    }
  }

  function fechar(como) {
    if (!estado) return;
    marcarFeito(como || 'fechou');
    document.removeEventListener('keydown', teclas, true);
    window.removeEventListener('resize', reposicionar);
    window.removeEventListener('scroll', reposicionar, true);
    document.documentElement.style.overflow = estado.overflowAntes || '';
    if (estado.raiz.parentNode) estado.raiz.parentNode.removeChild(estado.raiz);
    try { if (estado.foco && estado.foco.focus) estado.foco.focus({ preventScroll: true }); } catch (e) {}
    window.scrollTo(0, 0);
    estado = null;
  }

  /* ───────── quando começar sozinho ───────── */
  function algoBloqueando() {
    var ov = document.getElementById('pfxAcessoOverlay');                       // aviso de acesso / fim do teste
    if (ov && visivel(ov)) return true;
    if (document.querySelector('.mobile-search-overlay.open, .pflix-modal-overlay.open')) return true;
    return false;
  }
  function esperarEIniciar(forcado) {
    var tentativas = 0;
    (function tick() {
      if (estado) return;
      if (++tentativas > 60) return;                                            // ~24 s e desiste (tenta de novo na próxima visita)
      var pronto = document.querySelector('#filmesTrack .card') && !algoBloqueando() && !document.hidden;
      if (!pronto) return void setTimeout(tick, 400);
      setTimeout(function () { if (!estado && !algoBloqueando() && (forcado || !jaFez())) abrir(forcado); }, 900);
    })();
  }

  window.PipocaTutorial = { abrir: function () { abrir(true); }, jaFez: jaFez, resetar: function () { try { localStorage.removeItem(KEY); } catch (e) {} document.cookie = COOKIE + '=; max-age=0; path=/'; } };

  function iniciar() {
    var q = new URLSearchParams(location.search);
    var forcado = q.get('tutorial') === '1';
    if (forcado) {                                                              // limpa o ?tutorial=1 da barra de endereço
      q.delete('tutorial');
      try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash); } catch (e) {}
      return esperarEIniciar(true);
    }
    if (jaFez()) return;                                                        // este aparelho já viu: não incomoda
    esperarEIniciar(false);
  }

  if (document.readyState === 'complete') iniciar();
  else window.addEventListener('load', iniciar, { once: true });
})();
