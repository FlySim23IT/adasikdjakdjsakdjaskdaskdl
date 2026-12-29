/* ==========================================================================
   Moduli · motore: disegno della pagina compilata, PDF, import PDF/foto, firma
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   Un modulo = { pages:[{img, w, h}], fields:[{id,type,pg,x,y,w,h,name,fs,...}], vals:{idCampo: valore} }
   Le coordinate dei campi sono frazioni della pagina (0-1): funzionano con qualsiasi zoom e risoluzione.
   ========================================================================== */
'use strict';

const FM_A4 = { w: 1240, h: 1754 };
const FM_TYPES = { text: 'Testo', multi: 'Testo lungo', check: 'Spunta', date: 'Data', sign: 'Firma', label: 'Etichetta', rect: 'Riquadro' };
const FM_DEF = { text: { w: .30, h: .024 }, multi: { w: .40, h: .08 }, check: { w: .022, h: .016 }, date: { w: .18, h: .024 }, sign: { w: .28, h: .07 }, label: { w: .40, h: .022 }, rect: { w: .30, h: .05 } };
const fmId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmToday = () => { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const fmFmtDate = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (v || ''); };
const fmClone = o => JSON.parse(JSON.stringify(o));
/* scorre solo il contenitore indicato (scrollIntoView muoverebbe anche la cornice dell'iPad) */
function fmScrollTo(box, e) {
  const k = (typeof scaleK === 'number' && scaleK) || 1, r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
  box.scrollTo({ top: box.scrollTop + (r.top - b.top) / k - box.clientHeight / 2 + r.height / 2 / k, behavior: 'smooth' });
}

/* nuovo campo con valori predefiniti */
function fmNewField(type, pg, cx, cy) {
  const d = FM_DEF[type], f = { id: fmId('f'), type, pg, x: 0, y: 0, w: d.w, h: d.h, name: type === 'label' ? 'Testo' : '', fs: .0145 };
  f.x = clamp(cx - d.w / 2, 0, 1 - d.w); f.y = clamp(cy - d.h / 2, 0, 1 - d.h);
  if (type === 'rect') Object.assign(f, { fill: '#e8eef9', stroke: '' });
  if (type === 'check') Object.assign(f, { box: false, mark: 'v' });
  if (type === 'text' || type === 'date') f.ul = false;
  return f;
}
/* valori iniziali di un modulo nuovo (date di oggi, spunte predefinite…) */
function fmInitVals(fields) {
  const v = {};
  fields.forEach(f => {
    if (f.type === 'date' && f.today) v[f.id] = fmToday();
    else if (f.type === 'check' && f.def) v[f.id] = true;
    else if ((f.type === 'text' || f.type === 'multi' || f.type === 'date') && f.def) v[f.id] = f.def;
  });
  return v;
}

/* ------------------------------ immagini / pagine ------------------------------ */
const _fmImgs = new Map();
function fmImg(src) {
  if (!_fmImgs.has(src)) _fmImgs.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('immagine non valida')); i.src = src; }));
  return _fmImgs.get(src);
}
function fmWrap(c, text, maxW) {
  const out = [];
  String(text).split('\n').forEach(par => {
    let line = '';
    par.split(/\s+/).forEach(w => { const t = line ? line + ' ' + w : w; if (line && c.measureText(t).width > maxW) { out.push(line); line = w; } else line = t; });
    out.push(line);
  });
  return out;
}
/* disegna la pagina pi (sfondo + campi compilati) su un canvas largo W pixel */
async function fmRender(doc, pi, W = 1240) {
  const pg = doc.pages[pi], H = Math.round(W * pg.h / pg.w);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  if (pg.img) c.drawImage(await fmImg(pg.img), 0, 0, W, H);
  const FONT = '"Helvetica Neue",Helvetica,Arial,sans-serif', vals = doc.vals || {};
  for (const f of doc.fields.filter(f => f.pg === pi)) {
    const bx = f.x * W, by = f.y * H, bw = f.w * W, bh = f.h * H, fs = Math.max(7, (f.fs || .0145) * H), v = vals[f.id];
    c.save(); c.fillStyle = f.type === 'label' && f.col ? f.col : '#111'; c.strokeStyle = '#111';
    c.font = `${f.b ? '700 ' : ''}${fs}px ${FONT}`;
    if (f.type === 'rect') {
      let fl = f.fill || 'transparent'; if (f.fill2) { fl = c.createLinearGradient(bx, 0, bx + bw, 0); fl.addColorStop(0, f.fill); fl.addColorStop(1, f.fill2); }
      c.beginPath(); if (f.r && c.roundRect) c.roundRect(bx, by, bw, bh, Math.min(bw, bh) * .25); else c.rect(bx, by, bw, bh);
      c.fillStyle = fl; c.fill(); if (f.stroke) { c.strokeStyle = f.stroke; c.lineWidth = Math.max(1, H / 1400); c.stroke(); }
    } else if (f.type === 'label') {
      c.textBaseline = 'top'; c.textAlign = f.al === 'c' ? 'center' : f.al === 'r' ? 'right' : 'left';
      const tx = f.al === 'c' ? bx + bw / 2 : f.al === 'r' ? bx + bw : bx;
      fmWrap(c, f.name || '', bw).forEach((l, i) => c.fillText(l, tx, by + i * fs * 1.25));
    } else if (f.type === 'text' || f.type === 'date') {
      if (f.ul) { c.globalAlpha = .6; c.fillRect(bx, by + bh - Math.max(1, H / 1750), bw, Math.max(1, H / 1750)); c.globalAlpha = 1; }
      const t = f.type === 'date' ? fmFmtDate(v) : (v || '');
      if (t) {
        let size = fs; c.font = `${f.b ? '700 ' : ''}${size}px ${FONT}`;
        while (c.measureText(t).width > bw - 6 && size > fs * .55) { size -= 1; c.font = `${f.b ? '700 ' : ''}${size}px ${FONT}`; }
        c.textBaseline = 'alphabetic'; c.fillText(t, bx + 3, by + bh * .5 + size * .34, bw - 6);
      }
    } else if (f.type === 'multi') {
      if (v) { c.textBaseline = 'top'; fmWrap(c, v, bw - 6).forEach((l, i) => { if ((i + 1) * fs * 1.25 <= bh + fs) c.fillText(l, bx + 3, by + 3 + i * fs * 1.25); }); }
    } else if (f.type === 'check') {
      const s = Math.min(bw, bh);
      if (f.box) { c.lineWidth = Math.max(1.5, H / 900); c.strokeRect(bx, by, s, s); }
      if (v) {
        c.strokeStyle = '#0b2a8a'; c.lineWidth = s * .14; c.lineCap = c.lineJoin = 'round'; c.beginPath();
        if (f.mark === 'x') { c.moveTo(bx + s * .2, by + s * .2); c.lineTo(bx + s * .8, by + s * .8); c.moveTo(bx + s * .8, by + s * .2); c.lineTo(bx + s * .2, by + s * .8); }
        else { c.moveTo(bx + s * .18, by + s * .55); c.lineTo(bx + s * .42, by + s * .8); c.lineTo(bx + s * .85, by + s * .2); }
        c.stroke();
      }
    } else if (f.type === 'sign' && v) {
      const im = await fmImg(v), k = Math.min(bw / im.width, bh / im.height);
      c.drawImage(im, bx + (bw - im.width * k) / 2, by + (bh - im.height * k) / 2, im.width * k, im.height * k);
    }
    c.restore();
  }
  return cv;
}
const fmThumb = async doc => (await fmRender(doc, 0, 240)).toDataURL('image/jpeg', .72);

/* ------------------------------------ PDF -------------------------------------- */
/* PDF minimale scritto a mano: una pagina per ogni foglio, immagine JPEG a tutta pagina.
   Funziona offline e si apre ovunque (il testo non è selezionabile, perché la pagina è un'immagine). */
async function fmBuildPdf(doc) {
  const pages = [];
  for (let i = 0; i < doc.pages.length; i++) {
    const cv = await fmRender(doc, i, 1654);
    const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .92));
    pages.push({ buf: new Uint8Array(await b.arrayBuffer()), w: cv.width, h: cv.height });
  }
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = d => { const u = typeof d === 'string' ? enc.encode(d) : d; parts.push(u); len += u.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n${body}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${pages.length} >>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3, W = 595.28, H = +(W * p.h / p.w).toFixed(2), cs = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
    offs[n + 2] = len;
    push(`${n + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.buf.length} >>\nstream\n`);
    push(p.buf); push('\nendstream\nendobj\n');
  });
  const N = 3 + pages.length * 3, xr0 = len;
  push(`xref\n0 ${N}\n0000000000 65535 f \n` + offs.slice(1, N).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join(''));
  push(`trailer\n<< /Size ${N} /Root 1 0 R >>\nstartxref\n${xr0}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
const fmSafeName = n => (String(n || 'modulo').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'modulo').slice(0, 80);
function fmDownload(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function fmPngs(doc, name) {
  for (let i = 0; i < doc.pages.length; i++) {
    const cv = await fmRender(doc, i, 1654), b = await new Promise(r => cv.toBlob(r, 'image/png'));
    fmDownload(b, fmSafeName(name) + (doc.pages.length > 1 ? `-p${i + 1}` : '') + '.png');
    if (i < doc.pages.length - 1) await new Promise(r => setTimeout(r, 450));
  }
}
async function fmPrint(doc) {
  const imgs = [];
  for (let i = 0; i < doc.pages.length; i++) imgs.push((await fmRender(doc, i, 1240)).toDataURL('image/jpeg', .92));
  const w = window.open('', '_blank');
  if (!w) throw new Error('il browser ha bloccato la finestra di stampa');
  w.document.write(`<!doctype html><title>${vfEsc(doc.name || 'Modulo')}</title><style>@page{size:A4;margin:0}html,body{margin:0}img{display:block;width:100%;page-break-after:always}</style>${imgs.map(s => `<img src="${s}">`).join('')}`);
  w.document.close();
  setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* l'utente può stampare a mano */ } }, 500);
}

/* ----------------------------- import PDF / foto ------------------------------- */
let _fmPdfLib = null;
function fmPdfLib() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (_fmPdfLib) return _fmPdfLib;
  const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
  return (_fmPdfLib = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = base + 'pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
    s.onerror = () => { _fmPdfLib = null; no(new Error('Per leggere i PDF serve la connessione internet (solo la prima volta). Le foto funzionano anche offline.')); };
    document.head.append(s);
  }));
}
async function fmFromPdf(buf, onProgress) {
  const lib = await fmPdfLib(), pdf = await lib.getDocument({ data: buf }).promise, pages = [], max = Math.min(pdf.numPages, 25);
  for (let n = 1; n <= max; n++) {
    const pg = await pdf.getPage(n), v0 = pg.getViewport({ scale: 1 }), k = 1400 / v0.width, vp = pg.getViewport({ scale: k });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    await pg.render({ canvasContext: c, viewport: vp }).promise;
    pages.push({ img: cv.toDataURL('image/jpeg', .88), w: cv.width, h: cv.height });
    if (onProgress) onProgress(n, max);
  }
  return { pages, total: pdf.numPages };
}
async function fmFromImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await fmImg(url), k = Math.min(1, 2000 / Math.max(im.width, im.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(im, 0, 0, cv.width, cv.height);
    return { img: cv.toDataURL('image/jpeg', .9), w: cv.width, h: cv.height };
  } finally { _fmImgs.delete(url); URL.revokeObjectURL(url); }
}
/* file (PDF o immagini) -> pagine del modulo */
async function fmPagesFromFiles(files, onProgress) {
  const out = [];
  for (const f of files) {
    if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name)) { const r = await fmFromPdf(await f.arrayBuffer(), onProgress); out.push(...r.pages); }
    else if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(f.name)) out.push(await fmFromImage(f));
    else throw new Error(`«${f.name}»: formato non supportato (usa PDF, JPG o PNG).`);
  }
  if (!out.length) throw new Error('Nessuna pagina letta.');
  return out;
}

/* --------------------------------- FIRMA INTERATTIVA --------------------------------- */
/* Apre la finestra per firmare col dito o con la Apple Pencil. Restituisce un PNG trasparente ritagliato, oppure null. */
function fmSignPad(host, title = 'Firma') {
  return new Promise(ok => {
    const saved = LS.get('ipad.forms.sig', null), COL = ['#111111', '#0b2a8a', '#0a5cff'];
    const ov = el('div', 'fm-modal');
    ov.innerHTML = `<div class="fm-sheet"><div class="fm-sh"><b>${vfEsc(title)}</b><span class="sub">Firma nel riquadro con il dito o con la Apple Pencil</span></div>
      <div class="fm-sigwrap"><canvas class="fm-sigcv" width="1200" height="400"></canvas><i class="fm-sighint">Firma qui</i><u></u></div>
      <div class="fm-sigtools">${COL.map((c, i) => `<button class="sw${i ? '' : ' on'}" data-c="${c}" style="background:${c}" aria-label="Colore"></button>`).join('')}<label class="fm-rng">Spessore<input type="range" class="range" min="2" max="12" value="5" id="sgW" style="width:140px;margin:0 0 0 8px"></label><span style="flex:1"></span><button class="btn ghost" id="sgU">Annulla tratto</button><button class="btn ghost" id="sgC">Cancella</button></div>
      <div class="fm-sigact"><label class="chk" style="margin:0"><input type="checkbox" id="sgSave"> Ricorda come mia firma</label><span style="flex:1"></span>${saved ? '<button class="btn ghost" id="sgUse">Usa la mia firma salvata</button>' : ''}<button class="btn ghost" id="sgNo">Annulla</button><button class="btn" id="sgOk">Applica</button></div></div>`;
    host.append(ov);
    const cv = $('canvas', ov), c = cv.getContext('2d'), strokes = []; let cur = null, color = COL[0];
    const paint = () => {
      c.clearRect(0, 0, cv.width, cv.height); c.lineCap = c.lineJoin = 'round';
      strokes.forEach(s => {
        c.strokeStyle = c.fillStyle = s.c; c.lineWidth = s.w;
        if (s.p.length === 1) { c.beginPath(); c.arc(s.p[0][0], s.p[0][1], s.w / 2, 0, 7); c.fill(); return; }
        c.beginPath(); c.moveTo(s.p[0][0], s.p[0][1]);
        for (let i = 1; i < s.p.length - 1; i++) c.quadraticCurveTo(s.p[i][0], s.p[i][1], (s.p[i][0] + s.p[i + 1][0]) / 2, (s.p[i][1] + s.p[i + 1][1]) / 2);
        const l = s.p[s.p.length - 1]; c.lineTo(l[0], l[1]); c.stroke();
      });
      $('.fm-sighint', ov).style.display = strokes.length ? 'none' : '';
    };
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); cur = { c: color, w: +$('#sgW', ov).value * 1.6, p: [pos(e)] }; strokes.push(cur); paint(); });
    cv.addEventListener('pointermove', e => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(ev => cur.p.push(pos(ev))); paint(); });
    const end = () => { cur = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    $$('.sw', ov).forEach(b => b.onclick = () => { color = b.dataset.c; $$('.sw', ov).forEach(x => x.classList.toggle('on', x === b)); });
    $('#sgU', ov).onclick = () => { strokes.pop(); paint(); };
    $('#sgC', ov).onclick = () => { strokes.length = 0; paint(); };
    const done = v => { ov.remove(); ok(v); };
    $('#sgNo', ov).onclick = () => done(null);
    const use = $('#sgUse', ov); if (use) use.onclick = () => done(saved);
    $('#sgOk', ov).onclick = () => {
      if (!strokes.length) { $('.fm-sighint', ov).textContent = 'Disegna prima la firma'; $('.fm-sighint', ov).style.color = '#ff453a'; return; }
      const d = c.getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const pd = 12; x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(cv.width - 1, x1 + pd); y1 = Math.min(cv.height - 1, y1 + pd);
      const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(cv, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
      const png = o.toDataURL('image/png'); if ($('#sgSave', ov).checked) LS.set('ipad.forms.sig', png);
      done(png);
    };
  });
}
