/* ==========================================================================
   App VATSIM (piano, rotta, OFP, meteo, ATC)
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ===================== APP: VATSIM · VOLO COMPLETO ======================
   Piano di volo (ICAO FPL) · Rotta + navlog · OFP (carburante e pesi) ·
   Meteo (METAR/TAF) · ATC online (feed VATSIM) · Checklist, OOOI, radio.
   ========================================================================= */
const VF_APTS = {
  LIRN: ['Napoli Capodichino', 40.886, 14.291, 294], LIRF: ['Roma Fiumicino', 41.800, 12.239, 14],
  LIRA: ['Roma Ciampino', 41.799, 12.595, 427], LIML: ['Milano Linate', 45.445, 9.277, 353],
  LIMC: ['Milano Malpensa', 45.631, 8.728, 768], LIME: ['Bergamo Orio al Serio', 45.674, 9.704, 782],
  LIPZ: ['Venezia Tessera', 45.505, 12.352, 7], LIPX: ['Verona Villafranca', 45.396, 10.889, 245],
  LIPE: ['Bologna Marconi', 44.535, 11.289, 123], LIPQ: ['Trieste', 45.828, 13.472, 38],
  LIMF: ['Torino Caselle', 45.201, 7.650, 989], LIMJ: ['Genova Sestri', 44.413, 8.838, 13],
  LIRP: ['Pisa Galilei', 43.684, 10.393, 6], LIRQ: ['Firenze Peretola', 43.810, 11.205, 142],
  LIBD: ['Bari Palese', 41.139, 16.761, 177], LIBR: ['Brindisi', 40.658, 17.947, 47],
  LICA: ['Lamezia Terme', 38.905, 16.242, 39], LICC: ['Catania Fontanarossa', 37.467, 15.066, 39],
  LICJ: ['Palermo Falcone-Borsellino', 38.176, 13.091, 63], LICT: ['Trapani Birgi', 37.911, 12.488, 56],
  LIEE: ['Cagliari Elmas', 39.251, 9.054, 13], LIEO: ['Olbia Costa Smeralda', 40.899, 9.518, 37],
  LMML: ['Malta Luqa', 35.858, 14.478, 300], LGAV: ['Atene Venizelos', 37.936, 23.945, 308],
  LTFM: ['Istanbul', 41.275, 28.752, 325], EGLL: ['Londra Heathrow', 51.471, -0.462, 83],
  EGKK: ['Londra Gatwick', 51.154, -0.182, 202], EIDW: ['Dublino', 53.421, -6.270, 242],
  LFPG: ['Parigi Charles de Gaulle', 49.010, 2.548, 392], EHAM: ['Amsterdam Schiphol', 52.309, 4.764, -11],
  EBBR: ['Bruxelles', 50.901, 4.484, 184], EDDF: ['Francoforte', 50.033, 8.571, 364],
  EDDM: ['Monaco di Baviera', 48.354, 11.786, 1487], EDDB: ['Berlino Brandeburgo', 52.362, 13.501, 148],
  LSZH: ['Zurigo', 47.465, 8.549, 1416], LSGG: ['Ginevra', 46.238, 6.109, 1411],
  LOWW: ['Vienna Schwechat', 48.110, 16.570, 600], LEMD: ['Madrid Barajas', 40.472, -3.563, 1998],
  LEBL: ['Barcellona El Prat', 41.297, 2.078, 12], LPPT: ['Lisbona', 38.781, -9.136, 374],
  EKCH: ['Copenaghen', 55.618, 12.656, 17], ENGM: ['Oslo Gardermoen', 60.194, 11.100, 681],
  ESSA: ['Stoccolma Arlanda', 59.652, 17.919, 137], EFHK: ['Helsinki Vantaa', 60.317, 24.963, 179],
  EPWA: ['Varsavia Chopin', 52.166, 20.967, 362], LKPR: ['Praga', 50.101, 14.260, 1247],
  LHBP: ['Budapest', 47.437, 19.256, 495], LROP: ['Bucarest Otopeni', 44.571, 26.085, 314],
  LDZA: ['Zagabria', 45.743, 16.069, 353], LJLJ: ['Lubiana', 46.224, 14.458, 1273],
  KJFK: ['New York JFK', 40.640, -73.779, 13], KLAX: ['Los Angeles', 33.943, -118.408, 125],
  KORD: ['Chicago O\'Hare', 41.974, -87.907, 672], OMDB: ['Dubai', 25.253, 55.364, 62],
  LLBG: ['Tel Aviv Ben Gurion', 32.011, 34.887, 135], HECA: ['Il Cairo', 30.122, 31.406, 382]
};
const VF_FAC = { 1: 'FSS', 2: 'DEL', 3: 'GND', 4: 'TWR', 5: 'APP', 6: 'CTR' };
let vfFeed = null, vfFeedAt = 0;

const vfEsc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vfNum = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const vfRad = d => d * Math.PI / 180, vfDeg = r => r * 180 / Math.PI;
const vfHM = h => { if (!Number.isFinite(h)) return '—'; const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${pad2(m % 60)}`; };
const vfHHMM = h => { const m = Math.max(0, Math.round(h * 60)); return pad2(Math.floor(m / 60)) + pad2(m % 60); };
const vfZ = ms => { const d = new Date(ms); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + 'Z'; };
const vfKg = v => Number.isFinite(v) ? Math.round(v).toLocaleString('it-IT') : '—';
const vfDist = (a, b) => {
  const dLat = vfRad(b.lat - a.lat), dLon = vfRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(vfRad(a.lat)) * Math.cos(vfRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 3440.065 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const vfCourse = (a, b) => {
  const y = Math.sin(vfRad(b.lon - a.lon)) * Math.cos(vfRad(b.lat));
  const x = Math.cos(vfRad(a.lat)) * Math.sin(vfRad(b.lat)) - Math.sin(vfRad(a.lat)) * Math.cos(vfRad(b.lat)) * Math.cos(vfRad(b.lon - a.lon));
  return (vfDeg(Math.atan2(y, x)) + 360) % 360;
};
/* triangolo del vento: wd = direzione di PROVENIENZA */
const vfWind = (tc, tas, wd, ws) => {
  const a = vfRad(wd - tc), s = ws * Math.sin(a) / tas;
  if (Math.abs(s) >= 1) return { gs: 0, wca: 0 };
  const wca = Math.asin(s);
  return { gs: tas * Math.cos(wca) - ws * Math.cos(a), wca: vfDeg(wca) };
};
function vfParseLL(s) {
  s = String(s || '').trim().toUpperCase();
  let la, lo, m = s.match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/);
  if (m) { la = +m[1].replace(',', '.'); lo = +m[2].replace(',', '.'); }
  else if ((m = s.match(/^([NS])\s*(\d{1,2})[°\s]+(\d+(?:[.,]\d+)?)'?\s*([EW])\s*(\d{1,3})[°\s]+(\d+(?:[.,]\d+)?)'?$/))) {
    la = (+m[2] + +m[3].replace(',', '.') / 60) * (m[1] === 'S' ? -1 : 1);
    lo = (+m[5] + +m[6].replace(',', '.') / 60) * (m[4] === 'W' ? -1 : 1);
  } else return null;
  return Math.abs(la) <= 90 && Math.abs(lo) <= 180 ? { lat: la, lon: lo } : null;
}
function vfMetar(txt) {
  const t = String(txt || '').replace(/\s+/g, ' ').trim(), o = {};
  if (!t) return o;
  let x;
  if ((x = t.match(/\b(VRB|\d{3})(\d{2,3})(?:G(\d{2,3}))?KT\b/))) o.wind = { dir: x[1] === 'VRB' ? null : +x[1], spd: +x[2], gust: x[3] ? +x[3] : 0 };
  if (/\bCAVOK\b/.test(t)) { o.vis = 9999; o.cavok = true; }
  else if ((x = t.match(/KT\s+(?:\d{3}V\d{3}\s+)?(\d{4})\b/))) o.vis = +x[1];
  else if ((x = t.match(/\b(\d+(?:\s\d\/\d)?|\d\/\d)SM\b/))) { const p = x[1].split(' '); const v = p.reduce((s, q) => s + (q.includes('/') ? q.split('/')[0] / q.split('/')[1] : +q), 0); o.vis = Math.round(v * 1609); }
  if ((x = t.match(/\bQ(\d{4})\b/))) o.qnh = +x[1];
  else if ((x = t.match(/\bA(\d{4})\b/))) o.qnh = Math.round(+x[1] / 100 * 33.8639);
  if ((x = t.match(/\b(M?\d{2})\/(M?\d{2})?\s/))) { const f = v => v === undefined ? NaN : (v[0] === 'M' ? -1 : 1) * +v.replace('M', ''); o.temp = f(x[1]); o.dew = f(x[2]); }
  const cl = [...t.matchAll(/\b(FEW|SCT|BKN|OVC|VV)(\d{3})\b/g)].map(m => ({ k: m[1], ft: +m[2] * 100 }));
  o.clouds = cl;
  const ceil = cl.filter(c => c.k === 'BKN' || c.k === 'OVC' || c.k === 'VV').map(c => c.ft);
  o.ceil = ceil.length ? Math.min(...ceil) : null;
  const vis = o.vis ?? 9999, c = o.ceil ?? 99999;
  o.cat = (c < 500 || vis < 1600) ? 'LIFR' : (c < 1000 || vis < 4800) ? 'IFR' : (c <= 3000 || vis < 8000) ? 'MVFR' : 'VFR';
  return o;
}

/* ---- Meteo: catena di fonti con fallback (il browser blocca spesso il CORS) ----
   1) aviationweather.gov diretto  2) stesso sito via proxy CORS pubblici  3) metar-taf.com (pagina HTML) via proxy */
const WX_PROXIES = [u => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u), u => 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u)];
async function wxGet(url, ms = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); }
  finally { clearTimeout(t); }
}
async function wxFirst(urls) {
  let last;
  for (const u of urls) { try { return await wxGet(u); } catch (e) { last = e; } }
  throw last || new Error('nessuna fonte raggiungibile');
}
function wxParseMetarTaf(html, ic) {
  const txt = String(html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ');
  const mm = txt.match(new RegExp('(?:METAR\\s+|SPECI\\s+)?(' + ic + '\\s+\\d{6}Z[^\\n]*?)(?=\\s{2,}|\\n|TAF|$)'));
  const tm = txt.match(new RegExp('(TAF\\s+(?:AMD\\s+|COR\\s+)?' + ic + '\\s+\\d{6}Z[\\s\\S]*?)(?=\\n\\s*\\n|METAR|NOTAM|Decoded|©|$)'));
  return { metar: mm ? mm[1].trim() : '', taf: tm ? tm[1].replace(/\s*\n\s*/g, '\n').replace(/\s+(BECMG|TEMPO|FM\d{6}|PROB\d{2})/g, '\n  $1').trim() : '' };
}
async function wxFetchAll(ic) {
  const base = k => `https://aviationweather.gov/api/data/${k}?ids=${ic}&format=raw`;
  const both = async wrap => { const [m, t] = await Promise.all(['metar', 'taf'].map(k => wxGet(wrap(base(k))))); return { metar: m.trim(), taf: t.trim(), src: 'aviationweather.gov' }; };
  const local = async () => { if (!/^https?:$/.test(location.protocol)) throw new Error('pagina aperta come file'); const r = await fetch('/api/wx?ic=' + ic, { cache: 'no-store' }); if (!r.ok) throw new Error('server locale assente'); const j = await r.json(); if (j.error) throw new Error(j.error); return j; };
  const tries = [local, () => both(u => u), ...WX_PROXIES.map(p => () => both(p)),
    async () => { const h = await wxFirst([...WX_PROXIES.map(p => p('https://metar-taf.com/metar/' + ic)), 'https://metar-taf.com/metar/' + ic]); const r = wxParseMetarTaf(h, ic); if (!r.metar && !r.taf) throw new Error('pagina non interpretabile'); return Object.assign(r, { src: 'metar-taf.com' }); }];
  let last;
  for (const f of tries) { try { const r = await f(); if (r.metar || r.taf) return r; } catch (e) { last = e; } }
  throw last || new Error('nessuna fonte');
}

function buildVfly(root) {
  root.classList.add('efb', 'vfly');
  const S = Object.assign({
    call: '', ac: 'A320', wake: 'M', equip: 'SDE3FGHIRWY/LB1', dep: 'LIRN', dest: 'LIRF', altn: 'LIRA', eobt: '', eet: '',
    rules: 'I', ftype: 'S', tas: '450', fl: '360', route: 'DCT', rmk: '', pob: '', wd: '', ws: '', mvar: '3',
    burn: '2500', taxi: '200', cont: '5', resMin: '30', extra: '0', tripOv: '', contOv: '', altnOv: '', resOv: '', unit: 'kg',
    oew: '', payload: '', mzfw: '', mtow: '', mlw: '', ci: '', rwyDep: '', rwyArr: '', rwy: '', stand: '', atis: '', sb: '', tab: 'fpl'
  }, LS.get('ipad.vfly', {}));
  if (!Array.isArray(S.wpts)) S.wpts = [];
  ['apts', 'log', 'chk', 'wx'].forEach(k => { if (!S[k] || typeof S[k] !== 'object' || Array.isArray(S[k])) S[k] = {}; });
  const save = () => LS.set('ipad.vfly', S);
  let alive = true, tab = S.tab || 'fpl', tick = null, wxSel = S.dep;
  const TABS = [['fpl', 'Piano'], ['rte', 'Rotta'], ['ofp', 'OFP'], ['wx', 'Meteo'], ['atc', 'ATC'], ['fly', 'Volo']];

  root.innerHTML = `
    <header class="efb-head"><div><h1 class="lt">VATSIM</h1><span class="sub" id="vfSub"></span></div>
      <div class="seg" id="vfSeg">${TABS.map(([k, n]) => `<button data-t="${k}">${n}</button>`).join('')}</div></header>
    <div class="efb-body" id="vfBody"></div>`;
  const body = $('#vfBody', root), seg = $('#vfSeg', root);
  const header = () => { $('#vfSub', root).textContent = `${S.call || 'senza callsign'} · ${S.dep || '—'} → ${S.dest || '—'}`; };
  const say = (n, m, cls = '') => { if (n) { n.textContent = m; n.className = 'stat ' + cls; } };
  const copy = async (txt, st) => {
    try { await navigator.clipboard.writeText(txt); say(st, 'Copiato negli appunti', 'ok'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = txt; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); say(st, 'Copiato negli appunti', 'ok'); } catch (_) { say(st, 'Copia non riuscita: seleziona il testo a mano', 'warn'); }
      ta.remove();
    }
  };
  const download = (name, text) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const F = (label, k, o = {}) => `<label${o.span ? ' class="span2"' : ''}>${label}<input data-k="${k}" value="${vfEsc(S[k])}"${o.ph ? ` placeholder="${vfEsc(o.ph)}"` : ''}${o.up ? ' class="up"' : ''}${o.inp ? ` inputmode="${o.inp}"` : ''} autocomplete="off" spellcheck="false"></label>`;
  const SEL = (label, k, opts) => `<label>${label}<select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${S[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const bind = (onChange) => $$('[data-k]', body).forEach(i => i.addEventListener('input', () => {
    S[i.dataset.k] = i.classList.contains('up') ? i.value.toUpperCase() : i.value;
    save(); header(); onChange && onChange(i.dataset.k);
  }));
  const rows = list => list.map(([a, b, c]) => `<div><span>${a}</span><b${c ? ` class="${c}"` : ''}>${vfEsc(b)}</b></div>`).join('');
  const apt = k => { if (!k) return null; if (S.apts[k]) return Object.assign({ icao: k }, S.apts[k]); const a = VF_APTS[k]; return a ? { icao: k, name: a[0], lat: a[1], lon: a[2], elev: a[3] } : null; };
  const aptName = k => { const a = apt(k); return a ? a.name : (k || '—'); };

  /* ------------------------- calcoli: rotta, carburante ------------------ */
  function route() {
    const pts = [], a = apt(S.dep), b = apt(S.dest);
    if (a) pts.push({ id: S.dep, lat: a.lat, lon: a.lon, apt: 'dep' });
    S.wpts.forEach((w, wi) => { if (Number.isFinite(w.lat) && Number.isFinite(w.lon)) pts.push({ id: w.id, lat: w.lat, lon: w.lon, via: w.via, wd: w.wd, ws: w.ws, wi }); });
    if (b) pts.push({ id: S.dest, lat: b.lat, lon: b.lon, apt: 'dest' });
    if (pts.length < 2) return null;
    const tas = vfNum(S.tas), mv = vfNum(S.mvar) || 0, burn = vfNum(S.burn);
    const gwd = vfNum(S.wd) || 0, gws = vfNum(S.ws) || 0;
    const legs = []; let dist = 0, ete = 0, fuel = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], d = vfDist(p, q), tc = vfCourse(p, q);
      const wd = Number.isFinite(p.wd) ? p.wd : gwd, ws = Number.isFinite(p.ws) ? p.ws : gws;
      const w = tas > 0 ? vfWind(tc, tas, wd, ws) : { gs: NaN, wca: 0 };
      const t = w.gs > 0 ? d / w.gs : NaN, fu = burn > 0 ? t * burn : NaN;
      dist += d; ete += Number.isFinite(t) ? t : NaN; fuel += Number.isFinite(fu) ? fu : 0;
      legs.push({ to: q, from: p, dist: d, tc, mc: (tc - mv + 360) % 360, wca: w.wca, gs: w.gs, ete: t, fuel: fu, cumT: ete, cumD: dist });
    }
    return { pts, legs, dist, ete, fuel, direct: vfDist(pts[0], pts[pts.length - 1]) };
  }
  function fuelPlan() {
    const r = route(), burn = vfNum(S.burn), ov = k => vfNum(S[k]);
    const taxi = ov('taxi') || 0;
    const trip = Number.isFinite(ov('tripOv')) ? ov('tripOv') : (r && burn > 0 ? r.ete * burn : NaN);
    const cp = Number.isFinite(ov('cont')) ? ov('cont') : 5;
    const cont = Number.isFinite(ov('contOv')) ? ov('contOv') : trip * cp / 100;
    const a = apt(S.dest), b = apt(S.altn);
    const altn = Number.isFinite(ov('altnOv')) ? ov('altnOv') : (!S.altn ? 0 : (a && b && burn > 0 ? (vfDist(a, b) * 1.1 / 250 + 0.1) * burn : NaN));
    const rm = Number.isFinite(ov('resMin')) ? ov('resMin') : 30;
    const res = Number.isFinite(ov('resOv')) ? ov('resOv') : (burn > 0 ? rm / 60 * burn : NaN);
    const extra = ov('extra') || 0, f0 = n => Number.isFinite(n) ? n : 0;
    const ramp = taxi + f0(trip) + f0(cont) + f0(altn) + f0(res) + extra;
    const partial = [trip, cont, altn, res].some(n => !Number.isFinite(n));
    const zfw = ov('oew') + ov('payload'), tow = zfw + ramp - taxi, lw = tow - f0(trip);
    return { r, burn, taxi, trip, cont, altn, res, extra, ramp, partial, endur: burn > 0 ? (ramp - taxi) / burn : NaN, landing: ramp - taxi - f0(trip), zfw, tow, lw };
  }
  function fplText() {
    const r = route(), tas = Math.round(vfNum(S.tas)) || 0, fl = Math.round(vfNum(S.fl)) || 0;
    const eet = /^\d{4}$/.test(S.eet) ? S.eet : (r && Number.isFinite(r.ete) ? vfHHMM(r.ete) : '0000');
    return `(FPL-${S.call || 'XXXXXX'}-${S.rules}${S.ftype}\n-${S.ac}/${S.wake}-${S.equip}\n-${S.dep}${/^\d{4}$/.test(S.eobt) ? S.eobt : '0000'}\n-N${String(tas).padStart(4, '0')}F${String(fl).padStart(3, '0')} ${S.route || 'DCT'}\n-${S.dest}${eet}${S.altn ? ' ' + S.altn : ''}\n-${S.rmk || '0'})`;
  }
  function ofpText() {
    const r = route(), f = fuelPlan(), u = S.unit, d = new Date();
    const p = (s, n) => String(s).padEnd(n), q = (s, n) => String(s).padStart(n);
    const eta = r && Number.isFinite(r.ete) && /^\d{4}$/.test(S.eobt) ? vfHHMM((+S.eobt.slice(0, 2) * 60 + +S.eobt.slice(2) + r.ete * 60) / 60 % 24) + 'Z' : '—';
    const L = [];
    L.push('OPERATIONAL FLIGHT PLAN', '='.repeat(62));
    L.push(`${p('CALLSIGN', 10)}${p(S.call || '—', 12)}${p('TYPE', 6)}${S.ac}/${S.wake}        DATE ${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`);
    L.push(`${p('DEP', 10)}${p(S.dep, 12)}${p('ARR', 6)}${p(S.dest, 10)}ALTN ${S.altn || '—'}`);
    L.push(`${p('EOBT', 10)}${p((S.eobt || '—') + 'Z', 12)}${p('EET', 6)}${p(r ? vfHM(r.ete) : '—', 10)}ETA  ${eta}`);
    L.push(`${p('DEP RWY', 10)}${p(S.rwyDep || '—', 12)}${p('ARR RWY', 8)}${p(S.rwyArr || '—', 8)}CI   ${S.ci !== '' && S.ci != null ? S.ci : '—'}`);
    L.push(`${p('CRUISE', 10)}${p('FL' + S.fl, 12)}${p('TAS', 6)}${p(S.tas + ' kt', 10)}WIND ${String(vfNum(S.wd) || 0).padStart(3, '0')}/${pad2(vfNum(S.ws) || 0)}`);
    L.push(`ROUTE: ${S.route || 'DCT'}`, '-'.repeat(62), `FUEL (${u})`);
    [['TAXI', f.taxi], ['TRIP', f.trip], ['CONT ' + (vfNum(S.cont) || 5) + '%', f.cont], ['ALTN', f.altn], ['FINAL RESERVE', f.res], ['EXTRA', f.extra]].forEach(([k, v]) => L.push(`  ${p(k, 16)}${q(vfKg(v), 8)}`));
    L.push(`  ${p('BLOCK (RAMP)', 16)}${q(vfKg(f.ramp), 8)}${f.partial ? '   *PARZIALE' : ''}`, `  ${p('ENDURANCE', 16)}${q(vfHM(f.endur), 8)}`);
    if (Number.isFinite(f.zfw)) L.push('-'.repeat(62), `WEIGHTS (${u})`, `  ZFW ${vfKg(f.zfw)}   TOW ${vfKg(f.tow)}   LW ${vfKg(f.lw)}`);
    if (r) {
      L.push('-'.repeat(62), 'NAVLOG', `${p('FIX', 9)}${p('VIA', 8)}${q('DIST', 6)}${q('TC', 5)}${q('MC', 5)}${q('GS', 5)}${q('ETE', 7)}${q('FUEL', 7)}${q('CUM', 7)}`);
      r.legs.forEach(l => L.push(`${p(l.to.id, 9)}${p(l.to.via || '', 8)}${q(l.dist.toFixed(1), 6)}${q(Math.round(l.tc), 5)}${q(Math.round(l.mc), 5)}${q(Number.isFinite(l.gs) ? Math.round(l.gs) : '—', 5)}${q(vfHM(l.ete), 7)}${q(vfKg(l.fuel), 7)}${q(vfHM(l.cumT), 7)}`));
      L.push(`${p('TOTALE', 17)}${q(r.dist.toFixed(1), 6)}${q('', 20)}${q(vfHM(r.ete), 7)}${q(vfKg(r.fuel), 7)}`);
    }
    return L.join('\n');
  }

  /* ----------------------------- TAB: PIANO ------------------------------ */
  function tFpl() {
    body.innerHTML = `<div class="cards2">
      <div class="card"><h3>Dati del volo</h3><p class="sub">Si compilano una volta sola: li usano Rotta, OFP e Volo.</p>
        <div class="fg">
          ${F('Nominativo (callsign)', 'call', { up: 1, ph: 'es. ITY123' })}${F('Tipo aeromobile (ICAO)', 'ac', { up: 1 })}
          ${SEL('Turbolenza di scia', 'wake', [['L', 'L · leggero'], ['M', 'M · medio'], ['H', 'H · pesante'], ['J', 'J · super']])}${F('Equipaggiamento / SSR', 'equip', { up: 1 })}
          ${F('Partenza (ICAO)', 'dep', { up: 1 })}${F('Arrivo (ICAO)', 'dest', { up: 1 })}
          ${F('Alternato (ICAO)', 'altn', { up: 1 })}${F('EOBT (UTC, hhmm)', 'eobt', { ph: 'es. 1200', inp: 'numeric' })}
          ${SEL('Regole di volo', 'rules', [['I', 'IFR'], ['V', 'VFR'], ['Y', 'IFR poi VFR'], ['Z', 'VFR poi IFR']])}${SEL('Tipo di volo', 'ftype', [['S', 'Di linea'], ['N', 'Non di linea'], ['G', 'Aviazione generale'], ['M', 'Militare'], ['X', 'Altro']])}
          ${F('TAS di crociera (kt)', 'tas', { inp: 'decimal' })}${F('Livello di crociera (FL)', 'fl', { inp: 'numeric' })}
          ${F('Rotta', 'route', { up: 1, span: 1, ph: 'es. DCT BEBIX UM726 ...' })}
          ${F('Osservazioni (item 18)', 'rmk', { up: 1, span: 1, ph: 'es. RMK/VATSIM' })}
          ${F('EET manuale (hhmm)', 'eet', { ph: 'vuoto = da Rotta', inp: 'numeric' })}${F('Persone a bordo', 'pob', { inp: 'numeric' })}
          ${F('Cost Index (CI)', 'ci', { ph: 'es. 35', inp: 'numeric' })}<span></span>
          ${F('Pista di partenza', 'rwyDep', { up: 1, ph: 'es. 06' })}${F('Pista di arrivo', 'rwyArr', { up: 1, ph: 'es. 25L' })}
        </div></div>
      <div class="card"><h3>Piano di volo</h3><p class="sub">Messaggio ICAO e campi da copiare nel client pilota (vPilot, xPilot, swift).</p>
        <pre class="mono" id="fplOut"></pre><div class="err" id="fplErr"></div>
        <div class="vf-actions"><button class="btn" id="fplCopy">Copia messaggio</button><span class="stat" id="fplStat"></span></div>
        <h4 class="vf-h">Campi per il client</h4><div class="res vf-res" id="fplFields"></div>
        <h4 class="vf-h">Importa da SimBrief</h4>
        <div class="vf-row"><input id="sbUser" placeholder="Username o Pilot ID SimBrief" value="${vfEsc(S.sb)}" autocomplete="off"><button class="btn ghost" id="sbGo">Importa</button></div>
        <div class="stat" id="sbStat">Usa l'ultimo OFP generato su SimBrief (serve connessione).</div></div></div>`;
    const upd = () => {
      $('#fplOut', root).textContent = fplText();
      const w = [], icao = v => /^[A-Z]{4}$/.test(v);
      if (!/^[A-Z0-9]{2,7}$/.test(S.call)) w.push('Callsign mancante o non valido (max 7 caratteri alfanumerici).');
      if (!icao(S.dep)) w.push('Partenza: serve un codice ICAO di 4 lettere.');
      if (!icao(S.dest)) w.push('Arrivo: serve un codice ICAO di 4 lettere.');
      if (S.altn && !icao(S.altn)) w.push('Alternato: codice ICAO non valido.');
      if (S.dep && S.dep === S.dest) w.push('Partenza e arrivo coincidono.');
      if (!(vfNum(S.tas) > 0)) w.push('TAS non valida.');
      if (!(vfNum(S.fl) >= 0 && vfNum(S.fl) <= 600)) w.push('Livello di crociera non valido.');
      if (S.eobt && !/^([01]\d|2[0-3])[0-5]\d$/.test(S.eobt)) w.push('EOBT deve essere hhmm in UTC (es. 1230).');
      if (S.eet && !/^\d{4}$/.test(S.eet)) w.push('EET manuale deve essere hhmm.');
      if (!apt(S.dep) || !apt(S.dest)) w.push('Aeroporto fuori dal database: aggiungilo nel tab Rotta per distanze e tempi.');
      $('#fplErr', root).innerHTML = w.map(vfEsc).join('<br>');
      const r = route(), f = fuelPlan();
      $('#fplFields', root).innerHTML = rows([
        ['Regole di volo', { I: 'IFR', V: 'VFR', Y: 'IFR → VFR', Z: 'VFR → IFR' }[S.rules]], ['Partenza', S.dep], ['Arrivo', S.dest], ['Alternato', S.altn || '—'],
        ['TAS di crociera', S.tas + ' kt'], ['Quota di crociera', 'FL' + S.fl], ['Orario di partenza', (S.eobt || '—') + (S.eobt ? 'Z' : '')],
        ['Tempo in rotta', /^\d{4}$/.test(S.eet) ? S.eet.slice(0, 2) + ':' + S.eet.slice(2) : (r ? vfHM(r.ete) : '—')],
        ['Autonomia', Number.isFinite(f.endur) ? vfHM(f.endur) : '—'], ['Persone a bordo', S.pob || '—'], ['Rotta', S.route || 'DCT'], ['Osservazioni', S.rmk || '—']]);
    };
    bind(upd); upd();
    $('#fplCopy', root).addEventListener('click', () => copy(fplText(), $('#fplStat', root)));
    $('#sbGo', root).addEventListener('click', async () => {
      const st = $('#sbStat', root), u = $('#sbUser', root).value.trim();
      if (!u) { say(st, 'Inserisci username o Pilot ID.', 'warn'); return; }
      S.sb = u; save(); say(st, 'Download in corso…');
      try { const n = await importSimbrief(u); if (!alive) return; say(st, `Importato: ${S.dep} → ${S.dest} · ${n} fix.`, 'ok'); tFpl(); header(); }
      catch (e) { if (alive) say(st, 'Importazione non riuscita: ' + (e.message || 'errore di rete') + '.', 'warn'); }
    });
  }
  async function importSimbrief(u) {
    const res = await fetch('https://www.simbrief.com/api/xml.fetcher.php?' + (/^\d+$/.test(u) ? 'userid=' : 'username=') + encodeURIComponent(u) + '&json=1');
    const j = await res.json();
    if (j.fetch && j.fetch.status && j.fetch.status !== 'Success') throw new Error(String(j.fetch.status).replace(/^Error:\s*/, ''));
    const s = v => (v === undefined || v === null || v === '') ? '' : String(v);
    const alt = Array.isArray(j.alternate) ? j.alternate[0] : j.alternate;
    const g = j.general || {}, o = j.origin || {}, d = j.destination || {}, fu = j.fuel || {}, w = j.weights || {}, ac = j.aircraft || {};
    const put = (k, v) => { if (s(v) !== '') S[k] = s(v); };
    put('call', (j.atc && j.atc.callsign) || (s(g.icao_airline) + s(g.flight_number)));
    put('ac', ac.icaocode); put('wake', ac.wtc); if (ac.equip && ac.transponder) S.equip = ac.equip + '/' + ac.transponder;
    put('dep', o.icao_code); put('dest', d.icao_code); put('altn', alt && alt.icao_code);
    put('tas', g.cruise_tas); put('route', g.route);
    if (g.initial_altitude) S.fl = String(Math.round(+g.initial_altitude / 100));
    if (j.times && j.times.sched_out) { const t = new Date(+j.times.sched_out * 1000); S.eobt = pad2(t.getUTCHours()) + pad2(t.getUTCMinutes()); }
    S.eet = '';
    [[o, S.dep], [d, S.dest], [alt, S.altn]].forEach(([a, k]) => { if (a && k && Number.isFinite(+a.pos_lat) && Number.isFinite(+a.pos_long)) S.apts[k] = { name: a.name || k, lat: +a.pos_lat, lon: +a.pos_long, elev: +a.elevation || 0 }; });
    put('unit', /LBS/i.test((j.params && j.params.units) || '') ? 'lb' : (j.params && j.params.units ? 'kg' : ''));
    put('burn', fu.avg_fuel_flow); put('taxi', fu.taxi); put('tripOv', fu.enroute_burn); put('contOv', fu.contingency);
    put('altnOv', fu.alternate_burn); put('resOv', fu.reserve); put('extra', fu.extra);
    put('oew', w.oew); put('payload', w.payload); put('mzfw', w.max_zfw); put('mtow', w.max_tow); put('mlw', w.max_ldw);
    const fixes = (j.navlog && j.navlog.fix) || [];
    S.wpts = (Array.isArray(fixes) ? fixes : [fixes]).filter(x => x && x.ident && x.ident !== S.dep && x.ident !== S.dest && Number.isFinite(+x.pos_lat) && Number.isFinite(+x.pos_long))
      .map(x => ({ id: String(x.ident), lat: +x.pos_lat, lon: +x.pos_long, via: s(x.via_airway) === 'DCT' ? '' : s(x.via_airway), wd: Number.isFinite(parseFloat(x.wind_dir)) ? +x.wind_dir : null, ws: Number.isFinite(parseFloat(x.wind_spd)) ? +x.wind_spd : null }));
    save();
    return S.wpts.length;
  }

  /* ----------------------------- TAB: ROTTA ------------------------------ */
  function mapSvg(r) {
    if (!r) return '<div class="vf-empty">Imposta partenza e arrivo noti, oppure aggiungi dei fix, per vedere la rotta.</div>';
    const W = 640, H = 380, pad = 40, lats = r.pts.map(p => p.lat), lons = r.pts.map(p => p.lon);
    const kx = Math.cos(vfRad((Math.min(...lats) + Math.max(...lats)) / 2));
    const x0 = Math.min(...lons) * kx, x1 = Math.max(...lons) * kx, y0 = Math.min(...lats), y1 = Math.max(...lats);
    const sc = Math.min((W - 2 * pad) / Math.max(x1 - x0, 0.05), (H - 2 * pad) / Math.max(y1 - y0, 0.05));
    const ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const X = p => (ox + (p.lon * kx - x0) * sc).toFixed(1), Y = p => (H - (oy + (p.lat - y0) * sc)).toFixed(1);
    const n = r.pts.length, step = Math.ceil(n / 12);
    const line = r.pts.map(p => X(p) + ',' + Y(p)).join(' ');
    const dots = r.pts.map((p, i) => {
      const big = !!p.apt, lab = i === 0 || i === n - 1 || i % step === 0;
      return `<circle cx="${X(p)}" cy="${Y(p)}" r="${big ? 7 : 3.6}" fill="${p.apt === 'dep' ? '#30d158' : p.apt === 'dest' ? '#ff9f0a' : '#0a84ff'}" stroke="var(--bg)" stroke-width="2"/>` +
        (lab ? `<text x="${+X(p) + 9}" y="${+Y(p) - 9}" style="fill:var(--text);font-size:12px;font-weight:600">${vfEsc(p.id)}</text>` : '');
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="vf-map" role="img" aria-label="Mappa della rotta"><rect width="${W}" height="${H}" rx="18" style="fill:var(--bg)"/><polyline points="${line}" fill="none" stroke="#0a84ff" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>${dots}</svg>`;
  }
  function tRte() {
    body.innerHTML = `<div class="cards2">
      <div class="card"><h3>Parametri e fix</h3><p class="sub">Vento e variazione valgono per tutta la rotta, salvo i fix importati da SimBrief (che portano il loro vento).</p>
        <div class="fg">${F('Vento da (°)', 'wd', { inp: 'numeric' })}${F('Velocità vento (kt)', 'ws', { inp: 'numeric' })}${F('Variazione magnetica (° E + / W −)', 'mvar', { inp: 'decimal' })}${F('TAS (kt)', 'tas', { inp: 'decimal' })}</div>
        <h4 class="vf-h">Aggiungi fix</h4>
        <div class="fg"><label>Nome<input id="wId" placeholder="es. VESAN" class="up" autocomplete="off"></label><label>Aerovia (opz.)<input id="wVia" placeholder="es. UM726" class="up" autocomplete="off"></label>
          <label class="span2">Coordinate<input id="wLL" placeholder="41.80, 12.24  oppure  N41 48.0 E012 14.3" autocomplete="off"></label></div>
        <div class="vf-actions"><button class="btn" id="wAdd">Aggiungi fix</button><button class="btn ghost" id="wRoute">Usa i fix come stringa di rotta</button><button class="btn ghost" id="wClear">Svuota fix</button></div><div class="err" id="wErr"></div>
        <h4 class="vf-h">Aeroporto personalizzato</h4>
        <div class="fg"><label>ICAO<input id="aIc" placeholder="es. LIRZ" class="up" autocomplete="off"></label><label>Coordinate<input id="aLL" placeholder="43.09, 12.51" autocomplete="off"></label></div>
        <div class="vf-actions"><button class="btn ghost" id="aAdd">Salva aeroporto</button><span class="stat" id="aStat"></span></div></div>
      <div class="card"><h3>Mappa</h3><p class="sub" id="rSum"></p><div id="rMap"></div></div></div>
      <div class="card vf-wide"><h3>Navlog</h3><div class="vf-scroll" id="rLog"></div></div>`;
    const draw = () => {
      const r = route();
      $('#rMap', root).innerHTML = mapSvg(r);
      $('#rSum', root).textContent = r ? `${r.dist.toFixed(0)} NM in rotta · ${r.direct.toFixed(0)} NM in linea retta${r.direct > 0 ? ` (+${((r.dist / r.direct - 1) * 100).toFixed(1)}%)` : ''} · ETE ${vfHM(r.ete)}` : 'Nessun dato di rotta.';
      if (!r) { $('#rLog', root).innerHTML = '<div class="vf-empty">Il navlog appare quando partenza e arrivo sono noti o ci sono almeno due fix.</div>'; return; }
      const gs = l => Number.isFinite(l.gs) && l.gs > 0 ? Math.round(l.gs) : '—';
      $('#rLog', root).innerHTML = `<table class="vt"><thead><tr><th>#</th><th>Fix</th><th>Via</th><th>NM</th><th>TC</th><th>MC</th><th>WCA</th><th>GS</th><th>ETE</th><th>Fuel ${vfEsc(S.unit)}</th><th>Cum.</th><th></th></tr></thead><tbody>${r.legs.map((l, i) => `<tr><td>${i + 1}</td><td><b>${vfEsc(l.to.id)}</b></td><td>${vfEsc(l.to.via || '')}</td><td>${l.dist.toFixed(1)}</td><td>${String(Math.round(l.tc) % 360).padStart(3, '0')}°</td><td>${String(Math.round(l.mc) % 360).padStart(3, '0')}°</td><td>${l.wca > 0 ? '+' : ''}${l.wca.toFixed(0)}°</td><td>${gs(l)}</td><td>${vfHM(l.ete)}</td><td>${vfKg(l.fuel)}</td><td>${vfHM(l.cumT)}</td><td class="vt-act">${l.to.wi !== undefined ? `<button data-a="up" data-i="${l.to.wi}" aria-label="Su">↑</button><button data-a="dn" data-i="${l.to.wi}" aria-label="Giù">↓</button><button data-a="rm" data-i="${l.to.wi}" aria-label="Rimuovi">✕</button>` : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Totale</td><td>${r.dist.toFixed(1)}</td><td colspan="4"></td><td>${vfHM(r.ete)}</td><td>${vfKg(r.fuel)}</td><td colspan="2"></td></tr></tfoot></table>`;
    };
    bind(draw); draw();
    const err = m => { $('#wErr', root).textContent = m || ''; };
    $('#rLog', root).addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return;
      const i = +b.dataset.i, a = b.dataset.a, w = S.wpts;
      if (a === 'rm') w.splice(i, 1);
      else if (a === 'up' && i > 0) [w[i - 1], w[i]] = [w[i], w[i - 1]];
      else if (a === 'dn' && i < w.length - 1) [w[i + 1], w[i]] = [w[i], w[i + 1]];
      save(); draw();
    });
    $('#wAdd', root).addEventListener('click', () => {
      const id = $('#wId', root).value.trim().toUpperCase(), ll = vfParseLL($('#wLL', root).value);
      if (!id) { err('Dai un nome al fix.'); return; }
      if (!ll) { err('Coordinate non valide: usa «41.80, 12.24» oppure «N41 48.0 E012 14.3».'); return; }
      S.wpts.push({ id, lat: ll.lat, lon: ll.lon, via: $('#wVia', root).value.trim().toUpperCase(), wd: null, ws: null });
      save(); err(''); ['#wId', '#wVia', '#wLL'].forEach(s => { $(s, root).value = ''; }); draw();
    });
    $('#wRoute', root).addEventListener('click', () => {
      if (!S.wpts.length) { err('Non ci sono fix da usare.'); return; }
      S.route = S.wpts.map(w => w.id).join(' DCT '); save(); err('Stringa di rotta aggiornata nel tab Piano.');
    });
    $('#wClear', root).addEventListener('click', e => {
      if (!S.wpts.length) return;
      if (e.target.dataset.sure) { S.wpts = []; save(); delete e.target.dataset.sure; e.target.textContent = 'Svuota fix'; draw(); }
      else { e.target.dataset.sure = 1; e.target.textContent = 'Conferma?'; setTimeout(() => { if (e.target) { delete e.target.dataset.sure; e.target.textContent = 'Svuota fix'; } }, 3000); }
    });
    $('#aAdd', root).addEventListener('click', () => {
      const ic = $('#aIc', root).value.trim().toUpperCase(), ll = vfParseLL($('#aLL', root).value), st = $('#aStat', root);
      if (!/^[A-Z]{4}$/.test(ic)) { say(st, 'ICAO di 4 lettere.', 'warn'); return; }
      if (!ll) { say(st, 'Coordinate non valide.', 'warn'); return; }
      S.apts[ic] = { name: ic, lat: ll.lat, lon: ll.lon, elev: 0 }; save(); say(st, ic + ' salvato.', 'ok'); draw();
    });
  }

  /* ------------------------------- TAB: OFP ------------------------------ */
  function tOfp() {
    body.innerHTML = `<div class="cards2">
      <div class="card"><h3>Carburante</h3><p class="sub">Con la rotta nota, trip e alternato si calcolano da soli. I campi «override» li sostituiscono.</p>
        <div class="unitbar"><span class="sub">Unità</span><div class="seg" id="uSeg"><button data-u="kg">kg</button><button data-u="lb">lb</button></div></div>
        <div class="fg">${F('Consumo medio (/h)', 'burn', { inp: 'decimal' })}${F('Taxi', 'taxi', { inp: 'decimal' })}${F('Contingency (%)', 'cont', { inp: 'decimal' })}${F('Riserva finale (min)', 'resMin', { inp: 'decimal' })}${F('Extra / discrezionale', 'extra', { inp: 'decimal' })}${F('Cost Index (CI)', 'ci', { ph: 'es. 35', inp: 'numeric' })}
          ${F('Trip (override)', 'tripOv', { ph: 'auto', inp: 'decimal' })}${F('Contingency (override)', 'contOv', { ph: 'auto', inp: 'decimal' })}${F('Alternato (override)', 'altnOv', { ph: 'auto', inp: 'decimal' })}${F('Riserva (override)', 'resOv', { ph: 'auto', inp: 'decimal' })}</div>
        <div class="err" id="fWarn"></div><div class="res vf-res" id="fRes"></div></div>
      <div class="card"><h3>Pesi e limiti</h3><p class="sub">Inserisci i dati del tuo aeromobile: verifico ZFW, TOW e LW.</p>
        <div class="fg">${F('Peso a vuoto operativo (OEW)', 'oew', { inp: 'decimal' })}${F('Carico pagante', 'payload', { inp: 'decimal' })}${F('MZFW', 'mzfw', { inp: 'decimal' })}${F('MTOW', 'mtow', { inp: 'decimal' })}${F('MLW', 'mlw', { inp: 'decimal' })}</div>
        <div class="err" id="wWarn"></div><div class="res vf-res" id="wRes"></div></div></div>
      <div class="card vf-wide"><h3>Documento OFP</h3><pre class="mono" id="ofpOut"></pre>
        <div class="vf-actions"><button class="btn" id="ofpCopy">Copia</button><button class="btn ghost" id="ofpSave">Salva .txt</button><span class="stat" id="ofpStat"></span></div></div>`;
    const upd = () => {
      const f = fuelPlan(), u = S.unit, v = n => vfKg(n) + ' ' + u;
      $$('#uSeg button', root).forEach(b => b.classList.toggle('on', b.dataset.u === u));
      $('#fWarn', root).textContent = f.partial ? 'Totale parziale: manca il consumo o un aeroporto non è nel database. Usa gli override.' : (!f.r ? 'Rotta non calcolabile: inserisci il trip a mano (override).' : '');
      $('#fRes', root).innerHTML = rows([['Taxi', v(f.taxi)], ['Trip', v(f.trip)], ['Contingency', v(f.cont)], ['Alternato', v(f.altn)], ['Riserva finale', v(f.res)], ['Extra', v(f.extra)], ['Blocco (ramp)', v(f.ramp), 'big'], ['Autonomia', vfHM(f.endur)], ['Carburante previsto all\'atterraggio', v(f.landing)]]);
      const lim = (val, max, n) => Number.isFinite(max) && Number.isFinite(val) && val > max ? `${n} superato di ${vfKg(val - max)} ${u}.` : '';
      const w = [lim(f.zfw, vfNum(S.mzfw), 'MZFW'), lim(f.tow, vfNum(S.mtow), 'MTOW'), lim(f.lw, vfNum(S.mlw), 'MLW')].filter(Boolean);
      $('#wWarn', root).innerHTML = w.map(vfEsc).join('<br>');
      $('#wRes', root).innerHTML = Number.isFinite(f.zfw) ? rows([['ZFW', v(f.zfw)], ['TOW', v(f.tow), 'big'], ['LW', v(f.lw)]]) : '<div><span>Inserisci OEW e carico pagante.</span></div>';
      $('#ofpOut', root).textContent = ofpText();
    };
    bind(upd); upd();
    $$('#uSeg button', root).forEach(b => b.addEventListener('click', () => { S.unit = b.dataset.u; save(); upd(); }));
    $('#ofpCopy', root).addEventListener('click', () => copy(ofpText(), $('#ofpStat', root)));
    $('#ofpSave', root).addEventListener('click', () => { const n = `OFP_${S.call || 'VOLO'}_${S.dep}-${S.dest}.txt`; download(n, ofpText()); say($('#ofpStat', root), 'Salvato: ' + n, 'ok'); });
  }

  /* ------------------------------ TAB: METEO ----------------------------- */
  function tWx() {
    const chips = [...new Set([S.dep, S.dest, S.altn].filter(Boolean))];
    if (!wxSel) wxSel = chips[0] || '';
    body.innerHTML = `<div class="cards2">
      <div class="card"><h3>METAR e TAF</h3><p class="sub">Scarica da aviationweather.gov oppure incolla il testo (ATIS, client pilota, sito che preferisci).</p>
        <div class="vf-chips" id="wxChips">${chips.map(c => `<button class="btn ghost${c === wxSel ? ' on' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
        <div class="vf-row"><input id="wxIc" value="${vfEsc(wxSel)}" class="up" placeholder="ICAO" autocomplete="off"><button class="btn" id="wxGo">Scarica</button></div><div class="stat" id="wxStat"></div>
        <label>METAR<textarea id="wxM" rows="3" spellcheck="false"></textarea></label><label>TAF<textarea id="wxT" rows="5" spellcheck="false"></textarea></label></div>
      <div class="card"><h3>Decodifica</h3><p class="sub" id="wxSub"></p><div class="res vf-res" id="wxRes"></div>
        <div class="fg"><label>Pista in uso (es. 17 o 170)<input data-k="rwy" value="${vfEsc(S.rwy)}" inputmode="numeric" autocomplete="off"></label><span></span></div>
        <div class="res vf-res" id="wxRw"></div>
        <div class="vf-actions"><button class="btn ghost" id="wxUse">Usa il vento per la rotta</button><span class="stat" id="wxUseSt"></span></div></div></div>`;
    const ta = { m: $('#wxM', root), t: $('#wxT', root) };
    const cur = () => S.wx[wxSel] || { metar: '', taf: '' };
    const load = () => { ta.m.value = cur().metar; ta.t.value = cur().taf; };
    const dec = () => {
      const m = vfMetar(ta.m.value), w = m.wind, hdg = (() => { const n = vfNum(S.rwy); return n > 0 && n <= 36 ? n * 10 : (n > 36 && n <= 360 ? n : NaN); })();
      $('#wxSub', root).textContent = ta.m.value.trim() ? (wxSel + (m.cat ? ' · categoria ' + m.cat : '')) : 'Nessun METAR da decodificare.';
      const cl = (m.clouds || []).map(c => `${c.k} ${c.ft} ft`).join(', ');
      $('#wxRes', root).innerHTML = ta.m.value.trim() ? rows([
        ['Vento', w ? `${w.dir === null ? 'variabile' : String(w.dir).padStart(3, '0') + '°'} / ${w.spd} kt${w.gust ? ' raffiche ' + w.gust : ''}` : '—'],
        ['Visibilità', m.vis === undefined ? '—' : (m.vis >= 9999 ? '10 km o più' : m.vis + ' m')], ['Nubi', m.cavok ? 'CAVOK' : (cl || 'nessuna segnalata')], ['Base minima (BKN+)', m.ceil ? m.ceil + ' ft' : '—'],
        ['Temperatura / rugiada', Number.isFinite(m.temp) ? `${m.temp}° / ${Number.isFinite(m.dew) ? m.dew + '°' : '—'}` : '—'], ['QNH', m.qnh ? m.qnh + ' hPa' : '—']]) : '';
      $('#wxRw', root).innerHTML = (w && w.dir !== null && Number.isFinite(hdg)) ? (() => {
        const spd = Math.max(w.spd, w.gust || 0), a = vfRad(w.dir - hdg), hw = w.spd * Math.cos(a), xw = w.spd * Math.sin(a), gx = spd * Math.sin(a);
        return rows([[hw >= 0 ? 'Vento in prua' : 'Vento in coda', Math.abs(hw).toFixed(0) + ' kt', hw < -5 ? 'bad' : ''], ['Vento al traverso', `${Math.abs(xw).toFixed(0)} kt da ${xw >= 0 ? 'destra' : 'sinistra'}`], ['Traverso con raffiche', Math.abs(gx).toFixed(0) + ' kt']]);
      })() : '';
    };
    load(); dec(); bind(dec);
    const store = () => { S.wx[wxSel] = { metar: ta.m.value, taf: ta.t.value }; save(); dec(); };
    ta.m.addEventListener('input', store); ta.t.addEventListener('input', store);
    const pick = ic => { wxSel = ic; $('#wxIc', root).value = ic; $$('#wxChips button', root).forEach(b => b.classList.toggle('on', b.dataset.c === ic)); load(); dec(); };
    $('#wxChips', root).addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) pick(b.dataset.c); });
    $('#wxIc', root).addEventListener('input', e => { e.target.value = e.target.value.toUpperCase(); wxSel = e.target.value; $$('#wxChips button', root).forEach(b => b.classList.toggle('on', b.dataset.c === wxSel)); load(); dec(); });
    $('#wxGo', root).addEventListener('click', async () => {
      const st = $('#wxStat', root), ic = wxSel.trim();
      if (!/^[A-Z]{4}$/.test(ic)) { say(st, 'Inserisci un ICAO di 4 lettere.', 'warn'); return; }
      say(st, 'Download in corso…');
      try {
        const { metar: m, taf: t, src } = await wxFetchAll(ic);
        if (!alive || wxSel !== ic) return;
        ta.m.value = m; ta.t.value = t; store();
        say(st, m || t ? `Aggiornato ${vfZ(Date.now())} · fonte: ${src}` : 'Nessun dato per ' + ic, m || t ? 'ok' : 'warn');
      } catch (e) { if (alive) say(st, 'Download bloccato dal browser. Avvia server.py e apri http://localhost:8000 (oppure incolla il testo a mano).', 'warn'); }
    });
    $('#wxUse', root).addEventListener('click', () => {
      const w = vfMetar(ta.m.value).wind, st = $('#wxUseSt', root);
      if (!w || w.dir === null) { say(st, 'Serve un vento con direzione definita.', 'warn'); return; }
      S.wd = String(w.dir); S.ws = String(w.spd); save(); say(st, `Vento rotta: ${w.dir}°/${w.spd} kt`, 'ok');
    });
  }

  /* ------------------------------- TAB: ATC ------------------------------ */
  function tAtc() {
    body.innerHTML = `<div class="vf-actions top"><button class="btn" id="atcGo">Aggiorna da VATSIM</button><span class="stat" id="atcSt"></span></div><div id="atcOut"></div>`;
    const out = $('#atcOut', root), st = $('#atcSt', root);
    const render = () => {
      if (!vfFeed) { out.innerHTML = '<div class="vf-empty">Premi «Aggiorna da VATSIM» per vedere ATC e traffico online sui tuoi aeroporti.</div>'; return; }
      const ctrl = (vfFeed.controllers || []).filter(c => c.facility > 0), atis = vfFeed.atis || [], pil = vfFeed.pilots || [];
      const list = [...new Set([S.dep, S.dest, S.altn].filter(Boolean))];
      const mine = S.call && pil.some(p => p.callsign === S.call);
      const fir = (S.dep || '').slice(0, 2);
      const card = ic => {
        const c = ctrl.filter(x => x.callsign.startsWith(ic + '_')).sort((a, b) => a.facility - b.facility);
        const a = atis.filter(x => x.callsign.startsWith(ic + '_'));
        const dep = pil.filter(p => p.flight_plan && p.flight_plan.departure === ic).length, arr = pil.filter(p => p.flight_plan && p.flight_plan.arrival === ic).length;
        return `<div class="card"><h3>${vfEsc(ic)} · ${vfEsc(aptName(ic))}</h3><p class="sub">${dep} in partenza · ${arr} in arrivo</p>
          ${c.length ? `<div class="vf-list">${c.map(x => `<div><b>${vfEsc(x.callsign)}</b><span>${vfEsc(x.frequency)} · ${vfEsc(x.name || '')}</span></div>`).join('')}</div>` : '<p class="sub">Nessun controllore online: usa 122.800 e il traffico in cieco.</p>'}
          ${a.map(x => `<div class="vf-atis"><b>${vfEsc(x.callsign)} ${vfEsc(x.frequency)}${x.atis_code ? ' · Information ' + vfEsc(x.atis_code) : ''}</b><p>${vfEsc((x.text_atis || []).join(' '))}</p></div>`).join('')}</div>`;
      };
      const ctr = fir.length === 2 ? ctrl.filter(x => x.callsign.startsWith(fir) && /_(CTR|FSS)$/.test(x.callsign)) : [];
      out.innerHTML = `<div class="cards3">${list.map(card).join('')}</div>
        <div class="card vf-wide"><h3>Centri di controllo (${vfEsc(fir)}…)</h3>${ctr.length ? `<div class="vf-list">${ctr.map(x => `<div><b>${vfEsc(x.callsign)}</b><span>${vfEsc(x.frequency)} · ${vfEsc(x.name || '')}</span></div>`).join('')}</div>` : '<p class="sub">Nessun centro online per questa regione.</p>'}
          <p class="sub">${pil.length} piloti e ${ctrl.length} controllori online in tutta la rete.${S.call ? (mine ? ` <b class="warn-t">Il callsign ${vfEsc(S.call)} risulta già online.</b>` : ` Il callsign ${vfEsc(S.call)} non risulta in uso.`) : ''}</p></div>`;
      if (vfFeedAt) say(st, 'Dati delle ' + vfZ(vfFeedAt), 'ok');
    };
    const go = async () => {
      say(st, 'Download dei dati VATSIM…');
      try {
        const r = await fetch('https://data.vatsim.net/v3/vatsim-data.json', { cache: 'no-store' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        vfFeed = await r.json(); vfFeedAt = Date.now();
        if (alive && tab === 'atc') render();
      } catch (e) { if (alive) say(st, 'Feed VATSIM non raggiungibile (rete o blocco del browser).', 'warn'); }
    };
    $('#atcGo', root).addEventListener('click', go); render();
  }

  /* ------------------------------- TAB: VOLO ----------------------------- */
  const PHASES = [
    ['Preparazione', ['Piano di volo compilato e controllato', 'METAR/TAF di partenza, arrivo e alternato letti', 'NOTAM e piste in uso verificati', 'OFP calcolato: carburante e pesi nei limiti', 'Client pilota connesso (callsign e tipo corretti, voce attiva)', 'Piano di volo depositato nel client VATSIM', 'ATC online controllato (tab ATC)']],
    ['Clearance e pushback', ['ATIS ascoltato e Information annotata', 'Clearance IFR richiesta a Delivery', 'Read-back: SID, quota iniziale, squawk, frequenza Departure', 'FMC/GPS: SID, pista e rotta inseriti', 'Pushback e avviamento autorizzati da Ground']],
    ['Rullaggio e decollo', ['Checklist di rullaggio, flap e trim', 'Briefing di decollo (V1, VR, V2, procedura di emergenza)', 'Transponder in Mode C, luci esterne accese', 'Autorizzazione al decollo ricevuta e ripetuta']],
    ['Salita e crociera', ['Frequenza Departure/Centro corretta, contatto stabilito', 'QNH → STD (1013) al livello di transizione', 'Livello di crociera raggiunto, regolata la velocità', 'Carburante confrontato con OFP ai fix principali']],
    ['Discesa e avvicinamento', ['ATIS di destinazione ascoltato', 'STAR e avvicinamento briefati, pista e minimi chiari', 'STD → QNH locale alla quota di transizione', 'Checklist di discesa e avvicinamento completate', 'Autorizzazione all\'avvicinamento e all\'atterraggio']],
    ['Atterraggio e parcheggio', ['Pista libera, contatto con Ground', 'Parcheggio, motori spenti, checklist finale', 'Squawk in standby e disconnessione da VATSIM']]
  ];
  function tFly() {
    const tot = PHASES.reduce((s, p) => s + p[1].length, 0);
    body.innerHTML = `<div class="cards3">
      <div class="card"><div class="vf-top"><h3>Checklist di volo</h3><button class="btn ghost" id="chkReset">Azzera</button></div><p class="sub" id="chkSum"></p>
        ${PHASES.map((p, pi) => `<h4 class="vf-h">${p[0]} <small id="ph${pi}"></small></h4>${p[1].map((t, i) => `<label class="chk"><input type="checkbox" data-c="${pi}.${i}"${S.chk[pi + '.' + i] ? ' checked' : ''}><span>${vfEsc(t)}</span></label>`).join('')}`).join('')}</div>
      <div class="vf-col"><div class="card"><h3>Registro OOOI</h3><p class="sub">Ora UTC: <b id="utcNow"></b></p><div class="vf-list" id="oooi"></div><div class="res vf-res" id="oooiRes"></div></div>
        <div class="card"><h3>Riferimenti rapidi</h3><div class="res vf-res">${rows([['UNICOM (senza ATC)', '122.800'], ['Emergenza', '121.500'], ['Squawk IFR senza ATC', '2000'], ['Squawk VFR Europa / USA', '7000 / 1200'], ['Emergenza · radio · dirottamento', '7700 · 7600 · 7500']])}</div></div></div>
      <div class="card"><h3>Chiamate radio</h3><p class="sub">Si compilano con i dati del volo. Adatta il nome della stazione a quello usato dall'ATC.</p>
        <div class="fg">${F('Stand / parcheggio', 'stand', { up: 1 })}${F('Information ATIS', 'atis', { up: 1, ph: 'es. B' })}</div><div class="vf-radio" id="radio"></div></div></div>`;
    const sum = () => {
      let n = 0; PHASES.forEach((p, pi) => { const d = p[1].filter((_, i) => S.chk[pi + '.' + i]).length; n += d; $('#ph' + pi, root).textContent = `${d}/${p[1].length}`; });
      $('#chkSum', root).textContent = `${n} di ${tot} completati`;
    };
    sum();
    body.addEventListener('change', function h(e) {
      if (tab !== 'fly') { body.removeEventListener('change', h); return; }
      const c = e.target.dataset && e.target.dataset.c; if (!c) return;
      if (e.target.checked) S.chk[c] = 1; else delete S.chk[c];
      save(); sum();
    });
    $('#chkReset', root).addEventListener('click', e => {
      if (!Object.keys(S.chk).length) return;
      if (e.target.dataset.sure) { S.chk = {}; save(); tFly(); }
      else { e.target.dataset.sure = 1; e.target.textContent = 'Conferma?'; setTimeout(() => { if (e.target) { delete e.target.dataset.sure; e.target.textContent = 'Azzera'; } }, 3000); }
    });
    const KEYS = [['out', 'OUT', 'Pushback / blocchi via'], ['off', 'OFF', 'Decollo'], ['on', 'ON', 'Atterraggio'], ['in', 'IN', 'Blocchi a terra']];
    const oooi = () => {
      $('#oooi', root).innerHTML = KEYS.map(([k, n, d]) => `<div><b>${n}</b><span>${d}</span><em>${S.log[k] ? vfZ(S.log[k]) : '—'}</em><button class="btn ghost" data-k2="${k}">${S.log[k] ? '✕' : 'Ora'}</button></div>`).join('');
      const L = S.log, bl = L.out && L.in ? (L.in - L.out) / 3600e3 : NaN, fl = L.off && L.on ? (L.on - L.off) / 3600e3 : NaN;
      $('#oooiRes', root).innerHTML = rows([['Tempo di blocco', bl > 0 ? vfHM(bl) : '—'], ['Tempo di volo', fl > 0 ? vfHM(fl) : '—'], ['Previsto (rotta)', (() => { const r = route(); return r ? vfHM(r.ete) : '—'; })()]]);
    };
    oooi();
    $('#oooi', root).addEventListener('click', e => { const b = e.target.closest('button[data-k2]'); if (!b) return; const k = b.dataset.k2; if (S.log[k]) delete S.log[k]; else S.log[k] = Date.now(); save(); oooi(); });
    const nowTick = () => { const n = $('#utcNow', root); if (n) n.textContent = vfZ(Date.now()); }; nowTick(); tick = setInterval(nowTick, 1000);
    const radio = () => {
      const c = S.call || '[callsign]', ac = S.ac || '[tipo]', st = S.stand || '[stand]', inf = S.atis || '[X]';
      const D = aptName(S.dep).split(' ')[0], A = aptName(S.dest).split(' ')[0], fl = S.fl || '—';
      const lines = [
        ['Clearance', `${D} Delivery, ${c}, ${ac}, stand ${st}, request IFR clearance to ${aptName(S.dest)}, information ${inf}.`],
        ['Pushback', `${D} Ground, ${c}, stand ${st}, request pushback and start-up, information ${inf}.`],
        ['Rullaggio', `${D} Ground, ${c}, ready to taxi, IFR to ${S.dest}.`],
        ['Decollo', `${D} Tower, ${c}, holding point, ready for departure.`],
        ['Contatto Centro', `${c}, passing FL100, climbing FL${fl}, with you.`],
        ['Discesa', `${A} Approach, ${c}, descending, information ${inf}, request ILS approach.`],
        ['Dopo l\'atterraggio', `${A} Ground, ${c}, runway vacated, request taxi to stand.`]
      ];
      $('#radio', root).innerHTML = lines.map(([t, s]) => `<div class="vf-say"><small>${t}</small><p>${vfEsc(s)}</p></div>`).join('');
    };
    radio(); bind(radio);
  }

  /* ------------------------------- NAVIGAZIONE --------------------------- */
  const TAB = { fpl: tFpl, rte: tRte, ofp: tOfp, wx: tWx, atc: tAtc, fly: tFly };
  function show(t) {
    tab = TAB[t] ? t : 'fpl'; S.tab = tab; save(); clearInterval(tick);
    $$('button', seg).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    body.scrollTop = 0; TAB[tab]();
  }
  $$('button', seg).forEach(b => b.addEventListener('click', () => show(b.dataset.t)));
  header(); show(tab);
  return { destroy() { alive = false; clearInterval(tick); } };
}
