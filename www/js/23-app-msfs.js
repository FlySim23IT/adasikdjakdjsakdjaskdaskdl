/* ==========================================================================
   23-app-msfs.js
   App MSFS 2020: collegamento a Microsoft Flight Simulator tramite server.py (SimConnect).
   - un poller in background chiede /api/msfs: quando MSFS è acceso compare l'icona nella
     barra di stato, arriva una notifica "collegato" e l'app mostra i dati di volo;
   - modalità Demo (Collegamento → Demo) per vedere l'app senza simulatore.
   Requisiti: Windows, MSFS sullo stesso PC di server.py, `pip install SimConnect`.
   ========================================================================== */
'use strict';

const MSFS = { on: false, flying: false, avail: true, server: true, demo: false, err: '', hint: '', d: null, at: 0, fast: 0 };
const MSFS_S = Object.assign({ demo: false, fuel: 'kg' }, LS.get('ipad.msfs', {}));
const msfsSubs = new Set();
let msfsTimer = null, msfsWas = false;

/* icona dell'app (usata da extraIcons) */
function msfsIcon(bg, FONT) {
  return bg('#1b6fe0', '#06224f') +
    '<path d="M0 78C20 66 36 72 52 62 72 50 84 28 100 22V100H0Z" fill="#fff" opacity=".12"/>' +
    '<g transform="translate(19 10) scale(2.7)"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="#fff"/></g>' +
    `<text x="50" y="93" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" ${FONT}>MSFS</text>`;
}

/* dati finti per la modalità Demo: giro attorno al golfo di Napoli */
function msfsDemoData() {
  const t = (Date.now() / 1000) % 600, a = t / 600 * 2 * Math.PI;
  const lat = 40.85 + 0.35 * Math.sin(a), lon = 14.27 + 0.45 * Math.cos(a);
  const hdg = (Math.atan2(-0.45 * Math.sin(a) * Math.cos(lat * Math.PI / 180), 0.35 * Math.cos(a)) * 180 / Math.PI + 360) % 360;
  return {
    title: 'Airbus A320neo (demo)', atcId: 'I-DEMO', airline: 'DEMO AIR', flight: '123', lat, lon, hdg,
    alt: 24000 + 800 * Math.sin(t / 20), agl: 23000, ias: 280, tas: 452, gs: 438, vs: Math.round(2400 * Math.cos(t / 20) / 6) * 6,
    ground: false, wdir: 250, wspd: 22, baro: 1013, fuelLb: 11800 - t * 2, weightLb: 138000, ap: true, gear: false, flaps: 0,
    wp: 'LICC', wpDistM: 120000 - t * 100, ete: 1500 - t
  };
}

/* chiede lo stato a server.py e aggiorna app, barra di stato, notifiche */
async function msfsPoll() {
  if (MSFS_S.demo) {
    Object.assign(MSFS, { on: true, flying: true, demo: true, avail: true, server: true, err: '', hint: '', d: msfsDemoData(), at: Date.now() });
  } else if (!SRV) {
    Object.assign(MSFS, { on: false, flying: false, demo: false, server: false, d: null, err: 'Il simulatore non è aperto tramite server.py', hint: 'python server.py', at: Date.now() });
  } else {
    try {
      const r = await (await fetch('/api/msfs', { cache: 'no-store' })).json();
      Object.assign(MSFS, { server: true, demo: false, avail: !!r.available, on: !!r.connected, flying: !!r.inFlight, err: r.error || '', hint: r.hint || '', d: r.connected ? r.data : null, at: Date.now() });
    } catch (e) {
      Object.assign(MSFS, { server: false, demo: false, on: false, flying: false, d: null, err: 'Server non raggiungibile', hint: '', at: Date.now() });
    }
  }
  const real = MSFS.on && !MSFS.demo;
  if (real && !msfsWas) {
    toast('MSFS 2020', 'Simulatore collegato', iconSVG('msfs'));
    pushNotif('msfs', 'MSFS 2020', 'Simulatore collegato: apri l\'app per vedere i dati di volo.');
  } else if (!real && msfsWas && !MSFS_S.demo) {
    toast('MSFS 2020', 'Simulatore scollegato', iconSVG('msfs'));
  }
  msfsWas = real;
  msfsBar();
  msfsSubs.forEach(fn => fn());
}

/* icona nella barra di stato (si vede solo con MSFS realmente collegato) */
function msfsBar() {
  let e = $('#sbMsfs');
  if (!e) { e = el('span'); e.id = 'sbMsfs'; e.title = 'MSFS 2020 collegato'; const r = $('#sbRight'); r.insertBefore(e, r.firstChild); }
  const show = MSFS.on && !MSFS.demo;
  e.hidden = !show;
  e.innerHTML = show ? PLANE_SVG + '<i></i>' : '';
}

function msfsLoop() {
  clearTimeout(msfsTimer);
  msfsPoll().finally(() => { msfsTimer = setTimeout(msfsLoop, MSFS.fast > 0 ? 1000 : 4000); });
}
function msfsStart() { msfsBar(); msfsLoop(); }

/* ----------------------------------- APP ----------------------------------- */
function buildMsfs(root) {
  const kg = v => MSFS_S.fuel === 'kg' ? v * 0.45359237 : v;
  const num = (v, d = 0) => v == null || !Number.isFinite(v) ? '—' : xnum(v, d);
  const hms = s => { if (!Number.isFinite(s) || s <= 0) return '—'; s = Math.round(s); return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s % 3600 / 60))}:${pad2(s % 60)}`; };
  const dms = (v, pos, neg) => v == null ? '—' : `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`;
  const tile = (l, v, u) => `<div class="ms-tile"><i>${l}</i><b>${v}</b><span>${u}</span></div>`;

  MSFS.fast++;
  msfsPoll();

  const inst = xShell(root, 'MSFS 2020', 'Dati di volo in tempo reale dal simulatore', [['v', 'Volo'], ['c', 'Collegamento']], {
    v: body => {
      body.innerHTML = `<div class="card ms-head"><div class="ms-hl"><span class="ms-pill" id="msPill"></span><div><h2 id="msAc" style="margin:8px 0 2px"></h2><span class="sub" id="msSub"></span></div></div>
          <svg class="ms-comp" viewBox="0 0 100 100" width="120" height="120"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/><text x="50" y="14" text-anchor="middle" font-size="9" font-weight="700" fill="#ff453a">N</text>
          <g id="msPl"><path transform="translate(26 26) scale(2)" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" fill="#0a84ff"/></g></svg></div>
        <div id="msBody"></div>`;
      const draw = () => {
        const d = MSFS.d || {}, wait = !MSFS.on;
        const pill = $('#msPill', body);
        if (MSFS.demo) { pill.className = 'ms-pill demo'; pill.textContent = 'Demo'; }
        else if (MSFS.on && MSFS.flying) { pill.className = 'ms-pill live'; pill.textContent = 'In volo'; }
        else if (MSFS.on) { pill.className = 'ms-pill ok'; pill.textContent = 'Collegato · nel menu'; }
        else { pill.className = 'ms-pill'; pill.textContent = 'Non collegato'; }
        const cs = [d.airline, d.flight].filter(Boolean).join(' ') || d.atcId || '';
        $('#msAc', body).textContent = MSFS.on ? (d.title || 'Aereo non rilevato') : 'In attesa di MSFS 2020';
        $('#msSub', body).textContent = MSFS.on ? [cs, d.atcId && cs !== d.atcId ? d.atcId : ''].filter(Boolean).join(' · ') || 'Carica un volo per vedere i dati' : (MSFS.err || 'Avvia il simulatore sullo stesso PC di server.py');
        $('#msPl', body).setAttribute('transform', `rotate(${d.hdg || 0} 50 50)`);
        if (wait || !MSFS.flying) {
          $('#msBody', body).innerHTML = `<div class="card"><p class="sub" style="margin:0">${MSFS.on ? 'MSFS è collegato ma non sei ancora in volo (menu o caricamento). I dati compaiono appena parte il volo.' : 'Quando avvii MSFS 2020 e carichi un volo, qui compaiono velocità, quota, posizione, carburante e sistemi. Dettagli nella scheda «Collegamento».'}</p></div>`;
          return;
        }
        const apOn = d.ap, gear = d.gear;
        $('#msBody', body).innerHTML = `<div class="ms-tiles">${tile('IAS', num(d.ias), 'kt')}${tile('GS', num(d.gs), 'kt')}${tile('Quota', num(d.alt), 'ft')}${tile('V/S', (d.vs > 0 ? '+' : '') + num(d.vs), 'ft/min')}${tile('Prua', d.hdg == null ? '—' : pad2(Math.round(d.hdg) % 360 || 360).padStart(3, '0'), '° mag')}${tile('AGL', num(d.agl), 'ft')}${tile('TAS', num(d.tas), 'kt')}${tile('Vento', d.wspd == null ? '—' : `${pad2(Math.round(d.wdir || 0)).padStart(3, '0')}/${num(d.wspd)}`, '° / kt')}</div>
          <div class="xg2"><div class="card"><h3>Posizione e navigazione</h3><div class="res">${xr('Latitudine', dms(d.lat, 'N', 'S'))}${xr('Longitudine', dms(d.lon, 'E', 'W'))}${xr('Prossimo waypoint', d.wp || '—')}${xr('Distanza', d.wpDistM > 0 ? num(d.wpDistM / 1852, 0) + ' NM' : '—')}${xr('ETE', hms(d.ete))}${xr('QNH / pressione', d.baro ? num(d.baro, 0) + ' hPa' : '—')}</div></div>
          <div class="card"><h3>Sistemi e peso</h3><div class="res">${xr('Pilota automatico', apOn == null ? '—' : `<span style="color:${apOn ? '#30d158' : 'inherit'}">${apOn ? 'inserito' : 'disinserito'}</span>`)}${xr('Carrello', gear == null ? '—' : gear ? 'estratto' : 'retratto')}${xr('Flap', d.flaps == null ? '—' : num(d.flaps) + '%')}${xr('Al suolo', d.ground == null ? '—' : d.ground ? 'sì' : 'no')}${xr('Carburante', d.fuelLb == null ? '—' : num(kg(d.fuelLb)) + ' ' + MSFS_S.fuel)}${xr('Peso totale', d.weightLb == null ? '—' : num(kg(d.weightLb)) + ' ' + MSFS_S.fuel)}</div></div></div>`;
      };
      msfsSubs.add(draw); draw();
      return () => { msfsSubs.delete(draw); };
    },
    c: body => {
      const draw = () => {
        const row = (l, ok, t) => xr(l, `<span style="color:${ok === true ? '#30d158' : ok === false ? '#ff453a' : 'inherit'}">${t}</span>`);
        const ago = MSFS.at ? Math.max(0, Math.round((Date.now() - MSFS.at) / 1000)) + ' s fa' : '—';
        body.innerHTML = `<div class="xg2"><div class="card"><h3>Stato</h3><div class="res">${row('Server locale (server.py)', MSFS.server && (SRV || MSFS.demo), MSFS.server && (SRV || MSFS.demo) ? 'attivo' : 'non attivo')}${row('Libreria SimConnect', MSFS.avail, MSFS.avail ? 'installata' : 'non disponibile')}${row('MSFS 2020', MSFS.on ? true : null, MSFS.demo ? 'demo' : MSFS.on ? (MSFS.flying ? 'collegato · in volo' : 'collegato · nel menu') : 'non trovato')}${xr('Ultimo controllo', ago)}</div>
            ${MSFS.err && !MSFS.on ? `<p class="stat warn" style="margin-top:12px">${vfEsc(MSFS.err)}${MSFS.hint ? ' → <code>' + vfEsc(MSFS.hint) + '</code>' : ''}</p>` : ''}
            <div class="vf-actions"><button class="btn" id="msRetry">Controlla ora</button><button class="btn ghost" id="msDemo">${MSFS_S.demo ? 'Esci dalla demo' : 'Prova con dati demo'}</button></div>
            <div class="fg" style="margin-top:14px">${xs(MSFS_S, 'Unità carburante e peso', 'fuel', [['kg', 'kg'], ['lb', 'lb']])}</div></div>
          <div class="card"><h3>Come collegarlo</h3><ol class="ms-steps"><li>Il PC deve essere <b>Windows</b>, con MSFS 2020 acceso.</li><li>Nel terminale: <code>pip install SimConnect</code> (una volta sola).</li><li>Avvia <code>python server.py</code> sullo stesso PC e apri il simulatore iPad da <code>http://localhost:8000</code>.</li><li>Quando entri in MSFS compare l'icona nella barra di stato e arriva la notifica «collegato».</li></ol>
            <p class="sub">Se MSFS è già acceso ma non si collega, riavvia server.py: il collegamento viene ritentato ogni pochi secondi.</p></div></div>`;
        $('#msRetry', body).onclick = () => msfsPoll();
        $('#msDemo', body).onclick = () => { MSFS_S.demo = !MSFS_S.demo; LS.set('ipad.msfs', MSFS_S); msfsPoll(); };
        const sel = $('[data-k="fuel"]', body);
        if (sel) sel.onchange = () => { MSFS_S.fuel = sel.value; LS.set('ipad.msfs', MSFS_S); };
      };
      draw();
      const iv = setInterval(() => { if (!$('select:focus', body)) draw(); }, 2000);
      return () => clearInterval(iv);
    }
  });
  return { destroy() { MSFS.fast = Math.max(0, MSFS.fast - 1); inst.destroy(); } };
}
