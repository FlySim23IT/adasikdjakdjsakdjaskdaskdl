/* ==========================================================================
   Promemoria, File, Disegno, Salute, Borsa
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

let REM = null; const remGet = () => REM || (REM = LS.get('ipad.rem', []));
function remWatch() {
  setInterval(() => {
    let ch = false;
    remGet().forEach(r => { if (!r.done && !r.n && r.due && new Date(r.due).getTime() <= Date.now()) { r.n = 1; ch = true; pushNotif('reminders', 'Promemoria', vfEsc(r.t)); } });
    if (ch) LS.set('ipad.rem', REM);
  }, 20000);
}
function buildReminders(root) {
  const R = remGet(); let flt = 'all'; const save = () => LS.set('ipad.rem', R);
  root.classList.add('efb', 'xa');
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Promemoria</h1><span class="sub" id="rmSub"></span></div><div class="seg" id="rmSeg">${[['all', 'Tutti'], ['today', 'Oggi'], ['late', 'Scaduti'], ['done', 'Fatti']].map(([k, n], i) => `<button data-t="${k}"${i ? '' : ' class="on"'}>${n}</button>`).join('')}</div></header>
    <div class="efb-body"><div class="card" style="max-width:780px"><div class="rctl"><input class="search" id="rmT" placeholder="Nuovo promemoria" style="flex:1;width:auto;margin:0"><input type="datetime-local" id="rmD" style="height:38px;border-radius:12px;border:0;background:var(--bg3);color:var(--text);padding:0 10px;margin:0;width:auto"><button class="btn" id="rmAdd">Aggiungi</button></div><div id="rmL" style="margin-top:14px"></div></div></div>`;
  const render = () => {
    const now = Date.now(), dd = r => r.due ? new Date(r.due).getTime() : null, today = new Date().toDateString();
    const L = R.filter(r => flt === 'all' ? !r.done : flt === 'done' ? r.done : flt === 'late' ? !r.done && dd(r) && dd(r) < now : !r.done && dd(r) && new Date(r.due).toDateString() === today).sort((a, b) => (dd(a) || 9e15) - (dd(b) || 9e15));
    $('#rmSub', root).textContent = `${R.filter(r => !r.done).length} da fare`;
    $('#rmL', root).innerHTML = L.length ? L.map(r => `<div class="row"><button class="rem-chk${r.done ? ' on' : ''}" data-ck="${r.id}"></button><div class="rt" style="flex:1;margin-left:12px"><b style="${r.done ? 'text-decoration:line-through;opacity:.5' : ''}">${vfEsc(r.t)}</b>${r.due ? `<span style="${!r.done && dd(r) < now ? 'color:#ff453a' : ''}">${new Date(r.due).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : ''}</div><button class="icbtn" data-del="${r.id}" style="position:static;color:#ff453a">✕</button></div>`).join('') : '<div class="nempty" style="padding:20px">Nessun promemoria</div>';
  };
  $('#rmAdd', root).onclick = () => { const t = $('#rmT', root).value.trim(); if (!t) return; R.push({ id: Date.now(), t, due: $('#rmD', root).value, done: false }); $('#rmT', root).value = ''; $('#rmD', root).value = ''; save(); render(); };
  $('#rmT', root).addEventListener('keydown', e => { if (e.key === 'Enter') $('#rmAdd', root).click(); });
  $('#rmL', root).addEventListener('click', e => {
    const c = e.target.closest('[data-ck]'), d = e.target.closest('[data-del]');
    if (c) { const r = R.find(x => String(x.id) === c.dataset.ck); r.done = !r.done; }
    if (d) R.splice(R.findIndex(x => String(x.id) === d.dataset.del), 1);
    if (c || d) { save(); render(); }
  });
  $$('#rmSeg button', root).forEach(b => b.onclick = () => { flt = b.dataset.t; $$('#rmSeg button', root).forEach(x => x.classList.toggle('on', x === b)); render(); });
  render();
}

/* ------------------------------------ FILE ----------------------------------- */
function buildFiles(root) {
  root.classList.add('efb', 'xa');
  const NM = { 'ipad.state': 'Impostazioni', 'ipad.notes': 'Note', 'ipad.efb.notes': 'Appunti EFB', 'ipad.vfly': 'VATSIM · piano e OOOI', 'ipad.logbook': 'Logbook', 'ipad.wb': 'Peso e bilanciamento', 'ipad.perf': 'Prestazioni', 'ipad.rem': 'Promemoria', 'ipad.quiz': 'Quiz ATPL' };
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">File</h1><span class="sub" id="fiSub"></span></div><div class="rctl"><button class="btn ghost" id="fiImp">Ripristina</button><button class="btn" id="fiAll">Backup completo</button><input type="file" id="fiF" accept="application/json" hidden></div></header>
    <div class="efb-body"><div class="xsplit"><div class="group" id="fiL"></div><div class="card" style="flex:1;overflow:auto" id="fiV"><p class="sub">Seleziona un elemento per l'anteprima.</p></div></div></div>`;
  let sel = null;
  const keys = () => { try { return Object.keys(localStorage).filter(k => k.startsWith('ipad.')).sort(); } catch (e) { return []; } };
  const render = () => {
    const ks = keys(), tot = ks.reduce((s, k) => s + (localStorage.getItem(k) || '').length * 2, 0);
    $('#fiSub', root).textContent = `${ks.length} elementi ${SRV ? 'nel database (cartella data/)' : 'in localStorage'} · ${xnum(tot / 1024, 1)} KB`;
    $('#fiL', root).innerHTML = ks.map(k => `<div class="row tap${k === sel ? ' sel' : ''}" data-k="${vfEsc(k)}"><div class="rt"><b>${vfEsc(NM[k] || k)}</b><span>${vfEsc(k)} · ${xnum((localStorage.getItem(k) || '').length * 2 / 1024, 1)} KB</span></div></div>`).join('') || '<div class="nempty" style="padding:24px">Nessun dato salvato</div>';
    xidb('charts').all().then(l => { if ($('#fiL', root)) $('#fiL', root).insertAdjacentHTML('beforeend', `<div class="row"><div class="rt"><b>Carte (IndexedDB)</b><span>${l.length} file · ${xnum(l.reduce((s, c) => s + c.size, 0) / 1048576, 1)} MB</span></div></div>`); }).catch(() => {});
  };
  const preview = k => {
    sel = k; const raw = localStorage.getItem(k) || ''; let txt = raw;
    try { txt = JSON.stringify(JSON.parse(raw), null, 2); } catch (e) { /* testo semplice */ }
    $('#fiV', root).innerHTML = `<div class="rctl" style="margin-bottom:12px"><b style="flex:1">${vfEsc(NM[k] || k)}</b><button class="btn ghost" id="fiEx">Esporta</button><button class="btn danger" id="fiDel">Elimina</button></div><pre class="xpre">${vfEsc(txt.slice(0, 30000))}${txt.length > 30000 ? '\n…' : ''}</pre>`;
    $('#fiEx', root).onclick = () => xdl(k + '.json', raw);
    $('#fiDel', root).onclick = () => { if (confirm(`Eliminare «${NM[k] || k}»? L'operazione non si può annullare.`)) { localStorage.removeItem(k); sel = null; $('#fiV', root).innerHTML = '<p class="sub">Elemento eliminato. Riapri l\'app interessata per rigenerarlo.</p>'; render(); } };
    render();
  };
  $('#fiL', root).addEventListener('click', e => { const r = e.target.closest('[data-k]'); if (r) preview(r.dataset.k); });
  $('#fiAll', root).onclick = () => backupAll().then(n => toast('File', `Backup completo creato (${n} elementi).`, iconSVG('files'))).catch(() => toast('File', 'Backup non riuscito.', iconSVG('files')));
  $('#fiImp', root).onclick = () => $('#fiF', root).click();
  $('#fiF', root).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreFlow(f); });
  render();
}

/* ----------------------------------- DISEGNO --------------------------------- */
function buildDraw(root) {
  root.classList.add('efb', 'xa');
  const COL = ['#111111', '#ff453a', '#ff9f0a', '#ffd60a', '#30d158', '#0a84ff', '#bf5af2', '#ffffff'];
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Disegno</h1><span class="sub">Penna, evidenziatore, gomma · salvataggio automatico</span></div><div class="rctl"><button class="btn ghost" id="dU">Annulla</button><button class="btn ghost" id="dR">Ripeti</button><button class="btn ghost" id="dC">Cancella</button><button class="btn" id="dS">Salva PNG</button></div></header>
    <div class="efb-body"><div class="xcol"><div class="dtools"><div class="seg" id="dT"><button data-t="pen" class="on">Penna</button><button data-t="hl">Evidenz.</button><button data-t="er">Gomma</button></div>${COL.map((c, i) => `<button class="sw${i ? '' : ' on'}" data-c="${c}" style="background:${c}" aria-label="Colore ${c}"></button>`).join('')}<input type="range" class="range" id="dW" min="1" max="24" value="4" style="width:160px;margin:0"></div><div class="dwrap" id="dWrap"><canvas id="dCv"></canvas></div></div></div>`;
  const cv = $('#dCv', root), cx = cv.getContext('2d'), wrap = $('#dWrap', root), db = xidb('draw');
  let strokes = [], redo = [], tool = 'pen', color = COL[0], cur = null, tmr = null;
  const size = () => { const w = wrap.clientWidth, h = wrap.clientHeight; if (w && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; repaint(); } };
  const seg = (s, a, b) => { cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.lineWidth = s.w * (s.t === 'er' ? 3 : 1) * (.5 + b[2]); cx.stroke(); };
  const paint = s => {
    cx.save(); cx.globalCompositeOperation = s.t === 'er' ? 'destination-out' : 'source-over'; cx.globalAlpha = s.t === 'hl' ? .35 : 1; cx.strokeStyle = s.c; cx.lineCap = cx.lineJoin = 'round';
    if (s.t === 'hl') { cx.beginPath(); s.p.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.lineWidth = s.w * 4; cx.stroke(); }
    else if (s.p.length === 1) { cx.beginPath(); cx.arc(s.p[0][0], s.p[0][1], s.w * (s.t === 'er' ? 1.5 : .5), 0, 7); cx.fillStyle = s.c; cx.fill(); }
    else for (let i = 1; i < s.p.length; i++) seg(s, s.p[i - 1], s.p[i]);
    cx.restore();
  };
  const repaint = () => { cx.clearRect(0, 0, cv.width, cv.height); strokes.forEach(paint); };
  const persist = () => { clearTimeout(tmr); tmr = setTimeout(() => db.put({ id: 'last', strokes }).catch(() => {}), 400); };
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height, e.pointerType === 'pen' && e.pressure ? e.pressure : .5]; };
  cv.addEventListener('pointerdown', e => { size(); cv.setPointerCapture(e.pointerId); cur = { t: tool, c: color, w: +$('#dW', root).value, p: [pos(e)] }; redo = []; strokes.push(cur); paint(cur); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const p = pos(e); cur.p.push(p); if (cur.t === 'hl') repaint(); else { cx.save(); cx.globalCompositeOperation = cur.t === 'er' ? 'destination-out' : 'source-over'; cx.strokeStyle = cur.c; cx.lineCap = 'round'; seg(cur, cur.p[cur.p.length - 2], p); cx.restore(); } });
  const end = () => { if (cur) { cur = null; persist(); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  $$('#dT button', root).forEach(b => b.onclick = () => { tool = b.dataset.t; $$('#dT button', root).forEach(x => x.classList.toggle('on', x === b)); });
  $$('.sw', root).forEach(b => b.onclick = () => { color = b.dataset.c; $$('.sw', root).forEach(x => x.classList.toggle('on', x === b)); if (tool === 'er') { tool = 'pen'; $$('#dT button', root).forEach(x => x.classList.toggle('on', x.dataset.t === 'pen')); } });
  $('#dU', root).onclick = () => { if (strokes.length) { redo.push(strokes.pop()); repaint(); persist(); } };
  $('#dR', root).onclick = () => { if (redo.length) { strokes.push(redo.pop()); repaint(); persist(); } };
  $('#dC', root).onclick = () => { strokes = []; redo = []; repaint(); persist(); };
  $('#dS', root).onclick = () => { const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const c = t.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, t.width, t.height); c.drawImage(cv, 0, 0); t.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'disegno.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }); };
  const ro = new ResizeObserver(size); ro.observe(wrap); size();
  db.get('last').then(r => { if (r && r.strokes) { strokes = r.strokes; repaint(); } }).catch(() => {});
  return { destroy() { ro.disconnect(); clearTimeout(tmr); } };
}

/* ------------------------------------ SALUTE --------------------------------- */
function buildHealth(root) {
  root.classList.add('efb', 'xa');
  const d = new Date(), seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  const rnd = i => { const x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const steps = Math.round(5200 + rnd(1) * 5200), kcal = Math.round(310 + rnd(2) * 320), min = Math.round(18 + rnd(3) * 40), stand = Math.round(6 + rnd(4) * 7), sleep = 6.2 + rnd(5) * 1.9;
  const ring = (r, p, c) => `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${c}" stroke-width="14" opacity=".2"/><circle cx="90" cy="90" r="${r}" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * r * Math.min(p, 1)).toFixed(1)} 999" transform="rotate(-90 90 90)"/>`;
  const hr = Array.from({ length: 24 }, (_, i) => Math.round(58 + rnd(10 + i) * 14 + (i > 7 && i < 20 ? rnd(40 + i) * 26 : 0)));
  const hx = (i, v) => `${(i / 23 * 360).toFixed(1)},${(110 - (v - 50) / 60 * 100).toFixed(1)}`;
  const wk = Array.from({ length: 7 }, (_, i) => Math.round(4500 + rnd(60 + i) * 7000)), mx = Math.max(...wk), days = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Salute</h1><span class="sub">Dati simulati a scopo dimostrativo</span></div></header>
    <div class="efb-body"><div class="cards3"><div class="card"><h3>Attività</h3><svg viewBox="0 0 180 180" width="180" height="180" style="display:block;margin:0 auto">${ring(76, kcal / 600, '#ff375f')}${ring(58, min / 30, '#a6ff00')}${ring(40, stand / 12, '#00d4ff')}</svg>
      <div class="res">${xr('Movimento', `${kcal}/600 kcal`)}${xr('Esercizio', `${min}/30 min`)}${xr('In piedi', `${stand}/12 h`)}</div></div>
      <div class="card"><h3>Frequenza cardiaca</h3><svg viewBox="0 0 360 120" width="100%"><polyline fill="none" stroke="#ff375f" stroke-width="3" stroke-linejoin="round" points="${hr.map((v, i) => hx(i, v)).join(' ')}"/></svg><div class="res">${xr('Minima', Math.min(...hr) + ' bpm')}${xr('Massima', Math.max(...hr) + ' bpm')}${xr('A riposo', Math.min(...hr) + 2 + ' bpm')}</div></div>
      <div class="card"><h3>Passi e sonno</h3><div class="res">${xr('Passi oggi', xnum(steps))}${xr('Distanza', xnum(steps * .00075, 1) + ' km')}${xr('Sonno stanotte', `${Math.floor(sleep)} h ${pad2(Math.round((sleep % 1) * 60))} min`)}</div>
      <svg viewBox="0 0 280 110" width="100%" style="margin-top:12px">${wk.map((v, i) => `<rect x="${i * 40 + 6}" y="${86 - v / mx * 76}" width="28" height="${v / mx * 76}" rx="6" fill="${i === 6 ? '#0a84ff' : '#5ac8fa'}" opacity="${i === 6 ? 1 : .6}"/><text x="${i * 40 + 20}" y="104" text-anchor="middle" font-size="11" fill="currentColor" opacity=".6">${days[i]}</text>`).join('')}</svg></div></div></div>`;
}

/* ------------------------------------ BORSA ---------------------------------- */
const SK = [['AAPL', 'Apple Inc.', 225], ['MSFT', 'Microsoft', 430], ['AIR', 'Airbus SE', 160], ['BA', 'Boeing Co.', 175], ['RYAAY', 'Ryanair Holdings', 45], ['LMT', 'Lockheed Martin', 560], ['TSLA', 'Tesla Inc.', 250], ['NVDA', 'NVIDIA', 120]];
function buildStocks(root) {
  root.classList.add('efb', 'xa');
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const D = SK.map(([s, n, p]) => { const h = [p]; for (let i = 0; i < 59; i++) h.push(h[i] * (1 + (rnd() - .5) * .012)); return { s, n, h, o: h[0] }; });
  let sel = 0;
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Borsa</h1><span class="sub">Quotazioni simulate a scopo dimostrativo</span></div></header><div class="efb-body"><div class="xsplit"><div class="group" id="sL"></div><div class="card" id="sC" style="flex:1"></div></div></div>`;
  const spark = (h, w, hh, c) => { const lo = Math.min(...h), hi = Math.max(...h); return `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" style="max-width:100%"><polyline fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" points="${h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(hh - 3 - (v - lo) / ((hi - lo) || 1) * (hh - 6)).toFixed(1)}`).join(' ')}"/></svg>`; };
  const draw = () => {
    $('#sL', root).innerHTML = D.map((x, i) => { const p = x.h[x.h.length - 1], ch = (p / x.o - 1) * 100, c = ch >= 0 ? '#30d158' : '#ff453a'; return `<div class="row tap${i === sel ? ' sel' : ''}" data-i="${i}"><div class="rt"><b>${x.s}</b><span>${x.n}</span></div><div class="rr" style="display:flex;gap:14px;align-items:center">${spark(x.h, 70, 28, c)}<span style="color:var(--text);text-align:right;min-width:90px"><b>${xnum(p, 2)}</b><br><small style="color:${c}">${ch >= 0 ? '+' : ''}${xnum(ch, 2)}%</small></span></div></div>`; }).join('');
    const x = D[sel], p = x.h[x.h.length - 1], ch = (p / x.o - 1) * 100, c = ch >= 0 ? '#30d158' : '#ff453a';
    $('#sC', root).innerHTML = `<h3>${x.s} · ${x.n}</h3><div style="font-size:40px;font-weight:700">${xnum(p, 2)} <small style="font-size:20px;color:${c}">${ch >= 0 ? '+' : ''}${xnum(ch, 2)}%</small></div>${spark(x.h, 560, 240, c)}<div class="res">${xr('Massimo', xnum(Math.max(...x.h), 2))}${xr('Minimo', xnum(Math.min(...x.h), 2))}${xr('Apertura', xnum(x.o, 2))}</div>`;
  };
  $('#sL', root).addEventListener('click', e => { const r = e.target.closest('[data-i]'); if (r) { sel = +r.dataset.i; draw(); } });
  const iv = setInterval(() => { D.forEach(x => { x.h.push(x.h[x.h.length - 1] * (1 + (Math.random() - .5) * .005)); if (x.h.length > 60) x.h.shift(); }); draw(); }, 1500);
  draw();
  return { destroy() { clearInterval(iv); } };
}
