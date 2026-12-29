/* ==========================================================================
   App Giochi (2048, Sudoku, Scacchi)
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ================================ APP: GIOCHI ============================== */
/* Un'app con tre giochi: 2048, Sudoku, Scacchi (contro il computer o in due). Ogni partita viene salvata e ripresa. */
const GX_GLYPH = ['', '♟', '♞', '♝', '♜', '♛', '♚'].map(g => g && g + '\uFE0E');
const gxT = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const gxTyping = e => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);

/* ---------------------------------- 2048 ---------------------------------- */
function gx2048(box) {
  const S = Object.assign({ best: 0, score: 0, grid: null, won: false }, LS.get('ipad.g2048', {}));
  box.innerHTML = `<div class="g48">
    <div class="g48-top"><div class="g48-sc"><span>Punti</span><b id="gS">0</b></div><div class="g48-sc"><span>Record</span><b id="gB">0</b></div>
      <div class="g48-btns"><button class="gx-btn" id="gU">↶ Annulla</button><button class="gx-btn on" id="gN">Nuova partita</button></div></div>
    <div class="g48-board" id="gBoard"><div class="g48-cells">${'<i></i>'.repeat(16)}</div><div class="g48-tiles" id="gT"></div><div class="g48-ov" id="gO" hidden></div></div>
    <p class="gx-hint">Frecce o WASD, oppure scorri sulla scacchiera. Unisci i numeri uguali per arrivare a 2048.</p></div>`;
  const board = $('#gBoard', box), layer = $('#gT', box), ov = $('#gO', box);
  let tiles = [], nid = 1, score = S.score || 0, over = false, won = !!S.won, busy = false, undo = [];
  const els = new Map();
  const at = (r, c) => tiles.find(t => !t.gone && t.r === r && t.c === c);
  const place = (t) => {
    let e = els.get(t.id);
    if (!e) { e = el('div', 'g48-t', '<span></span>'); layer.append(e); els.set(t.id, e); }
    e.style.setProperty('--r', t.r); e.style.setProperty('--c', t.c);
    e.dataset.v = t.v; e.firstChild.textContent = t.v;
    return e;
  };
  const pop = (e, cls) => { e.classList.remove('born', 'merged'); void e.offsetWidth; e.classList.add(cls); };
  const save = () => { S.best = Math.max(S.best, score); S.score = score; S.won = won; S.grid = [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => (at(r, c) || { v: 0 }).v)); LS.set('ipad.g2048', S); };
  const stats = () => { $('#gS', box).textContent = score; $('#gB', box).textContent = Math.max(S.best, score); };
  const spawn = () => {
    const free = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!at(r, c)) free.push([r, c]);
    if (!free.length) return;
    const [r, c] = free[Math.floor(Math.random() * free.length)], t = { id: nid++, v: Math.random() < 0.9 ? 2 : 4, r, c };
    tiles.push(t); pop(place(t), 'born');
  };
  const canMove = () => {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const t = at(r, c); if (!t) return true;
      const R = at(r, c + 1), D = at(r + 1, c);
      if ((R && R.v === t.v) || (D && D.v === t.v)) return true;
    }
    return false;
  };
  const rebuild = grid => {
    layer.innerHTML = ''; els.clear(); tiles = [];
    grid.forEach((row, r) => row.forEach((v, c) => { if (v) { const t = { id: nid++, v, r, c }; tiles.push(t); place(t); } }));
  };
  const overlay = (title, sub, btns) => { ov.innerHTML = `<b>${title}</b><span>${sub}</span><div>${btns.map(([id, t, on]) => `<button class="gx-btn${on ? ' on' : ''}" id="${id}">${t}</button>`).join('')}</div>`; ov.hidden = false; };
  const newGame = () => { over = false; won = false; score = 0; undo = []; ov.hidden = true; layer.innerHTML = ''; els.clear(); tiles = []; spawn(); spawn(); save(); stats(); };
  const move = dir => {
    if (busy || over || !ov.hidden) return;
    const dr = [-1, 0, 1, 0][dir], dc = [0, 1, 0, -1][dir], rs = [0, 1, 2, 3], cs = [0, 1, 2, 3];
    if (dr === 1) rs.reverse(); if (dc === 1) cs.reverse();
    const snap = { grid: [0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => (at(r, c) || { v: 0 }).v)), score };
    let moved = false, gained = 0; const merged = new Set();
    rs.forEach(r => cs.forEach(c => {
      const t = at(r, c); if (!t) return;
      let nr = r, nc = c;
      for (;;) {
        const pr = nr + dr, pc = nc + dc; if (pr < 0 || pr > 3 || pc < 0 || pc > 3) break;
        const o = at(pr, pc);
        if (!o) { nr = pr; nc = pc; continue; }
        if (o.v === t.v && !merged.has(o.id)) { merged.add(o.id); t.gone = true; t.into = o; t.r = pr; t.c = pc; gained += t.v * 2; moved = true; nr = null; }
        break;
      }
      if (nr !== null && (nr !== t.r || nc !== t.c)) { t.r = nr; t.c = nc; moved = true; }
    }));
    if (!moved) return;
    undo.push(snap); if (undo.length > 30) undo.shift();
    busy = true; tiles.forEach(place);
    setTimeout(() => {
      tiles.filter(t => t.gone).forEach(t => { const e = els.get(t.id); if (e) e.remove(); els.delete(t.id); t.into.v *= 2; pop(place(t.into), 'merged'); });
      tiles = tiles.filter(t => !t.gone);
      score += gained; spawn(); save(); stats(); busy = false;
      if (!won && tiles.some(t => t.v >= 2048)) { won = true; save(); overlay('Hai vinto! 🎉', 'Hai raggiunto 2048.', [['gC', 'Continua', 1], ['gR', 'Nuova partita', 0]]); }
      else if (!canMove()) { over = true; overlay('Partita finita', `Punteggio: ${score}`, [['gR', 'Riprova', 1]]); }
    }, 130);
  };
  ov.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'gC') ov.hidden = true; if (b.id === 'gR') newGame(); });
  $('#gN', box).onclick = newGame;
  $('#gU', box).onclick = () => { if (busy || !undo.length) return; const s = undo.pop(); over = false; ov.hidden = true; score = s.score; rebuild(s.grid); save(); stats(); };
  const key = e => {
    if (gxTyping(e)) return;
    const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3 }[e.key];
    if (d !== undefined) { e.preventDefault(); move(d); }
  };
  addEventListener('keydown', key);
  let p0 = null;
  board.addEventListener('pointerdown', e => { p0 = [e.clientX, e.clientY]; });
  board.addEventListener('pointerup', e => {
    if (!p0) return; const dx = (e.clientX - p0[0]) / scaleK, dy = (e.clientY - p0[1]) / scaleK; p0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
  });
  board.addEventListener('pointercancel', () => { p0 = null; });
  if (S.grid && S.grid.flat().some(Boolean)) { rebuild(S.grid); if (!canMove()) { over = true; overlay('Partita finita', `Punteggio: ${score}`, [['gR', 'Riprova', 1]]); } stats(); }
  else newGame();
  return () => removeEventListener('keydown', key);
}

/* --------------------------------- SUDOKU --------------------------------- */
const gxSdBox = i => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0);
/** conta le soluzioni (max `limit`); con rnd = true prova i numeri in ordine casuale (per generare griglie) */
function gxSdSolve(grid, limit, rnd) {
  const g = Int8Array.from(grid), R = new Int16Array(9), C = new Int16Array(9), B = new Int16Array(9);
  for (let i = 0; i < 81; i++) if (g[i]) {
    const bit = 1 << g[i], r = (i / 9) | 0, c = i % 9, k = gxSdBox(i);
    if ((R[r] | C[c] | B[k]) & bit) return { n: 0, sol: null };
    R[r] |= bit; C[c] |= bit; B[k] |= bit;
  }
  let n = 0, sol = null;
  const pc = m => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
  const rec = () => {
    let bi = -1, bm = 0, bc = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) {
      const m = ~(R[(i / 9) | 0] | C[i % 9] | B[gxSdBox(i)]) & 0x3fe, k = pc(m);
      if (k < bc) { bc = k; bi = i; bm = m; if (k <= 1) break; }
    }
    if (bi < 0) { n++; if (!sol) sol = Int8Array.from(g); return; }
    if (!bc) return;
    const vals = []; for (let v = 1; v <= 9; v++) if (bm & (1 << v)) vals.push(v);
    if (rnd) vals.sort(() => Math.random() - 0.5);
    const r = (bi / 9) | 0, c = bi % 9, k = gxSdBox(bi);
    for (const v of vals) {
      const bit = 1 << v; g[bi] = v; R[r] |= bit; C[c] |= bit; B[k] |= bit;
      rec();
      g[bi] = 0; R[r] &= ~bit; C[c] &= ~bit; B[k] &= ~bit;
      if (n >= limit) return;
    }
  };
  rec();
  return { n, sol };
}
/** genera un sudoku con soluzione unica e `clues` numeri già scritti */
function gxSdMake(clues) {
  const full = gxSdSolve(new Int8Array(81), 1, true).sol, puz = Int8Array.from(full);
  const order = [...Array(81).keys()].sort(() => Math.random() - 0.5);
  let left = 81;
  for (const i of order) {
    if (left <= clues) break;
    const keep = puz[i]; puz[i] = 0;
    if (gxSdSolve(puz, 2).n !== 1) puz[i] = keep; else left--;
  }
  return { puz: Array.from(puz), sol: Array.from(full) };
}
const GX_SD = { easy: ['Facile', 40], medium: ['Medio', 32], hard: ['Difficile', 26] };

function gxSudoku(box) {
  const S = Object.assign({ diff: 'easy', best: {}, game: null }, LS.get('ipad.sudoku', {}));
  box.innerHTML = `<div class="sd">
    <div class="sd-top"><div class="sd-info"><b id="sdD"></b><span id="sdT">0:00</span></div>
      <div class="g48-btns"><button class="gx-btn" id="sdUndo">↶ Annulla</button><button class="gx-btn" id="sdNew">Nuova partita</button></div></div>
    <div class="sd-main"><div class="sd-board" id="sdB"></div>
      <div class="sd-side"><div class="sd-pad" id="sdP"></div>
        <div class="sd-acts"><button class="gx-btn" id="sdE">⌫ Cancella</button><button class="gx-btn" id="sdN">✎ Note: no</button><button class="gx-btn" id="sdH">💡 Suggerimento</button><button class="gx-btn" id="sdC">✔ Controlla</button></div>
        <p class="gx-hint">Tocca una casella e un numero. Tastiera: 1-9, frecce, Backspace, N = note.</p></div></div>
    <div class="g48-ov" id="sdO" hidden></div></div>`;
  const B = $('#sdB', box), O = $('#sdO', box);
  let G = S.game, sel = -1, noteMode = false, undo = [], timer = null, checkOn = false;
  B.innerHTML = Array.from({ length: 81 }, (_, i) => `<button class="sd-c${i % 9 === 2 || i % 9 === 5 ? ' bx' : ''}${((i / 9) | 0) === 2 || ((i / 9) | 0) === 5 ? ' by' : ''}" data-i="${i}" aria-label="Casella ${((i / 9) | 0) + 1}, ${(i % 9) + 1}"></button>`).join('');
  const cells = $$('.sd-c', B);
  $('#sdP', box).innerHTML = Array.from({ length: 9 }, (_, k) => `<button class="sd-n" data-n="${k + 1}"><b>${k + 1}</b><i></i></button>`).join('');
  const pads = $$('.sd-n', box);
  const save = () => { S.game = G; LS.set('ipad.sudoku', S); };
  const peers = (i, j) => i !== j && (((i / 9) | 0) === ((j / 9) | 0) || i % 9 === j % 9 || gxSdBox(i) === gxSdBox(j));
  const paint = () => {
    const v = G.cur, conflict = new Set();
    for (let i = 0; i < 81; i++) if (v[i]) for (let j = i + 1; j < 81; j++) if (v[j] === v[i] && peers(i, j)) { conflict.add(i); conflict.add(j); }
    const sv = sel >= 0 ? v[sel] : 0, cnt = new Array(10).fill(0);
    for (let i = 0; i < 81; i++) {
      const c = cells[i], given = G.puz[i] > 0; if (v[i]) cnt[v[i]]++;
      c.className = c.className.replace(/ ?(given|sel|peer|same|err|wrong)/g, '');
      if (given) c.classList.add('given');
      if (i === sel) c.classList.add('sel'); else if (sel >= 0 && peers(sel, i)) c.classList.add('peer');
      if (sv && v[i] === sv && i !== sel) c.classList.add('same');
      if (conflict.has(i)) c.classList.add('err');
      if (checkOn && v[i] && !given && v[i] !== G.sol[i]) c.classList.add('wrong');
      if (v[i]) c.innerHTML = `<span>${v[i]}</span>`;
      else if (G.notes[i]) c.innerHTML = '<div class="sd-nt">' + Array.from({ length: 9 }, (_, k) => `<i>${G.notes[i] & (1 << (k + 1)) ? k + 1 : ''}</i>`).join('') + '</div>';
      else c.innerHTML = '';
    }
    pads.forEach((p, k) => { p.querySelector('i').textContent = 9 - cnt[k + 1] > 0 ? 9 - cnt[k + 1] : ''; p.disabled = cnt[k + 1] >= 9; });
    $('#sdD', box).textContent = GX_SD[G.diff][0];
    $('#sdT', box).textContent = gxT(G.t);
    $('#sdN', box).textContent = '✎ Note: ' + (noteMode ? 'sì' : 'no'); $('#sdN', box).classList.toggle('on', noteMode);
  };
  const finish = () => {
    clearInterval(timer); G.done = true; save();
    const b = S.best[G.diff], rec = !b || G.t < b; if (rec) S.best[G.diff] = G.t; save();
    O.innerHTML = `<b>Completato! 🎉</b><span>${GX_SD[G.diff][0]} · ${gxT(G.t)}${rec ? ' · nuovo record' : ' · record ' + gxT(b)}</span><div><button class="gx-btn on" id="sdAgain">Nuova partita</button></div>`; O.hidden = false;
  };
  const checkDone = () => { if (G.cur.every((x, i) => x === G.sol[i])) finish(); };
  const startTimer = () => { clearInterval(timer); timer = setInterval(() => { if (G && !G.done) { G.t++; $('#sdT', box).textContent = gxT(G.t); if (G.t % 10 === 0) save(); } }, 1000); };
  const fresh = diff => {
    S.diff = diff; O.hidden = true; $('#sdD', box).textContent = 'Preparo la griglia…';
    setTimeout(() => {
      const { puz, sol } = gxSdMake(GX_SD[diff][1]);
      G = { diff, puz, sol, cur: puz.slice(), notes: new Array(81).fill(0), t: 0, done: false }; sel = -1; undo = []; checkOn = false; save(); paint(); startTimer();
    }, 30);
  };
  const setVal = n => {
    if (sel < 0 || G.done || G.puz[sel]) return;
    undo.push({ i: sel, v: G.cur[sel], nt: G.notes[sel], peers: null });
    if (noteMode && n) { if (G.cur[sel]) { undo.pop(); return; } G.notes[sel] ^= (1 << n); }
    else {
      G.cur[sel] = n; G.notes[sel] = 0;
      if (n) { const ch = []; for (let j = 0; j < 81; j++) if (peers(sel, j) && (G.notes[j] & (1 << n))) { ch.push([j, G.notes[j]]); G.notes[j] &= ~(1 << n); } undo[undo.length - 1].peers = ch; }
    }
    checkOn = false; save(); paint(); if (n && !noteMode) checkDone();
  };
  B.addEventListener('click', e => { const c = e.target.closest('.sd-c'); if (c) { sel = +c.dataset.i; paint(); } });
  $('#sdP', box).addEventListener('click', e => { const b = e.target.closest('.sd-n'); if (b) setVal(+b.dataset.n); });
  $('#sdE', box).onclick = () => setVal(0);
  $('#sdN', box).onclick = () => { noteMode = !noteMode; paint(); };
  $('#sdUndo', box).onclick = () => { const u = undo.pop(); if (!u) return; G.cur[u.i] = u.v; G.notes[u.i] = u.nt; (u.peers || []).forEach(([j, m]) => { G.notes[j] = m; }); sel = u.i; save(); paint(); };
  $('#sdH', box).onclick = () => { if (sel < 0 || G.done || G.puz[sel] || G.cur[sel] === G.sol[sel]) return; undo.push({ i: sel, v: G.cur[sel], nt: G.notes[sel], peers: null }); G.cur[sel] = G.sol[sel]; G.notes[sel] = 0; G.t += 30; save(); paint(); checkDone(); };
  $('#sdC', box).onclick = () => { checkOn = true; paint(); const bad = G.cur.filter((x, i) => x && !G.puz[i] && x !== G.sol[i]).length; toast('Sudoku', bad ? `${bad} ${bad === 1 ? 'numero errato' : 'numeri errati'}.` : 'Finora è tutto giusto!', iconSVG('games')); };
  $('#sdNew', box).onclick = () => {
    O.innerHTML = `<b>Nuova partita</b><span>Scegli la difficoltà</span><div>${Object.entries(GX_SD).map(([k, [n]]) => `<button class="gx-btn${k === S.diff ? ' on' : ''}" data-d="${k}">${n}${S.best[k] ? ' · ' + gxT(S.best[k]) : ''}</button>`).join('')}</div><div><button class="gx-btn" id="sdX">Annulla</button></div>`; O.hidden = false;
  };
  O.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) fresh(b.dataset.d); else if (b.id === 'sdAgain') $('#sdNew', box).click(); else if (b.id === 'sdX') O.hidden = true; });
  const key = e => {
    if (gxTyping(e) || !O.hidden) return;
    if (/^[1-9]$/.test(e.key)) { setVal(+e.key); return; }
    if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); setVal(0); return; }
    if (e.key.toLowerCase() === 'n') { noteMode = !noteMode; paint(); return; }
    const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); const n = sel < 0 ? 40 : sel + d; if (n >= 0 && n < 81 && !((d === 1 && sel % 9 === 8) || (d === -1 && sel % 9 === 0))) { sel = n; paint(); } }
  };
  addEventListener('keydown', key);
  if (G && G.cur) { paint(); if (G.done) finish(); else startTimer(); } else fresh(S.diff);
  return () => { removeEventListener('keydown', key); clearInterval(timer); if (G) save(); };
}

/* --------------------------------- SCACCHI -------------------------------- */
const GX_LEVELS = [['Principiante', { level: 1, ms: 200 }], ['Medio', { level: 2, ms: 600 }], ['Forte', { level: 3, ms: 1300 }], ['Esperto', { level: 4, ms: 2800 }]];
function gxChess(box) {
  const SV = Object.assign({ mode: 'ai', level: 1, color: 1, flip: false, moves: [], stats: { w: 0, l: 0, d: 0 }, done: false }, LS.get('ipad.chess', {}));
  box.innerHTML = `<div class="cx">
    <div class="cx-left"><div class="cx-bar" id="cxTop"></div><div class="cx-wrap"><div class="cx-board" id="cxB"></div><div class="cx-modal" id="cxM" hidden></div></div><div class="cx-bar" id="cxBot"></div></div>
    <div class="cx-side"><div class="cx-status" id="cxS"></div>
      <div class="cx-acts"><button class="gx-btn on" id="cxNew">Nuova partita</button><button class="gx-btn" id="cxUndo">↶ Annulla</button><button class="gx-btn" id="cxHint">💡 Suggerimento</button><button class="gx-btn" id="cxFlip">⇅ Gira</button><button class="gx-btn" id="cxRes">Resa</button></div>
      <div class="cx-rec" id="cxR"></div><div class="cx-moves" id="cxL"></div></div></div>`;
  const B = $('#cxB', box), M = $('#cxM', box);
  let pos = gxFromFen(GX_START), hist = [], keys = [gxKey(pos)], legal = gxLegal(pos), sel = -1, last = null, hint = null, thinking = false, st = { over: false }, alive = true;
  const nm = c => (c === 1 ? 'Bianco' : 'Nero');
  const human = () => SV.mode === 'two' || pos.turn === SV.color;
  const save = () => { SV.moves = hist.map(h => [h.m.f, h.m.t, h.m.pr]); SV.done = st.over; LS.set('ipad.chess', SV); };
  const find = (f, t, pr) => legal.find(m => m.f === f && m.t === t && m.pr === (pr || 0));

  const replay = () => {
    pos = gxFromFen(GX_START); hist = []; keys = [gxKey(pos)]; legal = gxLegal(pos); last = null;
    for (const [f, t, pr] of SV.moves) { const m = find(f, t, pr); if (!m) break; hist.push({ before: pos, m, san: gxSan(pos, m, legal) }); pos = gxMake(pos, m); keys.push(gxKey(pos)); legal = gxLegal(pos); last = m; }
    st = gxStatus(pos, keys);
  };
  const captured = () => {
    const have = { 1: [8, 0], 2: [2, 0], 3: [2, 0], 4: [2, 0], 5: [1, 0] }, c = { 1: [], '-1': [] };
    const cnt = { 1: new Array(7).fill(0), '-1': new Array(7).fill(0) };
    for (let i = 0; i < 64; i++) { const v = pos.b[i]; if (v) cnt[v > 0 ? 1 : -1][Math.abs(v)]++; }
    let mat = 0;
    for (const side of [1, -1]) for (let p = 1; p <= 5; p++) { const miss = Math.max(0, have[p][0] - cnt[side][p]); for (let k = 0; k < miss; k++) c[-side].push(p); mat += side * cnt[side][p] * [0, 1, 3, 3, 5, 9][p]; }
    return { c, mat };
  };
  const view = () => { const a = [...Array(64).keys()]; return SV.flip ? a.reverse() : a; };
  const paint = () => {
    const order = view(), tg = new Map(legal.filter(m => m.f === sel).map(m => [m.t, m]));
    const kingSq = st.check ? gxKingSq(pos.b, pos.turn) : -1;
    B.innerHTML = order.map((s, idx) => {
      const r = s >> 3, c = s & 7, v = pos.b[s], cls = ['cx-sq', (r + c) & 1 ? 'dk' : 'lt'];
      if (s === sel) cls.push('sel');
      if (last && (s === last.f || s === last.t)) cls.push('last');
      if (s === kingSq) cls.push('chk');
      if (hint && (s === hint.f || s === hint.t)) cls.push('hint');
      if (tg.has(s)) cls.push(v || tg.get(s).ep ? 'cap' : 'tgt');
      const file = idx >= 56 ? `<u class="f">${GX_FILES[c]}</u>` : '', rank = idx % 8 === 0 ? `<u class="r">${8 - r}</u>` : '';
      return `<button class="${cls.join(' ')}" data-s="${s}" aria-label="${gxSq(s)}">${v ? `<span class="cx-p ${v > 0 ? 'w' : 'b'}">${GX_GLYPH[Math.abs(v)]}</span>` : ''}${file}${rank}</button>`;
    }).join('');
    const { c, mat } = captured(), top = SV.flip ? 1 : -1;       // pezzi mangiati mostrati accanto a chi li ha catturati
    const line = side => `<span class="cx-cap">${c[side].sort((a, b) => b - a).map(p => `<i class="${side === 1 ? 'b' : 'w'}">${GX_GLYPH[p]}</i>`).join('')}${(side === 1 ? mat : -mat) > 0 ? `<em>+${side === 1 ? mat : -mat}</em>` : ''}</span>`;
    const who = side => SV.mode === 'two' ? nm(side) : (side === SV.color ? 'Tu' : 'Computer · ' + GX_LEVELS[SV.level - 1][0]);
    $('#cxTop', box).innerHTML = `<b>${who(top === -1 ? -1 : 1)}</b>${line(top === -1 ? -1 : 1)}`;
    $('#cxBot', box).innerHTML = `<b>${who(top === -1 ? 1 : -1)}</b>${line(top === -1 ? 1 : -1)}`;
    // stato
    let s;
    if (st.over) s = st.res === 'mate' ? `Scacco matto — vince il ${nm(st.winner)}${SV.mode === 'ai' ? (st.winner === SV.color ? ' 🎉 Hai vinto!' : ' · Hai perso') : ''}` : { stalemate: 'Stallo — patta', fifty: 'Patta per la regola delle 50 mosse', repetition: 'Patta per triplice ripetizione', material: 'Patta: materiale insufficiente', resign: `Resa — vince il ${nm(st.winner)}` }[st.res];
    else if (thinking) s = 'Il computer pensa…';
    else s = (st.check ? 'Scacco! ' : '') + (SV.mode === 'two' ? `Tocca al ${nm(pos.turn)}` : human() ? 'Tocca a te' : 'Tocca al computer');
    $('#cxS', box).className = 'cx-status' + (st.over ? ' end' : st.check ? ' chk' : ''); $('#cxS', box).textContent = s;
    $('#cxR', box).textContent = SV.mode === 'ai' ? `Contro il computer · Vittorie ${SV.stats.w} · Sconfitte ${SV.stats.l} · Patte ${SV.stats.d}` : 'Due giocatori sullo stesso iPad';
    const L = $('#cxL', box); let h = '';
    for (let i = 0; i < hist.length; i += 2) h += `<div class="mv"><i>${i / 2 + 1}.</i><span>${hist[i].san}</span><span>${hist[i + 1] ? hist[i + 1].san : ''}</span></div>`;
    L.innerHTML = h || '<div class="gx-hint">Nessuna mossa ancora.</div>'; L.scrollTop = L.scrollHeight;
  };
  const endCheck = () => {
    st = gxStatus(pos, keys);
    if (st.over && !SV.done && SV.mode === 'ai' && !st.resigned) { if (st.winner === SV.color) SV.stats.w++; else if (st.winner === 0) SV.stats.d++; else SV.stats.l++; }
    save();
  };
  const think = () => {
    if (st.over || SV.mode !== 'ai' || human()) return;
    thinking = true; paint();
    setTimeout(() => {
      if (!alive) return;
      const m = gxBest(pos, GX_LEVELS[SV.level - 1][1]); thinking = false;
      if (m && alive) play(m);
    }, 90);
  };
  const play = m => {
    hist.push({ before: pos, m, san: gxSan(pos, m, legal) });
    pos = gxMake(pos, m); keys.push(gxKey(pos)); legal = gxLegal(pos); last = m; sel = -1; hint = null;
    snd.tick(); endCheck(); paint(); think();
  };
  const promo = ms => {
    M.innerHTML = `<b>Promuovi il pedone</b><div class="cx-pr">${ms.map(m => `<button class="cx-p ${pos.turn === 1 ? 'w' : 'b'}" data-pr="${m.pr}" aria-label="${['', '', 'Cavallo', 'Alfiere', 'Torre', 'Donna'][m.pr]}">${GX_GLYPH[m.pr]}</button>`).join('')}</div>`; M.hidden = false;
    M.onclick = e => { const b = e.target.closest('[data-pr]'); if (!b) return; M.hidden = true; const mv = ms.find(m => m.pr === +b.dataset.pr); if (mv) play(mv); };
  };
  B.addEventListener('click', e => {
    const q = e.target.closest('.cx-sq'); if (!q || st.over || thinking || !human()) return;
    const s = +q.dataset.s, ms = legal.filter(m => m.f === sel && m.t === s);
    if (sel >= 0 && ms.length) { ms.length > 1 ? promo(ms) : play(ms[0]); return; }
    sel = pos.b[s] * pos.turn > 0 && s !== sel ? s : -1; hint = null; paint();
  });
  const start = () => {
    M.innerHTML = `<b>Nuova partita</b>
      <div class="cx-opt"><span>Avversario</span><div class="seg"><button data-k="mode" data-v="ai">Computer</button><button data-k="mode" data-v="two">Due giocatori</button></div></div>
      <div class="cx-opt" data-ai><span>Livello</span><div class="seg">${GX_LEVELS.map(([n], i) => `<button data-k="level" data-v="${i + 1}">${n}</button>`).join('')}</div></div>
      <div class="cx-opt" data-ai><span>Giochi con</span><div class="seg"><button data-k="color" data-v="1">Bianco</button><button data-k="color" data-v="-1">Nero</button><button data-k="color" data-v="0">Casuale</button></div></div>
      <div class="cx-go"><button class="gx-btn" data-x>Annulla</button><button class="gx-btn on" data-go>Inizia</button></div>`;
    const o = { mode: SV.mode, level: SV.level, color: SV.color };
    const sync = () => { $$('[data-k]', M).forEach(b => b.classList.toggle('on', String(o[b.dataset.k]) === b.dataset.v)); $$('[data-ai]', M).forEach(x => { x.style.display = o.mode === 'ai' ? '' : 'none'; }); };
    sync(); M.hidden = false;
    M.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) { o[b.dataset.k] = b.dataset.v === 'ai' || b.dataset.v === 'two' ? b.dataset.v : +b.dataset.v; sync(); return; }
      if (b.dataset.x !== undefined) { M.hidden = true; return; }
      if (b.dataset.go !== undefined) {
        M.hidden = true; SV.mode = o.mode; SV.level = o.level; SV.color = o.color === 0 ? (Math.random() < 0.5 ? 1 : -1) : o.color; SV.flip = SV.mode === 'ai' && SV.color === -1;
        SV.moves = []; SV.done = false; replay(); sel = -1; hint = null; save(); paint(); think();
      }
    };
  };
  $('#cxNew', box).onclick = start;
  $('#cxFlip', box).onclick = () => { SV.flip = !SV.flip; save(); paint(); };
  $('#cxUndo', box).onclick = () => {
    if (!hist.length || thinking) return;
    const n = SV.mode === 'ai' && hist.length >= 2 && pos.turn === SV.color ? 2 : SV.mode === 'ai' && !human() ? 1 : SV.mode === 'ai' ? 2 : 1;
    for (let i = 0; i < n && hist.length; i++) { const h = hist.pop(); pos = h.before; keys.pop(); }
    SV.moves = hist.map(h => [h.m.f, h.m.t, h.m.pr]); SV.done = false; legal = gxLegal(pos); last = hist.length ? hist[hist.length - 1].m : null; sel = -1; hint = null; st = gxStatus(pos, keys); save(); paint(); think();
  };
  $('#cxHint', box).onclick = () => { if (st.over || thinking || !human()) return; const m = gxBest(pos, { level: 3, ms: 900 }); if (m) { hint = m; sel = -1; paint(); setTimeout(() => { hint = null; if (alive) paint(); }, 2500); } };
  const res = $('#cxRes', box); let armed = false;
  res.onclick = () => {
    if (st.over) return;
    if (!armed) { armed = true; res.textContent = 'Confermi la resa?'; setTimeout(() => { armed = false; res.textContent = 'Resa'; }, 3000); return; }
    armed = false; res.textContent = 'Resa';
    const loser = SV.mode === 'ai' ? SV.color : pos.turn;
    st = { over: true, res: 'resign', winner: -loser, check: false, resigned: true };
    if (SV.mode === 'ai' && !SV.done) SV.stats.l++;
    save(); paint();
  };
  replay(); paint();
  think();
  return () => { alive = false; };
}

/* ------------------------------------ HUB ---------------------------------- */
function buildGames(root) {
  root.classList.add('games');
  const GM = [
    ['g2048', '2048', 'Unisci i numeri', gx2048, () => { const s = LS.get('ipad.g2048', {}); return s.best ? `Record ${s.best}` : 'Nuova partita'; }, '<span class="gmi t2048"><i>2</i><i>4</i><i>8</i><i>2048</i></span>'],
    ['sudoku', 'Sudoku', 'Riempi la griglia 9×9', gxSudoku, () => { const s = LS.get('ipad.sudoku', {}), g = s.game; return g && !g.done ? `In corso · ${GX_SD[g.diff][0]} · ${gxT(g.t)}` : 'Nuova partita'; }, '<span class="gmi tsd">' + '<i></i>'.repeat(9) + '</span>'],
    ['chess', 'Scacchi', 'Contro il computer o in due', gxChess, () => { const s = LS.get('ipad.chess', {}); return s.moves && s.moves.length && !s.done ? `Partita in corso · ${s.moves.length} mosse` : 'Nuova partita'; }, `<span class="gmi tch">${GX_GLYPH[2]}</span>`],
    ['blast', 'Block Blast', 'Trascina i blocchi, completa le linee', gxBlast, () => { const s = LS.get('ipad.blast', {}); return s.b ? `Record ${s.b}` : 'Nuova partita'; }, '<span class="gmi tbb">' + [1, 0, 2, 2, 1, 0, 0, 3, 3, 3, 0, 4].map(v => '<i' + (v ? ` style="background:${BB_COL[v - 1]}"` : '') + '></i>').join('') + '</span>']
  ];
  let off = null;
  const hub = () => {
    if (off) { off(); off = null; }
    root.innerHTML = `<div class="gm-hub"><h1 class="lt">Giochi</h1><p class="gm-sub">Giochi semplici per staccare un attimo.</p><div class="gm-tiles">${GM.map(g => `<button class="gm-tile" data-g="${g[0]}">${g[5]}<b>${g[1]}</b><span>${g[2]}</span><em>${g[4]()}</em></button>`).join('')}</div></div>`;
    $$('.gm-tile', root).forEach(b => b.addEventListener('click', () => open(b.dataset.g)));
  };
  const open = id => {
    const g = GM.find(x => x[0] === id);
    root.innerHTML = `<div class="gm-view"><div class="gm-top"><button class="gm-back" id="gmB">${IC_BACK}<span>Giochi</span></button><h2>${g[1]}</h2></div><div class="gm-box" id="gmBox"></div></div>`;
    $('#gmB', root).addEventListener('click', hub);
    off = g[3]($('#gmBox', root));
  };
  hub();
  return { destroy() { if (off) off(); } };
}
