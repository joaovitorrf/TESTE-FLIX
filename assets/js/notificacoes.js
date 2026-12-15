/**
 * PIPOCAFLIX — notificacoes.js  (🔔 central de notificações dentro do site)
 *
 * Um sino no cabeçalho que avisa, sem a pessoa precisar entrar no perfil e procurar:
 *   • "Seu pedido “X” foi atendido!"            (pedidos/  → status 'atendido')
 *   • "Sobre o seu pedido “X”…"                 (pedidos/  → status 'recusado', com a resposta da equipe)
 *   • "O suporte respondeu o seu ticket"        (tickets/{id}/respostas → isAdmin == true)
 *   • "Seu ticket foi marcado como resolvido"   (tickets/ → status 'resolvido')
 *
 * Não cria nada novo no banco: só LÊ o que o site já grava. "Lida / não lida" fica no próprio
 * navegador (localStorage, por conta) — então não precisa mudar as regras do Firestore.
 *
 * Economia de leituras do Firestore:
 *   • resultado guardado 3 min na sessão (trocar de página não relê tudo);
 *   • a última resposta de cada ticket só é relida se a "ultimaAtividade" do ticket mudou;
 *   • só olha os 6 tickets mais recentes e eventos dos últimos 30 dias;
 *   • atualiza sozinho a cada 5 min, e só com a aba visível.
 *
 * Incluir com:  <script type="module" src="assets/js/notificacoes.js"></script>
 * (depois do bloco que cria window.PipocaAuth). Só aparece para quem está logado.
 */
import { getApps } from "https://www.gstatic.com/firebasejs/12.14.0/firebase-app.js";
import { getFirestore, collection, query, where, orderBy, limit, getDocs }
  from "https://www.gstatic.com/firebasejs/12.14.0/firebase-firestore.js";

const JANELA_MS = 30 * 24 * 3600 * 1000;   // só eventos dos últimos 30 dias
const CACHE_MS = 3 * 60 * 1000;
const REFRESH_MS = 5 * 60 * 1000;
const MAX_TICKETS = 6;

let _db = null, _uid = null, _itens = [], _aberto = false, _btn = null, _painel = null, _timer = 0;

/* ───────── utilidades ───────── */
function db() {
  if (_db) return _db;
  const app = getApps()[0];
  if (!app) return null;
  _db = getFirestore(app);
  return _db;
}
function usuario() { return (window.PipocaAuth && window.PipocaAuth.getUser && window.PipocaAuth.getUser()) || null; }
function ms(v) {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (v.seconds) return v.seconds * 1000;
  const t = new Date(v).getTime();
  return isNaN(t) ? 0 : t;
}
function esc(s) { const d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
function corta(s, n) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }
function quando(t) {
  const d = Date.now() - t;
  if (d < 60000) return 'agora há pouco';
  if (d < 3600000) return 'há ' + Math.floor(d / 60000) + ' min';
  if (d < 86400000) return 'há ' + Math.floor(d / 3600000) + ' h';
  if (d < 172800000) return 'ontem';
  if (d < 7 * 86400000) return 'há ' + Math.floor(d / 86400000) + ' dias';
  return new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
const kLidas = () => 'pflix_notif_lidas_' + _uid;
const kCache = () => 'pflix_notif_cache_' + _uid;
const kTickets = () => 'pflix_notif_tk_' + _uid;
function lerJSON(k, pad) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? pad : v; } catch (e) { return pad; } }
function gravarJSON(k, v, sess) { try { (sess ? sessionStorage : localStorage).setItem(k, JSON.stringify(v)); } catch (e) {} }
function lidas() { return lerJSON(kLidas(), {}); }
function naoLidas() { const l = lidas(); return _itens.filter(i => !l[i.id]); }

/* ───────── busca dos dados ───────── */
async function buscarPedidos(d) {
  const s = await getDocs(query(collection(d, 'pedidos'), where('uid', '==', _uid), limit(30)));
  const out = [], corte = Date.now() - JANELA_MS;
  s.forEach(x => {
    const p = x.data(); if (!p) return;
    if (p.status !== 'atendido' && p.status !== 'recusado') return;       // pendente não avisa
    const t = ms(p.atendidoEm) || ms(p.ts);
    if (!t || t < corte) return;
    const nome = corta(p.titulo, 60);
    out.push(p.status === 'atendido'
      ? { id: 'ped:' + x.id + ':' + t, t: t, icone: '🎉', titulo: 'Seu pedido foi atendido!', texto: '“' + nome + '” já está disponível no site.' + (p.resposta ? ' — ' + corta(p.resposta, 90) : ''), href: 'pedidos.html' }
      : { id: 'ped:' + x.id + ':' + t, t: t, icone: '📭', titulo: 'Sobre o seu pedido', texto: '“' + nome + '” não pôde ser atendido.' + (p.resposta ? ' ' + corta(p.resposta, 110) : ''), href: 'pedidos.html' });
  });
  return out;
}

async function buscarTickets(d) {
  const s = await getDocs(query(collection(d, 'tickets'), where('uid', '==', _uid), orderBy('ultimaAtividade', 'desc'), limit(MAX_TICKETS)));
  const cacheTk = lerJSON(kTickets(), {});
  const novoCache = {}, out = [], corte = Date.now() - JANELA_MS, docs = [];
  s.forEach(x => docs.push(x));

  await Promise.all(docs.map(async x => {
    const tk = x.data() || {}, ult = ms(tk.ultimaAtividade);
    if (!ult || ult < corte) return;
    const assunto = corta(tk.texto, 50) || 'sem assunto';

    // última resposta da EQUIPE: só relê do Firestore se o ticket mudou desde a última vez
    let resp = cacheTk[x.id] && cacheTk[x.id].ult === ult ? cacheTk[x.id].resp : undefined;
    if (resp === undefined) {
      try {
        const rs = await getDocs(query(collection(d, 'tickets', x.id, 'respostas'), orderBy('ts', 'desc'), limit(4)));
        resp = null;
        rs.forEach(r => { const v = r.data(); if (!resp && v && v.isAdmin === true) resp = { id: r.id, t: ms(v.ts), texto: v.texto || '' }; });
      } catch (e) { resp = null; }
    }
    novoCache[x.id] = { ult: ult, resp: resp };

    if (resp && resp.t && resp.t >= corte) {
      out.push({ id: 'tk:' + x.id + ':' + resp.id, t: resp.t, icone: '💬', titulo: 'O suporte respondeu seu ticket', texto: '“' + assunto + '” — ' + corta(resp.texto, 110), href: 'suporte.html' });
    }
    if (tk.status === 'resolvido') {
      out.push({ id: 'tkr:' + x.id + ':' + ult, t: ult, icone: '✅', titulo: 'Ticket resolvido', texto: '“' + assunto + '” foi marcado como resolvido.', href: 'suporte.html' });
    }
  }));
  gravarJSON(kTickets(), novoCache);
  return out;
}

async function carregar(forcar) {
  if (!_uid) return;
  if (!forcar) {
    const c = lerJSON(kCache(), null);
    if (c && Date.now() - c.ts < CACHE_MS && Array.isArray(c.itens)) { definir(c.itens); return; }
  }
  const d = db();
  if (!d) return;
  const [p, t] = await Promise.allSettled([buscarPedidos(d), buscarTickets(d)]);
  if (p.status === 'rejected' && t.status === 'rejected') {
    console.warn('[Notificações] não consegui ler pedidos/tickets:', p.reason && p.reason.code || p.reason);
    renderLista(true);
    return;
  }
  const itens = [].concat(p.status === 'fulfilled' ? p.value : [], t.status === 'fulfilled' ? t.value : [])
    .sort((a, b) => b.t - a.t).slice(0, 30);
  gravarJSON(kCache(), { ts: Date.now(), itens: itens }, true);
  definir(itens);
}

function definir(itens) {
  _itens = itens || [];
  // limpa "lidas" de eventos que já saíram da janela (o armazenamento não cresce pra sempre)
  const l = lidas(), vivos = {};
  _itens.forEach(i => { if (l[i.id]) vivos[i.id] = 1; });
  if (Object.keys(l).length !== Object.keys(vivos).length) gravarJSON(kLidas(), vivos);
  atualizarBadge();
  renderLista(false);
}

/* ───────── interface ───────── */
function injetarEstilo() {
  if (document.getElementById('pfxNotifCss')) return;
  const st = document.createElement('style');
  st.id = 'pfxNotifCss';
  st.textContent = `
.pfx-nb{position:relative;flex-shrink:0;width:38px;height:38px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;
  background:var(--glass,rgba(255,255,255,.06));border:1px solid var(--border-light,rgba(255,255,255,.12));color:var(--text-1,#fff);transition:background .15s,border-color .15s,transform .1s}
.pfx-nb:hover{border-color:var(--red,#ff2d43)}.pfx-nb:active{transform:scale(.94)}
.pfx-nb[hidden]{display:none}
.pfx-nb svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pfx-nb-badge{position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:99px;background:var(--red,#ff2d43);color:#fff;
  font:800 .66rem/18px var(--font-body,system-ui);text-align:center;box-shadow:0 0 0 2px var(--bg,#0a0a0f)}
.pfx-nb-badge[hidden]{display:none}
.pfx-nb.tem svg{animation:pfxSino 1.1s ease .4s 1}
@keyframes pfxSino{0%,100%{transform:rotate(0)}15%{transform:rotate(14deg)}30%{transform:rotate(-12deg)}45%{transform:rotate(8deg)}60%{transform:rotate(-5deg)}}
@media (prefers-reduced-motion:reduce){.pfx-nb.tem svg{animation:none}}
@media (max-width:768px){.pfx-nb{width:34px;height:34px}.pfx-nb svg{width:17px;height:17px}.pfx-nb-badge{top:-5px;right:-5px}}
.pfx-np{position:fixed;z-index:1200;top:64px;right:14px;width:min(390px,calc(100vw - 20px));max-height:min(540px,calc(100vh - 90px));display:flex;flex-direction:column;
  background:var(--panel,#16161f);border:1px solid var(--border-light,rgba(255,255,255,.14));border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.55);overflow:hidden;color:var(--text-1,#fff)}
.pfx-np[hidden]{display:none}
.pfx-np-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px 12px;border-bottom:1px solid var(--border,rgba(255,255,255,.08))}
.pfx-np-h h3{margin:0;font:800 1rem var(--font-display,var(--font-body,system-ui))}
.pfx-np-all{background:none;border:0;color:var(--red,#ff2d43);font:700 .78rem var(--font-body,system-ui);cursor:pointer;padding:6px 4px;min-height:32px}
.pfx-np-all[disabled]{opacity:.4;cursor:default}
.pfx-np-l{overflow-y:auto;overscroll-behavior:contain;padding:6px}
.pfx-ni{display:flex;gap:12px;align-items:flex-start;padding:11px 10px;border-radius:12px;text-decoration:none;color:inherit;position:relative;transition:background .12s}
.pfx-ni:hover,.pfx-ni:focus-visible{background:var(--card,rgba(255,255,255,.06));outline:none}
.pfx-ni-i{flex-shrink:0;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.1rem;background:var(--card-hover,rgba(255,255,255,.08))}
.pfx-ni-c{min-width:0;flex:1}
.pfx-ni-t{font:700 .88rem/1.3 var(--font-body,system-ui);margin:0 0 2px;color:var(--text-1,#fff)}
.pfx-ni-x{font-size:.8rem;line-height:1.4;color:var(--text-2,#b8b8c8);margin:0;word-break:break-word}
.pfx-ni-q{font-size:.7rem;color:var(--text-3,#8a8a9c);margin-top:4px;display:block}
.pfx-ni.nova .pfx-ni-t::after{content:'';display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--red,#ff2d43);margin-left:7px;vertical-align:middle}
.pfx-ni.nova{background:rgba(255,45,67,.07)}
.pfx-vazio{padding:34px 20px;text-align:center;color:var(--text-3,#8a8a9c);font-size:.86rem;line-height:1.5}
.pfx-vazio b{display:block;font-size:2rem;margin-bottom:6px;filter:grayscale(.3)}
.pfx-np-f{padding:10px 14px;border-top:1px solid var(--border,rgba(255,255,255,.08));display:flex;gap:14px;justify-content:center;font-size:.78rem}
.pfx-np-f a{color:var(--text-2,#b8b8c8);text-decoration:none;font-weight:600}.pfx-np-f a:hover{color:var(--red,#ff2d43)}
@media (max-width:600px){.pfx-np{left:10px;right:10px;width:auto;border-radius:14px}}
[data-theme="light"] .pfx-np{box-shadow:0 14px 40px rgba(20,22,60,.2)}
`;
  document.head.appendChild(st);
}

function montarBotao() {
  if (_btn) return true;
  const ancora = document.getElementById('themeToggle') || document.getElementById('authBtn');
  if (!ancora || !ancora.parentNode) return false;
  injetarEstilo();
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pfx-nb'; b.id = 'notifBell'; b.hidden = true;
  b.setAttribute('aria-label', 'Notificações'); b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg><span class="pfx-nb-badge" hidden></span>';
  ancora.parentNode.insertBefore(b, ancora);
  b.addEventListener('click', e => { e.stopPropagation(); alternar(); });
  _btn = b;

  const p = document.createElement('div');
  p.className = 'pfx-np'; p.id = 'notifPanel'; p.hidden = true;
  p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Central de notificações');
  p.innerHTML = '<div class="pfx-np-h"><h3>🔔 Notificações</h3><button type="button" class="pfx-np-all" id="notifAll">Marcar todas como lidas</button></div>' +
    '<div class="pfx-np-l" id="notifList"></div>' +
    '<div class="pfx-np-f"><a href="pedidos.html">Meus pedidos</a><a href="suporte.html">Suporte</a></div>';
  document.body.appendChild(p);
  _painel = p;
  p.querySelector('#notifAll').addEventListener('click', marcarTodas);
  document.addEventListener('click', e => { if (_aberto && !p.contains(e.target) && !b.contains(e.target)) fechar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && _aberto) { fechar(); b.focus(); } });
  window.addEventListener('resize', () => { if (_aberto) posicionar(); });
  return true;
}

function posicionar() {
  const h = document.querySelector('.header, #mainHeader');
  const base = h ? h.getBoundingClientRect().bottom : (_btn ? _btn.getBoundingClientRect().bottom : 56);
  _painel.style.top = Math.max(base + 6, 8) + 'px';
}

function atualizarBadge() {
  if (!_btn) return;
  const n = naoLidas().length, bd = _btn.querySelector('.pfx-nb-badge');
  bd.hidden = n === 0;
  bd.textContent = n > 9 ? '9+' : String(n);
  _btn.classList.toggle('tem', n > 0);
  _btn.setAttribute('aria-label', n ? 'Notificações — ' + n + (n === 1 ? ' nova' : ' novas') : 'Notificações');
  const all = _painel && _painel.querySelector('#notifAll');
  if (all) all.disabled = n === 0;
}

function renderLista(erro) {
  if (!_painel) return;
  const box = _painel.querySelector('#notifList');
  if (erro && !_itens.length) {
    box.innerHTML = '<div class="pfx-vazio"><b>⚠️</b>Não consegui carregar agora.<br>Tente de novo em instantes.</div>';
    return;
  }
  if (!_itens.length) {
    box.innerHTML = '<div class="pfx-vazio"><b>🔕</b>Nada por aqui ainda.<br>Quando um pedido seu for atendido ou o suporte responder, avisamos você aqui.</div>';
    return;
  }
  const l = lidas();
  box.innerHTML = _itens.map(i =>
    '<a class="pfx-ni' + (l[i.id] ? '' : ' nova') + '" href="' + esc(i.href) + '" data-id="' + esc(i.id) + '">' +
      '<span class="pfx-ni-i" aria-hidden="true">' + i.icone + '</span>' +
      '<span class="pfx-ni-c"><p class="pfx-ni-t">' + esc(i.titulo) + '</p><p class="pfx-ni-x">' + esc(i.texto) + '</p><span class="pfx-ni-q">' + quando(i.t) + '</span></span>' +
    '</a>').join('');
  box.querySelectorAll('.pfx-ni').forEach(a => a.addEventListener('click', () => marcar(a.dataset.id)));
}

function marcar(id) { const l = lidas(); l[id] = 1; gravarJSON(kLidas(), l); atualizarBadge(); }
function marcarTodas() {
  const l = lidas(); _itens.forEach(i => { l[i.id] = 1; });
  gravarJSON(kLidas(), l); atualizarBadge(); renderLista(false);
}

function abrir() {
  if (!_painel) return;
  posicionar(); _painel.hidden = false; _aberto = true;
  _btn.setAttribute('aria-expanded', 'true');
  renderLista(false);
  carregar(false).catch(() => {});         // se o cache velhinho passou de 3 min, atualiza ao abrir
}
function fechar() { if (!_painel) return; _painel.hidden = true; _aberto = false; _btn.setAttribute('aria-expanded', 'false'); }
function alternar() { _aberto ? fechar() : abrir(); }

/* ───────── ciclo de vida ───────── */
function aoMudarUsuario(u) {
  clearInterval(_timer);
  if (!u) { _uid = null; _itens = []; if (_btn) _btn.hidden = true; fechar(); return; }
  if (!montarBotao()) return;
  _uid = u.uid; _btn.hidden = false; _itens = [];
  atualizarBadge();
  carregar(false).catch(e => console.warn('[Notificações]', e && e.message || e));
  _timer = setInterval(() => { if (!document.hidden) carregar(true).catch(() => {}); }, REFRESH_MS);
}

function iniciar() {
  let tentativas = 0;
  (function esperarAuth() {
    if (window.PipocaAuth && window.PipocaAuth.onAuthChanged) {
      window.PipocaAuth.onAuthChanged(aoMudarUsuario);
      return;
    }
    if (++tentativas < 60) setTimeout(esperarAuth, 250);
  })();
}

window.PipocaNotif = { recarregar: () => carregar(true), abrir: abrir, fechar: fechar, _definir: definir, _estado: () => ({ uid: _uid, itens: _itens }) };

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
else iniciar();
