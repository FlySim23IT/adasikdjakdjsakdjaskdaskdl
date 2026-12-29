/* ==========================================================================
   Moduli: carica un PDF o una foto, metti spunte / campi / firme, compila,
   guarda l'anteprima e scarica (PDF o immagine) per PC e iPad.
   Motore di disegno, PDF e firma: 25-moduli-motore.js
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* modelli pronti, creati al primo avvio (si possono modificare o eliminare) */
function fmSeeds() {
  const lab = (x, y, w, name, o = {}) => ({ type: 'label', x, y, w, h: .022, name, fs: .0145, ...o });
  const txt = (x, y, w, name, o = {}) => ({ type: 'text', x, y, w, h: .024, name, fs: .0145, ul: true, ...o });
  const dat = (x, y, w, name, o = {}) => ({ type: 'date', x, y, w, h: .024, name, fs: .0145, ul: true, today: true, ...o });
  const chk = (x, y, name, o = {}) => ({ type: 'check', x, y, w: .022, h: .016, name, box: true, mark: 'v', ...o });
  const sig = (x, y, w, name) => ({ type: 'sign', x, y, w, h: .07, name });
  const mul = (x, y, w, h, name) => ({ type: 'multi', x, y, w, h, name, fs: .0145 });
  const mk = (name, fields) => ({ id: fmId('t'), kind: 'tpl', name, ts: Date.now(), pages: [{ img: null, w: FM_A4.w, h: FM_A4.h }], fields: fields.map(f => ({ id: fmId('f'), pg: 0, ...f })) });
  const items = ['METAR / TAF di partenza letti', 'METAR / TAF di arrivo e alternato letti', 'NOTAM consultati', 'SIGMET / AIRMET controllati', 'Piano di volo depositato', 'Peso e bilanciamento calcolato nei limiti', 'Carburante sufficiente (rotta + alternato + riserva)', 'Documenti e checklist pronti'];
  return [
    mk('Briefing pre-volo', [
      lab(.08, .06, .84, 'BRIEFING PRE-VOLO', { fs: .026, b: true }), lab(.08, .097, .84, 'Compila i campi, spunta le voci e firma in fondo.', { fs: .0115 }),
      lab(.08, .145, .08, 'Data'), dat(.15, .14, .20, 'Data'), lab(.40, .145, .16, 'Volo / Callsign'), txt(.55, .14, .37, 'Volo / Callsign'),
      lab(.08, .195, .13, 'Aeromobile'), txt(.21, .19, .30, 'Aeromobile'), lab(.55, .195, .08, 'Pilota'), txt(.62, .19, .30, 'Pilota'),
      lab(.08, .245, .18, 'Partenza (ICAO)'), txt(.26, .24, .15, 'Partenza'), lab(.46, .245, .08, 'Arrivo'), txt(.53, .24, .15, 'Arrivo'), lab(.72, .245, .11, 'Alternato'), txt(.82, .24, .10, 'Alternato'),
      lab(.08, .30, .84, 'METEO E INFORMAZIONI', { fs: .0165, b: true }),
      ...items.flatMap((t, i) => [chk(.08, .338 + i * .038, t), lab(.12, .3345 + i * .038, .80, t)]),
      lab(.08, .65, .3, 'Note', { b: true }), mul(.08, .675, .84, .13, 'Note'),
      lab(.08, .84, .3, 'Firma del pilota', { b: true }), sig(.08, .865, .36, 'Firma pilota'), lab(.55, .84, .2, 'Data', { b: true }), dat(.55, .87, .22, 'Data firma')
    ]),
    mk('Dichiarazione / autorizzazione', [
      lab(.08, .06, .84, 'DICHIARAZIONE / AUTORIZZAZIONE', { fs: .026, b: true }),
      lab(.08, .145, .22, 'Il/La sottoscritto/a'), txt(.29, .14, .63, 'Nome e cognome', { req: true }),
      lab(.08, .195, .12, 'nato/a a'), txt(.19, .19, .33, 'Luogo di nascita'), lab(.55, .195, .04, 'il'), dat(.59, .19, .33, 'Data di nascita', { today: false }),
      lab(.08, .245, .14, 'residente in'), txt(.22, .24, .70, 'Indirizzo di residenza'),
      lab(.08, .295, .26, 'documento / cod. fiscale'), txt(.34, .29, .58, 'Documento'),
      lab(.08, .36, .84, 'DICHIARA / AUTORIZZA', { fs: .0165, b: true }), mul(.08, .39, .84, .20, 'Testo della dichiarazione'),
      chk(.08, .625, 'Consenso al trattamento dei dati', { req: true }), lab(.12, .6215, .80, 'Acconsento al trattamento dei dati personali.'),
      lab(.08, .72, .1, 'Luogo'), txt(.15, .715, .30, 'Luogo'), lab(.55, .72, .08, 'Data'), dat(.62, .715, .30, 'Data'),
      lab(.08, .79, .3, 'Firma', { b: true }), sig(.08, .815, .38, 'Firma')
    ]),
    mk('Foglio bianco A4', [])
  ];
}

const FM_TICK = '<svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#0b2a8a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FM_CROSS = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke="#0b2a8a" stroke-width="3.2" stroke-linecap="round"/></svg>';
const fmHas = (f, v) => f.type === 'check' ? !!v : !!(v && String(v).trim());

function buildForms(root) {
  root.classList.add('efb', 'xa');
  const db = xidb('forms'), IDX = () => LS.get('ipad.forms.idx', []), setIdx = l => LS.set('ipad.forms.idx', l), esc = vfEsc;
  let tab = 'tpl', dead = false, off = null;
  const note = t => toast('Moduli', esc(t), iconSVG('forms'));
  const upIdx = (item, thumb) => {
    const l = IDX(), i = l.findIndex(x => x.id === item.id), e = { id: item.id, kind: item.kind, name: item.name, ts: Date.now(), n: item.pages.length, thumb: thumb || (i >= 0 ? l[i].thumb : '') };
    if (i >= 0) l[i] = e; else l.unshift(e);
    setIdx(l);
  };
  const saveItem = async (item, withThumb) => { await db.put(item); upIdx(item, withThumb ? await fmThumb(item).catch(() => '') : null); };
  const leave = () => { if (off) { off(); off = null; } };

  /* CSS comune di posizione e dimensione dei campi sulla pagina */
  const fstyle = (f, p, extra = '') => `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%;font-size:calc(var(--pw) * ${((f.fs || .0145) * p.h / p.w).toFixed(5)});${extra}`;
  const shapeCss = f => f.type === 'rect' ? `background:${f.fill2 ? `linear-gradient(90deg,${f.fill},${f.fill2})` : (f.fill || 'transparent')};${f.stroke ? `border:1px solid ${f.stroke};` : ''}${f.r ? 'border-radius:6px;' : ''}` : (f.type === 'label' && f.col ? `color:${f.col};` : '');
  const zoomBind = (stage, state) => {
    const fit = () => clamp(stage.clientWidth - 44, 340, 900);
    const apply = () => stage.style.setProperty('--pw', Math.round(fit() * state.z) + 'px');
    return { apply, by: k => { state.z = clamp(state.z * k, .55, 2); apply(); } };
  };

  /* ================================ LIBRERIA ================================ */
  const lib = () => {
    leave();
    root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Moduli</h1><span class="sub" id="fmSub">Compila, firma, guarda l'anteprima e scarica</span></div><div class="rctl"><div class="seg" id="fmTab"><button data-t="tpl">Modelli</button><button data-t="doc">Compilati</button></div><button class="btn ghost" id="fmSc">Da Scambio</button><button class="btn ghost" id="fmBl">Foglio vuoto</button><button class="btn" id="fmUp">Carica PDF / foto</button><input type="file" id="fmF" accept="application/pdf,image/*" multiple hidden></div></header><div class="efb-body" id="fmB"></div>`;
    const grid = $('#fmB', root);
    const draw = () => {
      $$('#fmTab button', root).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
      const L = IDX().filter(x => x.kind === tab).sort((a, b) => b.ts - a.ts);
      grid.innerHTML = L.length ? `<div class="fm-grid">${L.map(x => `<div class="fm-card" data-id="${esc(x.id)}"><div class="fm-th">${x.thumb ? `<img src="${x.thumb}" alt="">` : '<span>…</span>'}</div><b class="fm-cn">${esc(x.name)}</b><span class="sub">${x.n} pag. · ${new Date(x.ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        <div class="fm-ca">${tab === 'tpl' ? '<button class="btn" data-a="fill">Compila</button><button class="btn ghost" data-a="edit">Modifica</button><button class="btn ghost" data-a="dup">Duplica</button>' : '<button class="btn" data-a="open">Apri</button><button class="btn ghost" data-a="pdf">PDF</button>'}<button class="btn ghost del" data-a="del" aria-label="Elimina">✕</button></div></div>`).join('')}</div>`
        : `<div class="nempty" style="padding:50px 20px">${tab === 'tpl' ? 'Nessun modello.<br>Tocca «Carica PDF / foto» per usare un tuo documento, oppure «Foglio vuoto».' : 'Nessun modulo compilato.<br>Scegli un modello e tocca «Compila».'}</div>`;
    };
    const busy = t => { const s = $('#fmSub', root); if (s) s.textContent = t; };
    const importFiles = async files => {
      try {
        busy('Lettura del documento…');
        const pages = await fmPagesFromFiles(files, (n, m) => busy(`Lettura pagina ${n}/${m}…`));
        const tpl = { id: fmId('t'), kind: 'tpl', name: files[0].name.replace(/\.[^.]+$/, '') || 'Nuovo modello', ts: Date.now(), pages, fields: [] };
        await saveItem(tpl, true);
        if (!dead) { note('Documento caricato: ora aggiungi spunte, campi e firme.'); editor(tpl); }
      } catch (e) { busy('Compila, firma, guarda l\'anteprima e scarica'); note(e.message || 'Impossibile leggere il file.'); }
    };
    const fromXfer = async id => {
      try { const m = (await XF.list()).find(x => x.id === id), b = await (await fetch(XF.url(id))).blob(); await importFiles([new File([b], m ? m.meta.name : id, { type: m ? m.meta.mime : b.type })]); }
      catch (e) { note('Impossibile leggere il file da Scambio.'); }
    };
    const pickXfer = async () => {
      if (!SRV) { note('Scambio funziona solo con python server.py.'); return; }
      let L = []; try { L = (await XF.list()).filter(x => ['pdf', 'img'].includes(XF.kind(x.meta.mime, x.meta.name))); } catch (e) { /* vuoto */ }
      const ov = el('div', 'fm-modal');
      ov.innerHTML = `<div class="fm-sheet" style="max-width:520px"><div class="fm-sh"><b>File da Scambio</b><span class="sub">PDF e foto inviati dal PC</span></div><div class="group" style="max-height:340px;overflow:auto">${L.map(x => `<div class="row tap" data-id="${esc(x.id)}"><div class="rt"><b>${esc(x.meta.name)}</b><span>${XF.size(x.meta.size || 0)} · ${XF.when(x.meta.ts)}</span></div></div>`).join('') || '<div class="nempty" style="padding:24px">Nessun PDF o foto in Scambio.<br>Invialo dal PC con scambio.html.</div>'}</div><div class="fm-sigact"><span style="flex:1"></span><button class="btn ghost" id="pkNo">Chiudi</button></div></div>`;
      root.append(ov);
      $('#pkNo', ov).onclick = () => ov.remove();
      ov.addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) { ov.remove(); fromXfer(r.dataset.id); } });
    };
    $('#fmTab', root).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } });
    $('#fmUp', root).onclick = () => $('#fmF', root).click();
    $('#fmF', root).addEventListener('change', e => { const fs = [...e.target.files]; e.target.value = ''; if (fs.length) importFiles(fs); });
    $('#fmSc', root).onclick = pickXfer;
    $('#fmBl', root).onclick = async () => { const t = { id: fmId('t'), kind: 'tpl', name: 'Nuovo modulo', ts: Date.now(), pages: [{ img: null, w: FM_A4.w, h: FM_A4.h }], fields: [] }; await saveItem(t, true); if (!dead) editor(t); };
    grid.addEventListener('click', async e => {
      const b = e.target.closest('[data-a]'), card = e.target.closest('[data-id]'); if (!card) return;
      const id = card.dataset.id, x = IDX().find(i => i.id === id), a = b ? b.dataset.a : (tab === 'tpl' ? 'fill' : 'open');
      if (a === 'del') { if (confirm(`Eliminare «${x.name}»? L'operazione non si può annullare.`)) { await db.del(id).catch(() => {}); setIdx(IDX().filter(i => i.id !== id)); draw(); } return; }
      let item; try { item = await db.get(id); } catch (err) { item = null; }
      if (!item) { note('File non trovato: potrebbe essere stato eliminato.'); return; }
      if (a === 'edit') editor(item);
      else if (a === 'fill') newDoc(item);
      else if (a === 'open') fill(item);
      else if (a === 'dup') { const c = fmClone(item); c.id = fmId('t'); c.name += ' (copia)'; c.ts = Date.now(); await saveItem(c, true); draw(); }
      else if (a === 'pdf') { note('Preparo il PDF…'); try { fmDownload(await fmBuildPdf(item), fmSafeName(item.name) + '.pdf'); } catch (err) { note('PDF non riuscito: ' + err.message); } }
    });
    draw();
    const pend = LS.get('ipad.forms.import', null);
    if (pend && pend.xfer) { LS.set('ipad.forms.import', null); fromXfer(pend.xfer); }
    if (!LS.get('ipad.forms.seed2', 0) && typeof fmSecTemplates === 'function') { LS.set('ipad.forms.seed2', 1); (async () => { for (const t of fmSecTemplates()) await saveItem(t, true); if (!dead && $('#fmB', root)) draw(); })(); }
    if (!LS.get('ipad.forms.seed', 0)) { LS.set('ipad.forms.seed', 1); (async () => { for (const t of fmSeeds()) await saveItem(t, true); if (!dead && $('#fmB', root)) draw(); })(); }
  };

  const newDoc = async tpl => {
    const D = { id: fmId('d'), kind: 'doc', name: `${tpl.name} · ${new Date().toLocaleDateString('it-IT')}`, ts: Date.now(), tplId: tpl.id, pages: tpl.pages, fields: tpl.fields, vals: fmInitVals(tpl.fields) };
    await saveItem(D, false); tab = 'doc'; fill(D);
  };

  /* ========================= EDITOR DEL MODELLO ========================= */
  const editor = tplIn => {
    leave();
    const T = fmClone(tplIn), Z = { z: 1 }; let tool = 'sel', selId = null, drag = null, dirty = false;
    const TOOLS = [['sel', 'Seleziona'], ['text', 'Testo'], ['multi', 'Testo lungo'], ['check', 'Spunta'], ['date', 'Data'], ['sign', 'Firma'], ['label', 'Etichetta'], ['rect', 'Riquadro']];
    root.innerHTML = `<header class="efb-head"><div class="rctl" style="flex:1;min-width:0"><button class="btn ghost" id="edBack">‹ Esci</button><input class="search" id="edName" style="flex:1;max-width:440px;margin:0" aria-label="Nome del modello" value="${esc(T.name)}"></div><div class="rctl"><button class="btn ghost" id="edZm" aria-label="Riduci">−</button><button class="btn ghost" id="edZp" aria-label="Ingrandisci">+</button><button class="btn ghost" id="edAddPg">+ Pagina</button><button class="btn ghost" id="edSave">Salva</button><button class="btn" id="edFill">Salva e compila</button></div></header>
      <div class="efb-body fm-body"><div class="rctl fm-tools"><div class="seg" id="edTools">${TOOLS.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div><span class="sub" id="edHint"></span></div><div class="fm-split"><div class="fm-stage" id="edStage"></div><div class="fm-panel card" id="edPanel"></div></div></div>`;
    const stage = $('#edStage', root), panel = $('#edPanel', root), zm = zoomBind(stage, Z), F = id => T.fields.find(f => f.id === id), pgOf = f => T.pages[f.pg];
    const fieldHtml = f => {
      const p = pgOf(f), sel = f.id === selId ? ' sel' : '';
      let inner, extra = '';
      if (f.type === 'label') { inner = esc(f.name); extra = `${f.b ? 'font-weight:700;' : ''}text-align:${f.al === 'c' ? 'center' : f.al === 'r' ? 'right' : 'left'};`; }
      else if (f.type === 'rect') inner = '';
      else if (f.type === 'check') inner = `<b>${f.mark === 'x' ? FM_CROSS : FM_TICK}</b>`;
      else inner = `<b>${FM_TYPES[f.type]}${f.name ? ': ' + esc(f.name) : ''}</b>`;
      return `<div class="fm-f ed t-${f.type}${sel}${f.box ? ' bx' : ''}" data-id="${f.id}" style="${fstyle(f, p, extra + shapeCss(f))}">${inner}${sel ? '<i class="fm-rs"></i>' : ''}</div>`;
    };
    const drawStage = () => {
      const top = stage.scrollTop;
      stage.innerHTML = T.pages.map((p, i) => `<div class="fm-pgbox"><div class="fm-pgh">Pagina ${i + 1} di ${T.pages.length}${T.pages.length > 1 ? ` <button class="btn ghost" data-delpg="${i}" style="padding:4px 12px;font-size:13px">Elimina pagina</button>` : ''}</div><div class="fm-page${tool !== 'sel' ? ' place' : ''}" data-pg="${i}" style="aspect-ratio:${p.w}/${p.h}">${T.fields.filter(f => f.pg === i).map(fieldHtml).join('')}</div></div>`).join('');
      $$('.fm-page', stage).forEach((e, i) => { if (T.pages[i].img) e.style.backgroundImage = `url(${T.pages[i].img})`; });
      zm.apply(); stage.scrollTop = top;
    };
    const refresh = f => { const e = $(`.fm-f[data-id="${f.id}"]`, stage); if (e) e.outerHTML = fieldHtml(f); };
    const hint = () => { $('#edHint', root).textContent = tool === 'sel' ? 'Tocca un campo per modificarlo, trascinalo per spostarlo, tira l\'angolo per ridimensionarlo.' : `Tocca la pagina dove vuoi inserire: ${FM_TYPES[tool].toLowerCase()}.`; $$('#edTools button', root).forEach(b => b.classList.toggle('on', b.dataset.t === tool)); };
    const drawPanel = () => {
      const f = F(selId);
      if (!f) {
        panel.innerHTML = `<h3>Campi del modello</h3><p class="sub">Scegli uno strumento sopra e tocca la pagina. Con «Etichetta» scrivi testo fisso, con «Testo», «Data», «Spunta» e «Firma» crei le parti da compilare.</p>${T.fields.length ? `<div class="fm-fl">${T.fields.filter(g => !['label', 'rect'].includes(g.type)).map(g => `<div class="fm-pi" data-sel="${g.id}"><i></i><span>${esc(g.type === 'label' ? g.name : (g.name || FM_TYPES[g.type]))}</span><em>${FM_TYPES[g.type]} · p.${g.pg + 1}</em></div>`).join('')}</div>` : '<p class="sub">Nessun campo ancora.</p>'}`;
        return;
      }
      const ck = (k, t) => `<label class="chk"><input type="checkbox" data-p="${k}"${f[k] ? ' checked' : ''}><span>${t}</span></label>`;
      panel.innerHTML = `<h3>${FM_TYPES[f.type]}</h3>
        ${f.type === 'rect' ? `<label>Colore riempimento<input type="color" data-p="fill" value="${/^#[0-9a-f]{6}$/i.test(f.fill || '') ? f.fill : '#e8eef9'}"></label><label>Colore bordo (vuoto = nessuno)<input data-p="stroke" value="${esc(f.stroke || '')}" placeholder="#000000"></label>` : `<label>${f.type === 'label' ? 'Testo' : 'Nome del campo'}${f.type === 'label' || f.type === 'multi' ? `<textarea data-p="name" rows="3">${esc(f.name)}</textarea>` : `<input data-p="name" value="${esc(f.name)}" placeholder="es. Cognome">`}</label>`}
        ${f.type === 'text' || f.type === 'multi' ? `<label>Valore predefinito<input data-p="def" value="${esc(f.def || '')}"></label>` : ''}
        ${f.type === 'date' ? ck('today', 'Precompila con la data di oggi') : ''}
        ${f.type === 'check' ? `${ck('box', 'Disegna il riquadro')}${ck('def', 'Già spuntata')}<label>Segno<select data-p="mark"><option value="v"${f.mark !== 'x' ? ' selected' : ''}>✓ Spunta</option><option value="x"${f.mark === 'x' ? ' selected' : ''}>✕ Croce</option></select></label>` : ''}
        ${f.type === 'text' || f.type === 'date' ? ck('ul', 'Linea sotto il campo') : ''}
        ${f.type === 'label' ? `${ck('b', 'Grassetto')}<label>Colore testo<input type="color" data-p="col" value="${/^#[0-9a-f]{6}$/i.test(f.col || '') ? f.col : '#111111'}"></label><label>Allineamento<select data-p="al"><option value="l"${!f.al || f.al === 'l' ? ' selected' : ''}>Sinistra</option><option value="c"${f.al === 'c' ? ' selected' : ''}>Centro</option><option value="r"${f.al === 'r' ? ' selected' : ''}>Destra</option></select></label>` : ''}
        ${f.type !== 'check' && f.type !== 'sign' && f.type !== 'rect' ? `<label>Dimensione testo<input type="range" class="range" data-p="fs" min="8" max="40" step=".5" value="${(f.fs || .0145) * 1000}"></label>` : ''}
        ${f.type !== 'label' && f.type !== 'rect' ? ck('req', 'Obbligatorio') : ''}
        <div class="vf-actions"><button class="btn ghost" id="fdDup">Duplica</button><button class="btn danger" id="fdDel">Elimina</button></div>`;
      $$('[data-p]', panel).forEach(i => i.addEventListener('input', () => {
        const k = i.dataset.p; f[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value / 1000 : i.value; dirty = true;
        refresh(f);
      }));
      $('#fdDup', panel).onclick = () => { const c = { ...fmClone(f), id: fmId('f'), x: clamp(f.x + .02, 0, 1 - f.w), y: clamp(f.y + .02, 0, 1 - f.h) }; T.fields.push(c); selId = c.id; dirty = true; drawStage(); drawPanel(); };
      $('#fdDel', panel).onclick = () => { T.fields = T.fields.filter(g => g.id !== f.id); selId = null; dirty = true; drawStage(); drawPanel(); };
    };
    const select = id => { if (selId === id) return; selId = id; drawStage(); drawPanel(); };

    stage.addEventListener('pointerdown', e => {
      const fe = e.target.closest('.fm-f'), pg = e.target.closest('.fm-page');
      if (fe && tool === 'sel') {
        const f = F(fe.dataset.id), wasSel = f.id === selId; if (!wasSel) { selId = f.id; drawStage(); drawPanel(); }
        const el2 = $(`.fm-f[data-id="${f.id}"]`, stage), r = el2.parentElement.getBoundingClientRect();
        drag = { f, el: el2, mode: e.target.closest('.fm-rs') ? 'rs' : 'mv', sx: e.clientX, sy: e.clientY, o: { x: f.x, y: f.y, w: f.w, h: f.h }, r, id: e.pointerId };
        el2.setPointerCapture(e.pointerId); e.preventDefault();
      } else if (pg && tool !== 'sel') {
        const r = pg.getBoundingClientRect(), f = fmNewField(tool, +pg.dataset.pg, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
        T.fields.push(f); selId = f.id; tool = 'sel'; dirty = true; hint(); drawStage(); drawPanel(); e.preventDefault();
      } else if (!fe && selId) { selId = null; drawStage(); drawPanel(); }
    });
    stage.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { f, o, r } = drag, dx = (e.clientX - drag.sx) / r.width, dy = (e.clientY - drag.sy) / r.height;
      if (drag.mode === 'mv') { f.x = clamp(o.x + dx, 0, 1 - f.w); f.y = clamp(o.y + dy, 0, 1 - f.h); }
      else { f.w = clamp(o.w + dx, .02, 1 - f.x); f.h = clamp(o.h + dy, .012, 1 - f.y); }
      Object.assign(drag.el.style, { left: f.x * 100 + '%', top: f.y * 100 + '%', width: f.w * 100 + '%', height: f.h * 100 + '%' }); dirty = true;
    });
    const endDrag = () => { drag = null; };
    stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('click', async e => {
      const d = e.target.closest('[data-delpg]'); if (!d) return;
      const i = +d.dataset.delpg; if (!confirm(`Eliminare la pagina ${i + 1} e i suoi campi?`)) return;
      T.pages.splice(i, 1); T.fields = T.fields.filter(f => f.pg !== i); T.fields.forEach(f => { if (f.pg > i) f.pg--; }); selId = null; dirty = true; drawStage(); drawPanel();
    });
    panel.addEventListener('click', e => { const r = e.target.closest('[data-sel]'); if (r) { select(r.dataset.sel); const t = $(`.fm-f[data-id="${r.dataset.sel}"]`, stage); if (t) fmScrollTo(stage, t); } });
    $('#edTools', root).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; tool = b.dataset.t; hint(); $$('.fm-page', stage).forEach(p => p.classList.toggle('place', tool !== 'sel')); });
    $('#edZm', root).onclick = () => zm.by(.85); $('#edZp', root).onclick = () => zm.by(1.18);
    $('#edAddPg', root).onclick = () => { T.pages.push({ img: null, w: FM_A4.w, h: FM_A4.h }); dirty = true; drawStage(); setTimeout(() => { stage.scrollTop = stage.scrollHeight; }, 30); };
    $('#edName', root).oninput = () => { dirty = true; };
    const save = async () => { T.name = $('#edName', root).value.trim() || 'Modello'; T.ts = Date.now(); await saveItem(T, true); dirty = false; };
    $('#edBack', root).onclick = () => { if (dirty && !confirm('Uscire senza salvare le modifiche?')) return; tab = 'tpl'; lib(); };
    $('#edSave', root).onclick = async () => { await save(); note('Modello salvato.'); };
    $('#edFill', root).onclick = async () => { await save(); newDoc(T); };
    hint(); drawStage(); drawPanel();
    const onKey = e => { if ((e.key === 'Delete' || e.key === 'Backspace') && selId && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) { T.fields = T.fields.filter(g => g.id !== selId); selId = null; dirty = true; drawStage(); drawPanel(); } };
    addEventListener('keydown', onKey); off = () => removeEventListener('keydown', onKey);
  };

  /* ========================= COMPILAZIONE · ANTEPRIMA ========================= */
  const fill = D => {
    leave();
    const Z = { z: 1 }; let mode = 'edit', tmr = null, pvTok = 0;
    root.innerHTML = `<header class="efb-head"><div class="rctl" style="flex:1;min-width:0"><button class="btn ghost" id="flBack">‹ Moduli</button><input class="search" id="flName" style="flex:1;max-width:440px;margin:0" aria-label="Nome del modulo" value="${esc(D.name)}"></div><div class="rctl"><button class="btn ghost" id="flZm" aria-label="Riduci">−</button><button class="btn ghost" id="flZp" aria-label="Ingrandisci">+</button><button class="btn ghost" id="flPv">Anteprima</button><button class="btn" id="flPdf">Scarica PDF</button></div></header>
      <div class="efb-body fm-body"><div class="fm-split"><div class="fm-stage" id="flStage"></div><div class="fm-panel card" id="flPanel"></div></div></div>`;
    const stage = $('#flStage', root), panel = $('#flPanel', root), zm = zoomBind(stage, Z), F = id => D.fields.find(f => f.id === id), nameOf = f => f.name || FM_TYPES[f.type];
    const need = f => !!(f.req && !fmHas(f, D.vals[f.id]));
    const fieldHtml = f => {
      const p = D.pages[f.pg], v = D.vals[f.id], n = need(f) ? ' need' : '', id = `data-id="${f.id}"`;
      if (f.type === 'rect') return `<div class="fm-f t-rect" style="${fstyle(f, p, shapeCss(f))}"></div>`;
      if (f.type === 'label') return `<div class="fm-f t-label" style="${fstyle(f, p, shapeCss(f) + `${f.b ? 'font-weight:700;' : ''}text-align:${f.al === 'c' ? 'center' : f.al === 'r' ? 'right' : 'left'}`)}">${esc(f.name)}</div>`;
      if (f.type === 'multi') return `<textarea class="fm-f fm-in${n}" ${id} style="${fstyle(f, p)}" placeholder="${esc(nameOf(f))}">${esc(v || '')}</textarea>`;
      if (f.type === 'text') return `<input class="fm-f fm-in${n}" ${id} style="${fstyle(f, p)}" value="${esc(v || '')}" placeholder="${esc(nameOf(f))}" autocomplete="off">`;
      if (f.type === 'date') return `<input type="date" class="fm-f fm-in${n}" ${id} style="${fstyle(f, p)}" value="${esc(v || '')}" aria-label="${esc(nameOf(f))}">`;
      if (f.type === 'check') return `<button class="fm-f fm-ck${v ? ' on' : ''}${f.box ? ' bx' : ''}${n}" ${id} style="${fstyle(f, p)}" aria-pressed="${!!v}" aria-label="${esc(nameOf(f))}">${v ? (f.mark === 'x' ? FM_CROSS : FM_TICK) : ''}</button>`;
      return `<button class="fm-f fm-sg${n}" ${id} style="${fstyle(f, p)}" aria-label="${esc(nameOf(f))}">${v ? `<img src="${v}" alt="Firma">` : `<span>✎ ${esc(nameOf(f))}</span>`}</button>`;
    };
    const drawStage = () => {
      const top = stage.scrollTop;
      stage.innerHTML = D.pages.map((p, i) => `<div class="fm-pgbox"><div class="fm-pgh">Pagina ${i + 1} di ${D.pages.length}</div><div class="fm-page fill" data-pg="${i}" style="aspect-ratio:${p.w}/${p.h}">${D.fields.filter(f => f.pg === i).map(fieldHtml).join('')}</div></div>`).join('');
      $$('.fm-page', stage).forEach((e, i) => { if (D.pages[i].img) e.style.backgroundImage = `url(${D.pages[i].img})`; });
      zm.apply(); stage.scrollTop = top;
    };
    const sorted = () => D.fields.filter(f => f.type !== 'label' && f.type !== 'rect').sort((a, b) => a.pg - b.pg || a.y - b.y || a.x - b.x);
    const drawPanel = () => {
      const L = sorted(), req = L.filter(f => f.req), okReq = req.filter(f => !need(f)).length, done = L.filter(f => fmHas(f, D.vals[f.id])).length;
      panel.innerHTML = `<h3>${mode === 'prev' ? 'Anteprima' : 'Da compilare'}</h3><p class="sub">${req.length ? `${okReq}/${req.length} obbligatori completati` : `${done}/${L.length} campi compilati`}</p><div class="bar2"><i style="width:${L.length ? Math.round((req.length ? okReq / req.length : done / L.length) * 100) : 0}%"></i></div>
        <div class="fm-fl">${L.map(f => { const ok = fmHas(f, D.vals[f.id]); return `<div class="fm-pi${ok ? ' ok' : ''}${need(f) ? ' req' : ''}" data-go="${f.id}"><i></i><span>${esc(nameOf(f))}${f.req ? ' *' : ''}</span><em>${FM_TYPES[f.type]}</em>${ok ? `<button data-clr="${f.id}" aria-label="Svuota">✕</button>` : ''}</div>`; }).join('') || '<p class="sub">Questo modello non ha campi: aprilo da «Modelli → Modifica».</p>'}</div>
        <div class="vf-actions" style="flex-direction:column;align-items:stretch"><button class="btn ghost" id="flPng">Scarica immagine (PNG)</button><button class="btn ghost" id="flPrt">Stampa</button>${navigator.share ? '<button class="btn ghost" id="flSh">Condividi…</button>' : ''}${SRV ? '<button class="btn ghost" id="flXf">Invia a Scambio (per il PC)</button>' : ''}<button class="btn ghost" id="flClr">Svuota tutto</button></div>`;
      bindActions();
    };
    const touch = () => { clearTimeout(tmr); tmr = setTimeout(flush, 500); };
    const flush = async () => { clearTimeout(tmr); tmr = null; D.ts = Date.now(); try { await db.put(D); } catch (e) { /* riprova al prossimo salvataggio */ } upIdx(D); };
    const refresh = f => { const e = $(`.fm-f[data-id="${f.id}"]`, stage); if (e) { e.outerHTML = fieldHtml(f); } };
    const changed = f => { const e = $(`.fm-f[data-id="${f.id}"]`, stage); if (e) e.classList.toggle('need', need(f)); touch(); drawPanel(); };

    stage.addEventListener('input', e => { const t = e.target.closest('[data-id]'); if (!t) return; const f = F(t.dataset.id); D.vals[f.id] = t.value; changed(f); });
    stage.addEventListener('click', async e => {
      const t = e.target.closest('[data-id]'); if (!t) return; const f = F(t.dataset.id);
      if (f.type === 'check') { D.vals[f.id] = !D.vals[f.id]; refresh(f); changed(f); }
      else if (f.type === 'sign') { const png = await fmSignPad(root, nameOf(f)); if (png && !dead) { D.vals[f.id] = png; refresh(f); changed(f); } }
    });
    const act = fn => async () => {
      if (mode === 'edit') { const m = D.fields.filter(need); if (m.length && !confirm(`Mancano ${m.length} campi obbligatori (${m.slice(0, 3).map(nameOf).join(', ')}${m.length > 3 ? '…' : ''}). Continuare comunque?`)) return; }
      try { await fn(); } catch (err) { note(err.message || 'Operazione non riuscita.'); }
    };
    const pdfFile = async () => new File([await fmBuildPdf(D)], fmSafeName(D.name) + '.pdf', { type: 'application/pdf' });
    const bindActions = () => {
      $('#flPng', panel).onclick = act(async () => { note('Preparo le immagini…'); await fmPngs(D, D.name); });
      $('#flPrt', panel).onclick = act(() => fmPrint(D));
      const sh = $('#flSh', panel); if (sh) sh.onclick = act(async () => { const f = await pdfFile(); try { await navigator.share({ files: [f], title: D.name }); } catch (err) { if (err.name !== 'AbortError') fmDownload(f, f.name); } });
      const xf = $('#flXf', panel); if (xf) xf.onclick = act(async () => { const f = await pdfFile(); await XF.put(f, 'iPad'); note('Inviato a Scambio: sul PC aprilo da scambio.html e premi Scarica.'); });
      $('#flClr', panel).onclick = () => { if (!confirm('Svuotare tutti i campi di questo modulo?')) return; D.vals = fmInitVals(D.fields.filter(f => f.type !== 'sign')); touch(); mode = 'edit'; syncMode(); };
    };
    const syncMode = async () => {
      $('#flPv', root).textContent = mode === 'prev' ? 'Modifica' : 'Anteprima'; $('#flPv', root).classList.toggle('on', mode === 'prev');
      if (mode === 'edit') { drawStage(); drawPanel(); return; }
      const tok = ++pvTok; stage.innerHTML = '<div class="nempty" style="padding:60px">Preparo l\'anteprima…</div>'; drawPanel();
      const imgs = []; for (let i = 0; i < D.pages.length; i++) imgs.push((await fmRender(D, i, 1100)).toDataURL('image/jpeg', .9));
      if (dead || tok !== pvTok || mode !== 'prev') return;
      stage.innerHTML = imgs.map((s, i) => `<div class="fm-pgbox"><div class="fm-pgh">Pagina ${i + 1} di ${imgs.length}</div><img class="fm-pv" src="${s}" alt="Pagina ${i + 1}"></div>`).join(''); zm.apply();
    };
    panel.addEventListener('click', e => {
      const c = e.target.closest('[data-clr]'), g = e.target.closest('[data-go]');
      if (c) { const f = F(c.dataset.clr); delete D.vals[f.id]; if (mode === 'edit') refresh(f); changed(f); return; }
      if (g && mode === 'edit') { const t = $(`.fm-f[data-id="${g.dataset.go}"]`, stage); if (t) { fmScrollTo(stage, t); if (/INPUT|TEXTAREA/.test(t.tagName)) setTimeout(() => t.focus({ preventScroll: true }), 350); else { t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 900); } } }
    });
    $('#flName', root).oninput = e => { D.name = e.target.value; touch(); };
    $('#flZm', root).onclick = () => zm.by(.85); $('#flZp', root).onclick = () => zm.by(1.18);
    $('#flPv', root).onclick = () => { mode = mode === 'edit' ? 'prev' : 'edit'; syncMode(); };
    $('#flPdf', root).onclick = act(async () => { note('Preparo il PDF…'); fmDownload(await fmBuildPdf(D), fmSafeName(D.name) + '.pdf'); });
    $('#flBack', root).onclick = async () => { await flush(); try { upIdx(D, await fmThumb(D)); } catch (e) { /* miniatura facoltativa */ } tab = 'doc'; if (!dead) lib(); };
    syncMode();
    off = () => { if (tmr) flush(); };
  };

  lib();
  return { destroy() { dead = true; leave(); } };
}
