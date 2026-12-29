/* ==========================================================================
   App Simulatore di volo
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ========================= APP: SIMULATORE DI VOLO ======================= */
function buildSim(root) {
  root.classList.add('sim');
  root.innerHTML = `
    <div class="sim-view"><canvas width="1320" height="1230"></canvas><div class="sim-msg" hidden></div></div>
    <aside class="sim-panel">
      <div class="sim-title"><b>Simulatore di volo</b><span>Monomotore leggero · VFR · Pista 36</span></div>
      <div class="inst">
        <div class="cell"><label>IAS kt</label><b data-k="ias">0</b></div>
        <div class="cell"><label>ALT ft</label><b data-k="alt">0</b></div>
        <div class="cell"><label>VS fpm</label><b data-k="vs">0</b></div>
        <div class="cell"><label>HDG °</label><b data-k="hdg">000</b></div>
        <div class="cell"><label>PITCH °</label><b data-k="pitch">0</b></div>
        <div class="cell"><label>BANK °</label><b data-k="bank">0</b></div>
        <div class="cell"><label>FUEL gal</label><b data-k="fuel">0</b></div>
        <div class="cell"><label>MOTORE %</label><b data-k="thr">0</b></div>
      </div>
      <div class="ctl">
        <div class="thr"><label>Motore</label><div id="thrSlot"></div></div>
        <div class="yoke"><label>Barra</label><div class="pad"><i></i></div></div>
      </div>
      <div class="ap">
        <div class="aprow"><b>Autopilota</b><label class="sw"><input type="checkbox" id="apOn"><i></i></label></div>
        <div class="aprow"><span>HDG</span><div class="stepper"><button data-a="h-">−</button><output id="tH">000</output><button data-a="h+">+</button></div></div>
        <div class="aprow"><span>ALT</span><div class="stepper"><button data-a="a-">−</button><output id="tA">3500</output><button data-a="a+">+</button></div></div>
      </div>
      <div class="btns">
        <button class="sbtn" id="bPause">Pausa</button>
        <button class="sbtn" id="bBrake">Freno</button>
        <button class="sbtn" id="bCruise">Crociera</button>
        <button class="sbtn" id="bTakeoff">Decollo</button>
      </div>
      <p class="hint">↓ cabra · ↑ picchia · ←/→ rollio<br>W/S motore · B freno · P pausa · R reset</p>
    </aside>`;

  const cv = $('canvas', root), ctx = cv.getContext('2d'), msgEl = $('.sim-msg', root);
  const W = 880, H = 820, SC = 1.5;
  const D2R = Math.PI / 180, KT = 0.514444, FT = 0.3048;
  const S = {}, keys = {};
  let pad = { x: 0, y: 0 }, brake = false, paused = false, raf = 0, last = performance.now(), msgTimer = 0, t0 = 0, uiTimer = 0;

  /* mondo: torri/ciminiere sparse (danno senso di velocità) */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const towers = [];
  for (let i = 0; i < 110; i++) {
    const t = [(rnd() - 0.5) * 20000, (rnd() - 0.4) * 24000, 15 + rnd() * 55];
    if (Math.abs(t[0]) < 90 && t[1] > -80 && t[1] < 1700) continue;
    towers.push(t);
  }
  const RUNWAY = { w: 22, len: 1500 };

  function reset(mode) {
    Object.assign(S, { x: 0, hdg: 0, roll: 0, crashed: false, apOn: false, thr: 0.6, fuel: 40, vs: 0, aoa: 3 });
    if (mode === 'takeoff') Object.assign(S, { y: 30, alt: 0, pitch: 0, v: 0, thr: 0, onGround: true, tAlt: 1500, tHdg: 0 });
    else Object.assign(S, { y: -7500, alt: 2600, pitch: 2.6, v: 110, thr: 0.58, onGround: false, tAlt: 2600, tHdg: 0 });
    $('#apOn', root).checked = false;
    thrSlider.set(S.thr); showTargets(); hideMsg();
    if (mode === 'takeoff') flash('Pista 36 · accelera col motore e cabra a ~60 kt', 'info', 4500);
  }
  function showTargets() { $('#tH', root).textContent = String(Math.round(S.tHdg)).padStart(3, '0'); $('#tA', root).textContent = Math.round(S.tAlt); }
  function flash(text, kind, ms) {
    msgEl.hidden = false; msgEl.className = 'sim-msg ' + (kind || ''); msgEl.textContent = text;
    clearTimeout(msgTimer); if (ms) msgTimer = setTimeout(hideMsg, ms);
  }
  function hideMsg() { msgEl.hidden = true; }

  /* controlli UI */
  const thrSlider = vslider(0.6, v => { S.thr = v; });
  $('#thrSlot', root).append(thrSlider);
  const padEl = $('.pad', root), knob = $('i', padEl);
  const padMove = e => {
    const r = padEl.getBoundingClientRect();
    let x = ((e.clientX - r.left) / r.width) * 2 - 1, y = ((e.clientY - r.top) / r.height) * 2 - 1;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    pad = { x, y }; knob.style.transform = `translate(${x * 46}px,${y * 46}px)`;
  };
  padEl.addEventListener('pointerdown', e => { padEl.setPointerCapture(e.pointerId); padMove(e); padEl.onpointermove = padMove; });
  padEl.addEventListener('pointerup', () => { padEl.onpointermove = null; pad = { x: 0, y: 0 }; knob.style.transform = ''; });
  $('#apOn', root).addEventListener('change', e => {
    if (e.target.checked && S.onGround) { e.target.checked = false; flash('Autopilota non disponibile a terra', 'warn', 1800); return; }
    S.apOn = e.target.checked;
    if (S.apOn) { S.tAlt = Math.round(S.alt / 100) * 100; S.tHdg = Math.round(S.hdg / 5) * 5; showTargets(); }
  });
  $$('.stepper button', root).forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.a;
    if (a === 'h-') S.tHdg = (S.tHdg + 355) % 360; if (a === 'h+') S.tHdg = (S.tHdg + 5) % 360;
    if (a === 'a-') S.tAlt = Math.max(0, S.tAlt - 100); if (a === 'a+') S.tAlt = Math.min(15000, S.tAlt + 100);
    showTargets();
  }));
  const bPause = $('#bPause', root);
  const togglePause = () => { paused = !paused; bPause.classList.toggle('on', paused); bPause.textContent = paused ? 'Riprendi' : 'Pausa'; if (paused) flash('PAUSA', 'info', 0); else hideMsg(); };
  bPause.addEventListener('click', togglePause);
  const bBrake = $('#bBrake', root);
  bBrake.addEventListener('pointerdown', () => { brake = true; bBrake.classList.add('on'); });
  ['pointerup', 'pointerleave'].forEach(ev => bBrake.addEventListener(ev, () => { brake = false; bBrake.classList.remove('on'); }));
  $('#bCruise', root).addEventListener('click', () => reset('cruise'));
  $('#bTakeoff', root).addEventListener('click', () => reset('takeoff'));

  const kd = e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys[k] = true;
    if (k === 'p') togglePause();
    if (k === 'r') reset('cruise');
  };
  const ku = e => { keys[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);

  /* ------------------------------ fisica ------------------------------ */
  function angDiff(a, b) { return ((a - b + 540) % 360) - 180; }
  function step(dt) {
    if (S.crashed) return;
    let pc = (keys['arrowdown'] ? 1 : 0) - (keys['arrowup'] ? 1 : 0) + pad.y;
    let rc = (keys['arrowright'] ? 1 : 0) - (keys['arrowleft'] ? 1 : 0) + pad.x;
    if (keys['w']) { S.thr = clamp(S.thr + 0.45 * dt, 0, 1); thrSlider.set(S.thr); }
    if (keys['s']) { S.thr = clamp(S.thr - 0.45 * dt, 0, 1); thrSlider.set(S.thr); }
    pc = clamp(pc, -1, 1); rc = clamp(rc, -1, 1);

    const aoa = clamp(3.2 * Math.pow(100 / Math.max(S.v, 20), 2), 0, 25);
    S.aoa = aoa;

    if (S.apOn && !S.onGround) {
      const bank = clamp(angDiff(S.tHdg, S.hdg) * 1.1, -22, 22);
      rc = clamp((bank - S.roll) * 0.09, -1, 1);
      const vsT = clamp((S.tAlt - S.alt) * 0.45, -700, 700);
      const gT = Math.asin(clamp(vsT / 60 / (Math.max(S.v, 40) * 1.68781), -0.5, 0.5)) / D2R;
      pc = clamp((gT + aoa - S.pitch) * 0.16, -1, 1);
    }

    /* assetto */
    if (!S.onGround) {
      S.roll += rc * 45 * dt;
      if (Math.abs(rc) < 0.02 && !S.apOn) S.roll -= S.roll * 0.22 * dt;
      S.roll = clamp(S.roll, -70, 70);
    } else S.roll = 0;
    S.pitch += pc * 12 * dt;
    if (aoa > 15 && !S.onGround) S.pitch -= (aoa - 15) * 1.6 * dt;              // stallo: il muso scende
    S.pitch = S.onGround ? clamp(S.pitch, 0, 12) : clamp(S.pitch, -30, 30);

    /* rotta */
    const spdMs = S.v * KT;
    if (!S.onGround) S.hdg += (9.81 * Math.tan(S.roll * D2R) / Math.max(spdMs, 20)) / D2R * dt;
    else S.hdg += rc * Math.min(S.v, 30) / 30 * 18 * dt;
    S.hdg = ((S.hdg % 360) + 360) % 360;

    /* traiettoria e velocità */
    let gamma = S.onGround ? 0 : S.pitch - aoa;
    if (S.onGround && S.pitch - aoa > 0.6 && S.v > 45) { S.onGround = false; flash('Decollato!', 'ok', 1800); gamma = S.pitch - aoa; }
    const thrEff = S.fuel > 0 ? S.thr : 0;
    const thrust = thrEff * 5.2 * (1 - S.v / 175);
    let drag = 0.00009 * S.v * S.v + (S.onGround ? 0.45 + (brake ? 5.5 : 0) : 0) + Math.abs(S.roll) * 0.0035;
    if (S.onGround && S.v < 0.5 && thrEff < 0.05) drag = S.v / dt;
    S.v = Math.max(0, S.v + (thrust - drag - 19.07 * Math.sin(gamma * D2R)) * dt);
    const g = gamma * D2R, h = S.hdg * D2R;
    S.x += S.v * KT * Math.cos(g) * Math.sin(h) * dt;
    S.y += S.v * KT * Math.cos(g) * Math.cos(h) * dt;
    S.vs = S.onGround ? 0 : S.v * 1.68781 * Math.sin(g) * 60;
    S.alt += S.v * 1.68781 * Math.sin(g) * dt;
    S.fuel = Math.max(0, S.fuel - (2.5 + 9.5 * thrEff) / 3600 * dt);
    if (S.fuel === 0 && !S.warned) { S.warned = true; flash('Carburante esaurito!', 'warn', 3000); }

    /* contatto col suolo */
    if (!S.onGround && S.alt <= 0) {
      const vs = S.vs, onRw = Math.abs(S.x) < RUNWAY.w && S.y > -20 && S.y < RUNWAY.len + 20;
      if (vs < -900 || Math.abs(S.roll) > 22 || S.pitch < -8 || S.v > 125) {
        S.crashed = true; S.alt = 0; S.v = 0; flash('Incidente · premi R o "Crociera" per ripartire', 'crash', 0);
      } else {
        S.onGround = true; S.alt = 0; S.roll = 0; S.pitch = clamp(S.pitch, 0, 8);
        flash(vs < -500 ? 'Atterraggio duro' : (onRw ? 'Atterraggio morbido · ottimo!' : 'Atterrato fuori pista'), vs < -500 ? 'warn' : 'ok', 3000);
        S.apOn = false; $('#apOn', root).checked = false;
      }
    }
    if (S.onGround) S.alt = 0;
  }

  /* ------------------------------ grafica ----------------------------- */
  let cam = null;
  function setCam() {
    const pr = S.pitch * D2R, rr = S.roll * D2R, hr = S.hdg * D2R;
    cam = { x: S.x, y: S.y, z: S.alt * FT + 2, sh: Math.sin(hr), ch: Math.cos(hr), sp: Math.sin(pr), cp: Math.cos(pr), sr: Math.sin(rr), cr: Math.cos(rr) };
  }
  const NEAR = 0.6;
  function toCam(p) {
    const dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z;
    const f = dx * cam.sh + dy * cam.ch, r = dx * cam.ch - dy * cam.sh;
    const f2 = f * cam.cp + dz * cam.sp, u2 = -f * cam.sp + dz * cam.cp;
    return [r * cam.cr - u2 * cam.sr, r * cam.sr + u2 * cam.cr, f2];
  }
  let FOC = 540, CX = W / 2, CY = H / 2 + 10;
  const proj = c => [CX + c[0] / c[2] * FOC, CY - c[1] / c[2] * FOC];
  function seg3(a, b) {
    let A = toCam(a), B = toCam(b);
    if (A[2] < NEAR && B[2] < NEAR) return null;
    if (A[2] < NEAR) { const t = (NEAR - A[2]) / (B[2] - A[2]); A = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, NEAR]; }
    else if (B[2] < NEAR) { const t = (NEAR - B[2]) / (A[2] - B[2]); B = [B[0] + (A[0] - B[0]) * t, B[1] + (A[1] - B[1]) * t, NEAR]; }
    return [proj(A), proj(B)];
  }
  const ridge = b => 1.4 + 1.3 * Math.sin(b * 0.07 + 1) + 0.9 * Math.sin(b * 0.19) + 0.5 * Math.sin(b * 0.43 + 2);

  function drawWorld() {
    /* cielo + terreno nel riferimento ruotato dell'orizzonte */
    ctx.save();
    ctx.translate(CX, CY); ctx.rotate(-S.roll * D2R); ctx.translate(0, Math.tan(S.pitch * D2R) * FOC);
    let g = ctx.createLinearGradient(0, -900, 0, 0);
    g.addColorStop(0, '#1b58b8'); g.addColorStop(0.55, '#5aa8f2'); g.addColorStop(1, '#d4eaff');
    ctx.fillStyle = g; ctx.fillRect(-2600, -2600, 5200, 2600);
    [['rgba(96,124,168,.85)', 0, 1.0], ['rgba(70,98,140,.9)', 40, 0.62]].forEach(([col, off, sc]) => {
      ctx.beginPath(); ctx.moveTo(-W * 1.6, 0);
      for (let x = -W * 1.6; x <= W * 1.6; x += 14) {
        const b = S.hdg + Math.atan(x / FOC) / D2R + off;
        ctx.lineTo(x, -Math.tan(ridge(b) * sc * D2R) * FOC);
      }
      ctx.lineTo(W * 1.6, 0); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    });
    g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#a9c49a'); g.addColorStop(0.22, '#648f50'); g.addColorStop(1, '#2d5a2a');
    ctx.fillStyle = g; ctx.fillRect(-2600, 0, 5200, 2600);
    ctx.restore();

    /* griglia del terreno (campi) */
    const step = 500, gx = Math.round(S.x / step) * step, gy = Math.round(S.y / step) * step, R = 11000;
    ctx.lineWidth = 1;
    for (const major of [false, true]) {
      ctx.strokeStyle = major ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.075)';
      ctx.beginPath();
      for (let i = -22; i <= 22; i++) {
        const isMajor = (((Math.round(gx / step) + i) % 5) + 5) % 5 === 0;
        if (isMajor !== major) continue;
        let L = seg3([gx + i * step, S.y - R, 0], [gx + i * step, S.y + R, 0]);
        if (L) { ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(L[1][0], L[1][1]); }
        const isMajorY = (((Math.round(gy / step) + i) % 5) + 5) % 5 === 0;
        if (isMajorY === major) {
          L = seg3([S.x - R, gy + i * step, 0], [S.x + R, gy + i * step, 0]);
          if (L) { ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(L[1][0], L[1][1]); }
        }
      }
      ctx.stroke();
    }

    /* pista */
    const rw = [[-RUNWAY.w, 0, 0.05], [RUNWAY.w, 0, 0.05], [RUNWAY.w, RUNWAY.len, 0.05], [-RUNWAY.w, RUNWAY.len, 0.05]];
    const rc = rw.map(toCam);
    if (rc.every(c => c[2] > NEAR)) {
      const pts = rc.map(proj);
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath();
      ctx.fillStyle = '#2d2f35'; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 4; i++) { const L = seg3(rw[i], rw[(i + 1) % 4]); if (L) { ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(L[1][0], L[1][1]); } }
    for (let y = 60; y < RUNWAY.len - 60; y += 70) { const L = seg3([0, y, 0.06], [0, y + 34, 0.06]); if (L) { ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(L[1][0], L[1][1]); } }
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    for (let y = 0; y <= RUNWAY.len; y += 100) for (const sx of [-RUNWAY.w - 2, RUNWAY.w + 2]) {
      const c = toCam([sx, y, 0.3]); if (c[2] > NEAR) { const p = proj(c); ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(1, 90 / c[2]), 0, 6.3); ctx.fill(); }
    }

    /* torri */
    ctx.lineWidth = 2; ctx.strokeStyle = '#2b2f38'; ctx.fillStyle = '#ff453a';
    towers.forEach(t => {
      const d = Math.hypot(t[0] - cam.x, t[1] - cam.y); if (d > 13000) return;
      const L = seg3([t[0], t[1], 0], [t[0], t[1], t[2]]);
      if (L) {
        ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); ctx.lineTo(L[1][0], L[1][1]); ctx.stroke();
        ctx.beginPath(); ctx.arc(L[1][0], L[1][1], 2.2, 0, 6.3); ctx.fill();
      }
    });
  }

  function panel(x, y, w, h) { ctx.fillStyle = 'rgba(8,10,14,.55)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 12) : ctx.rect(x, y, w, h); ctx.fill(); }
  function drawHUD(t) {
    const cx = CX, cy = CY;
    ctx.textBaseline = 'middle';
    /* scala di beccheggio (ruota con l'orizzonte) */
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-S.roll * D2R);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.fillStyle = '#fff'; ctx.lineWidth = 2; ctx.font = '600 14px -apple-system,Segoe UI,sans-serif'; ctx.textAlign = 'center';
    for (let p = -30; p <= 30; p += 5) {
      const y = Math.tan((S.pitch - p) * D2R) * FOC;
      if (Math.abs(y) > H * 0.4) continue;
      ctx.beginPath();
      if (p === 0) { ctx.moveTo(-230, y); ctx.lineTo(-34, y); ctx.moveTo(34, y); ctx.lineTo(230, y); ctx.stroke(); continue; }
      const half = p % 10 === 0 ? 72 : 40;
      ctx.moveTo(-half, y); ctx.lineTo(-20, y); ctx.moveTo(20, y); ctx.lineTo(half, y); ctx.stroke();
      if (p % 10 === 0) { ctx.fillText(Math.abs(p), -half - 16, y); ctx.fillText(Math.abs(p), half + 16, y); }
    }
    /* scala di rollio */
    const RR = 255; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, RR, -150 * D2R, -30 * D2R); ctx.stroke();
    [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].forEach(a => {
      const an = (-90 + a) * D2R, L = (a % 30 === 0) ? 20 : 11;
      ctx.beginPath(); ctx.moveTo(Math.cos(an) * RR, Math.sin(an) * RR); ctx.lineTo(Math.cos(an) * (RR - L), Math.sin(an) * (RR - L)); ctx.stroke();
    });
    ctx.restore();
    ctx.save(); ctx.translate(cx, cy - 255); ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(-9, 20); ctx.lineTo(9, 20); ctx.closePath(); ctx.fill(); ctx.restore();

    /* simbolo velivolo */
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 105, cy); ctx.lineTo(cx - 44, cy); ctx.lineTo(cx - 44, cy + 14);
    ctx.moveTo(cx + 105, cy); ctx.lineTo(cx + 44, cy); ctx.lineTo(cx + 44, cy + 14); ctx.stroke();
    ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 6.3); ctx.fill();
    ctx.lineCap = 'butt';

    /* nastro velocità */
    const tx = 22, tw = 86, th = 320, ty = cy - th / 2, pxk = 5.2, v = S.v;
    panel(tx, ty, tw, th);
    ctx.save(); ctx.beginPath(); ctx.rect(tx, ty, tw, th); ctx.clip();
    ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.6; ctx.font = '600 15px -apple-system,Segoe UI,sans-serif'; ctx.textAlign = 'left';
    for (let k = Math.floor((v - th / 2 / pxk) / 5) * 5; k <= v + th / 2 / pxk + 5; k += 5) {
      if (k < 0) continue; const y = cy - (k - v) * pxk, maj = k % 10 === 0;
      ctx.beginPath(); ctx.moveTo(tx + tw - 8, y); ctx.lineTo(tx + tw - (maj ? 20 : 13), y); ctx.stroke();
      if (maj) ctx.fillText(k, tx + 12, y);
    }
    const band = (a, b, c) => { ctx.fillStyle = c; ctx.fillRect(tx + tw - 7, cy - (b - v) * pxk, 7, (b - a) * pxk); };
    band(0, 46, '#ff453a'); band(46, 110, '#30d158'); band(110, 140, '#ffd60a'); band(140, 400, '#ff453a');
    ctx.restore();
    ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.rect(tx - 4, cy - 18, tw + 4, 36); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 23px -apple-system,Segoe UI,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(v), tx + tw / 2 - 2, cy + 1);

    /* nastro quota */
    const ax = W - tw - 22, pxf = 0.4;
    panel(ax, ty, tw, th);
    ctx.save(); ctx.beginPath(); ctx.rect(ax, ty, tw, th); ctx.clip();
    ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 1.6; ctx.font = '600 15px -apple-system,Segoe UI,sans-serif'; ctx.textAlign = 'right';
    for (let k = Math.floor((S.alt - th / 2 / pxf) / 20) * 20; k <= S.alt + th / 2 / pxf + 20; k += 20) {
      const y = cy - (k - S.alt) * pxf, maj = k % 100 === 0;
      ctx.beginPath(); ctx.moveTo(ax + 8, y); ctx.lineTo(ax + (maj ? 22 : 14), y); ctx.stroke();
      if (maj && k >= 0) ctx.fillText(k, ax + tw - 10, y);
      if (k < 0) { ctx.fillStyle = 'rgba(160,100,60,.25)'; ctx.fillRect(ax, y, tw, 6); ctx.fillStyle = '#fff'; }
    }
    ctx.restore();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.rect(ax, cy - 18, tw + 4, 36); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 23px -apple-system,Segoe UI,sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(S.alt), ax + tw / 2 + 2, cy + 1);
    ctx.font = '600 13px -apple-system,Segoe UI,sans-serif'; ctx.fillStyle = '#8fe3a0';
    ctx.fillText('VS ' + (S.vs >= 0 ? '+' : '') + Math.round(S.vs / 10) * 10, ax + tw / 2, ty + th + 18);

    /* nastro prua */
    const hx = cx - 215, hw = 430, hy = H - 92, pxd = 6;
    panel(hx, hy, hw, 40);
    ctx.save(); ctx.beginPath(); ctx.rect(hx, hy, hw, 40); ctx.clip();
    ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '600 14px -apple-system,Segoe UI,sans-serif';
    for (let d = Math.floor((S.hdg - 40) / 5) * 5; d <= S.hdg + 40; d += 5) {
      const x = cx + angDiff(d, S.hdg) * pxd, dd = ((d % 360) + 360) % 360, maj = dd % 10 === 0;
      ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x, hy + (maj ? 12 : 7)); ctx.stroke();
      if (maj) { const card = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[dd]; ctx.fillText(card || String(dd).padStart(3, '0'), x, hy + 27); }
    }
    ctx.restore();
    ctx.fillStyle = '#000'; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.rect(cx - 34, hy - 30, 68, 28); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 19px -apple-system,Segoe UI,sans-serif'; ctx.fillText(String(Math.round(S.hdg) % 360).padStart(3, '0') + '°', cx, hy - 15);
    ctx.fillStyle = '#ffd60a'; ctx.beginPath(); ctx.moveTo(cx, hy + 1); ctx.lineTo(cx - 6, hy - 6); ctx.lineTo(cx + 6, hy - 6); ctx.closePath(); ctx.fill();

    /* stato autopilota / avvisi */
    ctx.textAlign = 'left'; ctx.font = '700 15px -apple-system,Segoe UI,sans-serif';
    ctx.fillStyle = S.apOn ? '#30d158' : '#c7c7cc';
    ctx.fillText(S.apOn ? `AP  HDG ${String(Math.round(S.tHdg)).padStart(3, '0')}  ALT ${Math.round(S.tAlt)}` : 'MANUALE', 128, 62);
    ctx.textAlign = 'center'; ctx.font = '800 40px -apple-system,Segoe UI,sans-serif';
    if (!S.onGround && S.aoa > 14 && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = '#ff453a'; ctx.fillText('STALLO', cx, cy - 120); }
    if (S.fuel < 5 && S.fuel > 0 && Math.floor(t * 2) % 2 === 0) { ctx.font = '700 22px -apple-system,Segoe UI,sans-serif'; ctx.fillStyle = '#ff9f0a'; ctx.fillText('CARBURANTE BASSO', cx, cy + 130); }
  }

  function render(t) {
    ctx.setTransform(SC, 0, 0, SC, 0, 0);
    ctx.clearRect(0, 0, W, H);
    setCam(); drawWorld(); drawHUD(t);
    if (paused) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H); }
  }

  function updateUI() {
    const set = (k, v) => { const e = $(`[data-k="${k}"]`, root); if (e) e.textContent = v; };
    set('ias', Math.round(S.v)); set('alt', Math.round(S.alt)); set('vs', Math.round(S.vs / 10) * 10);
    set('hdg', String(Math.round(S.hdg) % 360).padStart(3, '0')); set('pitch', S.pitch.toFixed(1)); set('bank', S.roll.toFixed(0));
    set('fuel', S.fuel.toFixed(1)); set('thr', Math.round(S.thr * 100));
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t0 += dt;
    if (!paused) step(dt);
    render(t0);
    if ((uiTimer += dt) > 0.12) { uiTimer = 0; updateUI(); }
  }

  reset('cruise');
  flash('Volo VFR · pista 36 davanti a te · prova l\'autopilota!', 'info', 4500);
  raf = requestAnimationFrame(loop);

  return { destroy() { cancelAnimationFrame(raf); clearTimeout(msgTimer); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); } };
}
