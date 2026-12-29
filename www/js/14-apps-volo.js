/* ==========================================================================
   Carte, Peso e bilanciamento, Prestazioni, Logbook, Calcolatori
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

function buildCharts(root) {
  root.classList.add('efb', 'xa');
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Carte</h1><span class="sub">SID · STAR · approcci · salvate in questo browser (IndexedDB)</span></div>
    <div class="rctl"><input class="search" id="cQ" placeholder="ICAO (filtro / nuove carte)" autocomplete="off"><select id="cT"><option>SID</option><option>STAR</option><option>IAP</option><option>ADC</option><option>Altro</option></select><button class="btn" id="cAdd">Aggiungi file</button><input type="file" id="cF" accept="application/pdf,image/*" multiple hidden></div></header>
    <div class="efb-body"><div class="xsplit"><div class="group" id="cL"></div><div class="cview" id="cV"><p class="sub" style="padding:24px">Seleziona una carta dalla lista.</p></div></div></div>`;
  const db = xidb('charts'); let list = [], sel = null, url = null;
  const render = () => {
    const q = $('#cQ', root).value.trim().toUpperCase();
    const items = list.filter(c => !q || c.icao.includes(q)).sort((a, b) => a.icao.localeCompare(b.icao) || a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
    $('#cL', root).innerHTML = items.length ? items.map(c => `<div class="row tap${String(c.id) === sel ? ' sel' : ''}" data-id="${c.id}"><div class="rt"><b>${vfEsc(c.icao)} · ${vfEsc(c.type)}</b><span>${vfEsc(c.name)} · ${Math.round(c.size / 1024)} KB</span></div><button class="icbtn" data-del="${c.id}" style="position:static;color:#ff453a">✕</button></div>`).join('') : '<div class="nempty" style="padding:24px">Nessuna carta salvata</div>';
  };
  const reload = () => db.all().then(l => { list = l; render(); }).catch(() => { $('#cL', root).innerHTML = '<div class="nempty" style="padding:24px">IndexedDB non disponibile</div>'; });
  $('#cL', root).addEventListener('click', async e => {
    const d = e.target.closest('[data-del]');
    if (d) { e.stopPropagation(); await db.del(list.find(c => String(c.id) === d.dataset.del).id); if (sel === d.dataset.del) { sel = null; $('#cV', root).innerHTML = ''; } return reload(); }
    const r = e.target.closest('[data-id]'); if (!r) return;
    const c = list.find(x => String(x.id) === r.dataset.id); sel = r.dataset.id;
    if (url) URL.revokeObjectURL(url); url = c.blob ? URL.createObjectURL(c.blob) : null; const src = url || c.url;
    $('#cV', root).innerHTML = (c.blob ? c.blob.type : c.mime || '').startsWith('image') ? `<img src="${src}" alt="">` : `<iframe src="${src}" title="${vfEsc(c.name)}"></iframe>`;
    render();
  });
  $('#cQ', root).addEventListener('input', render);
  $('#cAdd', root).onclick = () => $('#cF', root).click();
  $('#cF', root).addEventListener('change', async e => {
    const t = $('#cT', root).value, q = $('#cQ', root).value.trim().toUpperCase();
    for (const f of e.target.files) {
      const g = (f.name.toUpperCase().match(/(?:^|[^A-Z])([A-Z]{4})(?:[^A-Z]|$)/) || [])[1];
      await db.put({ id: Date.now() + Math.random(), icao: /^[A-Z]{4}$/.test(q) ? q : (g || 'ALTRO'), type: t, name: f.name, blob: f, size: f.size, ts: Date.now() });
    }
    e.target.value = ''; reload();
  });
  reload();
  return { destroy() { if (url) URL.revokeObjectURL(url); } };
}

/* ---------------------------- PESO E BILANCIAMENTO --------------------------- */
const WB_DEF = { sel: 0, acs: [{ n: 'Cessna 172S (esempio)', st: [['Vuoto (BEW)', 38.96, 1663], ['Pilota + passeggero ant.', 37, 340], ['Passeggeri post.', 73, 0], ['Bagaglio', 95, 20], ['Carburante', 48, 264]], env: '35,1500 35,1950 41,2550 47.3,2550 47.3,1500' }] };
function buildWB(root) {
  root.classList.add('efb', 'xa');
  const S = LS.get('ipad.wb', null) || JSON.parse(JSON.stringify(WB_DEF)); if (!S.acs || !S.acs[S.sel]) S.sel = 0;
  const A = () => S.acs[S.sel], save = () => LS.set('ipad.wb', S);
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Peso e bilanciamento</h1><span class="sub">Unità coerenti (lb e pollici, oppure kg e m). I valori d'esempio vanno sostituiti con quelli del tuo POH/AFM.</span></div>
    <div class="rctl"><select id="wA"></select><button class="btn ghost" id="wN">Duplica</button><button class="btn ghost" id="wD">Elimina</button></div></header>
    <div class="efb-body"><div class="xg2"><div class="card" id="wT"></div><div class="card" id="wR"></div></div></div>`;
  const fillSel = () => { $('#wA', root).innerHTML = S.acs.map((a, i) => `<option value="${i}"${i === S.sel ? ' selected' : ''}>${vfEsc(a.n)}</option>`).join(''); };
  const table = () => {
    $('#wT', root).innerHTML = `<h3>Carico</h3><label>Nome aeromobile<input data-f="n" value="${vfEsc(A().n)}"></label><div class="wrow2 wh"><span>Stazione</span><span>Braccio</span><span>Peso</span><span></span></div>
      ${A().st.map((s, i) => `<div class="wrow2"><input data-i="${i}" data-c="0" value="${vfEsc(s[0])}"><input data-i="${i}" data-c="1" value="${s[1]}" inputmode="decimal"><input data-i="${i}" data-c="2" value="${s[2]}" inputmode="decimal"><button class="icbtn" data-rm="${i}" style="position:static;color:#ff453a">✕</button></div>`).join('')}
      <button class="btn ghost" id="wAdd" style="margin:6px 0 14px">+ Stazione</button><label>Inviluppo (braccio,peso separati da spazio)<input data-f="env" value="${vfEsc(A().env)}"></label>`;
  };
  const inEnv = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const calc = () => {
    const st = A().st, W = st.reduce((s, r) => s + r[2], 0), M = st.reduce((s, r) => s + r[1] * r[2], 0), cg = M / W;
    const poly = A().env.trim().split(/\s+/).map(p => p.split(',').map(parseFloat)).filter(p => p.length === 2 && p.every(Number.isFinite));
    const ok = poly.length > 2 && Number.isFinite(cg) ? inEnv([cg, W], poly) : null;
    const xs = poly.map(p => p[0]).concat(cg), ys = poly.map(p => p[1]).concat(W);
    const x0 = Math.min(...xs) - 1, x1 = Math.max(...xs) + 1, y0 = Math.min(...ys) * .95, y1 = Math.max(...ys) * 1.03;
    const X = x => 40 + (x - x0) / (x1 - x0) * 320, Y = y => 260 - (y - y0) / (y1 - y0) * 240;
    $('#wR', root).innerHTML = `<h3>Risultato</h3><div class="res">${xr('Peso totale', xnum(W, 1))}${xr('Momento totale', xnum(M, 1))}${xr('Baricentro (braccio)', xnum(cg, 2))}${xr('Stato', ok === null ? 'Inviluppo non definito' : ok ? '<span style="color:#30d158">Dentro l\'inviluppo</span>' : '<span style="color:#ff453a">FUORI inviluppo</span>')}</div>
      <svg viewBox="0 0 380 290" class="wsvg"><polygon points="${poly.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="rgba(10,132,255,.18)" stroke="#0a84ff" stroke-width="2"/><path d="M40 20V260H360" fill="none" stroke="currentColor" opacity=".5"/>
      <circle cx="${X(cg)}" cy="${Y(W)}" r="7" fill="${ok === false ? '#ff453a' : '#30d158'}"/><g font-size="11" fill="currentColor"><text x="40" y="276">${xnum(x0, 1)}</text><text x="330" y="276">${xnum(x1, 1)}</text><text x="4" y="264">${xnum(y0)}</text><text x="4" y="24">${xnum(y1)}</text></g></svg>`;
  };
  const tb = $('#wT', root);
  tb.addEventListener('input', e => {
    const t = e.target, f = t.dataset.f;
    if (f) A()[f] = t.value; else if (t.dataset.i) A().st[+t.dataset.i][+t.dataset.c] = t.dataset.c === '0' ? t.value : (parseFloat(t.value.replace(',', '.')) || 0);
    save(); calc();
  });
  tb.addEventListener('change', fillSel);
  tb.addEventListener('click', e => {
    if (e.target.dataset.rm !== undefined) { A().st.splice(+e.target.dataset.rm, 1); save(); table(); calc(); }
    if (e.target.id === 'wAdd') { A().st.push(['Nuova stazione', 0, 0]); save(); table(); }
  });
  $('#wA', root).onchange = e => { S.sel = +e.target.value; save(); table(); calc(); };
  $('#wN', root).onclick = () => { const c = JSON.parse(JSON.stringify(A())); c.n += ' (copia)'; S.acs.push(c); S.sel = S.acs.length - 1; save(); fillSel(); table(); calc(); };
  $('#wD', root).onclick = () => { if (S.acs.length < 2) return; S.acs.splice(S.sel, 1); S.sel = 0; save(); fillSel(); table(); calc(); };
  fillSel(); table(); calc();
}

/* -------------------------------- PRESTAZIONI -------------------------------- */
const PF = {
  A320: { n: 'Airbus A320 (indicativo)', W: 66000, v2: 142, dv: 3, tod: 2100, Wl: 62000, vref: 133, ld: 1500, mtow: 78000, mlw: 66000, m: 1.67 },
  B738: { n: 'Boeing 737-800 (indicativo)', W: 70000, v2: 146, dv: 3, tod: 2200, Wl: 60000, vref: 138, ld: 1450, mtow: 79000, mlw: 65300, m: 1.67 },
  C172: { n: 'Cessna 172S (indicativo)', W: 1157, v2: 59, dv: 4, tod: 500, Wl: 1157, vref: 65, ld: 410, mtow: 1157, mlw: 1157, m: 1, ga: 1 }
};
function buildPerf(root) {
  const S = Object.assign({ ac: 'A320', ref: {}, tW: 64000, tL: 2800, tE: 294, tQ: 1013, tT: 15, tR: 24, tWd: 240, tWs: 8, tSl: 0, tS: 1,
    lW: 58000, lL: 2400, lE: 294, lQ: 1013, lT: 15, lR: 24, lWd: 240, lWs: 8, lSl: 0, lS: 1 }, LS.get('ipad.perf', {}));
  const ref = () => Object.assign({}, PF[S.ac], S.ref[S.ac] || {});
  const sigma = (e, q, t) => (q * (1 - 2.25577e-5 * e * .3048) ** 5.25588 / 1013.25) / ((t + 273.15) / 288.15);
  const acSel = xs(S, 'Aeromobile', 'ac', Object.entries(PF).map(([k, v]) => [k, v.n]));
  const common = (p, sfOpts) => `${xf(S, 'Peso (kg)', p + 'W')}${xf(S, p === 't' ? 'TORA (m)' : 'LDA (m)', p + 'L')}${xf(S, 'Elevazione pista (ft)', p + 'E')}${xf(S, 'QNH (hPa)', p + 'Q')}${xf(S, 'Temperatura (°C)', p + 'T')}${xf(S, 'Pista (es. 16)', p + 'R')}${xf(S, 'Vento da (°)', p + 'Wd')}${xf(S, 'Vento (kt)', p + 'Ws')}${xf(S, 'Pendenza % (+ salita)', p + 'Sl')}${xs(S, 'Superficie', p + 'S', sfOpts)}`;
  const env = p => { const n = k => xn(S, p + k), sig = sigma(n('E'), n('Q'), n('T')), rh = n('R') <= 36 ? n('R') * 10 : n('R'), a = vfRad(n('Wd') - rh); return { sig, hw: n('Ws') * Math.cos(a), xw: n('Ws') * Math.sin(a), sl: n('Sl') || 0, sf: n('S') || 1, W: n('W'), L: n('L') }; };
  const bis = (f, lo, hi, L) => { if (f(hi) <= L) return hi; if (f(lo) > L) return NaN; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) > L) hi = m; else lo = m; } return lo; };
  const wind = (hw, v) => { const c = hw >= 0 ? hw * .5 : hw * 1.5; return Math.max(.5, ((v - c) / v) ** 2); };
  const views = {
    to: (body, again) => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Decollo</h3><div class="fg">${acSel}<span></span>${common('t', [[1, 'Asciutta'], [1.1, 'Bagnata'], [1.25, 'Contaminata']])}</div></div><div class="card"><h3>Risultati</h3><div class="res" id="xo"></div><p class="sub">Modello semplificato per simulazione e studio: non per voli reali.</p></div></div>`;
      const calc = () => {
        const a = ref(), e = env('t'), vr0 = a.v2 - a.dv;
        const tod = W => { const v = vr0 * Math.sqrt(W / a.W) / Math.sqrt(e.sig); return a.tod * (W / a.W) ** 1.8 / e.sig * wind(e.hw, v) * Math.max(.7, 1 + (e.sl > 0 ? .1 : .04) * e.sl) * e.sf; };
        const d = tod(e.W), mx = bis(tod, a.W * .4, a.mtow, e.L), v2 = a.v2 * Math.sqrt(e.W / a.W), vr = v2 - a.dv, v1 = a.ga ? NaN : vr - (e.sf > 1.2 ? 15 : e.sf > 1 ? 8 : 2);
        const pa = 145366.45 * (1 - (xn(S, 'tQ') * (1 - 2.25577e-5 * xn(S, 'tE') * .3048) ** 5.25588 / 1013.25) ** .190284), da = pa + 120 * (xn(S, 'tT') - (15 - 1.98 * pa / 1000));
        const st = e.W > a.mtow ? ['Peso oltre MTOW', 'warn'] : d <= e.L ? ['Pista sufficiente', 'ok'] : ['Pista INSUFFICIENTE', 'bad'];
        $('#xo', body).innerHTML = xr('Quota di densità', xnum(da) + ' ft') + xr('Vento frontale / traverso', `${xnum(e.hw)} / ${xnum(Math.abs(e.xw))} kt${e.hw < 0 ? ' (in coda)' : ''}`) +
          (a.ga ? '' : xr('V1', xnum(v1) + ' kt')) + xr('VR', xnum(vr) + ' kt') + xr('V2', xnum(v2) + ' kt') + xr('Distanza di decollo richiesta', xnum(d) + ' m') + xr('Margine sulla TORA', xnum(e.L - d) + ' m') +
          xr('Peso max per questa pista', Number.isFinite(mx) ? xnum(mx) + ' kg' : 'pista troppo corta') + xr('Esito', `<span style="color:${st[1] === 'ok' ? '#30d158' : '#ff453a'}">${st[0]}</span>`);
      };
      xBind(body, S, k => { if (k === 'ac') { S.tW = S.lW = Math.round(ref().Wl); LS.set('ipad.perf', S); again(); } else calc(); }, 'ipad.perf'); calc();
    },
    ld: (body, again) => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Atterraggio</h3><div class="fg">${acSel}<span></span>${common('l', [[1, 'Asciutta'], [1.15, 'Bagnata'], [1.4, 'Contaminata']])}</div></div><div class="card"><h3>Risultati</h3><div class="res" id="xo"></div><p class="sub">La distanza richiesta applica il margine del tipo (1,67 per i jet commerciali).</p></div></div>`;
      const calc = () => {
        const a = ref(), e = env('l');
        const ld = W => { const v = a.vref * Math.sqrt(W / a.Wl) / Math.sqrt(e.sig); return a.ld * (W / a.Wl) / e.sig * wind(e.hw, v) * (1 - (e.sl > 0 ? .03 : .05) * e.sl) * e.sf; };
        const d = ld(e.W), req = d * a.m, mx = bis(w => ld(w) * a.m, a.Wl * .4, a.mlw, e.L), vf = a.vref * Math.sqrt(e.W / a.Wl);
        const st = e.W > a.mlw ? ['Peso oltre MLW', 'bad'] : req <= e.L ? ['Pista sufficiente', 'ok'] : ['Pista INSUFFICIENTE', 'bad'];
        $('#xo', body).innerHTML = xr('VREF', xnum(vf) + ' kt') + xr('Vento frontale / traverso', `${xnum(e.hw)} / ${xnum(Math.abs(e.xw))} kt${e.hw < 0 ? ' (in coda)' : ''}`) + xr('Distanza di atterraggio', xnum(d) + ' m') +
          xr('Distanza richiesta (con margine)', xnum(req) + ' m') + xr('Margine sulla LDA', xnum(e.L - req) + ' m') + xr('Peso max per questa pista', Number.isFinite(mx) ? xnum(mx) + ' kg' : 'pista troppo corta') +
          xr('Esito', `<span style="color:${st[1] === 'ok' ? '#30d158' : '#ff453a'}">${st[0]}</span>`);
      };
      xBind(body, S, k => { if (k === 'ac') { S.tW = S.lW = Math.round(ref().Wl); LS.set('ipad.perf', S); again(); } else calc(); }, 'ipad.perf'); calc();
    },
    rf: (body, again) => {
      const F = [['W', 'Peso rif. decollo (kg)'], ['v2', 'V2 rif. (kt IAS)'], ['dv', 'V2 − VR (kt)'], ['tod', 'Decollo rif. ISA SL (m)'], ['Wl', 'Peso rif. atterraggio (kg)'], ['vref', 'VREF rif. (kt)'], ['ld', 'Atterraggio rif. (m)'], ['mtow', 'MTOW (kg)'], ['mlw', 'MLW (kg)'], ['m', 'Margine distanza richiesta']], a = ref();
      body.innerHTML = `<div class="card" style="max-width:760px"><h3>Dati di riferimento · ${vfEsc(a.n)}</h3><div class="fg">${F.map(([k, l]) => `<label>${l}<input data-r="${k}" value="${a[k]}" inputmode="decimal"></label>`).join('')}</div><button class="btn ghost" id="pRs">Ripristina valori predefiniti</button><p class="sub">Inserisci i dati del tuo aeromobile (AFM/FCOM): le stime di decollo e atterraggio si scalano da questi riferimenti.</p></div>`;
      $$('[data-r]', body).forEach(i => i.addEventListener('input', () => { (S.ref[S.ac] = S.ref[S.ac] || {})[i.dataset.r] = parseFloat(i.value.replace(',', '.')) || 0; LS.set('ipad.perf', S); }));
      $('#pRs', body).onclick = () => { delete S.ref[S.ac]; LS.set('ipad.perf', S); again(); };
    }
  };
  return xShell(root, 'Prestazioni', 'V1 · VR · V2 · distanze di decollo e atterraggio', [['to', 'Decollo'], ['ld', 'Atterraggio'], ['rf', 'Dati']], views);
}

/* --------------------------------- LOGBOOK ---------------------------------- */
function buildLogbook(root) {
  root.classList.add('efb', 'xa');
  let L = LS.get('ipad.logbook', []); const save = () => LS.set('ipad.logbook', L);
  const hm = m => `${Math.floor(m / 60)}:${pad2(m % 60)}`;
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Logbook</h1><span class="sub" id="lbSub"></span></div><div class="rctl"><button class="btn ghost" id="lbImp">Importa da OOOI</button><button class="btn ghost" id="lbCsv">Esporta CSV</button></div></header>
    <div class="efb-body"><div class="xg2"><div class="card"><h3>Nuovo volo</h3><div class="fg"><label>Data<input id="lbD" type="date"></label><label>Callsign<input id="lbC" class="up"></label><label>Aeromobile<input id="lbA"></label><label>Blocco (h:mm)<input id="lbB" placeholder="1:35"></label><label>Da<input id="lbF" maxlength="4"></label><label>A<input id="lbT" maxlength="4"></label><label class="span2">Note<input id="lbN"></label></div><button class="btn wide" id="lbAdd">Aggiungi</button></div>
    <div class="card"><h3>Totali</h3><div class="res" id="lbTot"></div></div></div><div class="group" id="lbL" style="margin-top:20px"></div></div>`;
  $('#lbD', root).value = new Date().toISOString().slice(0, 10);
  const render = () => {
    const tot = L.reduce((s, r) => s + r.min, 0), m30 = L.filter(r => Date.now() - new Date(r.d) < 30 * 864e5).reduce((s, r) => s + r.min, 0), by = {};
    L.forEach(r => { by[r.ac || '—'] = (by[r.ac || '—'] || 0) + r.min; });
    $('#lbSub', root).textContent = `${L.length} voli · ${hm(tot)} ore totali`;
    $('#lbTot', root).innerHTML = xr('Ore totali', hm(tot)) + xr('Voli', L.length) + xr('Ultimi 30 giorni', hm(m30)) + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => xr(vfEsc(k), hm(v))).join('');
    $('#lbL', root).innerHTML = L.length ? [...L].sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id).map(r => `<div class="row"><div class="rt"><b>${vfEsc(r.call || '—')} · ${vfEsc(r.dep || '—')} → ${vfEsc(r.dest || '—')}</b><span>${r.d} · ${vfEsc(r.ac || '—')}${r.note ? ' · ' + vfEsc(r.note) : ''}</span></div><div class="rr"><span class="wtime sm">${hm(r.min)}</span> <button class="icbtn" data-del="${r.id}" style="position:static;color:#ff453a">✕</button></div></div>`).join('') : '<div class="nempty" style="padding:24px">Nessun volo registrato</div>';
  };
  $('#lbAdd', root).onclick = () => {
    const b = $('#lbB', root).value.trim(), m = b.includes(':') ? (parseInt(b) * 60 + (parseInt(b.split(':')[1]) || 0)) : Math.round((parseFloat(b.replace(',', '.')) || 0) * 60);
    if (!m) { toast('Logbook', 'Inserisci il tempo di blocco (es. 1:35).', iconSVG('logbook')); return; }
    L.push({ id: Date.now(), d: $('#lbD', root).value, call: $('#lbC', root).value.toUpperCase(), ac: $('#lbA', root).value, dep: $('#lbF', root).value.toUpperCase(), dest: $('#lbT', root).value.toUpperCase(), min: m, note: $('#lbN', root).value });
    save(); render();
  };
  $('#lbImp', root).onclick = () => {
    const v = LS.get('ipad.vfly', {}), g = v.log || {}, a = g.out && g.in ? [g.out, g.in] : g.off && g.on ? [g.off, g.on] : null;
    if (!a) { toast('Logbook', 'Nel registro OOOI mancano gli orari (Out/In oppure Off/On).', iconSVG('logbook')); return; }
    const r = { id: Date.now(), d: new Date(a[0]).toISOString().slice(0, 10), call: v.call || '', ac: v.ac || '', dep: v.dep || '', dest: v.dest || '', min: Math.max(1, Math.round((a[1] - a[0]) / 60000)), note: 'Da registro OOOI' };
    if (L.some(x => x.d === r.d && x.min === r.min && x.call === r.call && x.note === r.note)) { toast('Logbook', 'Volo già importato.', iconSVG('logbook')); return; }
    L.push(r); save(); render(); toast('Logbook', `Importato: ${r.call || 'volo'} ${hm(r.min)}`, iconSVG('logbook'));
  };
  $('#lbCsv', root).onclick = () => xdl('logbook.csv', 'Data,Callsign,Aeromobile,Da,A,Minuti,Note\n' + L.map(r => [r.d, r.call, r.ac, r.dep, r.dest, r.min, '"' + String(r.note || '').replace(/"/g, '""') + '"'].join(',')).join('\n'), 'text/csv');
  $('#lbL', root).addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) { L = L.filter(r => String(r.id) !== d.dataset.del); save(); render(); } });
  render();
}

/* ------------------------------ CALCOLATORI NAV ------------------------------ */
function buildNavCalc(root) {
  root.classList.add('efb', 'xa');
  root.innerHTML = '<header class="efb-head"><div><h1 class="lt">Calcolatori</h1><span class="sub">Navigazione · conversioni</span></div></header><div class="efb-body"><div class="cards3" id="xcg"></div></div>';
  const box = $('#xcg', root), isa = pa => 15 - 1.98 * pa / 1000;
  const calcs = [
    ['QNH · QFE · quota di densità', [['Elevazione (ft)', 0], ['QNH (hPa)', 1013], ['Temperatura (°C)', 15]], ([e, q, t]) => {
      const qfe = q * (1 - 2.25577e-5 * e * .3048) ** 5.25588, pa = 145366.45 * (1 - (qfe / 1013.25) ** .190284), da = pa + 120 * (t - isa(pa));
      return [['QFE', xnum(qfe, 1) + ' hPa'], ['Quota pressione', xnum(pa) + ' ft'], ['Quota di densità', xnum(da) + ' ft'], ['Scarto da ISA', xnum(t - isa(pa), 1) + ' °C']];
    }],
    ['Punto di discesa (TOD)', [['Quota attuale (ft)', 36000], ['Quota target (ft)', 3000], ['Velocità al suolo (kt)', 450], ['Angolo (°)', 3]], ([a, b, g, d]) => {
      const nm = (a - b) / (6076.12 * Math.tan(vfRad(d)));
      return [['Distanza TOD', xnum(nm, 1) + ' NM'], ['Regola 3 NM/1000 ft', xnum((a - b) / 1000 * 3, 1) + ' NM'], ['Rateo di discesa', xnum(g * 101.27 * Math.tan(vfRad(d))) + ' ft/min'], ['Tempo', xnum(nm / g * 60, 1) + ' min']];
    }],
    ['Vento al traverso', [['Prua pista (°)', 160], ['Vento da (°)', 210], ['Vento (kt)', 20], ['Raffica (kt)', 0]], ([r, d, s, g]) => {
      const a = vfRad(d - (r <= 36 ? r * 10 : r)), mx = g > s ? g : s;
      return [['Frontale / coda', xnum(s * Math.cos(a)) + ' kt'], ['Traverso', xnum(Math.abs(s * Math.sin(a))) + ' kt ' + (Math.sin(a) >= 0 ? 'da destra' : 'da sinistra')], ['Traverso max (raffica)', xnum(Math.abs(mx * Math.sin(a))) + ' kt']];
    }]
  ];
  const lin = f => [v => v * f, v => v / f];
  const convs = [
    ['Massa', [['kg', v => v, v => v], ['lb', ...lin(.45359237)]]], ['Distanza', [['NM', ...lin(1852)], ['km', ...lin(1000)], ['mi', ...lin(1609.344)], ['ft', ...lin(.3048)], ['m', ...lin(1)]]],
    ['Velocità', [['kt', ...lin(.514444)], ['km/h', ...lin(.277778)], ['mph', ...lin(.44704)], ['m/s', ...lin(1)]]], ['Pressione', [['hPa', ...lin(1)], ['inHg', ...lin(33.8639)]]],
    ['Temperatura', [['°C', v => v, v => v], ['°F', v => (v - 32) * 5 / 9, v => v * 9 / 5 + 32], ['K', v => v - 273.15, v => v + 273.15]]], ['Carburante (0,80 kg/L)', [['litri', ...lin(1)], ['kg', ...lin(1.25)]]]
  ];
  calcs.forEach(([t, F, fn]) => {
    const c = el('div', 'card', `<h3>${t}</h3>${F.map(([l, d], i) => `<label>${l}<input data-i="${i}" value="${d}" inputmode="decimal"></label>`).join('')}<div class="res"></div>`);
    const run = () => { const v = $$('input', c).map(i => parseFloat(i.value.replace(',', '.'))); $('.res', c).innerHTML = v.every(Number.isFinite) ? fn(v).map(([a, b]) => xr(a, b)).join('') : xr('Valori', 'non validi'); };
    c.addEventListener('input', run); box.append(c); run();
  });
  convs.forEach(([t, U]) => {
    const c = el('div', 'card', `<h3>${t}</h3>${U.map(([l], i) => `<label>${l}<input data-u="${i}" inputmode="decimal"></label>`).join('')}`), I = $$('input', c);
    c.addEventListener('input', e => { const i = +e.target.dataset.u, v = parseFloat(e.target.value.replace(',', '.')); if (!Number.isFinite(v)) return; const b = U[i][1](v); I.forEach((x, j) => { if (j !== i) x.value = String(+U[j][2](b).toPrecision(7)); }); });
    I[0].value = '1'; I[0].dispatchEvent(new Event('input', { bubbles: true })); box.append(c);
  });
}

/* ---------------------------------- FRASARIO --------------------------------- */
