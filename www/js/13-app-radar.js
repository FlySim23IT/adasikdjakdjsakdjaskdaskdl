/* ==========================================================================
   App Radar VATSIM
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const VF_COL = { DEL: '#4aa3ff', GND: '#3fd16b', TWR: '#ff5a4f', APP: '#ffb13b', DEP: '#ffb13b', ATIS: '#b78cff', CTR: '#ff9f0a', FSS: '#ff9f0a' };
const VF_LET = { DEL: 'D', GND: 'G', TWR: 'T', APP: 'A', ATIS: 'I' };
const VF_RATE = { 1: 'OBS', 2: 'S1', 3: 'S2', 4: 'S3', 5: 'C1', 7: 'C3', 8: 'I1', 10: 'I3', 11: 'SUP', 12: 'ADM' };
function buildRadar(root) {
  root.classList.add('efb', 'xa');
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Radar VATSIM</h1><span class="sub" id="rSub">Caricamento…</span></div>
    <div class="rctl"><input class="search" id="rQ" placeholder="ICAO o callsign" autocomplete="off"><button class="btn ghost" id="rZi">＋</button><button class="btn ghost" id="rZo">−</button><button class="btn ghost" id="rMap">Mappa: sì</button><button class="btn ghost" id="rAr">Aree: sì</button><button class="btn ghost" id="rNm">Nomi: sì</button><button class="btn" id="rGo">Aggiorna</button></div></header>
    <div class="efb-body"><div class="rwrap"><canvas id="rCv"></canvas><div class="rinfo" id="rInfo">Trascina per spostare, rotella per zoom, tocca un aereo. Invio sul filtro: centra su aeroporto o callsign.</div></div></div>`;
  const cv = $('#rCv', root), cx = cv.getContext('2d'), info = $('#rInfo', root), sub = $('#rSub', root);
  const nx = lon => (lon + 180) / 360, ny = lat => { const s = Math.sin(vfRad(clamp(lat, -85, 85))); return .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
  const V = { x: nx(12.5), y: ny(42), z: 5 }, tiles = new Map();
  let q = '', sel = null, mapOn = true, areaOn = true, nameOn = true, alive = true, scr = [], aptHit = [], lastAct = [], lastAtc = {};
  const match = p => !q || p.callsign.includes(q) || (p.flight_plan && (p.flight_plan.departure === q || p.flight_plan.arrival === q));
  const upd = () => {
    const P = vfFeed ? vfFeed.pilots : [];
    sub.textContent = vfFeed ? `${P.length} piloti online · dati delle ${vfZ(vfFeedAt)}${q ? ` · ${P.filter(match).length} corrispondenti` : ''}` : 'Nessun dato';
  };
  const draw = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const W = 256 * 2 ** V.z, X = lon => (nx(lon) - V.x) * W + w / 2, Y = lat => (ny(lat) - V.y) * W + h / 2;
    cx.fillStyle = '#0b1220'; cx.fillRect(0, 0, w, h);
    if (mapOn && vfGeo) {
      cx.fillStyle = '#1b2333'; cx.strokeStyle = 'rgba(255,255,255,.18)'; cx.lineWidth = 1;
      vfGeo.forEach(rs => {
        const bb = rs[0].b; if ((bb[2] - V.x) * W < -w / 2 || (bb[0] - V.x) * W > w / 2 || (bb[3] - V.y) * W < -h / 2 || (bb[1] - V.y) * W > h / 2) return;
        cx.beginPath();
        rs.forEach(r => { const p = r.p; for (let i = 0; i < p.length; i += 2) { const x = (p[i] - V.x) * W + w / 2, y = (p[i + 1] - V.y) * W + h / 2; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.closePath(); });
        cx.fill('evenodd'); cx.stroke();
      });
      cx.fillStyle = 'rgba(255,255,255,.4)'; cx.font = '11px sans-serif'; cx.fillText('Confini: Natural Earth', 10, h - 8);
    } else {
      const st = V.z < 4 ? 10 : V.z < 6 ? 5 : 1; cx.strokeStyle = 'rgba(255,255,255,.08)'; cx.lineWidth = 1; cx.beginPath();
      for (let la = -80; la <= 80; la += st) { cx.moveTo(0, Y(la)); cx.lineTo(w, Y(la)); }
      for (let lo = -180; lo <= 180; lo += st) { cx.moveTo(X(lo), 0); cx.lineTo(X(lo), h); }
      cx.stroke();
    }

    // ---- ATC online: raggruppo per aeroporto e per FIR/TMA ----
    const A = vfAreas, atc = {}, act = [];
    const ctr = (vfFeed && vfFeed.controllers || []).filter(c => c.facility > 0 && !/OBS$/.test(c.callsign));
    const sfx = c => c.callsign.split('_').pop();
    ctr.forEach(c => {
      const parts = c.callsign.split('_'), pre = parts[0], t = VF_FAC[c.facility];
      if (t === 'CTR' || t === 'FSS') {
        if (!A) return;
        for (let n = parts.length - 1; n >= 1; n--) { const k = parts.slice(0, n).join('_'); if (A.fir[k]) { A.fir[k].forEach(b => act.push({ b, cs: c.callsign, k: 'f', c })); return; } }
      } else if (t === 'APP' && A) {
        const ids = A.tma[pre] || []; ids.forEach(b => act.push({ b, cs: c.callsign, k: 't', c }));
        ((atc[pre] = atc[pre] || {}).APP = atc[pre].APP || []).push(c);
      } else ((atc[pre] = atc[pre] || {})[t] = atc[pre][t] || []).push(c);
    });
    (vfFeed && vfFeed.atis || []).forEach(c => { const pre = c.callsign.split('_')[0]; ((atc[pre] = atc[pre] || {}).ATIS = atc[pre].ATIS || []).push(c); });
    lastAct = act; lastAtc = atc; aptHit = [];
    const drawPoly = (rs, fill, stroke, lw) => {
      cx.beginPath(); let any = false;
      rs.forEach(rings => {
        const bb = rings[0].b; if ((bb[2] - V.x) * W < -w / 2 || (bb[0] - V.x) * W > w / 2 || (bb[3] - V.y) * W < -h / 2 || (bb[1] - V.y) * W > h / 2) return;
        any = true; rings.forEach(r => { const p = r.p; for (let i = 0; i < p.length; i += 2) { const x = (p[i] - V.x) * W + w / 2, y = (p[i + 1] - V.y) * W + h / 2; if (i) cx.lineTo(x, y); else cx.moveTo(x, y); } cx.closePath(); });
      });
      if (!any) return; if (fill) { cx.fillStyle = fill; cx.fill('evenodd'); } cx.strokeStyle = stroke; cx.lineWidth = lw; cx.stroke();
    };
    if (areaOn && A && V.z >= 2.5) {
      const on = new Set(act.map(a => a.b));
      if (V.z >= 3.5) A.feats.forEach(f => { if (!on.has(f.id)) drawPoly(A.polys(f), null, 'rgba(255,255,255,.07)', 1); });
      const seen = new Set();
      act.forEach(a => { if (seen.has(a.b)) return; seen.add(a.b); const f = A.feats.get(a.b); if (f) drawPoly(A.polys(f), a.k === 't' ? 'rgba(255,159,10,.14)' : 'rgba(48,209,88,.16)', '#ff9f0a', 1.6); });
    }
    if (nameOn && mapOn && vfGeo && V.z < 6.5) {
      cx.textAlign = 'center'; cx.fillStyle = 'rgba(255,255,255,.38)'; cx.font = (V.z < 4 ? 10 : 12) + 'px sans-serif';
      const done = new Set();
      vfGeo.forEach(rs => {
        if (!rs.nm || done.has(rs.nm) && rs.area < .0002) return; if (rs.area < (V.z < 3.5 ? .0004 : V.z < 5 ? .00005 : 0)) return;
        const b = rs[0].b, x = ((b[0] + b[2]) / 2 - V.x) * W + w / 2, y = ((b[1] + b[3]) / 2 - V.y) * W + h / 2;
        if (x < 0 || y < 0 || x > w || y > h) return; done.add(rs.nm); cx.fillText(rs.nm, x, y);
      });
      cx.textAlign = 'left';
    }
    if (nameOn && areaOn && A) {
      cx.textAlign = 'center'; cx.font = 'bold 11px sans-serif';
      const seen = new Set();
      act.forEach(a => {
        if (seen.has(a.b)) return; seen.add(a.b); const f = A.feats.get(a.b); if (!f || f.lon == null) return;
        const m = [(f.lon + 180) / 360, ny(f.lat)], x = (m[0] - V.x) * W + w / 2, y = (m[1] - V.y) * W + h / 2; if (x < 0 || y < 0 || x > w || y > h) return;
        cx.fillStyle = '#ffb340'; cx.fillText(a.b, x, y);
      });
      cx.textAlign = 'left';
    }
    cx.font = '12px sans-serif';
    const AP = A ? A.apts : null, aptList = AP ? Object.entries(AP).map(([k, a]) => [k, a.lo, a.la]) : Object.entries(VF_APTS).map(([k, a]) => [k, a[2], a[1]]);
    aptList.forEach(([k, lo, la]) => {
      const x = X(lo), y = Y(la); if (x < -20 || y < -20 || x > w + 20 || y > h + 20) return;
      const T = atc[k], big = V.z >= 7 || k === q;
      if (!T && !big) return;
      if (!T && V.z < 6 && !(VF_APTS[k])) { if (k !== q) return; }
      cx.fillStyle = k === q ? '#ffd60a' : T ? '#fff' : 'rgba(255,255,255,.6)'; cx.fillRect(x - 3, y - 3, 6, 6);
      if (T) aptHit.push([k, x, y]);
      if (T && nameOn) {
        cx.font = 'bold 12px sans-serif'; cx.fillStyle = '#fff'; cx.strokeStyle = 'rgba(0,0,0,.7)'; cx.lineWidth = 3; cx.strokeText(k, x + 8, y - 3); cx.fillText(k, x + 8, y - 3);
        let bx = x + 8; cx.font = 'bold 9px sans-serif';
        ['DEL', 'GND', 'TWR', 'APP', 'ATIS'].forEach(t => {
          if (!T[t]) return; cx.fillStyle = VF_COL[t]; cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y + 1, 13, 12, 3) : cx.rect(bx, y + 1, 13, 12); cx.fill();
          cx.fillStyle = '#10131a'; cx.textAlign = 'center'; cx.fillText(VF_LET[t], bx + 6.5, y + 10.5); cx.textAlign = 'left'; bx += 15;
        });
        cx.font = '12px sans-serif';
      } else if (nameOn && (V.z >= 6 || VF_APTS[k] && V.z >= 5)) cx.fillText(k, x + 7, y + 4);
    });

    scr = [];
    (vfFeed ? vfFeed.pilots : []).forEach(p => {
      const x = X(p.longitude), y = Y(p.latitude); if (x < -10 || y < -10 || x > w + 10 || y > h + 10) return;
      const ok = match(p); scr.push([p, x, y]);
      cx.save(); cx.translate(x, y); cx.rotate(vfRad(p.heading)); cx.globalAlpha = ok ? 1 : .22;
      cx.fillStyle = p === sel ? '#ffd60a' : p.groundspeed < 40 ? '#8e8e93' : (q && ok) ? '#30d158' : '#5ac8fa';
      cx.beginPath(); cx.moveTo(0, -7); cx.lineTo(5, 6); cx.lineTo(0, 3); cx.lineTo(-5, 6); cx.closePath(); cx.fill(); cx.restore();
      if (nameOn && ok && (V.z >= 7.5 || p === sel || (q && V.z >= 5))) { cx.fillStyle = p === sel ? '#ffd60a' : 'rgba(255,255,255,.8)'; cx.font = '10px sans-serif'; cx.fillText(p.callsign, x + 8, y + 3); }
    });
  };
  const fmtHM = v => { v = String(v || '').replace(/\D/g, ''); return v.length >= 3 ? (+v.slice(0, v.length - 2)) + 'h ' + v.slice(-2) + 'm' : '—'; };
  const since = iso => { const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000)); return isFinite(m) ? Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm' : '—'; };
  const aptPos = k => { const a = vfAreas && vfAreas.apts[k]; if (a) return { lat: a.la, lon: a.lo, n: a.n }; const v = VF_APTS[k]; return v ? { lat: v[1], lon: v[2], n: v[0] } : null; };
  const closeBtn = '<button class="rp-x" aria-label="Chiudi">×</button>';
  const setInfo = html => { info.innerHTML = closeBtn + html; info.classList.add('open'); $('.rp-x', info).onclick = () => { sel = null; info.classList.remove('open'); info.innerHTML = ''; draw(); }; };
  const cell = (l, v) => `<div class="rp-c"><i>${l}</i><b>${v}</b></div>`;
  const show = p => {
    sel = p; const f = p.flight_plan || {}, dep = f.departure, arr = f.arrival, A = aptPos(dep), B = aptPos(arr), here = { lat: p.latitude, lon: p.longitude };
    let prog = '', eta = '—';
    if (A && B) {
      const tot = vfDist(A, B), done = vfDist(A, here), rem = vfDist(here, B), pc = clamp(done / Math.max(1, done + rem) * 100, 0, 100);
      prog = `<div class="rp-bar"><i style="width:${pc.toFixed(0)}%"></i></div><div class="rp-bl"><span>${xnum(Math.round(done))} NM percorse</span><span>${xnum(Math.round(rem))} NM rimanenti</span></div>`;
      if (p.groundspeed > 60) { const t = Date.now() + rem / p.groundspeed * 3600000; eta = vfZ(t); }
    }
    const air = p.groundspeed < 40 && p.altitude < 8000 ? 'A terra' : 'In volo', col = p.groundspeed < 40 ? '#8e8e93' : '#5ac8fa';
    setInfo(`<div class="rp-h"><span class="rp-cs" style="color:${col}">${vfEsc(p.callsign)}</span><span class="rp-tag">${vfEsc(f.aircraft_short || '—')}</span><span class="rp-tag dim">${air}</span></div>
      <div class="rp-sub">${vfEsc(p.name)} · CID ${vfEsc(p.cid)} · ${vfEsc(p.server || '')}</div>
      <div class="rp-route"><div><b>${vfEsc(dep || '—')}</b><small>${vfEsc(A ? A.n : '')}</small></div><span>✈</span><div style="text-align:right"><b>${vfEsc(arr || '—')}</b><small>${vfEsc(B ? B.n : '')}</small></div></div>${prog}
      <div class="rp-g">${cell('Altitudine', xnum(p.altitude) + ' ft')}${cell('Velocità al suolo', xnum(p.groundspeed) + ' kt')}${cell('Prua', String(p.heading).padStart(3, '0') + '°')}
      ${cell('Squawk', vfEsc(p.transponder || '—'))}${cell('QNH', p.qnh_mb ? p.qnh_mb + ' hPa' : '—')}${cell('ETA stimato', eta)}
      ${cell('Regole', vfEsc(f.flight_rules || '—'))}${cell('Quota crociera', vfEsc(f.altitude || '—'))}${cell('TAS', f.cruise_tas ? f.cruise_tas + ' kt' : '—')}
      ${cell('Partenza (ETD)', f.deptime ? f.deptime.slice(0, 2) + ':' + f.deptime.slice(2) + 'Z' : '—')}${cell('Durata (EET)', fmtHM(f.enroute_time))}${cell('Alternato', vfEsc(f.alternate || '—'))}
      ${cell('Online da', since(p.logon_time))}${cell('Autonomia', fmtHM(f.fuel_time))}${cell('Posizione', p.latitude.toFixed(2) + ', ' + p.longitude.toFixed(2))}</div>
      ${f.route ? `<div class="rp-t"><i>Rotta</i>${vfEsc(f.route)}</div>` : ''}${f.remarks ? `<div class="rp-t"><i>Note</i>${vfEsc(f.remarks)}</div>` : ''}`);
    draw();
  };
  const ctrRow = (c, t) => `<div class="rp-ctl"><span class="rp-chip" style="background:${VF_COL[t] || '#ff9f0a'}">${t}</span><div><b>${vfEsc(c.callsign)}</b> · ${vfEsc(c.frequency)}<br><small>${vfEsc(c.name)} · ${VF_RATE[c.rating] || ''} · online ${since(c.logon_time)}</small></div></div>`;
  const atisTxt = c => (c.text_atis || []).length ? `<div class="rp-t"><i>${vfEsc(c.callsign)}${c.atis_code ? ' · info ' + vfEsc(c.atis_code) : ''}</i>${vfEsc(c.text_atis.join(' '))}</div>` : '';
  const showApt = k => {
    sel = null; const T = lastAtc[k] || {}, a = aptPos(k), P = vfFeed ? vfFeed.pilots : [];
    const dep = P.filter(p => p.flight_plan && p.flight_plan.departure === k), arr = P.filter(p => p.flight_plan && p.flight_plan.arrival === k);
    let rows = '', at = '';
    ['DEL', 'GND', 'TWR', 'APP', 'ATIS'].forEach(t => (T[t] || []).forEach(c => { rows += ctrRow(c, t); if (t === 'ATIS') at += atisTxt(c); else if ((c.text_atis || []).length && t !== 'APP') at += atisTxt(c); }));
    setInfo(`<div class="rp-h"><span class="rp-cs">${k}</span><span class="rp-tag dim">Aeroporto</span></div><div class="rp-sub">${vfEsc(a ? a.n : '')}</div>
      <div class="rp-g g2">${cell('Partenze', dep.length)}${cell('Arrivi', arr.length)}</div>${rows || '<div class="rp-sub">Nessun ATC online.</div>'}${at}`);
    draw();
  };
  const showArea = bid => {
    sel = null; const list = lastAct.filter(a => a.b === bid);
    setInfo(`<div class="rp-h"><span class="rp-cs" style="color:#ffb340">${vfEsc(bid)}</span><span class="rp-tag dim">${list[0] && list[0].k === 't' ? 'Approach' : 'FIR / Centro'}</span></div>${list.map(a => ctrRow(a.c, a.k === 't' ? 'APP' : VF_COL[VF_FAC[a.c.facility]] ? VF_FAC[a.c.facility] : 'CTR')).join('')}${list.map(a => atisTxt(a.c)).join('')}`);
  };
  const hitArea = (mx, my) => {
    const A = vfAreas; if (!A || !areaOn) return null; const w = cv.clientWidth, h = cv.clientHeight, W = 256 * 2 ** V.z, X = V.x + (mx - w / 2) / W, Y = V.y + (my - h / 2) / W;
    for (const a of lastAct) {
      const f = A.feats.get(a.b); if (!f) continue; let inside = false;
      A.polys(f).forEach(rings => { const bb = rings[0].b; if (X < bb[0] || X > bb[2] || Y < bb[1] || Y > bb[3]) return; let c = 0; rings.forEach(r => { const p = r.p; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > Y) !== (p[j + 1] > Y) && X < (p[j] - p[i]) * (Y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c ^= 1; }); if (c) inside = true; });
      if (inside) return a.b;
    }
    return null;
  };
  const load = async () => {
    sub.textContent = 'Download dati VATSIM…';
    try { const r = await fetch('https://data.vatsim.net/v3/vatsim-data.json', { cache: 'no-store' }); if (!r.ok) throw 0; vfFeed = await r.json(); vfFeedAt = Date.now(); }
    catch (e) { if (alive) sub.textContent = 'Feed VATSIM non raggiungibile (rete o blocco del browser).'; return; }
    if (alive) { upd(); draw(); }
  };
  let drag = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const k = 1 / (256 * 2 ** V.z * scaleK); V.x -= (e.clientX - drag.x) * k; V.y -= (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; draw(); });
  cv.addEventListener('pointerup', e => {
    if (!drag) return; const moved = Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy); drag = null; if (moved > 8) return;
    const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / scaleK, my = (e.clientY - r.top) / scaleK; let best = null, bd = 18;
    scr.forEach(([p, x, y]) => { const d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = p; } });
    if (best) { show(best); return; }
    let ba = null; bd = 16; aptHit.forEach(([k, x, y]) => { const d = Math.hypot(x + 10 - mx, y - my); if (d < bd || Math.hypot(x - mx, y - my) < bd) { bd = Math.min(d, Math.hypot(x - mx, y - my)); ba = k; } });
    if (ba) { showApt(ba); return; }
    const hb = hitArea(mx, my); if (hb) showArea(hb);
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); V.z = clamp(V.z - Math.sign(e.deltaY) * .5, 2, 12); draw(); }, { passive: false });
  $('#rZi', root).onclick = () => { V.z = clamp(V.z + .5, 2, 12); draw(); };
  $('#rZo', root).onclick = () => { V.z = clamp(V.z - .5, 2, 12); draw(); };
  $('#rMap', root).onclick = e => { mapOn = !mapOn; e.target.textContent = 'Mappa: ' + (mapOn ? 'sì' : 'no'); draw(); };
  $('#rAr', root).onclick = e => { areaOn = !areaOn; e.target.textContent = 'Aree: ' + (areaOn ? 'sì' : 'no'); draw(); };
  $('#rNm', root).onclick = e => { nameOn = !nameOn; e.target.textContent = 'Nomi: ' + (nameOn ? 'sì' : 'no'); draw(); };
  $('#rGo', root).onclick = load;
  const inp = $('#rQ', root);
  inp.addEventListener('input', () => { q = inp.value.trim().toUpperCase(); upd(); draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !q) return;
    const a = VF_APTS[q] || (vfAreas && vfAreas.apts[q] && [0, vfAreas.apts[q].la, vfAreas.apts[q].lo]), p = (vfFeed ? vfFeed.pilots : []).find(x => x.callsign.includes(q));
    if (a) { V.x = nx(a[2]); V.y = ny(a[1]); V.z = 8; } else if (p) { V.x = nx(p.longitude); V.y = ny(p.latitude); V.z = 8; show(p); return; }
    draw();
  });
  const iv = setInterval(load, 15000);
  new ResizeObserver(() => { if (alive) draw(); }).observe(cv);
  if (vfFeed) { upd(); draw(); }
  vfLoadGeo().then(() => { if (alive) draw(); }).catch(() => {});
  vfLoadAreas().then(() => { if (alive) draw(); }).catch(() => {});
  if (!vfFeed || Date.now() - vfFeedAt > 14000) load();
  return { destroy() { alive = false; clearInterval(iv); } };
}

/* ------------------------------ CARTE (PDF/IMG) ------------------------------ */
