/* ==========================================================================
   Schermo, Home, apertura/chiusura app, Centro di Controllo, blocco
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ============================ SCALA / ORARIO ============================= */
function fit() {
  const d = $('#device');
  scaleK = document.documentElement.classList.contains('real') ? Math.min(innerWidth / 1180, innerHeight / 820) : Math.min((innerWidth - 24) / d.offsetWidth, (innerHeight - 24) / d.offsetHeight, 1.3);
  d.style.setProperty('--k', scaleK);
}

function drawStatus() {
  $('#sbWifi').innerHTML = state.wifi ? WIFI_SVG : '';
  const air = $('#sbAir'); air.hidden = !state.airplane; air.innerHTML = state.airplane ? PLANE_SVG : '';
  const fill = state.lowPower ? '#ffd60a' : 'currentColor';
  $('#sbBatt').innerHTML = `<span class="pct">${battery}%</span><svg width="29" height="14" viewBox="0 0 29 14"><rect x=".5" y=".5" width="25" height="13" rx="4.2" fill="none" stroke="currentColor" opacity=".45"/><rect x="2" y="2" width="${(22 * battery / 100).toFixed(1)}" height="10" rx="2.6" fill="${fill}"/><path d="M27 4.6v4.8c1-.3 1.8-1.3 1.8-2.4S28 4.9 27 4.6z" fill="currentColor" opacity=".5"/></svg>`;
}

function tone() {
  const onApp = !!current && !locked;
  const dark = onApp ? (current.def.themed && state.theme === 'light') : LIGHT_WP.includes(state.wallpaper);
  $('#statusbar').classList.toggle('dark', dark);
  $('#indicator').classList.toggle('dark', dark);
}

function applyState() {
  $('#screen').dataset.theme = state.theme;
  $('#device').dataset.color = state.color;
  $$('.wp').forEach(w => { for (let i = 0; i < 6; i++) w.classList.remove('wp' + i); w.classList.add('wp' + state.wallpaper); });
  $('#dim').style.opacity = ((1 - state.brightness) * 0.78).toFixed(3);
  $('#stage').style.setProperty('--glow', GLOW[state.wallpaper] || GLOW[0]);
  drawStatus(); tone();
}

function tick() {
  const d = new Date();
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  $('#sbTime').textContent = hm;
  $('#sbDate').textContent = d.toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  $('#lTime').textContent = hm;
  $('#lDate').textContent = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
  const rot = (id, deg) => { const e = $(id); if (e) e.setAttribute('transform', `rotate(${deg} 60 60)`); };
  rot('#wH', h * 30); rot('#wM', m * 6); rot('#wS', s * 6);
}

/* ================================ HOME =================================== */
function buildHome() {
  const home = $('#home');
  const now = new Date();
  const ticks = Array.from({ length: 12 }, (_, i) => `<line x1="60" y1="9" x2="60" y2="${i % 3 ? 14 : 18}" stroke="#fff" stroke-width="${i % 3 ? 2 : 3.4}" stroke-linecap="round" transform="rotate(${i * 30} 60 60)"/>`).join('');
  home.innerHTML = `
    <div class="widgets">
      <div class="widget w-clock" data-app="clock">
        <svg viewBox="0 0 120 120" width="118" height="118"><circle cx="60" cy="60" r="58" fill="#121214"/>${ticks}
          <g stroke-linecap="round"><line id="wH" x1="60" y1="60" x2="60" y2="34" stroke="#fff" stroke-width="5.5"/><line id="wM" x1="60" y1="60" x2="60" y2="20" stroke="#fff" stroke-width="4"/><line id="wS" x1="60" y1="68" x2="60" y2="16" stroke="#ff9f0a" stroke-width="2"/></g>
          <circle cx="60" cy="60" r="4" fill="#ff9f0a"/></svg>
        <div class="wt"><b>Roma</b><span>Ora locale</span></div>
      </div>
      <div class="widget w-weather" data-app="weather">
        <div class="wcity">Roma</div><div class="wtemp">22°</div><div class="wcond">Sereno</div><div class="whl">Max 26° · Min 15°</div>
      </div>
      <div class="widget w-cal" data-app="calendar">
        <div class="wday">${now.toLocaleDateString('it-IT', { weekday: 'long' }).toUpperCase()}</div>
        <div class="wnum">${now.getDate()}</div>
        <div class="wev"><i></i>Briefing di volo · 14:00</div>
        <div class="wev"><i class="g"></i>Controllo meteo · 16:30</div>
      </div>
    </div>
    <div class="icons"></div>
    <button class="spotpill" id="spotPill" aria-label="Cerca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>Cerca</button>
    <div class="dots"><i></i><i class="on"></i><i></i></div>`;

  initHome(home);

  const dock = $('#dock');
  DOCK.forEach(id => dock.append(appIcon(id, false)));
  dock.append(el('div', 'dsep'));
  RECENT.forEach(id => dock.append(appIcon(id, false)));

  $$('.widget', home).forEach(w => {
    w.setAttribute('role', 'button'); w.tabIndex = 0;
    w.addEventListener('click', () => openApp(w.dataset.app, w));
    w.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openApp(w.dataset.app, w); } });
  });
}

function appIcon(id, label) {
  const def = appById(id);
  const a = el('div', 'app-icon');
  a.dataset.id = id;
  a.setAttribute('role', 'button'); a.tabIndex = 0; a.setAttribute('aria-label', def.name);
  a.innerHTML = `<div class="iw"><div class="icon">${iconSVG(id)}</div></div>${label ? `<span>${def.name}</span>` : ''}`;
  a.addEventListener('click', () => openApp(id, $('.icon', a)));
  a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openApp(id, $('.icon', a)); } });
  return a;
}

/* ============================ GESTIONE APP =============================== */
function openApp(id, src) {
  const def = appById(id);
  if (!def || current || busy || locked) return;
  if (!def.build) { toast(def.name, 'App non disponibile in questa simulazione.', iconSVG(id)); return; }
  busy = true;
  if (badges[id]) { badges[id] = 0; drawBadges(); }
  for (let k = notifs.length - 1; k >= 0; k--) if (notifs[k].app === id) notifs.splice(k, 1);
  spotToggle(false);
  const wrap = el('div', 'app' + (def.themed ? '' : ' fixed'));
  wrap.dataset.app = id;
  const sr = $('#screen').getBoundingClientRect();
  const r = src ? src.getBoundingClientRect() : sr;
  const K = sr.width / 1180;
  wrap.style.setProperty('--ox', ((r.left + r.width / 2 - sr.left) / K) + 'px');
  wrap.style.setProperty('--oy', ((r.top + r.height / 2 - sr.top) / K) + 'px');
  $('#appLayer').append(wrap);
  const inst = def.build(wrap) || {};
  current = { def, wrap, inst };
  ccToggle(false); ncToggle(false);
  $('#home').classList.add('away'); $('#dock').classList.add('away');
  tone();
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  setTimeout(() => { busy = false; }, 460);
}

function closeApp() {
  if (!current || busy) return;
  busy = true;
  const { wrap, inst } = current;
  current = null;
  if (inst.destroy) inst.destroy();
  wrap.classList.remove('open');
  $('#home').classList.remove('away'); $('#dock').classList.remove('away');
  tone();
  setTimeout(() => { wrap.remove(); busy = false; }, 460);
}

function toast(title, body, ico) {
  const t = $('#toast');
  t.innerHTML = `<div class="ti">${ico || ''}</div><div class="tx"><b>${title}</b><span>${body}</span></div>`;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2800);
}

/* =========================== CENTRO DI CONTROLLO ========================= */
function vslider(init, onChange) {
  const s = el('div', 'vs'), f = el('i'); s.append(f);
  let v = init;
  const set = (nv, fire) => { v = clamp(nv, 0, 1); f.style.height = (v * 100) + '%'; if (fire && onChange) onChange(v); };
  const ptr = e => { const r = s.getBoundingClientRect(); set(1 - (e.clientY - r.top) / r.height, true); };
  s.addEventListener('pointerdown', e => { s.setPointerCapture(e.pointerId); ptr(e); s.onpointermove = ptr; });
  s.addEventListener('pointerup', () => { s.onpointermove = null; });
  s.set = nv => set(nv, false); s.get = () => v;
  set(init, false);
  return s;
}

let ccOpen = false, ccBright, ccVol;
function buildCC() {
  const cc = $('#cc');
  cc.innerHTML = `
    <div class="cc-row">
      <div class="cc-card conn">
        <button class="cbtn" data-k="airplane">${G.plane}</button>
        <button class="cbtn" data-k="wifi">${G.wifi}</button>
        <button class="cbtn" data-k="bluetooth">${G.bt}</button>
        <button class="cbtn" data-k="theme">${G.moon}</button>
      </div>
      <div class="cc-card slot" id="ccB"></div>
      <div class="cc-card slot" id="ccV"></div>
    </div>
    <div class="cc-row r2">
      <button class="cc-card tile" data-k="lowPower">${G.batt}<span>Risparmio energetico</span></button>
      <button class="cc-card tile" data-k="lock">${G.lock}<span>Blocca schermo</span></button>
    </div>`;
  ccBright = vslider(state.brightness, v => setState({ brightness: clamp(v, 0.15, 1) }));
  ccVol = vslider(state.volume, v => setState({ volume: v }));
  ccBright.innerHTML += '<em>☀</em>'; ccVol.innerHTML += '<em>♪</em>';
  $('#ccB').append(ccBright); $('#ccV').append(ccVol);
  $$('[data-k]', cc).forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k;
    if (k === 'theme') setState({ theme: state.theme === 'dark' ? 'light' : 'dark' });
    else if (k === 'lock') { ccToggle(false); lockScreen(); }
    else setState({ [k]: !state[k] });
  }));
  listeners.add(syncCC);
  syncCC();
}
function syncCC() {
  const on = { airplane: state.airplane, wifi: state.wifi, bluetooth: state.bluetooth, theme: state.theme === 'dark', lowPower: state.lowPower };
  $$('#cc [data-k]').forEach(b => { const k = b.dataset.k; if (k in on) b.classList.toggle('on', !!on[k]); });
  if (ccBright) ccBright.set(state.brightness);
  if (ccVol) ccVol.set(state.volume);
}
function ccToggle(force) {
  ccOpen = force === undefined ? !ccOpen : force;
  if (ccOpen && ncOpen) { ncOpen = false; $('#nc').classList.remove('show'); }
  $('#cc').classList.toggle('show', ccOpen);
  $('#ccBack').hidden = !(ccOpen || ncOpen);
}

/* ============================ SCHERMATA DI BLOCCO ======================== */
function unlock() {
  if (!locked) return;
  locked = false;
  snd.unlock();
  if (!demoDone) {
    demoDone = true;
    if (!DEMO().notif) { /* niente notifiche di esempio */ } else {
    setTimeout(() => pushNotif('messages', 'Torre di Controllo', 'Autorizzato al decollo, pista 16L.'), 14000);
    setTimeout(() => pushNotif('weather', 'Meteo', 'QNH in aumento: 1016 hPa a Roma.'), 70000);
    }
  }
  const l = $('#lock'); l.style.transform = ''; l.classList.add('gone');
  tone();
}
function lockScreen() {
  if (locked) return;
  if (current) closeApp();
  ccToggle(false); ncToggle(false); spotToggle(false);
  snd.lock();
  locked = true;
  $('#lock').classList.remove('gone');
  tone();
}
function initLock() {
  const lock = $('#lock');
  let y0 = null;
  lock.addEventListener('pointerdown', e => { y0 = e.clientY; lock.setPointerCapture(e.pointerId); lock.style.transition = 'none'; });
  lock.addEventListener('pointermove', e => {
    if (y0 === null) return;
    lock.style.transform = `translateY(${Math.min(0, (e.clientY - y0) / scaleK)}px)`;
  });
  lock.addEventListener('pointercancel', () => { y0 = null; lock.style.transition = ''; lock.style.transform = ''; });
  lock.addEventListener('pointerup', e => {
    if (y0 === null) return;
    const dy = (e.clientY - y0) / scaleK; y0 = null;
    lock.style.transition = '';
    if (dy < -110 || Math.abs(dy) < 5) unlock(); else lock.style.transform = '';
  });
}
