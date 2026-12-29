/* ==========================================================================
   Foto, Safari, Mail, Mappe, Fotocamera, App Store
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ================================= APP: FOTO ============================= */
function photoScene(n) {
  const u = 'p' + (++_uid), h = (n * 47 + 200) % 360, sx = 20 + (n * 31) % 80, sy = 18 + (n * 17) % 22;
  const hill = (c, y, k) => `<path d="M0 ${y}Q${30 + (n * k) % 40} ${y - 18} 60 ${y - 6}T120 ${y - 10}V90H0Z" fill="${c}"/>`;
  return `<svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${h} 70% 38%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360} 85% 72%)"/></linearGradient></defs><rect width="120" height="90" fill="url(#${u})"/><circle cx="${sx}" cy="${sy}" r="${7 + n % 5}" fill="#fff" opacity=".85"/>${hill(`hsl(${(h + 120) % 360} 35% 22%)`, 66, 7)}${hill(`hsl(${(h + 150) % 360} 40% 12%)`, 80, 11)}</svg>`;
}
function buildPhotos(root) {
  root.classList.add('photos');
  const N = 30;
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Libreria</h1><div class="sub">${N} foto</div></div></header><div class="pgrid" id="pGrid"></div><div class="plight" id="pLight" hidden></div>`;
  $('#pGrid', root).innerHTML = Array.from({ length: N }, (_, n) => `<button class="pt" data-n="${n}" aria-label="Foto ${n + 1}">${photoScene(n)}</button>`).join('');
  const lb = $('#pLight', root);
  $('#pGrid', root).addEventListener('click', e => { const t = e.target.closest('.pt'); if (!t) return; lb.innerHTML = photoScene(+t.dataset.n); lb.hidden = false; });
  lb.addEventListener('click', () => { lb.hidden = true; });
}

/* ================================ APP: SAFARI ============================ */
function buildSafari(root) {
  root.classList.add('safari');
  const fav = [['Meteo Aeronautico', '#0a84ff'], ['Carte VFR', '#30d158'], ['Manuali', '#ff9f0a'], ['NOTAM', '#ff453a'], ['Forum Piloti', '#bf5af2'], ['Orari', '#64d2ff'], ['Quaderno', '#ffd60a'], ['Radio ATC', '#ff375f']];
  root.innerHTML = `<div class="stool"><button disabled aria-label="Indietro">‹</button><button disabled aria-label="Avanti">›</button>
    <label class="surl">${UI.search}<input id="sUrl" placeholder="Cerca o inserisci un sito web" autocomplete="off"></label></div>
    <div class="sbody"><h2>Preferiti</h2><div class="sfav">${fav.map(f => `<button class="ft"><i style="background:${f[1]}">${f[0][0]}</i><span>${f[0]}</span></button>`).join('')}</div>
    <h2>Rapporto sulla privacy</h2><div class="card spriv"><b>12</b><span>tracker bloccati negli ultimi 7 giorni</span></div></div>`;
  const off = () => toast('Safari', 'Nessuna connessione reale: questa è una simulazione.', iconSVG('safari'));
  $$('.ft', root).forEach(b => b.addEventListener('click', off));
  $('#sUrl', root).addEventListener('keydown', e => { if (e.key === 'Enter') off(); });
}



/* ================================== APP: MAIL ============================ */
function buildMail(root) {
  root.classList.add('mail');
  const M = [
    { f: 'Segreteria Scuola di Volo', s: 'Calendario lezioni di ottobre', t: '09:12', u: 1, b: 'Gentile allievo,\n\nin allegato trovi il calendario aggiornato delle lezioni teoriche e dei voli di addestramento di ottobre. Le lezioni di sistemi e motori si terranno il martedì e il giovedì alle 9:00.\n\nBuon studio,\nLa Segreteria' },
    { f: 'Servizio Meteo', s: 'Bollettino del mattino', t: '07:40', u: 1, b: 'Condizioni previste: visibilità superiore a 10 km, vento debole da nord-ovest, nubi sparse a 4000 ft. Nessun fenomeno significativo.' },
    { f: 'Hangar 3', s: 'Ispezione prevolo completata', t: 'Ieri', u: 0, b: 'L\'ispezione prevolo del velivolo è stata completata senza anomalie. Il registro tecnico è stato aggiornato.' },
    { f: 'Istruttore Rossi', s: 'Appunti sui sistemi idraulici', t: 'Ieri', u: 0, b: 'Ciao, ti giro lo schema dei circuiti idraulici che abbiamo visto in aula. Ripassa le differenze tra sistema verde e giallo.' },
    { f: 'Manutenzione', s: 'Tagliando programmato', t: 'Lun', u: 0, b: 'Il prossimo tagliando dei 100 ore è programmato per la fine del mese. Ti avviseremo con anticipo.' }
  ];
  let cur = 0;
  root.innerHTML = `<div class="split"><div class="side"><h1 class="lt" style="padding:10px 4px 14px">Posta in arrivo</h1><div class="group" id="eList"></div></div><div class="main"><div class="pane epane" id="eBody"></div></div></div>`;
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const paint = () => {
    $('#eList', root).innerHTML = M.map((m, i) => `<button class="row tap erow${i === cur ? ' sel' : ''}" data-i="${i}"><i class="ud${m.u ? ' on' : ''}"></i><div class="rt"><b>${m.f}</b><span>${m.s}</span></div><em>${m.t}</em></button>`).join('');
    const m = M[cur];
    $('#eBody', root).innerHTML = `<h2>${m.s}</h2><div class="efrom"><div class="av sm" style="background:#0a84ff">${m.f[0]}</div><div><b>${m.f}</b><span>${m.t}</span></div></div><p>${esc(m.b).replace(/\n/g, '<br>')}</p>`;
  };
  $('#eList', root).addEventListener('click', e => { const r = e.target.closest('.erow'); if (!r) return; cur = +r.dataset.i; M[cur].u = 0; paint(); });
  paint();
}

/* ================================== APP: MAPPE =========================== */
function buildMaps(root) {
  root.classList.add('maps');
  const P = [['LIRF', 'Roma Fiumicino', 300, 330], ['LIML', 'Milano Linate', 250, 120], ['LIRN', 'Napoli Capodichino', 430, 400], ['LIPZ', 'Venezia Tessera', 420, 150], ['LICC', 'Catania Fontanarossa', 540, 540]];
  root.innerHTML = `<div class="mapwrap"><svg id="mapSvg" viewBox="0 0 800 640" preserveAspectRatio="xMidYMid slice"><g id="mapG">
      <rect width="800" height="640" fill="#a9d4f5"/>
      <path d="M180 40C300 20 440 60 520 110C600 160 560 230 520 280C560 340 640 380 600 450C560 520 620 600 560 640H300C340 560 280 480 240 420C200 360 240 300 200 240C160 180 120 80 180 40Z" fill="#cfe8b8"/>
      <path d="M240 130C300 140 360 170 400 210M300 260C360 280 420 300 470 340M260 330C320 360 370 400 400 460" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>
      <path d="M220 90C260 190 300 300 350 420" fill="none" stroke="#ffd36a" stroke-width="7" stroke-linecap="round"/>
      ${P.map(p => `<g class="pin" data-k="${p[0]}" transform="translate(${p[2]} ${p[3]})"><circle r="16" fill="#ff453a"/><circle r="6" fill="#fff"/></g>`).join('')}
    </g></svg>
    <div class="mapcard" id="mapCard"><b>Aeroporti</b><span>Tocca un segnaposto per i dettagli.</span></div>
    <div class="mapzoom"><button id="zIn" aria-label="Ingrandisci">+</button><button id="zOut" aria-label="Riduci">−</button></div></div>`;
  let z = 1;
  const g = $('#mapG', root);
  const apply = () => { g.style.transform = `scale(${z})`; };
  g.style.transformOrigin = '400px 320px';
  $('#zIn', root).addEventListener('click', () => { z = clamp(z + .3, 1, 2.8); apply(); });
  $('#zOut', root).addEventListener('click', () => { z = clamp(z - .3, 1, 2.8); apply(); });
  $$('.pin', root).forEach(pn => pn.addEventListener('click', () => {
    const p = P.find(x => x[0] === pn.dataset.k);
    $('#mapCard', root).innerHTML = `<b>${p[1]}</b><span>${p[0]} · aeroporto internazionale</span>`;
    $$('.pin', root).forEach(o => o.classList.toggle('on', o === pn));
  }));
}

/* ================================ APP: FOTOCAMERA ======================== */
function buildCamera(root) {
  root.classList.add('camera');
  let shots = 0;
  root.innerHTML = `<div class="vf"><div class="grid3"></div><div class="flash" id="cFlash"></div></div>
    <div class="cbar"><div class="thumb" id="cThumb"></div><button class="shutter" id="cShut" aria-label="Scatta"></button><span id="cCount">0 foto</span></div>`;
  $('#cShut', root).addEventListener('click', () => {
    shots++; snd.shutter();
    const f = $('#cFlash', root); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    $('#cThumb', root).innerHTML = photoScene(shots + 3);
    $('#cCount', root).textContent = `${shots} foto`;
    toast('Fotocamera', 'Foto salvata nella libreria.', iconSVG('camera'));
  });
}

/* ================================ APP: APP STORE ========================= */
function buildStore(root) {
  root.classList.add('store');
  const L = [['Cockpit Pro', 'Strumenti di volo avanzati', '#5cb6ff', '#0a62de'], ['Radio Check', 'Pratica le comunicazioni ATC', '#62e476', '#18b436'], ['Carte Aria', 'Mappe e carte aeronautiche', '#ff9f0a', '#ff453a'], ['Logbook', 'Il tuo diario di volo digitale', '#bf5af2', '#5e5ce6']];
  root.innerHTML = `<div class="wscroll"><h1 class="lt">Oggi</h1><div class="sub" style="margin-bottom:18px">${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
    <div class="hero"><span>App del giorno</span><b>Volare con<br>più sicurezza</b></div>
    <div class="group">${L.map(l => `<div class="row"><div class="sico" style="width:58px;height:58px;border-radius:14px;background:linear-gradient(160deg,${l[2]},${l[3]})"></div><div class="rt"><b>${l[0]}</b><span>${l[1]}</span></div><button class="get">Ottieni</button></div>`).join('')}</div></div>`;
  $$('.get', root).forEach(b => b.addEventListener('click', () => toast('App Store', 'Download non disponibile in questa simulazione.', iconSVG('store'))));
}
