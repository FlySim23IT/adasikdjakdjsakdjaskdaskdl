/* ==========================================================================
   Home: pagina Oggi, icone spostabili, cartelle, tema automatico, backup
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ===================== HOME: pagina Oggi (widget), icone spostabili, cartelle · tema automatico · backup ===================== */
let homeApi = null;
async function homeWxGet(ic) {
  if (/^https?:$/.test(location.protocol)) { try { const r = await fetch('/api/wx?ic=' + ic); if (r.ok) { const j = await r.json(); if (j.metar) return j; } } catch (e) { /* provo le altre fonti */ } }
  const u = `https://aviationweather.gov/api/data/metar?ids=${ic}&format=raw`;
  for (const t of [u, 'https://corsproxy.io/?url=' + encodeURIComponent(u)]) {
    try { const r = await fetch(t, { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined }); if (r.ok) { const m = (await r.text()).trim(); if (m) return { metar: m }; } } catch (e) { /* prossima */ }
  }
  throw new Error('nessun dato');
}

/* ---- tema chiaro/scuro automatico a orari scelti ---- */
let lastAuto = null;
function autoThemeTick(force) {
  const A = LS.get('ipad.autotheme', null); if (!A || !A.on) { lastAuto = null; return; }
  const m = x => { const [h, mi] = String(x).split(':').map(Number); return h * 60 + (mi || 0); }, d = new Date(), t = d.getHours() * 60 + d.getMinutes(), l = m(A.light), k = m(A.dark);
  const want = (l < k ? (t >= l && t < k) : !(t >= k && t < l)) ? 'light' : 'dark';
  if (force || want !== lastAuto) { lastAuto = want; if (state.theme !== want) setState({ theme: want }); }
}

/* ---- backup e ripristino completo (dati ipad.* + carte + disegni) ---- */
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(blob); });
async function backupAll() {
  const ls = {}; Object.keys(localStorage).filter(k => k.startsWith('ipad.')).forEach(k => { ls[k] = localStorage.getItem(k); });
  const files = {};
  for (const st of ['charts', 'draw']) {
    files[st] = [];
    try {
      for (const it of await xidb(st).all()) {
        const { url, blob, ...m } = it;
        if (blob) files[st].push({ ...m, mime: blob.type, b64: await b64(blob) });
        else if (url) { const r = await fetch(url); files[st].push(m.json ? { id: it.id, json: await r.json() } : { ...m, b64: await b64(await r.blob()) }); }
        else files[st].push({ id: it.id, json: it });
      }
    } catch (e) { /* archivio non disponibile */ }
  }
  xdl(`ipad-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ app: 'ipad-sim', v: 1, ts: Date.now(), ls, files }));
  return Object.keys(ls).length + Object.values(files).reduce((n, a) => n + a.length, 0);
}
async function restoreAll(file) {
  const j = JSON.parse(await file.text()); if (j.app !== 'ipad-sim' || !j.ls) throw new Error('file non valido');
  Object.keys(localStorage).filter(k => k.startsWith('ipad.')).forEach(k => localStorage.removeItem(k));
  Object.entries(j.ls).forEach(([k, v]) => { if (k.startsWith('ipad.') && typeof v === 'string') localStorage.setItem(k, v); });
  for (const st of ['charts', 'draw']) {
    const db = xidb(st);
    try { for (const it of await db.all()) await db.del(it.id); } catch (e) { /* vuoto */ }
    for (const f of (j.files && j.files[st]) || []) {
      if (f.json) await db.put(Object.assign({}, f.json, { id: f.id }));
      else { const { b64: d, mime, url, ...m } = f; await db.put({ ...m, blob: await (await fetch(`data:${mime || 'application/octet-stream'};base64,${d}`)).blob() }); }
    }
  }
}
async function restoreFlow(file) {
  if (!confirm('Il ripristino sostituisce TUTTI i dati attuali (impostazioni, note, logbook, carte…) con quelli del backup. Continuare?')) return;
  try { await restoreAll(file); toast('Backup', 'Dati ripristinati. Ricarico…', iconSVG('settings')); setTimeout(() => location.reload(), 900); }
  catch (e) { toast('Backup', 'File di backup non valido.', iconSVG('settings')); }
}

/* ---- Home: pagine (Oggi · 1 · 2), icone spostabili con tocco prolungato, cartelle ---- */
function initHome(home) {
  const g1 = $('.icons', home), g2 = el('div', 'icons'), pg2 = el('div', 'hpage'), today = el('div', 'hpage today'), grids = [g1, g2];
  pg2.append(g2); home.append(today, pg2);
  let pg = 0, edit = false, sup = false, press = null, drag = null, ov = null, L = LS.get('ipad.layout', null), F = {};
  const setPage = n => { pg = clamp(n, -1, 1); home.dataset.pg = pg; home.style.setProperty('--pg', pg); today.classList.toggle('on', pg === -1); pg2.classList.toggle('on', pg === 1); $$('.dots i', home).forEach((d, i) => d.classList.toggle('on', i === pg + 1)); };

  /* layout salvato: due pagine di icone (app = id, cartella = {f, n, a}) */
  const ok = id => APPS.some(a => a.id === id);
  const normalize = () => {
    const seen = new Set();
    const pages = [0, 1].map(i => ((L && L[i]) || (i ? GRID2 : GRID)).map(it => typeof it === 'string' ? it : { f: String(it.f), n: String(it.n || 'Cartella'), a: it.a || [] }).filter(it => {
      if (typeof it === 'string') { if (!ok(it) || seen.has(it)) return false; seen.add(it); return true; }
      it.a = it.a.filter(a => ok(a) && !seen.has(a) && seen.add(a)); return it.a.length > 0;
    }));
    GRID.concat(GRID2).forEach(id => { if (!seen.has(id)) { pages[1].push(id); seen.add(id); } });
    L = pages; F = {}; L.forEach(p => p.forEach(it => { if (typeof it !== 'string') F[it.f] = it; }));
  };
  const save = () => LS.set('ipad.layout', L);
  const folderIcon = f => {
    const a = el('div', 'app-icon folder'); a.dataset.f = f.f; a.setAttribute('role', 'button'); a.tabIndex = 0; a.setAttribute('aria-label', 'Cartella ' + f.n);
    a.innerHTML = `<div class="iw"><div class="icon fico">${f.a.slice(0, 9).map(id => `<i>${iconSVG(id)}</i>`).join('')}</div></div><span>${vfEsc(f.n)}</span>`;
    a.addEventListener('click', () => openFolder(f)); a.addEventListener('keydown', e => { if (e.key === 'Enter') openFolder(f); });
    return a;
  };
  const draw = () => grids.forEach((g, i) => g.replaceChildren(...L[i].map(it => typeof it === 'string' ? appIcon(it, true) : folderIcon(it))));
  const read = () => grids.map(g => [...g.children].map(c => c.dataset.f ? F[c.dataset.f] : c.dataset.id));

  /* cartella aperta: rinomina e (in modalità modifica) togli le app */
  const closeFolder = () => { if (!ov) return; const o = ov; ov = null; o.classList.remove('on'); setTimeout(() => o.remove(), 250); save(); draw(); };
  const openFolder = f => {
    if (ov || drag) return;
    ov = el('div', 'fov', `<div class="fbox"><input class="fname" maxlength="24" value="${vfEsc(f.n)}" aria-label="Nome cartella"><div class="fgrid"></div></div>`);
    $('#screen').append(ov); requestAnimationFrame(() => ov && ov.classList.add('on'));
    const grid = $('.fgrid', ov);
    const paint = () => {
      grid.innerHTML = '';
      f.a.forEach(id => {
        const a = appIcon(id, true); a.addEventListener('click', () => setTimeout(closeFolder, 60), true);
        if (edit) { const x = el('button', 'fx', '−'); x.title = 'Togli dalla cartella'; x.addEventListener('click', e => { e.stopPropagation(); f.a = f.a.filter(y => y !== id); L[1].push(id); if (!f.a.length) L = L.map(p => p.filter(it => it !== f)); save(); draw(); if (!f.a.length) closeFolder(); else paint(); }); a.append(x); }
        grid.append(a);
      });
    };
    paint();
    $('.fname', ov).addEventListener('input', e => { f.n = e.target.value.trim() || 'Cartella'; });
    ov.addEventListener('click', e => { if (e.target === ov) closeFolder(); });
  };

  /* modalità modifica: tocco prolungato → le icone tremano e si trascinano; su un'altra icona = cartella */
  const done = el('button', 'homedone', 'Fine'); done.hidden = true; home.append(done);
  const setEdit = f => { edit = f; home.classList.toggle('edit', f); done.hidden = !f; if (!f) { L = read(); save(); draw(); } };
  done.addEventListener('click', () => setEdit(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (ov) closeFolder(); else if (edit) setEdit(false); } });
  home.addEventListener('click', e => { if ((sup || (edit && !e.target.closest('.folder'))) && e.target.closest('.app-icon,.twg')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  const cancelMerge = () => { if (!drag) return; clearTimeout(drag.mtm); drag.mt = null; if (drag.merge) drag.merge.classList.remove('merge'); drag.merge = null; };
  const beginDrag = (ic, e) => {
    press = null; home.setPointerCapture(e.pointerId); home.classList.add('dragging');
    const r = ic.getBoundingClientRect(), g = ic.cloneNode(true); g.className = 'app-icon ghost'; g.style.width = r.width / scaleK + 'px';
    $('#screen').append(g); ic.classList.add('lifted');
    drag = { ic, g, w: r.width / scaleK, h: r.height / scaleK, mt: null, mtm: 0, merge: null, et: 0, sw: false, last: 0 };
    moveDrag(e);
  };
  const moveDrag = e => {
    const d = drag, s = $('#screen').getBoundingClientRect(), x = (e.clientX - s.left) / scaleK, y = (e.clientY - s.top) / scaleK;
    d.g.style.left = (x - d.w / 2) + 'px'; d.g.style.top = (y - d.h / 2) + 'px';
    if (x < 48 || x > 1132) { if (!d.et) d.et = setTimeout(() => { setPage(x < 48 ? 0 : 1); d.et = 0; d.sw = true; }, 650); } else { clearTimeout(d.et); d.et = 0; }
    const t = document.elementFromPoint(e.clientX, e.clientY), tg = t && t.closest('.icons .app-icon');
    if (!tg) return;
    if (tg === d.ic) { cancelMerge(); return; }
    const r = tg.getBoundingClientRect(), core = Math.abs(e.clientX - (r.left + r.width / 2)) < r.width * .26 && Math.abs(e.clientY - (r.top + r.height * .38)) < r.height * .26;
    if (core && !d.ic.dataset.f) { if (d.mt !== tg) { cancelMerge(); d.mt = tg; d.mtm = setTimeout(() => { d.merge = tg; tg.classList.add('merge'); }, 420); } return; }
    cancelMerge();
    if (Date.now() - d.last < 170) return;
    d.last = Date.now(); tg.parentNode.insertBefore(d.ic, e.clientX < r.left + r.width / 2 ? tg : tg.nextSibling);
  };
  const endDrag = () => {
    const d = drag; drag = null; clearTimeout(d.et); clearTimeout(d.mtm); d.g.remove(); d.ic.classList.remove('lifted'); home.classList.remove('dragging');
    const vg = grids[pg === 1 ? 1 : 0]; if (d.sw && d.ic.parentNode !== vg) vg.append(d.ic);
    const mg = d.merge; if (mg) mg.classList.remove('merge');
    L = read();
    if (mg) {
      const did = d.ic.dataset.id, tid = mg.dataset.f || mg.dataset.id;
      L = L.map(p => p.filter(it => it !== did));
      L.forEach(p => p.forEach((it, i) => { if (typeof it !== 'string' && it.f === tid) it.a.push(did); else if (it === tid) p[i] = { f: 'f' + Date.now(), n: 'Cartella', a: [tid, did] }; }));
    }
    F = {}; L.forEach(p => p.forEach(it => { if (typeof it !== 'string') F[it.f] = it; }));
    save(); draw(); sup = true; setTimeout(() => { sup = false; }, 350);
  };
  home.addEventListener('pointerdown', e => {
    const ic = e.target.closest('.icons .app-icon'); if (!ic || e.button > 0 || drag) return;
    press = { ic, x: e.clientX, y: e.clientY, id: e.pointerId, armed: false, t: edit ? 0 : setTimeout(() => { setEdit(true); sup = true; if (press) press.armed = true; }, 480) };
  });
  home.addEventListener('pointermove', e => {
    if (drag) { moveDrag(e); return; }
    if (!press || e.pointerId !== press.id) return;
    const d = Math.hypot(e.clientX - press.x, e.clientY - press.y);
    if ((edit || press.armed) && d > 5) beginDrag(press.ic, e); else if (!edit && d > 10) { clearTimeout(press.t); press = null; }
  });
  const up = () => { if (press) clearTimeout(press.t); press = null; if (drag) endDrag(); if (sup) setTimeout(() => { sup = false; }, 350); };
  home.addEventListener('pointerup', up); home.addEventListener('pointercancel', up);

  /* swipe tra le pagine, puntini, frecce */
  let sx = null, sy = null;
  home.addEventListener('pointerdown', e => { if (e.target.closest('textarea,input,button')) { sx = null; return; } sx = e.clientX; sy = e.clientY; });
  home.addEventListener('pointerup', e => { if (sx === null) return; const dx = (e.clientX - sx) / scaleK, dy = (e.clientY - sy) / scaleK; sx = null; if (!edit && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) setPage(pg + (dx < 0 ? 1 : -1)); });
  $$('.dots i', home).forEach((d, i) => d.addEventListener('click', () => setPage(i - 1)));
  addEventListener('keydown', e => { if (current || locked || ov || /INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'ArrowRight') setPage(pg + 1); if (e.key === 'ArrowLeft') setPage(pg - 1); });

  /* ---- pagina "Oggi": note rapide · prossimi voli · meteo del tuo scalo ---- */
  today.innerHTML = `<h2 class="today-h">Oggi</h2><div class="tgrid">
    <section class="twg"><h3>Note rapide<button class="twb" data-open="notes">Note ›</button></h3><textarea id="qnT" placeholder="Scrivi un appunto…" spellcheck="false"></textarea></section>
    <section class="twg" id="twF"></section><section class="twg" id="twW"></section></div>`;
  const qn = $('#qnT', today); qn.value = LS.get('ipad.qnote', ''); qn.addEventListener('input', () => LS.set('ipad.qnote', qn.value));
  today.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openApp(b.dataset.open, b); });
  const fmt = at => new Date(at).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const drawF = () => {
    const now = Date.now(), v = LS.get('ipad.vfly', {}), list = LS.get('ipad.flights', []).filter(f => !f.at || new Date(f.at).getTime() > now - 36e5).sort((a, b) => (a.at || '9') < (b.at || '9') ? -1 : 1).slice(0, 4);
    const plan = v.dep && v.dest ? `<div class="fl-r plan"><span><b>${vfEsc(v.dep)} → ${vfEsc(v.dest)}</b><em>Piano VATSIM attuale</em></span></div>` : '';
    $('#twF', today).innerHTML = `<h3>Prossimi voli<button class="twb" id="flAdd">＋</button></h3>${plan}` +
      (list.map(f => `<div class="fl-r"><span><b>${vfEsc(f.dep || '—')} → ${vfEsc(f.dest || '—')}</b><em>${vfEsc(f.call || '')}${f.call ? ' · ' : ''}${f.at ? fmt(f.at) : 'senza data'}</em></span><button class="twb" data-d="${f.id}" aria-label="Rimuovi">✕</button></div>`).join('') || (plan ? '' : '<p class="tw-empty">Nessun volo programmato. Tocca ＋ per aggiungerne uno.</p>')) +
      '<div class="fl-form" hidden><input id="flC" placeholder="Callsign"><input id="flA" placeholder="Da (ICAO)" maxlength="4"><input id="flB" placeholder="A (ICAO)" maxlength="4"><input id="flT" type="datetime-local"><button class="twb" id="flOk" style="grid-column:1/3">Aggiungi volo</button></div>';
  };
  $('#twF', today).addEventListener('click', e => {
    const t = e.target, root = $('#twF', today);
    if (t.id === 'flAdd') $('.fl-form', root).hidden = !$('.fl-form', root).hidden;
    else if (t.dataset.d) { LS.set('ipad.flights', LS.get('ipad.flights', []).filter(f => String(f.id) !== t.dataset.d)); drawF(); }
    else if (t.id === 'flOk') {
      const f = { id: Date.now(), call: $('#flC', root).value.trim().toUpperCase(), dep: $('#flA', root).value.trim().toUpperCase(), dest: $('#flB', root).value.trim().toUpperCase(), at: $('#flT', root).value };
      if (!f.dep || !f.dest) { toast('Voli', 'Inserisci aeroporto di partenza e di arrivo.', iconSVG('vfly')); return; }
      LS.set('ipad.flights', [...LS.get('ipad.flights', []), f]); drawF();
    }
  });
  const homeIc = () => String(LS.get('ipad.homeapt', '') || LS.get('ipad.vfly', {}).dep || 'LIRN').toUpperCase();
  const drawW = st => {
    const ic = homeIc(), c = LS.get('ipad.homewx', null), o = c && c.ic === ic ? vfMetar(c.metar) : null;
    const vis = o && (o.vis >= 9999 ? '10 km +' : o.vis !== undefined ? o.vis + ' m' : '—'), wind = o && o.wind ? (o.wind.dir === null ? 'var.' : String(o.wind.dir).padStart(3, '0') + '°') + ' ' + o.wind.spd + ' kt' + (o.wind.gust ? ' (raff. ' + o.wind.gust + ')' : '') : '—';
    $('#twW', today).innerHTML = `<h3>Meteo scalo<span><input class="aptin" maxlength="4" value="${ic}" aria-label="ICAO del tuo scalo"> <button class="twb" data-open="wxdec">ATIS ›</button></span></h3>` +
      (o ? `<div class="wbig">${Number.isFinite(o.temp) ? o.temp + '°' : '—'}<i class="cat ${o.cat}">${o.cat}</i></div><div class="wl">Vento ${wind}</div><div class="wl">Visibilità ${vis} · QNH ${o.qnh || '—'}</div><div class="wraw">${vfEsc(c.metar)}</div><div class="wl dim">Aggiornato ${new Date(c.ts).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}${st ? ' · ' + st : ''}</div>` : `<p class="tw-empty">${st || 'Caricamento…'}</p>`);
    const w = $('.w-weather', home);
    void w;
  };
  const loadW = async () => {
    const ic = homeIc();
    try { const j = await homeWxGet(ic); LS.set('ipad.homewx', { ic, metar: String(j.metar).split('\n')[0].trim(), ts: Date.now() }); drawW(); }
    catch (e) { drawW('meteo non raggiungibile'); }
  };
  $('#twW', today).addEventListener('change', e => { if (e.target.classList.contains('aptin')) { const v = e.target.value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(v)) { LS.set('ipad.homeapt', v); drawW('Caricamento…'); loadW(); } } });

  homeApi = { reset() { L = null; normalize(); save(); draw(); } };
  normalize(); draw(); drawF(); drawW(); loadW(); setInterval(loadW, 15 * 60000); setPage(0);
}

/* ----------------------------- MOTORE DI SCACCHI ----------------------------- */
/* Nessuna dipendenza dal DOM. Scacchiera: 64 caselle, indice = riga*8 + colonna, riga 0 = ottava traversa (come nel FEN).
   Pezzi: 1 pedone, 2 cavallo, 3 alfiere, 4 torre, 5 donna, 6 re · positivo = bianco, negativo = nero.
   Arrocco: bit 1 = O-O bianco, 2 = O-O-O bianco, 4 = O-O nero, 8 = O-O-O nero. */
