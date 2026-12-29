/* ==========================================================================
   App Meteo (con radar e cielo per orario)
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const WMO = c => c === 0 ? ['Sereno', '☀️'] : c <= 2 ? ['Poco nuvoloso', '🌤️'] : c === 3 ? ['Coperto', '☁️'] : c <= 48 ? ['Nebbia', '🌫️'] : c <= 57 ? ['Pioggerella', '🌦️'] : c <= 67 ? ['Pioggia', '🌧️'] : c <= 77 ? ['Neve', '🌨️'] : c <= 82 ? ['Rovesci', '🌦️'] : c <= 86 ? ['Rovesci di neve', '🌨️'] : ['Temporale', '⛈️'];

/* ------------------- METEO celeste (offline-first) + cielo per orario ------------------- */
const WX_SKY = {
  giorno:   ['#2c74cf', '#79b9ee', 'Giorno'],
  alba:     ['#4d5fa8', '#f4a97a', 'Alba'],
  tramonto: ['#37579f', '#f0805a', 'Tramonto'],
  notte:    ['#0e1a3b', '#2f4e8a', 'Notte']
};
const wxPhase = h => h >= 5 && h < 8 ? 'alba' : h >= 8 && h < 17.5 ? 'giorno' : h >= 17.5 && h < 20 ? 'tramonto' : 'notte';
const wxSkyOf = (tz, d) => {
  const set = LS.get('ipad.wxtheme', 'auto'); if (WX_SKY[set]) return set;
  let h; try { h = +new Intl.DateTimeFormat('en-GB', { timeZone: tz || undefined, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d || new Date()).reduce((a, p) => (p.type === 'hour' ? a + (+p.value % 24) : p.type === 'minute' ? a + p.value / 60 : a), 0); } catch (e) { h = (d || new Date()).getHours(); }
  return wxPhase(h);
};
const wxGrad = k => `linear-gradient(170deg,${WX_SKY[k][0]},${WX_SKY[k][1]})`;
function wxSkyApply() {
  const w = LS.get('ipad.wxw', null), c = w && WX_CITIES.find(x => x.n === w.city), k = wxSkyOf(c ? c.tz : undefined);
  $$('.w-weather').forEach(e => {
    e.style.background = wxGrad(k); e.dataset.sky = k;
    if (w) { const set = (q, t) => { const n = $(q, e); if (n && n.textContent !== t) n.textContent = t; }; set('.wcity', w.city); set('.wtemp', w.t + '°'); set('.wcond', WX_TXT[w.k] + (w.sim ? ' (sim.)' : '')); set('.whl', `Max ${w.mx}° · Min ${w.mn}°`);
      let ic = $('.wic', e); if (!ic) { ic = el('span', 'wic'); e.append(ic); } const h = wxIcon(w.k, w.night, 40); if (ic.dataset.k !== w.k + w.night) { ic.innerHTML = h; ic.dataset.k = w.k + w.night; } }
  });
}
async function wxWidgetLoad() {
  const c = WX_CITIES[clamp(+LS.get('ipad.wxcity', 0) || 0, 0, WX_CITIES.length - 1)]; let d;
  try { d = await wxLive(c); } catch (e) { d = wxSim(c); }
  LS.set('ipad.wxw', { city: c.n, t: d.now.t, k: d.now.k, mx: d.days[0].mx, mn: d.days[0].mn, night: d.now.night, sim: d.sim, ts: Date.now() }); wxSkyApply();
}
const WX_CITIES = [
  { n: 'Roma', tz: 'Europe/Rome', lat: 41.9, lon: 12.5, ic: 'LIRF', t: 17, a: 9 }, { n: 'Milano', tz: 'Europe/Rome', lat: 45.46, lon: 9.19, ic: 'LIML', t: 14, a: 11 },
  { n: 'Londra', tz: 'Europe/London', lat: 51.5, lon: -0.12, ic: 'EGLL', t: 11, a: 8 }, { n: 'New York', tz: 'America/New_York', lat: 40.71, lon: -74.0, ic: 'KJFK', t: 13, a: 13 },
  { n: 'Tokyo', tz: 'Asia/Tokyo', lat: 35.68, lon: 139.69, ic: 'RJTT', t: 16, a: 12 }
];
const wxKind = c => c === 0 ? 'sun' : c <= 2 ? 'part' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 77 || c >= 85 && c <= 86 ? 'snow' : 'storm';
const WX_TXT = { sun: 'Sereno', part: 'Poco nuvoloso', cloud: 'Coperto', fog: 'Nebbia', rain: 'Pioggia', snow: 'Neve', storm: 'Temporale' };
const wxIcon = (k, night, sz = 28) => {
  const sun = '<g stroke="#ffd60a" stroke-width="2.4" stroke-linecap="round"><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l3 3M22 22l3 3M7 25l3-3M22 10l3-3"/></g><circle cx="16" cy="16" r="7" fill="#ffd60a"/>',
    moon = '<path d="M21 4a12 12 0 1 0 7 20A10 10 0 0 1 21 4z" fill="#f2f2f7"/>', cl = (x, y, f = '#fff') => `<g fill="${f}"><circle cx="${x + 6}" cy="${y + 8}" r="6"/><circle cx="${x + 13}" cy="${y + 5}" r="7.5"/><circle cx="${x + 20}" cy="${y + 9}" r="5.5"/><rect x="${x + 6}" y="${y + 8}" width="14" height="6"/></g>`;
  const body = k === 'sun' ? (night ? moon : sun) : k === 'part' ? (night ? '<g transform="scale(.7) translate(10 -2)">' + moon + '</g>' : '<g transform="scale(.7) translate(12 -2)">' + sun + '</g>') + cl(2, 12)
    : k === 'cloud' ? cl(2, 8, '#e6eaf2') : k === 'fog' ? cl(2, 4, '#dfe4ee') + '<g stroke="#dfe4ee" stroke-width="2.4" stroke-linecap="round"><path d="M6 22h20M9 27h14"/></g>'
    : k === 'rain' ? cl(2, 3, '#d5dbe8') + '<g stroke="#7ec8ff" stroke-width="2.4" stroke-linecap="round"><path d="M10 22l-2 5M16 22l-2 5M22 22l-2 5"/></g>'
    : k === 'snow' ? cl(2, 3, '#e3e8f2') + '<g fill="#fff"><circle cx="10" cy="24" r="1.8"/><circle cx="16" cy="27" r="1.8"/><circle cx="22" cy="24" r="1.8"/></g>'
    : cl(2, 3, '#aab3c6') + '<path d="M17 17l-4 7h4l-2 6 7-9h-4l2-4z" fill="#ffd60a"/>';
  return `<svg viewBox="0 0 32 32" width="${sz}" height="${sz}">${body}</svg>`;
};
function wxSim(c) {
  const now = new Date(), seed = (n, i) => { const x = Math.sin((n + 1) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  const mo = now.getMonth(), seas = Math.cos((mo - 6.5) * Math.PI / 6) * (c.lat < 0 ? -1 : 1), base = c.t + seas * c.a * .5;
  const hLoc = +new Intl.DateTimeFormat('en-GB', { timeZone: c.tz, hour: '2-digit', hour12: false }).format(now) % 24;
  const nameN = c.n.length, day = Math.floor(now / 864e5);
  const dayD = i => { const r = seed(nameN, day + i), k = r < .5 ? 'sun' : r < .7 ? 'part' : r < .85 ? 'cloud' : r < .95 ? 'rain' : 'storm', mx = base + 4 + (seed(nameN + 3, day + i) - .5) * 5 - (k === 'rain' ? 3 : 0); return { k, mx: Math.round(mx), mn: Math.round(mx - 8 - seed(nameN + 5, day + i) * 3) }; };
  const days = Array.from({ length: 7 }, (_, i) => dayD(i)), d0 = days[0];
  const tAt = h => Math.round((d0.mx + d0.mn) / 2 + (d0.mx - d0.mn) / 2 * Math.sin((((h % 24) + 24) % 24 - 9) / 24 * 2 * Math.PI));
  const hrs = Array.from({ length: 12 }, (_, i) => { const h = (hLoc + i) % 24; return { h, t: tAt(h), k: i > 6 && d0.k === 'sun' ? 'part' : d0.k, night: h < 6 || h >= 20 }; });
  return { sim: true, now: { t: tAt(hLoc), k: d0.k, wind: 4 + Math.round(seed(nameN, day) * 12), dir: Math.round(seed(nameN + 9, day) * 36) * 10 % 360, qnh: 1008 + Math.round(seed(nameN + 7, day) * 16), hum: 40 + Math.round(seed(nameN + 2, day) * 40), vis: d0.k === 'rain' ? 6 : 10, night: hLoc < 6 || hLoc >= 20 }, hrs, days, hLoc };
}
async function wxLive(c) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,relative_humidity_2m,visibility,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&wind_speed_unit=kn&timezone=auto&forecast_days=7`;
  const j = await swJson(u), cu = j.current, t0 = cu.time.slice(0, 13); let i0 = j.hourly.time.findIndex(t => t.slice(0, 13) >= t0); if (i0 < 0) i0 = 0;
  const hrs = Array.from({ length: 12 }, (_, i) => ({ h: +j.hourly.time[i0 + i].slice(11, 13), t: Math.round(j.hourly.temperature_2m[i0 + i]), k: wxKind(j.hourly.weather_code[i0 + i]), night: !j.hourly.is_day[i0 + i] }));
  return { sim: false, now: { t: Math.round(cu.temperature_2m), k: wxKind(cu.weather_code), wind: Math.round(cu.wind_speed_10m), dir: Math.round(cu.wind_direction_10m), qnh: Math.round(cu.pressure_msl), hum: Math.round(cu.relative_humidity_2m), vis: Math.round((cu.visibility || 10000) / 1000), night: !cu.is_day },
    hrs, days: j.daily.time.map((d, i) => ({ k: wxKind(j.daily.weather_code[i]), mx: Math.round(j.daily.temperature_2m_max[i]), mn: Math.round(j.daily.temperature_2m_min[i]) })), hLoc: +cu.time.slice(11, 13) };
}
function buildWeather(root) {
  root.classList.remove('wx2'); root.classList.add('wxs');
  const st = LS.get('ipad.wxcity', 0); let ci = clamp(+st || 0, 0, WX_CITIES.length - 1), alive = true, data = {};
  const draw = () => {
    const c = WX_CITIES[ci], d = data[c.n] || wxSim(c), sky = wxSkyOf(c.tz), n = d.now, set = LS.get('ipad.wxtheme', 'auto');
    root.style.background = wxGrad(sky); root.dataset.sky = sky;
    const pad = v => String(v).padStart(2, '0'), z = d.hLoc, now = new Date(), zt = now.toLocaleTimeString('it-IT', { timeZone: c.tz, hour: '2-digit', minute: '2-digit' });
    const gmin = Math.min(...d.days.map(x => x.mn)), gmax = Math.max(...d.days.map(x => x.mx)), span = Math.max(1, gmax - gmin);
    const dn = new Date(); const names = i => i === 0 ? 'Oggi' : new Date(dn.getFullYear(), dn.getMonth(), dn.getDate() + i).toLocaleDateString('it-IT', { weekday: 'short' }).replace('.', '').replace(/^./, x => x.toUpperCase());
    const vis = n.vis >= 10 ? 'CAVOK' : n.vis + 'KM', fr = n.vis >= 8 ? 'VFR' : n.vis >= 5 ? 'MVFR' : 'IFR', frc = fr === 'VFR' ? '#30d158' : fr === 'MVFR' ? '#0a84ff' : '#ff453a';
    const dd = String((Math.round(n.dir / 10) * 10) % 360 || 360).padStart(3, '0'), mt = `${c.ic} ${pad(now.getUTCDate())}${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}Z ${dd}${pad(Math.min(99, n.wind))}KT ${n.vis >= 10 ? 'CAVOK' : String(n.vis * 1000).padStart(4, '0')} ${pad(Math.max(0, n.t))}/${pad(Math.max(0, n.t - 8))} Q${n.qnh}`;
    root.innerHTML = `<div class="wxs-in">
      <div class="wxs-tabs">${WX_CITIES.map((x, i) => `<button class="${i === ci ? 'on' : ''}" data-i="${i}">${x.n}</button>`).join('')}<button class="alt" id="wxsRad">Radar ›</button></div>
      <h1 class="wxs-city">${c.n}</h1><div class="wxs-big">${n.t}°</div><div class="wxs-cond">${WX_TXT[n.k]}</div><div class="wxs-hl">Max ${d.days[0].mx}° · Min ${d.days[0].mn}° · ${zt}</div>
      <section class="wxs-card"><h4>Previsioni orarie</h4><div class="wxs-hrs">${d.hrs.map((h, i) => `<div><span>${i ? pad(h.h) : 'Ora'}</span>${wxIcon(h.k, h.night)}<b>${h.t}°</b></div>`).join('')}</div></section>
      <div class="wxs-grid"><section class="wxs-card"><h4>Prossimi 7 giorni</h4>${d.days.map((x, i) => `<div class="wxs-day"><span>${names(i)}</span>${wxIcon(x.k, false, 24)}<em>${x.mn}°</em><i class="bar"><u style="left:${(x.mn - gmin) / span * 100}%;width:${Math.max(8, (x.mx - x.mn) / span * 100)}%"></u></i><b>${x.mx}°</b></div>`).join('')}</section>
        <div class="wxs-side"><section class="wxs-card"><h4>METAR (${d.sim ? 'simulato' : 'stimato'}) · <span class="wxs-fr" style="background:${frc}">${fr}</span></h4><code>${mt}</code></section>
          <div class="wxs-tiles"><section class="wxs-card"><h4>Vento</h4><b>${n.wind} kt</b><small>da ${dd}°</small></section><section class="wxs-card"><h4>QNH</h4><b>${n.qnh}</b><small>hPa</small></section>
          <section class="wxs-card"><h4>Umidità</h4><b>${n.hum}%</b><small>Punto di rugiada ${n.t - Math.round((100 - n.hum) / 5)}°</small></section><section class="wxs-card"><h4>Visibilità</h4><b>${n.vis >= 10 ? '10 km' : n.vis + ' km'}</b><small>${n.vis >= 10 ? 'Ottima' : 'Ridotta'}</small></section></div></div></div>
      <section class="wxs-card wxs-set"><h4>Cielo</h4><div class="wxs-seg">${['auto', 'giorno', 'alba', 'tramonto', 'notte'].map(k => `<button data-s="${k}" class="${set === k ? 'on' : ''}">${k === 'auto' ? 'Auto (orario)' : WX_SKY[k][2]}</button>`).join('')}</div>
        <small>Il colore del cielo cambia in base all'ora della città (Auto) e si applica anche al widget in home. ${d.sim ? 'Dati simulati: nessuna connessione.' : 'Dati: Open-Meteo.'}</small></section></div>`;
    $$('.wxs-tabs button[data-i]', root).forEach(b => b.onclick = () => { ci = +b.dataset.i; LS.set('ipad.wxcity', ci); fetchCity(); wxWidgetLoad(); draw(); });
    $$('.wxs-seg button', root).forEach(b => b.onclick = () => { LS.set('ipad.wxtheme', b.dataset.s); wxSkyApply(); draw(); });
    $('#wxsRad', root).onclick = () => { alive = false; clearInterval(iv); root.classList.remove('wxs'); root.style.background = ''; root.innerHTML = ''; buildWeatherPro(root); const b = el('button', 'wxs-back', '‹ Meteo'); b.onclick = () => { root.classList.remove('wx2'); root.innerHTML = ''; root.classList.add('wxs'); buildWeatherSimple(root); }; root.prepend(b); };
  };
  const fetchCity = () => { const c = WX_CITIES[ci]; wxLive(c).then(d => { data[c.n] = d; if (alive) draw(); }).catch(() => {}); };
  draw(); fetchCity();
  const iv = setInterval(() => { if (alive) { draw(); } }, 60000);
  return { destroy() { alive = false; clearInterval(iv); root.style.background = ''; } };
}
const buildWeatherSimple = buildWeather;

function buildWeatherPro(root) {
  root.classList.add('wx2');
  const S = Object.assign({ pl: [], sel: 0 }, LS.get('ipad.wxplaces', {})), save = () => LS.set('ipad.wxplaces', S), esc = vfEsc;
  if (!S.pl.length) { const ic = String(LS.get('ipad.homeapt', '') || (LS.get('ipad.vfly', {}) || {}).dep || '').toUpperCase(), a = VF_APTS[ic]; S.pl = [a ? { n: ic + ' · ' + a[0], lat: a[1], lon: a[2] } : { n: 'Roma', lat: 41.9, lon: 12.5 }]; S.sel = 0; }
  if (!S.pl[S.sel]) S.sel = 0;
  root.innerHTML = `<div class="wx"><div class="wx-head"><h1 class="lt">Meteo</h1><div class="wx-ctl"><select id="wxP"></select><input class="wx-in" id="wxQ" placeholder="Cerca città…" autocomplete="off"><button class="gx-btn on" id="wxGo">Cerca</button><button class="gx-btn" id="wxDel">Rimuovi</button></div><div class="rd-tabs"><button class="gx-btn on" data-t="o">Oggi</button><button class="gx-btn" data-t="r">Radar</button></div></div><div id="wxRes"></div><div class="wx-body" id="wxB"></div></div>`;
  let tab = 'o', off = null;
  const fillSel = () => { $('#wxP', root).innerHTML = S.pl.map((p, i) => `<option value="${i}"${i === S.sel ? ' selected' : ''}>${esc(p.n)}</option>`).join(''); };
  const viewToday = () => {
    const B = $('#wxB', root), p = S.pl[S.sel]; B.innerHTML = '<p class="wx-s">Caricamento…</p>'; let alive = true;
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,relative_humidity_2m,visibility&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&wind_speed_unit=kn&timezone=auto&forecast_days=7`;
    swJson(u).then(j => {
      if (!alive) return;
      const c = j.current, [tx, ic] = WMO(c.weather_code), t0 = c.time.slice(0, 13); let i0 = j.hourly.time.findIndex(t => t.slice(0, 13) >= t0); if (i0 < 0) i0 = 0;
      const hrs = j.hourly.time.slice(i0, i0 + 24).map((t, k) => { const i = i0 + k; return `<div class="wx-h"><span>${t.slice(11, 13)}</span><i>${WMO(j.hourly.weather_code[i])[1]}</i><b>${Math.round(j.hourly.temperature_2m[i])}°</b><em>${j.hourly.precipitation_probability[i] ?? 0}%</em></div>`; }).join('');
      const days = j.daily.time.map((d, i) => `<div class="wx-d"><span>${new Date(d + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long' })}</span><i>${WMO(j.daily.weather_code[i])[1]}</i><em>${j.daily.precipitation_probability_max[i] ?? 0}%</em><b>${Math.round(j.daily.temperature_2m_max[i])}°</b><u>${Math.round(j.daily.temperature_2m_min[i])}°</u></div>`).join('');
      B.innerHTML = `<div class="wx-now"><div><div class="wx-city">${esc(p.n)}</div><div class="wx-big">${Math.round(c.temperature_2m)}°</div><div class="wx-cond">${ic} ${tx} · percepita ${Math.round(c.apparent_temperature)}°</div></div>
        <div class="wx-det"><div><span>Vento</span><b>${String(Math.round(c.wind_direction_10m)).padStart(3, '0')}° ${Math.round(c.wind_speed_10m)} kt</b></div><div><span>Raffiche</span><b>${Math.round(c.wind_gusts_10m)} kt</b></div><div><span>Pressione</span><b>${Math.round(c.pressure_msl)} hPa</b></div><div><span>Umidità</span><b>${c.relative_humidity_2m}%</b></div><div><span>Visibilità</span><b>${c.visibility >= 10000 ? '10 km +' : (c.visibility / 1000).toFixed(1) + ' km'}</b></div></div></div>
        <h3 class="wx-t">Prossime 24 ore</h3><div class="wx-hrs">${hrs}</div><h3 class="wx-t">7 giorni</h3><div class="wx-days">${days}</div><p class="wx-s">Dati: Open-Meteo${typeof SRV !== 'undefined' && SRV ? ' · via server locale' : ''}</p>`;
    }).catch(() => { if (alive) B.innerHTML = '<p class="wx-s">Meteo non raggiungibile (rete o blocco del browser).</p>'; });
    return () => { alive = false; };
  };
  const viewRadar = () => {
    const B = $('#wxB', root), p = S.pl[S.sel], onSrv = typeof SRV !== 'undefined' && SRV;
    B.innerHTML = `<div class="wx-map"><canvas id="wxCv"></canvas><div class="wx-info" id="wxI">Radar pioggia · caricamento…</div></div><div class="wx-bar"><button class="gx-btn on" id="wxPl">❚❚</button><input type="range" class="range" id="wxS" min="0" max="0" value="0"><span id="wxT"></span><button class="gx-btn" id="wxZ">＋</button><button class="gx-btn" id="wxY">−</button><button class="gx-btn" id="wxC">Centra</button></div>`;
    const cv = $('#wxCv', B), cx = cv.getContext('2d'), info = $('#wxI', B), sld = $('#wxS', B), lab = $('#wxT', B);
    const nx = lon => (lon + 180) / 360, ny = lat => { const sn = Math.sin(vfRad(clamp(lat, -85, 85))); return .5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI); };
    const V = { x: nx(p.lon), y: ny(p.lat), z: 6 }, imgs = new Map(); let frames = [], npast = 0, fi = 0, host = '', playing = true, alive = true;
    const tile = url => { let im = imgs.get(url); if (!im) { if (imgs.size > 700) imgs.clear(); im = new Image(); im.onload = () => { if (alive) draw(); }; im.src = url; imgs.set(url, im); } return im; };
    const layer = (urlFn, maxZ, alpha, W, w, h) => {
      const tz = clamp(Math.floor(V.z), 1, maxZ), n = 2 ** tz, ts = W / n;
      const x0 = Math.floor((V.x - w / 2 / W) * n), x1 = Math.floor((V.x + w / 2 / W) * n), y0 = Math.floor((V.y - h / 2 / W) * n), y1 = Math.floor((V.y + h / 2 / W) * n);
      cx.globalAlpha = alpha;
      for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) { if (ty < 0 || ty >= n) continue; const im = tile(urlFn(tz, ((tx % n) + n) % n, ty)); if (im.complete && im.naturalWidth) cx.drawImage(im, (tx / n - V.x) * W + w / 2, (ty / n - V.y) * W + h / 2, ts + .6, ts + .6); }
      cx.globalAlpha = 1;
    };
    function draw() {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const W = 256 * 2 ** V.z; cx.fillStyle = '#0b1220'; cx.fillRect(0, 0, w, h);
      if (onSrv) { layer((z, x, y) => `/api/tile/${z}/${x}/${y}.png`, 12, 1, W, w, h); cx.fillStyle = 'rgba(8,12,24,.5)'; cx.fillRect(0, 0, w, h); }
      else if (typeof vfGeo !== 'undefined' && vfGeo) {
        cx.fillStyle = '#1b2333'; cx.strokeStyle = 'rgba(255,255,255,.18)'; cx.lineWidth = 1;
        vfGeo.forEach(rs => { const bb = rs[0].b; if ((bb[2] - V.x) * W < -w / 2 || (bb[0] - V.x) * W > w / 2 || (bb[3] - V.y) * W < -h / 2 || (bb[1] - V.y) * W > h / 2) return; cx.beginPath(); rs.forEach(r => { const q = r.p; for (let i = 0; i < q.length; i += 2) { const x = (q[i] - V.x) * W + w / 2, y = (q[i + 1] - V.y) * W + h / 2; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.closePath(); }); cx.fill('evenodd'); cx.stroke(); });
      }
      if (frames[fi]) layer((z, x, y) => `${host}${frames[fi].path}/256/${z}/${x}/${y}/2/1_1.png`, 7, .78, W, w, h);
      const px = (nx(p.lon) - V.x) * W + w / 2, py = (ny(p.lat) - V.y) * W + h / 2;
      cx.fillStyle = '#ffd60a'; cx.beginPath(); cx.arc(px, py, 6, 0, 7); cx.fill(); cx.strokeStyle = '#000'; cx.stroke(); cx.fillStyle = '#fff'; cx.font = '13px sans-serif'; cx.fillText(p.n.split(',')[0], px + 10, py + 4);
    }
    const lbl = () => { const f = frames[fi]; if (!f) return; sld.value = fi; lab.textContent = new Date(f.time * 1000).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + (fi >= npast ? ' · previsione' : ''); };
    let drag = null;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointermove', e => { if (!drag) return; const k = 1 / (256 * 2 ** V.z * scaleK); V.x -= (e.clientX - drag.x) * k; V.y -= (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; draw(); });
    cv.addEventListener('pointerup', () => { drag = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); V.z = clamp(V.z - Math.sign(e.deltaY) * .5, 3, 10); draw(); }, { passive: false });
    $('#wxZ', B).onclick = () => { V.z = clamp(V.z + .5, 3, 10); draw(); }; $('#wxY', B).onclick = () => { V.z = clamp(V.z - .5, 3, 10); draw(); };
    $('#wxC', B).onclick = () => { V.x = nx(p.lon); V.y = ny(p.lat); draw(); };
    $('#wxPl', B).onclick = e => { playing = !playing; e.target.textContent = playing ? '❚❚' : '▶'; };
    sld.oninput = () => { fi = +sld.value; playing = false; $('#wxPl', B).textContent = '▶'; lbl(); draw(); };
    const iv = setInterval(() => { if (playing && frames.length) { fi = (fi + 1) % frames.length; lbl(); draw(); } }, 750);
    if (typeof vfLoadGeo === 'function' && !onSrv) vfLoadGeo().then(() => { if (alive) draw(); }).catch(() => {});
    swJson('https://api.rainviewer.com/public/weather-maps.json').then(j => {
      host = j.host; npast = (j.radar.past || []).length; frames = [...(j.radar.past || []), ...(j.radar.nowcast || [])]; fi = Math.max(0, npast - 1); sld.max = Math.max(0, frames.length - 1);
      info.textContent = `Radar pioggia: RainViewer · mappa: ${onSrv ? 'OpenStreetMap (via server locale)' : 'confini Natural Earth'}`; lbl(); draw();
    }).catch(() => { info.textContent = 'Radar non raggiungibile (rete o blocco del browser).'; });
    draw();
    return () => { alive = false; clearInterval(iv); };
  };
  const show = t => { if (off) off(); tab = t; $$('.wx-head .rd-tabs button', root).forEach(b => b.classList.toggle('on', b.dataset.t === t)); off = (t === 'o' ? viewToday : viewRadar)() || null; };
  $$('.wx-head .rd-tabs button', root).forEach(b => b.addEventListener('click', () => show(b.dataset.t)));
  $('#wxP', root).onchange = e => { S.sel = +e.target.value; save(); show(tab); };
  $('#wxDel', root).onclick = () => { if (S.pl.length < 2) return; S.pl.splice(S.sel, 1); S.sel = 0; save(); fillSel(); show(tab); };
  const res = $('#wxRes', root);
  const search = async () => {
    const q = $('#wxQ', root).value.trim(); if (q.length < 2) return;
    try {
      const j = await swJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=it&format=json`), L = j.results || [];
      res.innerHTML = L.length ? '<div class="wx-res">' + L.map((x, i) => `<button class="gx-btn" data-i="${i}">${esc(x.name)}${x.admin1 ? ', ' + esc(x.admin1) : ''} · ${esc(x.country || '')}</button>`).join('') + '</div>' : '<p class="wx-s">Nessun risultato.</p>';
      $$('[data-i]', res).forEach(b => b.onclick = () => { const x = L[+b.dataset.i]; S.pl.push({ n: x.name + (x.country ? ', ' + x.country : ''), lat: x.latitude, lon: x.longitude }); S.sel = S.pl.length - 1; save(); res.innerHTML = ''; $('#wxQ', root).value = ''; fillSel(); show(tab); });
    } catch (e) { res.innerHTML = '<p class="wx-s">Ricerca non riuscita (rete o blocco del browser).</p>'; }
  };
  $('#wxGo', root).onclick = search; $('#wxQ', root).addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
  fillSel(); show('o');
  return { destroy() { if (off) off(); } };
}
