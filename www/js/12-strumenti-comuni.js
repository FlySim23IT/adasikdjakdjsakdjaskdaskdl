/* ==========================================================================
   Helper condivisi dalle app di volo, icone extra, dati geografici
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ===================== NUOVE APP: VOLO · STRUMENTI · EXTRA ===================== */
const xr = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
const xnum = (v, d = 0) => Number.isFinite(v) ? v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const xf = (S, l, k, o = '') => `<label>${l}<input data-k="${k}" value="${vfEsc(S[k] ?? '')}" inputmode="decimal" autocomplete="off" ${o}></label>`;
const xs = (S, l, k, opts) => `<label>${l}<select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(S[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
const xn = (S, k) => parseFloat(String(S[k]).replace(',', '.'));
const xBind = (body, S, f, key) => $$('[data-k]', body).forEach(i => i.addEventListener('input', () => { S[i.dataset.k] = i.value; if (key) LS.set(key, S); f(i.dataset.k); }));
const xdl = (name, text, type = 'application/json') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
const xidbLocal = st => {
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('ipad-sim', 3); r.onupgradeneeded = () => ['charts', 'draw', 'music', 'forms'].forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const tx = (m, f) => open().then(db => new Promise((ok, no) => { const t = db.transaction(st, m), q = f(t.objectStore(st)); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }));
  return { all: () => tx('readonly', s => s.getAll()), get: k => tx('readonly', s => s.get(k)), put: v => tx('readwrite', s => s.put(v)), del: k => tx('readwrite', s => s.delete(k)) };
};
const xidbSrv = st => {
  const u = id => `/api/files/${st}/${encodeURIComponent(id)}`, chk = r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r; };
  return {
    all: () => fetch(`/api/files/${st}`).then(r => r.json()).then(L => L.map(x => Object.assign({ id: x.id, url: u(x.id) }, x.meta))),
    get: k => fetch(u(k)).then(async r => r.ok ? Object.assign({ id: k }, await r.json()) : undefined),
    put: v => { const { blob, id, ...m } = v, meta = blob ? Object.assign(m, { mime: blob.type }) : { json: 1 }, body = blob || JSON.stringify(m); return fetch(u(id), { method: 'PUT', headers: { 'X-Meta': encodeURIComponent(JSON.stringify(meta)) }, body }).then(chk); },
    del: k => fetch(u(k), { method: 'DELETE' }).then(chk)
  };
};
const xidb = st => {
  if (!SRV) return xidbLocal(st);
  const s = xidbSrv(st), l = xidbLocal(st); let mig = null;
  const migrate = () => mig || (mig = LS.get('ipad.idbmig:' + st, 0) ? Promise.resolve() : l.all().then(async L => { for (const v of L) await s.put(v); LS.set('ipad.idbmig:' + st, 1); }).catch(() => {}));
  return { all: () => migrate().then(() => s.all()), get: k => migrate().then(() => s.get(k)), put: v => s.put(v), del: k => s.del(k) };
};
function xShell(root, title, sub, tabs, views) {
  root.classList.add('efb', 'xa');
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">${title}</h1><span class="sub">${sub}</span></div>${tabs.length > 1 ? `<div class="seg">${tabs.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div>` : ''}</header><div class="efb-body"></div>`;
  const body = $('.efb-body', root); let off = null;
  const show = k => { if (off) off(); body.scrollTop = 0; off = views[k](body, () => show(k)) || null; $$('.seg button', root).forEach(b => b.classList.toggle('on', b.dataset.t === k)); };
  $$('.seg button', root).forEach(b => b.onclick = () => show(b.dataset.t));
  show(tabs[0][0]);
  return { destroy() { if (off) off(); } };
}
function extraIcons(bg, FONT) {
  const T = (x, y, s, t, c = '#fff') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="700" fill="${c}" ${FONT}>${t}</text>`;
  return {
    tiktok: bg('#161616', '#000') + ['#25f4ee:-2:2', '#fe2c55:2:-2', '#ffffff:0:0'].map(x => { const [c, dx, dy] = x.split(':'); return `<path d="M54 20V60A12 12 0 1 1 42 48M54 20C55 30 62 36 72 37" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" transform="translate(${dx} ${dy})"/>`; }).join(''),
    games: bg('#7b5cff', '#2d1fa8') + '<rect x="16" y="16" width="30" height="30" rx="7" fill="#ffd60a"/><text x="31" y="39" text-anchor="middle" font-size="19" font-weight="800" fill="#7a5a00" ' + FONT + '>2</text><g fill="#fff"><rect x="54" y="16" width="30" height="30" rx="7" opacity=".95"/></g><g fill="#2d1fa8"><circle cx="63" cy="25" r="3"/><circle cx="75" cy="25" r="3"/><circle cx="69" cy="31" r="3"/><circle cx="63" cy="37" r="3"/><circle cx="75" cy="37" r="3"/></g><rect x="16" y="54" width="30" height="30" rx="7" fill="#30d158"/><path d="M24 70h14M31 63v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="54" y="54" width="30" height="30" rx="7" fill="#ff453a"/><text x="69" y="77" text-anchor="middle" font-size="22" fill="#fff" ' + FONT + '>♞</text>',
    radio: bg('#ff375f', '#b4122f') + '<rect x="18" y="38" width="64" height="44" rx="9" fill="#fff"/><circle cx="38" cy="60" r="12" fill="#ff375f"/><path d="M56 52H72M56 62H72M56 72H66" stroke="#b4122f" stroke-width="4" stroke-linecap="round"/><path d="M30 38L64 16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    radar: bg('#0b2a1a', '#031208') + '<g fill="none" stroke="#30d158" stroke-width="2.5"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="20"/><path d="M50 14V86M14 50H86" opacity=".4"/></g><path d="M50 50L78 28" stroke="#9dffb4" stroke-width="3" stroke-linecap="round"/><circle cx="66" cy="62" r="4" fill="#ffd60a"/><circle cx="34" cy="38" r="3.4" fill="#5ac8fa"/>',
    charts: bg('#ffd60a', '#ff9f0a') + '<rect x="24" y="14" width="52" height="72" rx="6" fill="#fff"/><path d="M32 70C40 50 52 56 60 36 64 28 66 26 68 24" fill="none" stroke="#0a84ff" stroke-width="3.4" stroke-linecap="round"/><circle cx="32" cy="70" r="4" fill="#ff453a"/><path d="M32 28H58M32 38H50" stroke="#c7c7cc" stroke-width="3" stroke-linecap="round"/>',
    wb: bg('#6e6cf0', '#35338f') + '<path d="M50 30V74M34 78H66" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M20 38L80 30" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M14 52H34L24 40ZM66 52H86L76 40Z" fill="#ffd60a"/>',
    perf: bg('#ff6b4a', '#b3171a') + '<path d="M22 70A30 30 0 1 1 78 70" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M50 56L68 34" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="56" r="6" fill="#fff"/>' + T(50, 88, 13, 'V1 VR V2'),
    logbook: bg('#8a5a2b', '#4a2c10') + '<rect x="22" y="16" width="56" height="68" rx="6" fill="#f3e3c3"/><rect x="22" y="16" width="10" height="68" rx="3" fill="#2a1608"/><path d="M40 34H70M40 46H70M40 58H60" stroke="#a37a45" stroke-width="3.4" stroke-linecap="round"/>',
    navcalc: bg('#34c759', '#0a8a32') + '<circle cx="50" cy="50" r="30" fill="none" stroke="#fff" stroke-width="4"/><path d="M50 22L58 50H42Z" fill="#fff"/><path d="M50 78L58 50H42Z" fill="#fff" opacity=".45"/>' + T(50, 94, 11, 'NAV'),
    phrase: bg('#0a84ff', '#0a4fd6') + '<path d="M18 24H82V62H48L30 78V62H18Z" fill="#fff"/>' + T(50, 52, 22, 'ABC', '#0a4fd6'),
    quiz: bg('#bf5af2', '#6a24b5') + T(50, 70, 60, '?'),
    reminders: '<rect width="100" height="100" fill="#fff"/>' + [['#ff453a', 28], ['#ff9f0a', 50], ['#30d158', 72]].map(([c, y]) => `<circle cx="26" cy="${y}" r="7" fill="${c}"/><path d="M42 ${y}H80" stroke="#d1d1d6" stroke-width="5" stroke-linecap="round"/>`).join(''),
    files: bg('#4cb8ff', '#0a64ff') + '<path d="M16 30H40L48 38H84V78H16Z" fill="#fff"/><path d="M16 46H84V78H16Z" fill="#dbeeff"/>',
    draw: bg('#f2f2f7', '#d1d1d6') + '<g transform="rotate(40 50 50)"><rect x="42" y="12" width="16" height="56" rx="3" fill="#ffd60a"/><path d="M42 68H58L50 86Z" fill="#f4d8a8"/><path d="M47 80H53L50 86Z" fill="#333"/><rect x="42" y="12" width="16" height="9" rx="3" fill="#ff453a"/></g>',
    health: '<rect width="100" height="100" fill="#fff"/><path d="M50 82C20 60 16 40 28 30 38 22 46 28 50 36 54 28 62 22 72 30 84 40 80 60 50 82Z" fill="#ff375f"/>',
    stocks: bg('#1c1c1e', '#000') + '<path d="M14 72L34 52 48 62 66 38 86 24" fill="none" stroke="#30d158" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 84H86" stroke="#555" stroke-width="3"/>',
    wxdec: bg('#4aa8ff', '#1457c9') + '<circle cx="64" cy="34" r="13" fill="#ffd60a"/><g fill="#fff"><circle cx="34" cy="62" r="14"/><circle cx="52" cy="54" r="18"/><circle cx="68" cy="64" r="12"/><rect x="34" y="62" width="34" height="14"/></g>' + T(50, 92, 12, 'METAR'),
    hold: bg('#1f2937', '#0b1118') + '<path d="M30 30H70A18 18 0 0 1 70 66H30A18 18 0 0 1 30 30Z" fill="none" stroke="#5ac8fa" stroke-width="5"/><path d="M52 24L62 30L52 36Z" fill="#ffd60a"/><circle cx="30" cy="48" r="4" fill="#ff453a"/>',
    brief: bg('#ff9f0a', '#d9560a') + '<rect x="24" y="16" width="52" height="68" rx="7" fill="#fff"/><path d="M34 34L40 40L50 28M34 54L40 60L50 48" fill="none" stroke="#30d158" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 34H68M56 54H68" stroke="#c7c7cc" stroke-width="4" stroke-linecap="round"/>',
    fuelplan: bg('#30d158', '#0a7f32') + '<rect x="30" y="22" width="30" height="58" rx="6" fill="#fff"/><rect x="36" y="30" width="18" height="14" rx="3" fill="#0a7f32"/><path d="M60 38H68Q74 38 74 46V66" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    freq: bg('#5e5ce6', '#2a2988') + '<circle cx="50" cy="56" r="7" fill="#fff"/><g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"><path d="M34 40A22 22 0 0 0 34 72"/><path d="M66 40A22 22 0 0 1 66 72"/><path d="M24 30A36 36 0 0 0 24 82" opacity=".6"/><path d="M76 30A36 36 0 0 1 76 82" opacity=".6"/></g>',
    ftimer: bg('#ff375f', '#b3122f') + '<circle cx="50" cy="54" r="28" fill="none" stroke="#fff" stroke-width="5"/><path d="M50 54V36M50 54L62 62M42 20H58" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    chkt: bg('#64d2ff', '#0a6fc2') + '<rect x="22" y="20" width="56" height="62" rx="7" fill="#fff"/>' + [32, 50, 68].map(y => `<path d="M30 ${y}L36 ${y + 6}L46 ${y - 6}" fill="none" stroke="#0a84ff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 ${y + 1}H70" stroke="#c7c7cc" stroke-width="4" stroke-linecap="round"/>`).join(''),
    forms: bg('#ff9f0a', '#e0560a') + '<rect x="24" y="14" width="52" height="72" rx="7" fill="#fff"/><path d="M33 30H67M33 40H59" stroke="#d1d1d6" stroke-width="3.6" stroke-linecap="round"/><rect x="33" y="48" width="9" height="9" rx="2.5" fill="none" stroke="#e0560a" stroke-width="2.6"/><path d="M35 52.5l2 2 4-5" fill="none" stroke="#e0560a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 54H67" stroke="#d1d1d6" stroke-width="3.6" stroke-linecap="round"/><path d="M32 76c5-9 8-9 9-3s5 3 8-3 6-4 10 0" fill="none" stroke="#0a5cff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    xfer: bg('#5ac8fa', '#0a64ff') + '<rect x="12" y="26" width="40" height="28" rx="4" fill="#fff"/><path d="M24 62H40M32 54V62" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="58" y="42" width="30" height="42" rx="5" fill="#fff"/><circle cx="73" cy="78" r="2" fill="#0a64ff"/><path d="M46 78H30M36 72l-6 6 6 6" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 24H72M66 18l6 6-6 6" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>',
    msfs: msfsIcon(bg, FONT)
  };
}

/* ------------------------------- RADAR VATSIM ------------------------------- */
let vfGeo = null, vfGeoP = null;
function vfLoadGeo() {
  return vfGeoP || (vfGeoP = fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json').then(r => r.json()).then(t => {
    const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
    const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
    const ring = idx => { const out = []; idx.forEach(i => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]); }); return out; };
    const polys = [];
    let curName = '';
    const add = rings => { const pr = rings.map(r => {
      const pts = ring(r), p = new Float32Array(pts.length * 2); let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
      pts.forEach(([lo, la], i) => { const X = (lo + 180) / 360, sn = Math.sin(vfRad(clamp(la, -85, 85))), Y = .5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI); p[2 * i] = X; p[2 * i + 1] = Y; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); });
      return { p, b: [x0, y0, x1, y1] };
    }); pr.nm = curName; pr.area = (pr[0].b[2] - pr[0].b[0]) * (pr[0].b[3] - pr[0].b[1]); polys.push(pr); };
    t.objects.countries.geometries.forEach(g => { curName = (g.properties && g.properties.name) || ''; if (g.type === 'Polygon') add(g.arcs); else if (g.type === 'MultiPolygon') g.arcs.forEach(add); });
    return (vfGeo = polys);
  }));
}

/* VATSpy: aeroporti, FIR e settori (stessa fonte di vatsim-radar.com) */
let vfAreas = null, vfAreasP = null;
function vfLoadAreas() {
  if (vfAreasP) return vfAreasP;
  const base = ['https://cdn.jsdelivr.net/gh/vatsimnetwork/vatspy-data-project@master/', 'https://raw.githubusercontent.com/vatsimnetwork/vatspy-data-project/master/'];
  const get = async f => {
    for (const b of base) {
      const u = b + f;
      if (typeof SRV !== 'undefined' && SRV) { try { const r = await fetch('/api/proxy?u=' + encodeURIComponent(u)); if (r.ok) return await r.text(); } catch (e) { /* diretto */ } }
      try { const r = await fetch(u); if (r.ok) return await r.text(); } catch (e) { /* prossimo */ }
    }
    throw new Error('vatspy');
  };
  const mp = (lon, lat) => [(lon + 180) / 360, .5 - Math.log((1 + Math.sin(vfRad(clamp(lat, -85, 85)))) / (1 - Math.sin(vfRad(clamp(lat, -85, 85))))) / (4 * Math.PI)];
  return (vfAreasP = Promise.all([get('VATSpy.dat'), get('Boundaries.geojson')]).then(([dat, gj]) => {
    const apts = {}, firs = [], tma = {}, fir = {}; let sec = '';
    dat.split(/\r?\n/).forEach(l => {
      l = l.trim(); if (!l || l[0] === ';') return;
      if (l[0] === '[') { sec = l.toLowerCase(); return; }
      const c = l.split('|');
      if (sec === '[airports]') { const la = +c[2], lo = +c[3]; if (c[0] && isFinite(la) && isFinite(lo)) { const m = mp(lo, la); apts[c[0]] = { n: c[1], la, lo, x: m[0], y: m[1], i: c[4] || '' }; } }
      else if (sec === '[firs]') {
        const e = { icao: c[0], name: c[1], pre: c[2] || c[0], bid: c[3] || c[0] };
        firs.push(e); const m = /app|tma|terminal|approach|radar|control area/i.test(e.name) && !/fir|center|centre/i.test(e.name) ? tma : fir;
        (m[e.pre] = m[e.pre] || []).push(e.bid);
      }
    });
    const feats = new Map();
    JSON.parse(gj).features.forEach(f => {
      const pr = f.properties || {}, id = pr.id; if (!id || !f.geometry) return;
      feats.set(id, { id, lon: pr.label_lon, lat: pr.label_lat, g: f.geometry, polys: null });
    });
    const polys = f => {
      if (f.polys) return f.polys;
      const G = f.g, list = G.type === 'Polygon' ? [G.coordinates] : G.type === 'MultiPolygon' ? G.coordinates : [];
      f.polys = list.map(rings => rings.map(r => {
        const p = new Float32Array(r.length * 2); let x0 = 9, y0 = 9, x1 = -9, y1 = -9;
        r.forEach(([lo, la], i) => { const m = mp(lo, la); p[2 * i] = m[0]; p[2 * i + 1] = m[1]; x0 = Math.min(x0, m[0]); x1 = Math.max(x1, m[0]); y0 = Math.min(y0, m[1]); y1 = Math.max(y1, m[1]); });
        return { p, b: [x0, y0, x1, y1] };
      }));
      return f.polys;
    };
    return (vfAreas = { apts, fir, tma, feats, polys });
  }).catch(e => { vfAreasP = null; throw e; }));
}
