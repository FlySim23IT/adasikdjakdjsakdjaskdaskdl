/* ==========================================================================
   Suoni, HUD volume, notifiche, Spotlight, icone UI
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ============================ SUONI (WebAudio) =========================== */
let actx = null;
function beep(seq) {                       // seq: [frequenza, inizio, durata, onda, guadagno]
  if (state.volume <= 0) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    const t0 = actx.currentTime;
    seq.forEach(([f, s, d, type = 'sine', g = .1]) => {
      const o = actx.createOscillator(), a = actx.createGain();
      o.type = type; o.frequency.value = f;
      a.gain.setValueAtTime(.0001, t0 + s);
      a.gain.exponentialRampToValueAtTime(Math.max(.0002, g * state.volume), t0 + s + .01);
      a.gain.exponentialRampToValueAtTime(.0001, t0 + s + d);
      o.connect(a); a.connect(actx.destination);
      o.start(t0 + s); o.stop(t0 + s + d + .02);
    });
  } catch (e) { /* audio non disponibile */ }
}
const snd = {
  unlock:  () => beep([[660, 0, .09], [990, .07, .14]]),
  lock:    () => beep([[880, 0, .08], [520, .06, .14]]),
  notif:   () => beep([[1175, 0, .1, 'triangle'], [1568, .09, .22, 'triangle']]),
  tick:    () => beep([[1500, 0, .03, 'square', .03]]),
  shutter: () => beep([[220, 0, .04, 'square', .07], [130, .05, .07, 'square', .07]])
};

/* ===================== HUD VOLUME · NOTIFICHE · SPOTLIGHT ================ */
let hudT, ncOpen = false, spotOpen = false, demoDone = false;
const notifs = [], badges = { messages: 1, mail: 2 }, BADGE_APPS = ['messages', 'mail'];

function showHud() {
  const h = $('#hud');
  h.firstElementChild.style.height = (state.volume * 100) + '%';
  h.classList.add('show'); clearTimeout(hudT);
  hudT = setTimeout(() => h.classList.remove('show'), 1400);
}

const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'ora' : m + ' min fa'; };

function drawBadges() {
  Object.keys(badges).forEach(id => $$(`.app-icon[data-id="${id}"] .iw`).forEach(w => {
    let b = $('.badge', w);
    if (!badges[id]) { if (b) b.remove(); return; }
    if (!b) { b = el('b', 'badge'); w.append(b); }
    b.textContent = badges[id];
  }));
}

function renderNC() {
  const nc = $('#nc');
  const items = notifs.length
    ? notifs.map((n, i) => `<button class="nitem" data-i="${i}"><div class="ti">${iconSVG(n.app)}</div><div class="tx"><b>${n.title}</b><span>${n.body}</span></div><em>${ago(n.t)}</em></button>`).join('')
    : '<div class="nempty">Nessuna notifica</div>';
  nc.innerHTML = `<div class="nhd"><h3>Notifiche</h3>${notifs.length ? '<button class="nclear" id="ncClear">Cancella tutto</button>' : ''}</div><div class="nlist">${items}</div>`;
}

function ncToggle(force) {
  ncOpen = force === undefined ? !ncOpen : force;
  if (ncOpen) { ccToggle(false); renderNC(); }
  $('#nc').classList.toggle('show', ncOpen);
  $('#ccBack').hidden = !(ccOpen || ncOpen);
}

function pushNotif(app, title, body) {
  notifs.unshift({ app, title, body, t: Date.now() });
  if (BADGE_APPS.includes(app)) { badges[app] = (badges[app] || 0) + 1; drawBadges(); }
  if (!locked) toast(title, body, iconSVG(app));
  snd.notif();
  if (ncOpen) renderNC();
}

/* TOD: la notifica "Top of Descent" arriva da sola (nessun tasto), calcolata dal Timer di volo */
const TOD = { t: null };
function todSet(min) {
  clearTimeout(TOD.t); TOD.t = null; if (!(min > 0)) return;
  TOD.t = setTimeout(() => { TOD.t = null; pushNotif('efb', 'Top of Descent', 'Raggiunto il TOD: inizia la discesa, controlla ATIS e quota di transizione.'); }, min * 60000);
}
function todAuto() {
  const S = LS.get('ipad.ftimer', {});
  todSet(0); if (!S.t0 || !(S.g0 > 0)) return;
  const todNM = Math.max(0, ((xn(S, 'crz') - xn(S, 'tgt')) / 1000) * 3);
  const toTod = (S.d0 - todNM) / S.g0 - (Date.now() - S.t0) / 3600e3;   // ore al TOD
  if (toTod > 0) todSet(toTod * 60);
}

function spotRender(q) {
  q = q.trim().toLowerCase();
  const res = q ? APPS.filter(a => a.name.toLowerCase().includes(q)) : APPS.slice(0, 8);
  $('#spotList').innerHTML = (q ? '' : '<div class="shead">Suggerimenti</div>') +
    (res.map(a => `<button class="sres" data-id="${a.id}"><div class="ti">${iconSVG(a.id)}</div><b>${a.name}</b></button>`).join('') || '<div class="nempty">Nessun risultato</div>');
}

function spotToggle(force) {
  const want = force === undefined ? !spotOpen : force;
  if (want && (locked || current || busy)) return;
  spotOpen = want;
  const s = $('#spot'), inp = $('input', s);
  s.classList.toggle('show', spotOpen);
  if (spotOpen) { ccToggle(false); ncToggle(false); inp.value = ''; spotRender(''); setTimeout(() => inp.focus(), 80); }
  else inp.blur();
}

function initExtras() {
  /* tasti volume fisici */
  $('#volBtns').addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect(), f = (e.clientY - r.top) / r.height;
    const dir = f < 52 / 128 ? 1 : f > 76 / 128 ? -1 : 0;
    if (!dir) return;
    setState({ volume: clamp(Math.round((state.volume + dir / 16) * 16) / 16, 0, 1) });
    showHud(); snd.tick();
  });

  /* Centro Notifiche: clic su ora/data */
  const l = $('#statusbar .l');
  l.setAttribute('role', 'button'); l.setAttribute('aria-label', 'Centro Notifiche');
  l.addEventListener('click', () => ncToggle());
  const t0 = Date.now();
  if (DEMO().notif) notifs.push(
    { app: 'messages', title: 'Torre di Controllo', body: 'Pista 16L libera, vento 160° a 8 kt.', t: t0 - 4 * 60000 },
    { app: 'weather', title: 'Meteo', body: 'Condizioni VFR a Roma per le prossime 3 ore.', t: t0 - 22 * 60000 },
    { app: 'calendar', title: 'Briefing di volo', body: 'Oggi alle 14:00 · Sala pianificazione', t: t0 - 55 * 60000 }
  );
  $('#nc').addEventListener('click', e => {
    if (e.target.closest('#ncClear')) { notifs.length = 0; renderNC(); return; }
    const it = e.target.closest('.nitem'); if (!it) return;
    const n = notifs[+it.dataset.i]; ncToggle(false); if (n) openApp(n.app, null);
  });

  /* Spotlight */
  const inp = $('#spot input');
  inp.addEventListener('input', () => spotRender(inp.value));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape') spotToggle(false);
    if (e.key === 'Enter') { const f = $('#spotList .sres'); if (f) f.click(); }
  });
  $('#spot').addEventListener('click', e => {
    if (e.target.id === 'spot') return spotToggle(false);
    const r = e.target.closest('.sres'); if (!r) return;
    spotToggle(false); openApp(r.dataset.id, null);
  });
  $('#spotPill').addEventListener('click', () => spotToggle(true));
  let hy = null;
  const home = $('#home');
  home.addEventListener('pointerdown', e => { hy = e.clientY; });
  home.addEventListener('pointerup', e => { if (hy === null) return; const dy = (e.clientY - hy) / scaleK; hy = null; if (dy > 80 && !home.classList.contains('edit')) spotToggle(true); });
  home.addEventListener('pointercancel', () => { hy = null; });

  drawBadges();
}

/* ============================ ICONE UI COMUNI ============================ */
const UI = {
  play:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/></svg>',
  next:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 5v14l9-7zM15 5h3v14h-3z"/></svg>',
  prev:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 5v14l-9-7zM6 5h3v14H6z"/></svg>',
  send:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l7 8h-4.5v9h-5v-9H5z"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>'
};
const fmtT = s => `${Math.floor(s / 60)}:${pad2(Math.floor(s % 60))}`;
