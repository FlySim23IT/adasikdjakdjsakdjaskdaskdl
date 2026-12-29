/* ==========================================================================
   Checklist: tue liste personalizzabili
   - carichi file (JSON, CSV, TXT/MD, PDF) oppure crei le liste a mano
   - tipi di voce: spunta (con risposta), scelta (opzioni tue), campo di testo, sezione, nota
   - spunte salvate nel database; esporta in JSON / TXT / stampa
   Le checklist per aeromobile del vecchio elenco vengono migrate automaticamente.
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const CK = {
  id: () => Math.random().toString(36).slice(2, 8),
  KINDS: { check: 'Spunta', choice: 'Scelta', text: 'Campo di testo', head: 'Sezione', note: 'Nota' },
  isTask: it => it.k === 'check' || it.k === 'choice' || it.k === 'text',
  done: (it, v) => it.k === 'check' ? !!v : it.k === 'choice' ? !!v : it.k === 'text' ? !!(v && String(v).trim()) : false
};

/* ---- testo ⇄ voci:  # Sezione · - Voce -> risposta · ? Scelta [OK|N/A] · _ Campo · > Nota (>! avviso, >!! pericolo) ---- */
function ckParse(text, caps) {
  const items = [];
  String(text).split(/\r?\n/).forEach(raw => {
    let l = raw.replace(/ /g, ' ').trim(), m;
    if (!l || /^[-=_*~]{3,}$/.test(l)) return;
    if ((m = /^#{1,6}\s*(.+)$/.exec(l))) items.push({ k: 'head', t: m[1].replace(/[:#\s]+$/, '') });
    else if ((m = /^>\s*(!{0,2})\s*(.+)$/.exec(l))) items.push({ k: 'note', t: m[2], c: m[1].length === 2 ? 'danger' : m[1].length === 1 ? 'warn' : 'info' });
    else if ((m = /^\?\s*(.+?)\s*\[(.+)\]\s*$/.exec(l))) items.push({ k: 'choice', t: m[1], o: m[2].split(/[|/]/).map(s => s.trim()).filter(Boolean) });
    else if ((m = /^_\s*(.*)$/.exec(l))) items.push({ k: 'text', t: m[1] || 'Campo' });
    else {
      l = l.replace(/^(?:[-*•▪◦☐□]|\d{1,3}[.)])\s*/, '').replace(/^\[\s?[xX ]?\s?\]\s*/, '').trim();
      if (!l) return;
      const r = /^(.*?)\s*(?:->|=>|→|\.{3,}|\t+)\s*(.+)$/.exec(l);
      if (!r && /:$/.test(l)) items.push({ k: 'head', t: l.slice(0, -1) });
      else if (!r && caps && l.length < 44 && /[A-ZÀ-Ý]{3}/.test(l) && l === l.toUpperCase()) items.push({ k: 'head', t: l });
      else items.push(r ? { k: 'check', t: r[1], r: r[2] } : { k: 'check', t: l });
    }
  });
  return items.map(i => ({ id: CK.id(), ...i }));
}
function ckSerialize(items) {
  return items.map(i => i.k === 'head' ? `# ${i.t}` : i.k === 'note' ? `>${i.c === 'danger' ? '!!' : i.c === 'warn' ? '!' : ''} ${i.t}` : i.k === 'choice' ? `? ${i.t} [${(i.o || []).join('|')}]` : i.k === 'text' ? `_ ${i.t}` : `- ${i.t}${i.r ? ' -> ' + i.r : ''}`).join('\n');
}
function ckCsv(text) {
  const first = text.split(/\r?\n/, 1)[0], d = [';', '\t', ','].map(c => [c, first.split(c).length]).sort((a, b) => b[1] - a[1])[0][0], rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === d) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); f = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
    else f += c;
  }
  row.push(f); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
function ckFromCsv(text) {
  const rows = ckCsv(text.replace(/^﻿/, '')); if (!rows.length) return [];
  const H = rows[0].map(x => x.trim().toLowerCase()), has = /^(voce|voci|item|items|sezione|section|fase|checklist|descrizione|tipo|risposta|response)$/;
  const hdr = H.some(h => has.test(h)), col = (...n) => { const i = H.findIndex(h => n.includes(h)); return hdr ? i : -1; };
  let cS = col('sezione', 'section', 'fase'), cT = col('voce', 'voci', 'item', 'items', 'checklist', 'descrizione'), cR = col('risposta', 'response', 'valore'), cK = col('tipo', 'type');
  if (!hdr) { cS = -1; cT = 0; cR = 1; cK = -1; } else if (cT < 0) cT = H.findIndex((h, i) => i !== cS && i !== cR && i !== cK);
  const items = []; let sec = null;
  rows.slice(hdr ? 1 : 0).forEach(r => {
    const t = (r[cT] || '').trim(), s = cS >= 0 ? (r[cS] || '').trim() : '', rr = cR >= 0 ? (r[cR] || '').trim() : '', ty = cK >= 0 ? (r[cK] || '').trim().toLowerCase() : '';
    if (s && s !== sec) { items.push({ k: 'head', t: s }); sec = s; }
    if (!t) return;
    if (/^(sezione|head|titolo)/.test(ty)) items.push({ k: 'head', t });
    else if (/^(nota|note|avviso)/.test(ty)) items.push({ k: 'note', t, c: /avviso|warn/.test(ty) ? 'warn' : 'info' });
    else if (/^(scelta|choice)/.test(ty) && rr) items.push({ k: 'choice', t, o: rr.split(/[|/;]/).map(x => x.trim()).filter(Boolean) });
    else if (/^(testo|text|campo)/.test(ty)) items.push({ k: 'text', t });
    else items.push(rr ? { k: 'check', t, r: rr } : { k: 'check', t });
  });
  return items.map(i => ({ id: CK.id(), ...i }));
}
async function ckFromPdf(file) {
  const lib = await fmPdfLib(), pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise, lines = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 40); p++) {
    const tc = await (await pdf.getPage(p)).getTextContent(), rows = new Map();
    tc.items.forEach(it => { if (!it.str.trim()) return; const y = Math.round(it.transform[5] / 3); if (!rows.has(y)) rows.set(y, []); rows.get(y).push(it); });
    [...rows.keys()].sort((a, b) => b - a).forEach(y => lines.push(rows.get(y).sort((a, b) => a.transform[4] - b.transform[4]).map(i => i.str).join(' ').replace(/\s+/g, ' ').trim()));
  }
  return ckParse(lines.filter(Boolean).join('\n'), true);
}
/* qualunque JSON sensato → elenco di liste {name, items} */
function ckFromJson(j) {
  const toItems = arr => (arr || []).flatMap(x => {
    if (typeof x === 'string') return ckParse(x);
    if (x && Array.isArray(x.items)) return [{ id: CK.id(), k: 'head', t: String(x.title || x.name || x.section || 'Sezione') }, ...toItems(x.items)];
    if (x && typeof x === 'object') { const t = String(x.t ?? x.text ?? x.voce ?? x.item ?? x.name ?? ''); if (!t) return []; const k = ['check', 'choice', 'text', 'head', 'note'].includes(x.k) ? x.k : 'check'; return [{ id: CK.id(), k, t, ...(x.r ?? x.response ?? x.risposta ? { r: String(x.r ?? x.response ?? x.risposta) } : {}), ...(Array.isArray(x.o) ? { o: x.o.map(String) } : {}), ...(x.c ? { c: x.c } : {}) }]; }
    return [];
  });
  if (Array.isArray(j)) return [{ name: '', items: toItems(j) }];
  if (j && Array.isArray(j.lists)) return j.lists.map(l => ({ name: String(l.name || ''), cat: l.cat || '', items: toItems(l.items) }));
  if (j && (j.items || j.sections || j.phases)) return [{ name: String(j.name || j.title || ''), cat: j.cat || '', items: toItems(j.items || j.sections || j.phases) }];
  if (j && typeof j === 'object') return Object.entries(j).filter(([, v]) => Array.isArray(v)).map(([name, v]) => ({ name, items: toItems(v) }));
  return [];
}

function ckLoad() {
  let C = LS.get('ipad.chk2', null);
  if (C && Array.isArray(C.lists)) { C.st = C.st || {}; if (!C.lists.some(l => l.id === C.sel)) C.sel = C.lists[0] ? C.lists[0].id : null; return C; }
  const old = LS.get('ipad.chkt', null), src = old && old.types && Object.keys(old.types).length ? old.types : CHK_SEED, st = {}, lists = [];
  Object.entries(src).forEach(([name, phases]) => {
    const id = CK.id(), items = [];
    phases.forEach((p, pi) => {
      if (!p.length) return;
      items.push({ id: CK.id(), k: 'head', t: CHK_PH[pi] || 'Fase ' + (pi + 1) });
      p.forEach((t, i) => { const it = { id: CK.id(), k: 'check', t }; items.push(it); if (old && old.done && old.done[`${name}|${pi}.${i}`]) (st[id] = st[id] || {})[it.id] = true; });
    });
    lists.push({ id, name, cat: 'Aeromobili', items });
  });
  lists.push({ id: CK.id(), name: 'Esempio: tutti i tipi di voce', cat: 'Esempi', items: ckParse('# Sezione di esempio\n- Voce con spunta\n- Voce con risposta -> ON\n? Voce con scelta [OK|N/A|Difetto]\n_ Campo di testo (es. QNH)\n> Nota informativa\n>! Nota di avviso\n>!! Nota di pericolo') });
  return { v: 2, sel: lists[0].id, lists, st };
}

function buildChkType(root) {
  root.classList.add('efb', 'xa');
  const key = 'ipad.chk2', C = ckLoad(), save = () => LS.set(key, C), esc = vfEsc;
  let q = '', edit = false, txtMode = false, dead = false; const collapsed = {};
  const cur = () => C.lists.find(l => l.id === C.sel) || null, stOf = l => (C.st[l.id] = C.st[l.id] || {});
  const stats = l => { const s = stOf(l); let tot = 0, ok = 0; l.items.forEach(i => { if (CK.isTask(i)) { tot++; if (CK.done(i, s[i.id])) ok++; } }); return { tot, ok }; };
  const note = t => toast('Checklist', esc(t), iconSVG('chkt'));

  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Checklist</h1><span class="sub" id="ckSub"></span></div><div class="rctl"><button class="btn ghost" id="ckAll">Esporta tutte</button><button class="btn ghost" id="ckUp">Carica file</button><button class="btn" id="ckNew">+ Nuova</button><input type="file" id="ckF" accept=".json,.csv,.tsv,.txt,.md,.markdown,.pdf,application/json,text/*,application/pdf" multiple hidden></div></header>
    <div class="efb-body"><div class="xsplit"><div class="ck-side"><input class="search" id="ckQ" placeholder="Cerca checklist" style="margin:0 0 10px"><div class="group" id="ckL"></div></div><div class="card ck-view" id="ckV"></div></div></div>`;
  const L = $('#ckL', root), V = $('#ckV', root);

  const drawList = () => {
    const ql = q.trim().toLowerCase(), all = C.lists.filter(l => !ql || l.name.toLowerCase().includes(ql) || (l.cat || '').toLowerCase().includes(ql) || l.items.some(i => i.t.toLowerCase().includes(ql)));
    const cats = [...new Set(all.map(l => l.cat || ''))].sort((a, b) => !a ? 1 : !b ? -1 : a.localeCompare(b));
    L.innerHTML = cats.map(c => `${cats.length > 1 || c ? `<div class="shead" style="padding:10px 18px 2px">${esc(c || 'Senza categoria')}</div>` : ''}${all.filter(l => (l.cat || '') === c).map(l => { const s = stats(l), p = s.tot ? Math.round(s.ok / s.tot * 100) : 0; return `<div class="row tap${l.id === C.sel ? ' sel' : ''}" data-id="${l.id}"><div class="rt" style="flex:1;min-width:0"><b class="ck-ln">${esc(l.name)}</b><span>${s.tot} voci${s.ok ? ` · ${p}%` : ''}</span></div>${s.tot && s.ok === s.tot ? '<span class="ck-okb">✓</span>' : ''}</div>`; }).join('')}`).join('') || '<div class="nempty" style="padding:24px">Nessuna checklist.<br>Tocca «+ Nuova» o «Carica file».</div>';
    $('#ckSub', root).textContent = `${C.lists.length} checklist · i file caricati diventano liste modificabili`;
  };

  /* ---------------------------- vista: esecuzione ---------------------------- */
  const itemRun = (it, s) => {
    const v = s[it.id], id = `data-id="${it.id}"`;
    if (it.k === 'note') return `<div class="ck-note ${it.c || 'info'}">${esc(it.t)}</div>`;
    if (it.k === 'check') return `<div class="ck-r ck${v ? ' on' : ''}" ${id} data-a="tg" role="checkbox" aria-checked="${!!v}" tabindex="0"><i class="ck-box"><svg viewBox="0 0 24 24"><path d="M5 12.5l5 5L19.5 7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span class="ck-t">${esc(it.t)}</span>${it.r ? `<b class="ck-resp">${esc(it.r)}</b>` : ''}</div>`;
    if (it.k === 'choice') return `<div class="ck-r" ${id}><span class="ck-t">${esc(it.t)}</span><span class="ck-opts">${(it.o || []).map((o, i) => `<button class="ck-o${v === o ? ' on' : ''}" data-a="ch" data-oi="${i}">${esc(o)}</button>`).join('')}</span></div>`;
    return `<div class="ck-r" ${id}><span class="ck-t">${esc(it.t)}</span><input class="ck-in" data-a="tx" value="${esc(v || '')}" placeholder="${esc(it.r || '…')}" autocomplete="off"></div>`;
  };
  const drawRun = l => {
    const s = stOf(l), { tot, ok } = stats(l), pct = tot ? Math.round(ok / tot * 100) : 0; let hid = null, out = '';
    const secStats = {}; let h = null;
    l.items.forEach(i => { if (i.k === 'head') { h = i.id; secStats[h] = { tot: 0, ok: 0 }; } else if (h && CK.isTask(i)) { secStats[h].tot++; if (CK.done(i, s[i.id])) secStats[h].ok++; } });
    l.items.forEach(i => {
      if (i.k === 'head') { hid = i.id; const ss = secStats[i.id]; out += `<div class="ck-h${ss.tot && ss.ok === ss.tot ? ' ok' : ''}" data-id="${i.id}" data-a="col"><span>${collapsed[i.id] ? '▸' : '▾'} ${esc(i.t)}</span><em>${ss.tot ? `${ss.ok}/${ss.tot}` : ''}</em></div>`; return; }
      if (hid && collapsed[hid]) return;
      out += itemRun(i, s);
    });
    V.innerHTML = `<div class="ck-top"><div style="flex:1;min-width:0"><h2 class="ck-name">${esc(l.name)}</h2><span class="sub">${esc(l.cat || '')}${l.cat ? ' · ' : ''}${ok}/${tot} completate</span></div>
      <div class="rctl"><button class="btn ghost" data-m="reset">Azzera</button><button class="btn ghost" data-m="all">Segna tutte</button><button class="btn" data-m="edit">Modifica</button><button class="btn ghost" data-m="more" aria-label="Altro">⋯</button></div></div>
      <div class="bar2"><i style="width:${pct}%"></i></div>${tot && ok === tot ? '<div class="ck-done">✓ Checklist completata</div>' : ''}<div class="ck-items">${out || '<p class="sub" style="padding:20px 0">Checklist vuota: tocca «Modifica» per aggiungere le voci.</p>'}</div>`;
  };

  /* ---------------------------- vista: modifica ---------------------------- */
  const itemEdit = (it, i, n) => {
    const third = it.k === 'check' ? `<input data-f="r" value="${esc(it.r || '')}" placeholder="Risposta (es. ON, SET)">` : it.k === 'choice' ? `<input data-f="o" value="${esc((it.o || []).join(', '))}" placeholder="Opzioni separate da virgola">` : it.k === 'text' ? `<input data-f="r" value="${esc(it.r || '')}" placeholder="Suggerimento (facoltativo)">` : it.k === 'note' ? `<select data-f="c"><option value="info"${it.c !== 'warn' && it.c !== 'danger' ? ' selected' : ''}>Informazione</option><option value="warn"${it.c === 'warn' ? ' selected' : ''}>Avviso</option><option value="danger"${it.c === 'danger' ? ' selected' : ''}>Pericolo</option></select>` : '<span></span>';
    return `<div class="ck-e k-${it.k}" data-id="${it.id}"><select data-f="k" aria-label="Tipo">${Object.entries(CK.KINDS).map(([k, nme]) => `<option value="${k}"${it.k === k ? ' selected' : ''}>${nme}</option>`).join('')}</select><input data-f="t" value="${esc(it.t)}" placeholder="${it.k === 'head' ? 'Titolo sezione' : 'Testo della voce'}">${third}<span class="ck-mv"><button data-a="up"${i ? '' : ' disabled'} aria-label="Su">↑</button><button data-a="dn"${i < n - 1 ? '' : ' disabled'} aria-label="Giù">↓</button><button data-a="rm" aria-label="Elimina" class="rm">✕</button></span></div>`;
  };
  const drawEdit = l => {
    V.innerHTML = `<div class="ck-top"><div style="flex:1;min-width:0;display:flex;gap:10px"><input class="search" data-l="name" value="${esc(l.name)}" placeholder="Nome checklist" style="margin:0;flex:2"><input class="search" data-l="cat" value="${esc(l.cat || '')}" placeholder="Categoria (es. Aeromobili)" style="margin:0;flex:1" list="ckCats"><datalist id="ckCats">${[...new Set(C.lists.map(x => x.cat).filter(Boolean))].map(c => `<option value="${esc(c)}">`).join('')}</datalist></div><div class="rctl"><button class="btn ghost" data-m="txt">${txtMode ? 'Righe' : 'Come testo'}</button><button class="btn" data-m="done">Fatto</button></div></div>
      ${txtMode ? `<p class="sub">Una riga per voce. <code># Sezione</code> · <code>- Voce -> risposta</code> · <code>? Voce [OK|N/A]</code> · <code>_ Campo di testo</code> · <code>&gt; Nota</code> (<code>&gt;!</code> avviso, <code>&gt;!!</code> pericolo)</p><textarea id="ckTx" class="ck-ta" spellcheck="false">${esc(ckSerialize(l.items))}</textarea><div class="vf-actions"><button class="btn" data-m="apply">Applica il testo</button></div>`
      : `<div class="ck-items">${l.items.map((it, i) => itemEdit(it, i, l.items.length)).join('') || '<p class="sub" style="padding:14px 0">Nessuna voce: aggiungine una qui sotto.</p>'}</div>
      <div class="vf-actions ck-add"><span class="sub">Aggiungi:</span>${Object.entries(CK.KINDS).map(([k, n]) => `<button class="btn ghost" data-add="${k}">+ ${n}</button>`).join('')}</div>`}
      <div class="vf-actions" style="margin-top:18px"><button class="btn ghost" data-m="dup">Duplica checklist</button><button class="btn danger" data-m="del">Elimina checklist</button></div>`;
  };
  const draw = () => { const l = cur(); if (!l) { V.innerHTML = '<div class="nempty" style="padding:60px 20px">Nessuna checklist selezionata.<br>Creane una con «+ Nuova» o caricala da file (JSON, CSV, TXT, PDF).</div>'; } else if (edit) drawEdit(l); else drawRun(l); drawList(); };
  const newList = (name, items, cat = '') => { const l = { id: CK.id(), name, cat, items }; C.lists.push(l); C.sel = l.id; save(); return l; };

  /* ---------------------------- import / export ---------------------------- */
  const importFiles = async files => {
    let n = 0, first = null;
    for (const f of files) {
      try {
        const base = f.name.replace(/\.[^.]+$/, ''), ext = (f.name.split('.').pop() || '').toLowerCase();
        let groups;
        if (ext === 'json') groups = ckFromJson(JSON.parse((await f.text()).replace(/^﻿/, '')));
        else if (ext === 'pdf') groups = [{ name: base, items: await ckFromPdf(f) }];
        else if (ext === 'csv' || ext === 'tsv') groups = [{ name: base, items: ckFromCsv(await f.text()) }];
        else groups = [{ name: base, items: ckParse(await f.text()) }];
        groups.filter(g => g.items.length).forEach(g => { const l = newList(g.name || base, g.items.map(i => ({ ...i, id: i.id || CK.id() })), g.cat || 'Importate'); n += g.items.filter(CK.isTask).length; first = first || l; });
        if (!groups.some(g => g.items.length)) note(`«${f.name}»: nessuna voce trovata.`);
      } catch (e) { note(`«${f.name}»: ${e.message || 'file non leggibile'}`); }
    }
    if (first) { C.sel = first.id; edit = false; save(); draw(); note(`Importate ${n} voci. Tocca «Modifica» per sistemarle.`); }
  };
  const printList = l => {
    const s = stOf(l), w = window.open('', '_blank'); if (!w) { note('Il browser ha bloccato la finestra di stampa.'); return; }
    const body = l.items.map(i => i.k === 'head' ? `<h2>${esc(i.t)}</h2>` : i.k === 'note' ? `<p class="n ${i.c || ''}">${esc(i.t)}</p>` : i.k === 'check' ? `<div class="r"><b>${s[i.id] ? '☑' : '☐'}</b><span>${esc(i.t)}</span><em>${esc(i.r || '')}</em></div>` : i.k === 'choice' ? `<div class="r"><b>${s[i.id] ? '☑' : '☐'}</b><span>${esc(i.t)}</span><em>${(i.o || []).map(o => (s[i.id] === o ? '☑ ' : '☐ ') + esc(o)).join(' &nbsp; ')}</em></div>` : `<div class="r"><b>▭</b><span>${esc(i.t)}</span><em class="ln">${esc(s[i.id] || '')}</em></div>`).join('');
    w.document.write(`<!doctype html><title>${esc(l.name)}</title><style>body{font:15px/1.4 Arial,sans-serif;margin:26px 34px;color:#111}h1{font-size:24px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px;padding:4px 8px;background:#e8eef9;border-radius:4px}.r{display:flex;gap:10px;padding:5px 0;border-bottom:1px solid #ddd}.r b{font-size:18px;width:22px}.r span{flex:1}.r em{font-style:normal;font-weight:700;min-width:120px;text-align:right}.ln{border-bottom:1px solid #999;min-width:160px}.n{background:#eef4ff;padding:6px 10px;border-radius:6px}.n.warn{background:#fff3d6}.n.danger{background:#ffe0de}@page{margin:14mm}</style><h1>${esc(l.name)}</h1><div style="color:#666;margin-bottom:8px">${esc(l.cat || '')} · ${new Date().toLocaleDateString('it-IT')}</div>${body}`);
    w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch (e) { /* stampa manuale */ } }, 400);
  };
  const more = l => {
    const ov = el('div', 'fm-modal');
    ov.innerHTML = `<div class="fm-sheet" style="max-width:420px"><div class="fm-sh"><b>${esc(l.name)}</b></div><div class="group"><div class="row tap" data-x="print"><div class="rt"><b>Stampa / salva PDF</b></div></div><div class="row tap" data-x="txt"><div class="rt"><b>Scarica come testo (.txt)</b></div></div><div class="row tap" data-x="json"><div class="rt"><b>Scarica come file JSON</b><span>si può ricaricare con «Carica file»</span></div></div><div class="row tap" data-x="dup"><div class="rt"><b>Duplica</b></div></div></div><div class="fm-sigact"><span style="flex:1"></span><button class="btn ghost" id="mxNo">Chiudi</button></div></div>`;
    root.append(ov); $('#mxNo', ov).onclick = () => ov.remove();
    ov.addEventListener('click', e => {
      const r = e.target.closest('[data-x]'); if (!r) return; ov.remove();
      const x = r.dataset.x, nm = fmSafeName(l.name);
      if (x === 'print') printList(l);
      else if (x === 'txt') xdl(nm + '.txt', `${l.name}\n\n${ckSerialize(l.items)}\n`, 'text/plain;charset=utf-8');
      else if (x === 'json') xdl(nm + '.json', JSON.stringify({ app: 'ipad-chk', v: 2, lists: [{ name: l.name, cat: l.cat || '', items: l.items.map(({ id, ...i }) => i) }] }, null, 2));
      else if (x === 'dup') { newList(l.name + ' (copia)', l.items.map(i => ({ ...fmClone(i), id: CK.id() })), l.cat || ''); draw(); }
    });
  };

  /* ------------------------------- eventi ------------------------------- */
  L.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) { C.sel = r.dataset.id; edit = false; txtMode = false; save(); draw(); } });
  $('#ckQ', root).oninput = e => { q = e.target.value; drawList(); };
  $('#ckNew', root).onclick = () => { newList('Nuova checklist', [{ id: CK.id(), k: 'check', t: '' }]); edit = true; txtMode = false; draw(); const i = $('[data-l="name"]', V); if (i) { i.focus({ preventScroll: true }); i.select(); } };
  $('#ckUp', root).onclick = () => $('#ckF', root).click();
  $('#ckF', root).addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) importFiles(fs); });
  $('#ckAll', root).onclick = () => xdl(`checklist-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: 'ipad-chk', v: 2, lists: C.lists.map(l => ({ name: l.name, cat: l.cat || '', items: l.items.map(({ id, ...i }) => i) })) }, null, 2));

  V.addEventListener('click', e => {
    const l = cur(); if (!l) return;
    const m = e.target.closest('[data-m]'), a = e.target.closest('[data-a]'), add = e.target.closest('[data-add]'), s = stOf(l);
    if (m) {
      const k = m.dataset.m;
      if (k === 'reset') { C.st[l.id] = {}; }
      else if (k === 'all') { l.items.forEach(i => { if (i.k === 'check') s[i.id] = true; }); }
      else if (k === 'edit') { edit = true; txtMode = false; }
      else if (k === 'done') { edit = false; txtMode = false; l.items = l.items.filter(i => i.t.trim() || i.k === 'note'); }
      else if (k === 'more') { more(l); return; }
      else if (k === 'txt') { txtMode = !txtMode; }
      else if (k === 'apply') { const old = new Map(l.items.map(i => [i.t + '|' + i.k, i.id])), n = ckParse($('#ckTx', V).value); n.forEach(i => { const o = old.get(i.t + '|' + i.k); if (o) i.id = o; }); l.items = n; txtMode = false; }
      else if (k === 'dup') { newList(l.name + ' (copia)', l.items.map(i => ({ ...fmClone(i), id: CK.id() })), l.cat || ''); }
      else if (k === 'del') { if (!confirm(`Eliminare la checklist «${l.name}»?`)) return; C.lists = C.lists.filter(x => x.id !== l.id); delete C.st[l.id]; C.sel = C.lists[0] ? C.lists[0].id : null; edit = false; }
      save(); draw(); return;
    }
    if (add) { const k = add.dataset.add, it = { id: CK.id(), k, t: '' }; if (k === 'choice') it.o = ['OK', 'N/A']; if (k === 'note') it.c = 'info'; l.items.push(it); save(); draw(); const t = $(`.ck-e[data-id="${it.id}"] [data-f="t"]`, V); if (t) { t.focus({ preventScroll: true }); V.scrollTop = V.scrollHeight; } return; }
    if (!a) return;
    const row = e.target.closest('[data-id]'), id = row ? row.dataset.id : null, i = l.items.findIndex(x => x.id === id), it = l.items[i];
    switch (a.dataset.a) {
      case 'tg': if (s[id]) delete s[id]; else s[id] = true; break;
      case 'ch': { const o = it.o[+a.dataset.oi]; if (s[id] === o) delete s[id]; else s[id] = o; break; }
      case 'col': collapsed[id] = !collapsed[id]; break;
      case 'up': if (i > 0) [l.items[i - 1], l.items[i]] = [l.items[i], l.items[i - 1]]; break;
      case 'dn': if (i < l.items.length - 1) [l.items[i + 1], l.items[i]] = [l.items[i], l.items[i + 1]]; break;
      case 'rm': l.items.splice(i, 1); break;
      default: return;
    }
    save(); draw();
  });
  V.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ck-r[data-a="tg"]')) { e.preventDefault(); e.target.click(); } });
  V.addEventListener('input', e => {
    const l = cur(); if (!l) return; const t = e.target;
    if (t.dataset.l) { l[t.dataset.l] = t.value; save(); drawList(); return; }
    if (t.dataset.a === 'tx') { const s = stOf(l), id = t.closest('[data-id]').dataset.id; if (t.value.trim()) s[id] = t.value; else delete s[id]; save(); drawList(); return; }
    const f = t.dataset.f; if (!f) return;
    const row = t.closest('[data-id]'), it = l.items.find(x => x.id === row.dataset.id); if (!it) return;
    if (f === 'o') it.o = t.value.split(/[,|;]/).map(x => x.trim()).filter(Boolean); else it[f] = t.value;
    save();
  });
  V.addEventListener('change', e => {
    const l = cur(), t = e.target; if (!l || t.dataset.f !== 'k') return;
    const it = l.items.find(x => x.id === t.closest('[data-id]').dataset.id); if (!it) return;
    it.k = t.value; if (it.k === 'choice' && !(it.o && it.o.length)) it.o = ['OK', 'N/A']; if (it.k === 'note' && !it.c) it.c = 'info'; save(); draw();
  });
  draw();
  return { destroy() { dead = true; } };
}
