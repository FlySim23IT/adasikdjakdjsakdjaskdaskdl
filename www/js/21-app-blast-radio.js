/* ==========================================================================
   Block Blast e Radio web
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ===================== SVAGO: Block Blast · Radio web · Meteo con radar ===================== */
const swJson = async url => {
  if (typeof SRV !== 'undefined' && SRV) { try { const r = await fetch('/api/proxy?u=' + encodeURIComponent(url)); if (r.ok) return await r.json(); } catch (e) { /* provo diretto */ } }
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
};

/* ---------------------------------- Block Blast --------------------------------- */
const BB_SH = [[[1]], [[1, 1]], [[1], [1]], [[1, 1, 1]], [[1], [1], [1]], [[1, 1, 1, 1]], [[1], [1], [1], [1]], [[1, 1, 1, 1, 1]], [[1], [1], [1], [1], [1]], [[1, 1], [1, 1]], [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
  [[1, 0], [1, 1]], [[0, 1], [1, 1]], [[1, 1], [1, 0]], [[1, 1], [0, 1]], [[1, 0, 0], [1, 0, 0], [1, 1, 1]], [[0, 0, 1], [0, 0, 1], [1, 1, 1]], [[1, 1, 1], [1, 0, 0], [1, 0, 0]], [[1, 1, 1], [0, 0, 1], [0, 0, 1]],
  [[1, 1, 1], [0, 1, 0]], [[0, 1, 0], [1, 1, 1]], [[1, 0], [1, 1], [1, 0]], [[0, 1], [1, 1], [0, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]], [[1, 0], [1, 1], [0, 1]], [[0, 1], [1, 1], [1, 0]], [[1, 1, 1], [1, 0, 1]]];
const BB_COL = ['#ff453a', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2', '#ff375f', '#64d2ff'];
function gxBlast(box) {
  const S = Object.assign({ g: null, tray: null, s: 0, b: 0, over: false }, LS.get('ipad.blast', {}));
  if (!S.g || !S.tray) { S.g = Array(64).fill(0); S.s = 0; S.over = false; S.tray = null; }
  box.innerHTML = `<div class="bb"><div class="bb-top"><div class="bb-sc"><span>Punti</span><b id="bS">0</b></div><div class="bb-sc"><span>Record</span><b id="bB">0</b></div><button class="gx-btn on" id="bN">Nuova partita</button></div>
    <div class="bb-board" id="bBoard">${'<i></i>'.repeat(64)}<div class="bb-ov" id="bO" hidden></div></div><div class="bb-tray" id="bT"></div><p class="gx-hint">Trascina i blocchi sulla griglia: righe e colonne complete si cancellano. Finisce quando nessun blocco entra più.</p></div>`;
  const board = $('#bBoard', box), cells = $$('.bb-board>i', box), tray = $('#bT', box), ov = $('#bO', box);
  const save = () => LS.set('ipad.blast', S);
  const fits = (sh, r, c) => sh.every((row, i) => row.every((v, j) => !v || (r + i >= 0 && r + i < 8 && c + j >= 0 && c + j < 8 && !S.g[(r + i) * 8 + c + j])));
  const any = sh => { for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (fits(sh, r, c)) return true; return false; };
  const deal = () => { S.tray = [0, 1, 2].map(() => ({ sh: BB_SH[Math.random() * BB_SH.length | 0], c: 1 + (Math.random() * 8 | 0) })); };
  const pieceHtml = p => p.sh.map(row => row.map(v => `<i style="${v ? 'background:' + BB_COL[p.c - 1] : 'visibility:hidden'}"></i>`).join('')).join('');
  const paint = () => {
    cells.forEach((e, i) => { const v = S.g[i]; e.style.background = v ? BB_COL[v - 1] : ''; e.className = v ? 'on' : ''; });
    $('#bS', box).textContent = S.s; $('#bB', box).textContent = S.b;
    tray.innerHTML = '';
    S.tray.forEach((p, i) => { const d = el('div', 'bb-p' + (p ? '' : ' used')); if (p) { d.dataset.i = i; d.style.gridTemplateColumns = `repeat(${p.sh[0].length},22px)`; d.innerHTML = pieceHtml(p); } tray.append(d); });
    if (S.over) { ov.hidden = false; ov.innerHTML = `<b>Fine partita</b><span>${S.s} punti</span><button class="gx-btn on" id="bR">Riprova</button>`; $('#bR', ov).onclick = newG; } else ov.hidden = true;
  };
  const newG = () => { S.g = Array(64).fill(0); S.s = 0; S.over = false; deal(); save(); paint(); };
  const place = (idx, r, c) => {
    const p = S.tray[idx]; let n = 0;
    p.sh.forEach((row, i) => row.forEach((v, j) => { if (v) { S.g[(r + i) * 8 + c + j] = p.c; n++; } }));
    const K = [0, 1, 2, 3, 4, 5, 6, 7], rows = K.filter(k => K.every(j => S.g[k * 8 + j])), cols = K.filter(k => K.every(j => S.g[j * 8 + k]));
    rows.forEach(k => K.forEach(j => { S.g[k * 8 + j] = 0; })); cols.forEach(k => K.forEach(j => { S.g[j * 8 + k] = 0; }));
    const L = rows.length + cols.length; S.s += n + (L ? 10 * L * L : 0); S.b = Math.max(S.b, S.s);
    S.tray[idx] = null; if (S.tray.every(x => !x)) deal();
    if (!S.tray.some(q => q && any(q.sh))) S.over = true;
    save(); paint();
  };
  tray.addEventListener('pointerdown', e => {
    const d = e.target.closest('.bb-p'); if (!d || d.dataset.i === undefined || S.over) return;
    const idx = +d.dataset.i, p = S.tray[idx], w = p.sh[0].length, h = p.sh.length, bs = board.getBoundingClientRect(), cw = cells[0].offsetWidth;
    d.setPointerCapture(e.pointerId);
    const g = el('div', 'bb-ghost', pieceHtml(p)); g.style.gridTemplateColumns = `repeat(${w},${cw}px)`; g.style.gridAutoRows = cw + 'px'; board.append(g);
    let tgt = null;
    const mv = ev => {
      const b0 = cells[0].getBoundingClientRect(), pitch = cells[1].getBoundingClientRect().left - b0.left;
      g.style.left = ((ev.clientX - bs.left) / scaleK - (w * cw + (w - 1) * 3) / 2) + 'px';
      g.style.top = ((ev.clientY - bs.top) / scaleK - (h * cw + (h - 1) * 3) / 2 - 1.3 * (cw + 3)) + 'px';
      const c0 = Math.round((ev.clientX - b0.left) / pitch - w / 2), r0 = Math.round((ev.clientY - b0.top) / pitch - h / 2 - 1.3);
      cells.forEach(x => x.classList.remove('pv')); tgt = null;
      if (fits(p.sh, r0, c0)) { tgt = [r0, c0]; p.sh.forEach((row, i) => row.forEach((v, j) => { if (v) cells[(r0 + i) * 8 + c0 + j].classList.add('pv'); })); }
    };
    const up = () => { d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); g.remove(); cells.forEach(x => x.classList.remove('pv')); if (tgt) place(idx, tgt[0], tgt[1]); };
    d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); mv(e);
  });
  $('#bN', box).onclick = newG;
  if (!S.tray) deal();
  paint(); save();
  return () => { /* nessuna risorsa da liberare */ };
}

/* ----------------------------------- Radio web ----------------------------------- */
const RD_DEF = [['BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'Notizie · parlato'], ['RAI Radio 1', 'https://icestreaming.rai.it/1.mp3', 'Notizie · parlato'], ['Radio 105', 'https://icecast.unitedradio.it/Radio105.mp3', 'Musica'],
  ['Virgin Radio', 'https://icecast.unitedradio.it/Virgin.mp3', 'Rock'], ['Radio Paradise', 'https://stream.radioparadise.com/mp3-128', 'Eclettica'], ['SomaFM Groove Salad', 'https://ice1.somafm.com/groovesalad-128-mp3', 'Chill'],
  ['SomaFM Drone Zone', 'https://ice1.somafm.com/dronezone-128-mp3', 'Ambient'], ['SomaFM Secret Agent', 'https://ice1.somafm.com/secretagent-128-mp3', 'Lounge']].map(([n, u, t]) => ({ n, u, t }));
let RD_AUD = null, RD_SLT = null;
const radioAud = () => { if (!RD_AUD) { RD_AUD = new Audio(); RD_AUD.preload = 'none'; RD_AUD.volume = state.volume; listeners.add(st => { RD_AUD.volume = st.volume; }); } return RD_AUD; };
function buildRadio(root) {
  root.classList.add('radio');
  const R = Object.assign({ fav: [], cur: null }, LS.get('ipad.radio', {})), A = radioAud(), save = () => LS.set('ipad.radio', R), known = new Map(), esc = vfEsc;
  let tab = 's', sl = 0;
  root.innerHTML = `<div class="rd"><h1 class="lt">Radio web</h1><p class="gm-sub">Stazioni da internet. Continua a suonare anche quando chiudi l'app.</p>
    <div class="rd-now"><div class="rd-ico">📻</div><div class="rd-meta"><b id="rdN"></b><span id="rdS"></span></div><button class="gx-btn on" id="rdPl">▶</button><button class="gx-btn" id="rdSl">Sleep: off</button><input type="range" class="range" id="rdV" min="0" max="100" value="${Math.round(state.volume * 100)}"></div>
    <div class="rd-tabs"><button class="gx-btn on" data-t="s">Stazioni</button><button class="gx-btn" data-t="c">Cerca</button></div><div class="rd-body" id="rdB"></div></div>`;
  const status = () => !R.cur ? 'Scegli una stazione' : A.dataset.kind !== 'radio' ? 'Ferma' : A.error ? 'Stazione non raggiungibile' : A.paused ? 'In pausa' : A.readyState < 3 ? 'Connessione…' : 'In ascolto';
  const now = () => { $('#rdN', root).textContent = R.cur ? R.cur.n : 'Nessuna stazione'; $('#rdS', root).textContent = status(); $('#rdPl', root).textContent = A.dataset.kind === 'radio' && !A.paused ? '❚❚' : '▶'; $$('.rd-row', root).forEach(r => r.classList.toggle('cur', !!R.cur && r.dataset.u === R.cur.u)); };
  const play = st => { R.cur = st; save(); A.src = st.u; A.dataset.kind = 'radio'; A.play().catch(() => {}); now(); };
  const isFav = u => R.fav.some(x => x.u === u);
  const row = st => { known.set(st.u, st); return `<div class="rd-row${R.cur && R.cur.u === st.u ? ' cur' : ''}" data-u="${esc(st.u)}"><div><b>${esc(st.n)}</b><span>${esc(st.t || '')}</span></div><button class="rd-f${isFav(st.u) ? ' on' : ''}" data-f title="Preferita">★</button></div>`; };
  const list = (host, items, empty) => {
    host.innerHTML = items.length ? items.map(row).join('') : `<p class="gx-hint">${empty}</p>`;
    $$('.rd-row', host).forEach(r => r.addEventListener('click', e => {
      const st = known.get(r.dataset.u);
      if (e.target.closest('[data-f]')) { R.fav = isFav(st.u) ? R.fav.filter(x => x.u !== st.u) : [st, ...R.fav]; save(); e.target.closest('[data-f]').classList.toggle('on', isFav(st.u)); if (tab === 's') showTab('s'); }
      else play(st);
    }));
  };
  const showTab = t => {
    tab = t; $$('.rd-tabs button', root).forEach(b => b.classList.toggle('on', b.dataset.t === t));
    const B = $('#rdB', root);
    if (t === 's') { B.innerHTML = '<div id="rdL"></div>'; list($('#rdL', B), [...R.fav, ...RD_DEF.filter(d => !isFav(d.u))], 'Nessuna stazione.'); }
    else {
      B.innerHTML = '<div class="rd-q"><input class="wx-in" id="rsQ" placeholder="Nome o genere (es. news, jazz, aviation)" autocomplete="off"><select id="rsM"><option value="name">Nome</option><option value="tag">Genere</option></select><button class="gx-btn on" id="rsGo">Cerca</button></div><div id="rsL"></div>';
      const go = async () => {
        const q = $('#rsQ', B).value.trim(); if (q.length < 2) return; const host = $('#rsL', B); host.innerHTML = '<p class="gx-hint">Ricerca…</p>';
        try {
          const j = await swJson(`https://de1.api.radio-browser.info/json/stations/search?${$('#rsM', B).value}=${encodeURIComponent(q)}&limit=30&hidebroken=true&order=clickcount&reverse=true`);
          list(host, j.filter(x => x.url_resolved).map(x => ({ n: (x.name || '').trim() || 'Stazione', u: x.url_resolved, t: [x.country, x.bitrate ? x.bitrate + ' kbps' : '', (x.tags || '').split(',').slice(0, 3).join(', ')].filter(Boolean).join(' · ') })), 'Nessuna stazione trovata.');
        } catch (e) { host.innerHTML = '<p class="gx-hint">Ricerca non riuscita (rete o blocco del browser).</p>'; }
      };
      $('#rsGo', B).onclick = go; $('#rsQ', B).addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    }
  };
  $$('.rd-tabs button', root).forEach(b => b.addEventListener('click', () => showTab(b.dataset.t)));
  $('#rdPl', root).onclick = () => { if (A.dataset.kind === 'radio' && !A.paused) A.pause(); else if (R.cur) play(R.cur); };
  $('#rdV', root).oninput = e => setState({ volume: e.target.value / 100 });
  $('#rdSl', root).onclick = e => { sl = [0, 15, 30, 60][([0, 15, 30, 60].indexOf(sl) + 1) % 4]; clearTimeout(RD_SLT); e.target.textContent = sl ? `Sleep: ${sl} min` : 'Sleep: off'; if (sl) RD_SLT = setTimeout(() => { A.pause(); toast('Radio', 'Timer di spegnimento: radio in pausa.', iconSVG('radio')); }, sl * 60000); };
  const evs = ['playing', 'pause', 'waiting', 'error', 'loadstart', 'canplay'], onEv = () => { now(); if (A.error && A.dataset.kind === 'radio') toast('Radio', 'Stazione non raggiungibile: prova un\'altra.', iconSVG('radio')); };
  evs.forEach(ev => A.addEventListener(ev, onEv));
  showTab('s'); now();
  return { destroy() { evs.forEach(ev => A.removeEventListener(ev, onEv)); } };
}

/* -------------------------------- Meteo con radar --------------------------------- */
