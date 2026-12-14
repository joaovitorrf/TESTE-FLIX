/**
 * PIPOCAFLIX — lupa-global.js
 * A lupa/caixa de busca do cabeçalho SEMPRE pesquisa filmes e séries, em qualquer página.
 *
 * Por quê: cada página tinha o seu próprio jeito de tratar a busca do cabeçalho. Em
 * elenco.html o campo do celular só filtrava ATORES; em assistidos.html o campo abria e
 * não fazia nada. Aqui fica uma regra única, que vale em todas as páginas:
 *
 *   • Enter no campo de busca (desktop ou celular)  →  buscar.html?q=...
 *   • Clique/Enter/Espaço na lupa do desktop        →  buscar.html?q=...
 *
 * Usa captura no document (roda antes dos códigos de cada página), então não importa a
 * ordem em que os scripts carregam nem se a página tem busca própria.
 *
 * Incluir com:  <script src="assets/js/lupa-global.js" defer></script>
 */
(function () {
  'use strict';
  if (window.__pfxLupaGlobal) return;
  window.__pfxLupaGlobal = true;

  // buscar.html já é a página de busca (e tem o campo dela): não interferir.
  if (/(^|\/)buscar(\.html)?$/i.test(location.pathname)) return;

  var CAMPOS = { desktopSearchInput: 1, mobileSearchInput: 1 };

  function irParaBusca(texto) {
    var q = String(texto || '').trim();
    location.href = 'buscar.html' + (q ? '?q=' + encodeURIComponent(q) : '');
  }

  function valorDoCampoDesktop() {
    var i = document.getElementById('desktopSearchInput');
    return i ? i.value : '';
  }

  // Enter no campo de busca do cabeçalho
  document.addEventListener('keydown', function (e) {
    if (e.isComposing) return;                       // teclado com sugestão de palavra (celular)
    var el = e.target;
    if (!el) return;

    if (e.key === 'Enter' && el.id && CAMPOS[el.id]) {
      e.preventDefault();
      e.stopImmediatePropagation();
      irParaBusca(el.value);
      return;
    }

    // lupa do desktop acionada pelo teclado (ela tem role="button")
    if ((e.key === 'Enter' || e.key === ' ') && el.classList && el.classList.contains('search-icon')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      irParaBusca(valorDoCampoDesktop());
    }
  }, true);

  // Clique na lupa do desktop
  document.addEventListener('click', function (e) {
    var icone = e.target && e.target.closest && e.target.closest('.search-wrapper .search-icon');
    if (!icone) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    irParaBusca(valorDoCampoDesktop());
  }, true);
})();
