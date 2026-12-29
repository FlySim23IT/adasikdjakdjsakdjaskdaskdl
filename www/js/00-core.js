/* ==========================================================================
   Utilità, database (server.py), stato globale, icone
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ============================== UTILITÀ ================================== */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pad2 = n => String(n).padStart(2, '0');
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage non disponibile */ } }
};

/* ===== Database nella cartella del progetto (server.py → data/ipad.db) =====
   Se la pagina è servita da server.py, tutti i dati ipad.* vengono letti dal database
   all'avvio e riscritti ad ogni modifica. Senza server si usa solo il localStorage. */
let SRV = false;
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  const _set = Storage.prototype.setItem, _rm = Storage.prototype.removeItem, mine = k => /^ipad\./.test(k);
  let db = null;
  try { const x = new XMLHttpRequest(); x.open('GET', '/api/db', false); x.send(); if (x.status === 200) db = JSON.parse(x.responseText); } catch (e) { /* nessun database */ }
  if (!db) return;
  SRV = true;
  const T = {}, P = {};
  const send = k => { const v = P[k]; delete P[k]; fetch('/api/db/' + encodeURIComponent(k), { method: v === null ? 'DELETE' : 'PUT', body: v === null ? undefined : v, keepalive: v === null || v.length < 60000 }).catch(() => {}); };
  const put = (k, v) => { P[k] = v; clearTimeout(T[k]); T[k] = setTimeout(() => send(k), 250); };
  const keys = Object.keys(db);
  if (keys.length) { Object.keys(localStorage).filter(mine).forEach(k => { if (!(k in db)) _rm.call(localStorage, k); }); keys.forEach(k => _set.call(localStorage, k, db[k])); }
  else Object.keys(localStorage).filter(mine).forEach(k => put(k, localStorage.getItem(k)));      // prima volta: carica quello che hai già
  Storage.prototype.setItem = function (k, v) { _set.call(this, k, v); if (this === localStorage && mine(k)) put(k, String(v)); };
  Storage.prototype.removeItem = function (k) { _rm.call(this, k); if (this === localStorage && mine(k)) put(k, null); };
  addEventListener('pagehide', () => Object.keys(P).forEach(k => { clearTimeout(T[k]); send(k); }));
})();

/* ============================ STATO GLOBALE ============================== */
const state = Object.assign({
  wifi: true, bluetooth: true, airplane: false, theme: 'dark',
  brightness: 0.92, wallpaper: 0, color: 'spacegray', lowPower: false, volume: 0.6
}, LS.get('ipad.state', {}));

let battery = 87, locked = true, scaleK = 1, current = null, busy = false;
const listeners = new Set();
const GLOW = ['#4a63ff', '#ff6a5e', '#1fb4e6', '#3cc47a', '#6b4cd6', '#8fc2ff'];   // alone dietro il dispositivo
const LIGHT_WP = [5];                       // sfondi chiari → testo scuro nella status bar

function setState(patch) {
  if ('airplane' in patch) { patch.wifi = !patch.airplane; patch.bluetooth = !patch.airplane; }
  if (patch.wifi === true || patch.bluetooth === true) patch.airplane = false;
  Object.assign(state, patch);
  LS.set('ipad.state', state);
  applyState();
  listeners.forEach(fn => fn(state));
}

/* ============================== ICONE SVG ================================ */
let _uid = 0;
const WIFI_SVG = '<svg width="20" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1.5 4.8a12 12 0 0 1 17 0"/><path d="M4.4 8a8 8 0 0 1 11.2 0"/><path d="M7.3 11a4 4 0 0 1 5.4 0"/></svg>';
const PLANE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>';

function iconSVG(name) {
  const u = 'g' + (++_uid);
  const bg = (c1, c2) => `<defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="100" height="100" fill="url(#${u})"/>`;
  const d = new Date();
  const FONT = 'font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif"';
  const petals = ['#ff453a', '#ff9f0a', '#ffd60a', '#30d158', '#64d2ff', '#0a84ff', '#bf5af2', '#ff375f']
    .map((c, i) => `<ellipse cx="50" cy="31" rx="10.5" ry="18" fill="${c}" opacity=".82" transform="rotate(${i * 45} 50 50)"/>`).join('');
  const map = {
    settings: bg('#c6c6cd', '#6c6c74') +
      '<circle cx="50" cy="50" r="33" fill="none" stroke="#f4f4f8" stroke-width="9" stroke-dasharray="13 12.92"/><circle cx="50" cy="50" r="25" fill="#f4f4f8"/><circle cx="50" cy="50" r="11" fill="#80808a"/>',
    sim: bg('#5cb6ff', '#0a62de') +
      '<path d="M0 80C25 68 52 84 100 70V100H0Z" fill="#fff" opacity=".25"/><g transform="rotate(42 50 50)" fill="#fff"><path d="M50 12C54 21 55 33 55 46V68L50 80L45 68V46C45 33 46 21 50 12Z"/><path d="M45 44L12 63V70L45 60ZM55 44L88 63V70L55 60Z"/><path d="M46 72L33 82V87L50 80L67 87V82L54 72Z"/></g>',
    efb: bg('#3b3b42', '#0e0e11') +
      '<circle cx="50" cy="50" r="30" fill="none" stroke="#f2f2f7" stroke-width="3.2"/><path d="M50 24L59 50H41Z" fill="#ff453a"/><path d="M50 76L59 50H41Z" fill="#f2f2f7"/><circle cx="50" cy="50" r="3.2" fill="#0e0e11"/><g stroke="#8e8e93" stroke-width="2.4" stroke-linecap="round"><path d="M50 16v6M50 78v6M16 50h6M78 50h6"/></g>',
    calc: bg('#444449', '#1a1a1c') +
      '<rect x="15" y="14" width="70" height="20" rx="6" fill="#2a2a2d"/><text x="80" y="30" text-anchor="end" font-size="15" fill="#fff" ' + FONT + '>128</text>' +
      [0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<rect x="${15 + c * 18.5}" y="${42 + r * 17.5}" width="14.5" height="13.5" rx="6" fill="${c === 3 ? '#ff9f0a' : r === 0 ? '#a5a5aa' : '#5a5a5f'}"/>`).join('')).join(''),
    notes: bg('#fffef6', '#f4f0df') +
      '<rect width="100" height="30" fill="#ffd60a"/><rect y="28" width="100" height="3" fill="#e0b800" opacity=".6"/><g stroke="#cfc9b0" stroke-width="2" stroke-linecap="round"><path d="M16 50H84M16 64H84M16 78H62"/></g><path d="M16 16H46" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>',
    clock: '<rect width="100" height="100" fill="#000"/><circle cx="50" cy="50" r="40" fill="#fff"/>' +
      Array.from({ length: 12 }, (_, i) => `<line x1="50" y1="14" x2="50" y2="${i % 3 ? 18.5 : 21}" stroke="#111" stroke-width="${i % 3 ? 1.6 : 2.6}" transform="rotate(${i * 30} 50 50)"/>`).join('') +
      '<g stroke-linecap="round"><line x1="50" y1="50" x2="50" y2="28" stroke="#111" stroke-width="4.5" transform="rotate(300 50 50)"/><line x1="50" y1="50" x2="50" y2="20" stroke="#111" stroke-width="3.2" transform="rotate(60 50 50)"/><line x1="50" y1="56" x2="50" y2="17" stroke="#ff9f0a" stroke-width="1.6" transform="rotate(168 50 50)"/></g><circle cx="50" cy="50" r="3" fill="#ff9f0a"/>',
    weather: bg('#2f86ff', '#74c5ff') +
      '<circle cx="66" cy="36" r="15" fill="#ffd60a"/><g fill="#fff"><circle cx="38" cy="66" r="15"/><circle cx="56" cy="58" r="19"/><circle cx="72" cy="68" r="13"/><rect x="38" y="66" width="34" height="15"/></g>',
    calendar: '<rect width="100" height="100" fill="#fff"/><text x="50" y="27" text-anchor="middle" font-size="13" font-weight="700" fill="#ff3b30" ' + FONT + '>' +
      d.toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '').toUpperCase() + '</text><text x="50" y="78" text-anchor="middle" font-size="54" font-weight="300" fill="#111" ' + FONT + '>' + d.getDate() + '</text>',
    photos: '<rect width="100" height="100" fill="#fff"/>' + petals,
    safari: bg('#4fc3ff', '#0a6cff') +
      '<circle cx="50" cy="50" r="33" fill="#fff" opacity=".95"/><circle cx="50" cy="50" r="29" fill="none" stroke="#0a6cff" stroke-width="1.6"/><g transform="rotate(45 50 50)"><path d="M50 22L58 50H42Z" fill="#ff453a"/><path d="M50 78L58 50H42Z" fill="#c7c7cc"/></g>',
    maps: bg('#9be58e', '#6fc7ee') +
      '<path d="M-5 70L105 38" stroke="#fff" stroke-width="11"/><path d="M30 105L62 -5" stroke="#ffd60a" stroke-width="8"/><circle cx="58" cy="44" r="13" fill="#ff453a"/><circle cx="58" cy="44" r="5" fill="#fff"/>',
    store: bg('#2bc4ff', '#0a64ff') +
      '<g stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"><path d="M33 72L50 28L67 72"/><path d="M39 58H61"/><path d="M26 72H40"/></g>',
    messages: bg('#62e476', '#18b436') +
      '<ellipse cx="50" cy="46" rx="34" ry="27" fill="#fff"/><path d="M30 64L22 80L44 70Z" fill="#fff"/>',
    mail: bg('#4cb8ff', '#0a64ff') +
      '<rect x="16" y="26" width="68" height="48" rx="8" fill="#fff"/><path d="M18 32L50 56L82 32" fill="none" stroke="#0a64ff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
    camera: bg('#b9b9c0', '#8d8d94') +
      '<rect x="16" y="32" width="68" height="44" rx="9" fill="#1c1c1e"/><rect x="34" y="26" width="22" height="9" rx="3" fill="#1c1c1e"/><circle cx="50" cy="54" r="15" fill="#2c2c2e" stroke="#8e8e93" stroke-width="3"/><circle cx="50" cy="54" r="7" fill="#0a84ff" opacity=".7"/><circle cx="74" cy="41" r="2.6" fill="#ffd60a"/>',
    vfly: bg('#14396a', '#071a33') +
      '<path d="M16 76C32 40 62 34 84 24" fill="none" stroke="#5ac8fa" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/><circle cx="16" cy="76" r="5.5" fill="#30d158"/><circle cx="84" cy="24" r="5.5" fill="#ff9f0a"/><g transform="translate(50 50) rotate(40) scale(2.2) translate(-12 -12)" fill="#fff"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></g>',
    youtube: bg('#ff4e45', '#c4130b') +
      '<rect x="16" y="29" width="68" height="42" rx="13" fill="#fff"/><path d="M43 39L63 50L43 61Z" fill="#d4170e"/>',
    twitch: bg('#a970ff', '#5b2bb8') +
      '<path d="M22 22H78V58L62 74H49L40 82V74H22Z" fill="#fff"/><rect x="43" y="35" width="6" height="18" rx="3" fill="#6a37c9"/><rect x="58" y="35" width="6" height="18" rx="3" fill="#6a37c9"/>',
    music: bg('#ff6a7d', '#f31c4a') +
      '<g fill="#fff"><ellipse cx="38" cy="68" rx="11" ry="8.5"/><rect x="46" y="26" width="5.5" height="42"/><path d="M51 26C62 28 70 34 70 46C64 40 58 40 51 38Z"/></g>'
  };
  Object.assign(map, extraIcons(bg, FONT));
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${map[name] || bg('#888', '#555')}</svg>`;
}

/* piccoli glifi bianchi per le righe di Impostazioni */
const G = {
  wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"><path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.7 12.4a9.5 9.5 0 0 1 12.6 0"/><path d="M9 15.8a5 5 0 0 1 6 0"/><circle cx="12" cy="19.2" r="1.1" fill="#fff"/></svg>',
  bt:   '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7.5l10 9-5.2 4.5V3l5.2 4.5L7 16.5"/></svg>',
  batt: '<svg viewBox="0 0 24 24" fill="#fff"><rect x="3" y="7" width="16" height="10" rx="2.5" fill="none" stroke="#fff" stroke-width="2"/><rect x="5" y="9" width="10" height="6" rx="1" /><rect x="20" y="10" width="2" height="4" rx="1"/></svg>',
  sun:  '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2" fill="#fff"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
  img:  '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8" fill="#fff"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" stroke-linecap="round"/></svg>',
  tab:  '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="12" cy="17.2" r=".7" fill="#fff"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="#fff"/></svg>',
  plane:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9.5" rx="2.5" fill="#fff"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};
