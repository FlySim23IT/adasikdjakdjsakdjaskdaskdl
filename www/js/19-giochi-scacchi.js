/* ==========================================================================
   Motore degli scacchi
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const GX_START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const GX_FILES = 'abcdefgh';
const gxSq = s => GX_FILES[s & 7] + (8 - (s >> 3));
const gxSqOf = n => (8 - +n[1]) * 8 + GX_FILES.indexOf(n[0]);

function gxFromFen(fen) {
  const [pl, tn, ca, ep, hm, fm] = fen.trim().split(/\s+/);
  const b = new Int8Array(64); let i = 0;
  for (const ch of pl) {
    if (ch === '/') continue;
    if (ch >= '1' && ch <= '8') { i += +ch; continue; }
    const lo = ch.toLowerCase(), v = 'pnbrqk'.indexOf(lo) + 1;
    b[i++] = ch === lo ? -v : v;
  }
  let c = 0;
  if (ca && ca !== '-') { if (ca.includes('K')) c |= 1; if (ca.includes('Q')) c |= 2; if (ca.includes('k')) c |= 4; if (ca.includes('q')) c |= 8; }
  return { b, turn: tn === 'b' ? -1 : 1, castle: c, ep: ep && ep !== '-' ? gxSqOf(ep) : -1, half: +hm || 0, full: +fm || 1 };
}
function gxToFen(p) {
  let s = '';
  for (let r = 0; r < 8; r++) {
    let e = 0;
    for (let c = 0; c < 8; c++) {
      const v = p.b[r * 8 + c];
      if (!v) { e++; continue; }
      if (e) { s += e; e = 0; }
      const ch = 'pnbrqk'[Math.abs(v) - 1]; s += v > 0 ? ch.toUpperCase() : ch;
    }
    if (e) s += e;
    if (r < 7) s += '/';
  }
  const ca = (p.castle & 1 ? 'K' : '') + (p.castle & 2 ? 'Q' : '') + (p.castle & 4 ? 'k' : '') + (p.castle & 8 ? 'q' : '');
  return `${s} ${p.turn === 1 ? 'w' : 'b'} ${ca || '-'} ${p.ep >= 0 ? gxSq(p.ep) : '-'} ${p.half} ${p.full}`;
}
const gxKey = p => gxToFen(p).split(' ').slice(0, 4).join(' ');

const GX_N = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const GX_K = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const GX_DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], GX_ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** la casella sq è attaccata dal colore by (1 bianco, -1 nero)? */
function gxAttacked(b, sq, by) {
  const r = sq >> 3, c = sq & 7;
  const pr = r + (by === 1 ? 1 : -1);
  if (pr >= 0 && pr < 8) for (const dc of [-1, 1]) { const pc = c + dc; if (pc >= 0 && pc < 8 && b[pr * 8 + pc] === by) return true; }
  for (const [dr, dc] of GX_N) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === by * 2) return true; }
  for (const [dr, dc] of GX_K) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === by * 6) return true; }
  for (const [dr, dc] of GX_DIAG) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) { const v = b[nr * 8 + nc]; if (v) { if (v === by * 3 || v === by * 5) return true; break; } nr += dr; nc += dc; }
  }
  for (const [dr, dc] of GX_ORTH) {
    let nr = r + dr, nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) { const v = b[nr * 8 + nc]; if (v) { if (v === by * 4 || v === by * 5) return true; break; } nr += dr; nc += dc; }
  }
  return false;
}
const gxKingSq = (b, t) => { const k = 6 * t; for (let i = 0; i < 64; i++) if (b[i] === k) return i; return -1; };
const gxInCheck = p => gxAttacked(p.b, gxKingSq(p.b, p.turn), -p.turn);

/** mosse pseudo-legali. caps = true → solo catture e promozioni (per la ricerca di quiete) */
function gxGen(p, caps) {
  const b = p.b, t = p.turn, out = [];
  const add = (f, to, pc, cp, pr, ep, ca) => out.push({ f, t: to, pc, cp, pr: pr || 0, ep: !!ep, ca: ca || 0 });
  for (let s = 0; s < 64; s++) {
    const v = b[s]; if (v * t <= 0) continue;
    const pt = Math.abs(v), r = s >> 3, c = s & 7;
    if (pt === 1) {
      const dr = t === 1 ? -1 : 1, start = t === 1 ? 6 : 1, last = t === 1 ? 0 : 7, r1 = r + dr;
      if (r1 < 0 || r1 > 7) continue;
      if (!b[r1 * 8 + c]) {
        if (r1 === last) { for (const pr of [5, 4, 3, 2]) add(s, r1 * 8 + c, v, 0, pr); }
        else if (!caps) { add(s, r1 * 8 + c, v, 0); if (r === start && !b[(r + 2 * dr) * 8 + c]) add(s, (r + 2 * dr) * 8 + c, v, 0); }
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc; if (nc < 0 || nc > 7) continue;
        const to = r1 * 8 + nc;
        if (b[to] * t < 0) { if (r1 === last) { for (const pr of [5, 4, 3, 2]) add(s, to, v, b[to], pr); } else add(s, to, v, b[to]); }
        else if (to === p.ep) add(s, to, v, -v, 0, true);
      }
    } else if (pt === 2 || pt === 6) {
      for (const [dr, dc] of (pt === 2 ? GX_N : GX_K)) {
        const nr = r + dr, nc = c + dc; if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const to = nr * 8 + nc; if (b[to] * t > 0) continue;
        if (caps && !b[to]) continue;
        add(s, to, v, b[to]);
      }
      if (pt === 6 && !caps) {
        const home = t === 1 ? 60 : 4, ks = t === 1 ? 1 : 4, qs = t === 1 ? 2 : 8;
        if (s === home && !gxAttacked(b, s, -t)) {
          if ((p.castle & ks) && !b[s + 1] && !b[s + 2] && b[s + 3] === 4 * t && !gxAttacked(b, s + 1, -t) && !gxAttacked(b, s + 2, -t)) add(s, s + 2, v, 0, 0, false, 1);
          if ((p.castle & qs) && !b[s - 1] && !b[s - 2] && !b[s - 3] && b[s - 4] === 4 * t && !gxAttacked(b, s - 1, -t) && !gxAttacked(b, s - 2, -t)) add(s, s - 2, v, 0, 0, false, 2);
        }
      }
    } else {
      const dirs = pt === 3 ? GX_DIAG : pt === 4 ? GX_ORTH : GX_DIAG.concat(GX_ORTH);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc, o = b[to];
          if (o * t > 0) break;
          if (!(caps && !o)) add(s, to, v, o);
          if (o) break;
          nr += dr; nc += dc;
        }
      }
    }
  }
  return out;
}

const GX_CR = { 56: 13, 60: 12, 63: 14, 0: 7, 4: 3, 7: 11 };      // maschere dei diritti di arrocco persi
function gxMake(p, m) {
  const b = Int8Array.from(p.b), t = p.turn, piece = b[m.f];
  b[m.f] = 0;
  if (m.ep) b[m.t + (t === 1 ? 8 : -8)] = 0;
  b[m.t] = m.pr ? t * m.pr : piece;
  if (m.ca) { const rf = m.ca === 1 ? m.t + 1 : m.t - 2, rt = m.ca === 1 ? m.t - 1 : m.t + 1; b[rt] = b[rf]; b[rf] = 0; }
  let c = p.castle;
  if (GX_CR[m.f] !== undefined) c &= GX_CR[m.f];
  if (GX_CR[m.t] !== undefined) c &= GX_CR[m.t];
  const pawn = Math.abs(piece) === 1;
  return { b, turn: -t, castle: c, ep: pawn && Math.abs(m.t - m.f) === 16 ? (m.f + m.t) >> 1 : -1, half: pawn || m.cp ? 0 : p.half + 1, full: p.full + (t === -1 ? 1 : 0) };
}
function gxLegal(p) {
  const out = [];
  for (const m of gxGen(p)) { const q = gxMake(p, m); if (!gxAttacked(q.b, gxKingSq(q.b, p.turn), -p.turn)) out.push(m); }
  return out;
}
function gxPerft(p, d) {
  if (d === 0) return 1;
  const L = gxLegal(p); if (d === 1) return L.length;
  let n = 0; for (const m of L) n += gxPerft(gxMake(p, m), d - 1);
  return n;
}

/** notazione algebrica (SAN) di una mossa legale */
function gxSan(p, m, legal) {
  let s = '';
  if (m.ca) s = m.ca === 1 ? 'O-O' : 'O-O-O';
  else {
    const pt = Math.abs(m.pc);
    if (pt === 1) { if (m.cp) s += GX_FILES[m.f & 7] + 'x'; s += gxSq(m.t); if (m.pr) s += '=' + 'NBRQ'[m.pr - 2]; }
    else {
      s += 'NBRQK'[pt - 2];
      const o = legal.filter(x => !(x.f === m.f && x.pr === m.pr) && x.t === m.t && Math.abs(x.pc) === pt);   // altri pezzi dello stesso tipo che raggiungono la casella
      if (o.length) {
        if (!o.some(x => (x.f & 7) === (m.f & 7))) s += GX_FILES[m.f & 7];
        else if (!o.some(x => (x.f >> 3) === (m.f >> 3))) s += 8 - (m.f >> 3);
        else s += gxSq(m.f);
      }
      if (m.cp) s += 'x';
      s += gxSq(m.t);
    }
  }
  const q = gxMake(p, m);
  if (gxInCheck(q)) s += gxLegal(q).length ? '+' : '#';
  return s;
}

/** stato della partita: matto, stallo, patta (50 mosse, tripla ripetizione, materiale insufficiente) */
function gxStatus(p, keys) {
  const chk = gxInCheck(p), n = gxLegal(p).length;
  if (!n) return chk ? { over: true, res: 'mate', winner: -p.turn, check: true } : { over: true, res: 'stalemate', winner: 0, check: false };
  if (p.half >= 100) return { over: true, res: 'fifty', winner: 0, check: chk };
  if (keys) { const k = gxKey(p); if (keys.filter(x => x === k).length >= 3) return { over: true, res: 'repetition', winner: 0, check: chk }; }
  const pcs = []; let sq = [];
  for (let i = 0; i < 64; i++) { const v = Math.abs(p.b[i]); if (v && v !== 6) { pcs.push(v); if (v === 3) sq.push(((i >> 3) + (i & 7)) & 1); } }
  const insuf = pcs.length === 0 || (pcs.length === 1 && (pcs[0] === 2 || pcs[0] === 3)) || (pcs.length === 2 && pcs.every(v => v === 3) && sq[0] === sq[1]);
  if (insuf) return { over: true, res: 'material', winner: 0, check: chk };
  return { over: false, check: chk };
}

/* ---------------------------------- valutazione ------------------------------ */
const GX_V = [0, 100, 320, 330, 500, 900, 0];
const GX_PST = [null,
  [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
];
const GX_KEG = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];

/** punteggio in centipawn dal punto di vista di chi deve muovere */
function gxEval(p) {
  let mat = 0;
  for (let i = 0; i < 64; i++) { const a = Math.abs(p.b[i]); if (a > 1 && a < 6) mat += GX_V[a]; }
  const eg = mat <= 2600;
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const v = p.b[i]; if (!v) continue;
    const a = Math.abs(v), side = v > 0 ? 1 : -1, idx = side === 1 ? i : i ^ 56;
    s += side * (GX_V[a] + (a === 6 && eg ? GX_KEG[idx] : GX_PST[a][idx]));
  }
  return s * p.turn;
}

/* ----------------------------------- ricerca --------------------------------- */
const GX_MATE = 30000;
function gxOrder(ms) {
  for (const m of ms) m.o = (m.cp ? 10 * Math.abs(m.cp) - Math.abs(m.pc) + 100 : 0) + (m.pr ? 90 + m.pr : 0);
  return ms.sort((a, b) => b.o - a.o);
}
function gxBest(p, opt) {
  const L = gxLegal(p); if (!L.length) return null;
  if (L.length === 1) return L[0];
  const lvl = opt.level || 2, deadline = Date.now() + (opt.ms || 1000);
  let nodes = 0; const TIMEOUT = {};
  const tick = () => { if ((++nodes & 2047) === 0 && Date.now() > deadline) throw TIMEOUT; };
  const quiet = (q, alpha, beta, qd) => {
    tick();
    const st = gxEval(q);
    if (st >= beta) return beta;
    if (st > alpha) alpha = st;
    if (qd <= 0) return alpha;
    for (const m of gxOrder(gxGen(q, true))) {
      const r = gxMake(q, m);
      if (gxAttacked(r.b, gxKingSq(r.b, q.turn), -q.turn)) continue;
      const sc = -quiet(r, -beta, -alpha, qd - 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  };
  const nega = (q, d, alpha, beta, ply) => {
    tick();
    if (d <= 0) return lvl >= 3 ? quiet(q, alpha, beta, 4) : gxEval(q);
    const ms = gxOrder(gxLegal(q));
    if (!ms.length) return gxInCheck(q) ? -GX_MATE + ply : 0;
    if (q.half >= 100) return 0;
    for (const m of ms) {
      const sc = -nega(gxMake(q, m), d - 1, -beta, -alpha, ply + 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  };
  const shuffled = L.slice().sort(() => Math.random() - 0.5);
  if (lvl <= 1) {       // principiante: guarda una mossa avanti e sbaglia volentieri
    let best = null, bs = -Infinity;
    for (const m of shuffled) { const q = gxMake(p, m); const sc = (gxLegal(q).length === 0 && gxInCheck(q) ? GX_MATE : -gxEval(q)) + Math.random() * 160; if (sc > bs) { bs = sc; best = m; } }
    return best;
  }
  const maxD = lvl === 2 ? 2 : lvl === 3 ? 3 : 6;
  let best = gxOrder(shuffled)[0], prev = null;
  for (let d = 1; d <= maxD; d++) {
    try {
      let bm = null, alpha = -Infinity;
      const ms = prev ? [prev].concat(gxOrder(shuffled.filter(m => m !== prev))) : gxOrder(shuffled.slice());
      for (const m of ms) {
        let sc = -nega(gxMake(p, m), d - 1, -Infinity, lvl === 2 ? Infinity : -alpha, 1);       // livello 2: finestra piena, così il "rumore" non falsa i confronti
        if (lvl === 2 && Math.abs(sc) < 20000) sc += Math.random() * 12;
        if (sc > alpha || !bm) { alpha = sc; bm = m; }
      }
      best = bm; prev = bm;
      if (alpha > GX_MATE - 100) break;       // matto trovato
    } catch (e) { if (e !== TIMEOUT) throw e; break; }
  }
  return best;
}
