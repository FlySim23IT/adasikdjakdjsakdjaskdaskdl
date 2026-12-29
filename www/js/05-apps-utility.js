/* ==========================================================================
   Calcolatrice, Note, Orologio, Calendario
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* =========================== APP: CALCOLATRICE =========================== */
function buildCalc(root) {
  root.classList.add('calc');
  root.innerHTML = '<div class="cdisp"><span id="cd">0</span></div><div class="ckeys"></div>';
  const keys = [['AC', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0', 'zero'], ['.'], ['=', 'op']];
  const wrap = $('.ckeys', root), disp = $('#cd', root);
  let cur = '0', acc = null, op = null, fresh = true;
  const fmt = s => {
    if (s === 'Errore') return s;
    let [i, d] = s.split('.'); const neg = i.startsWith('-'); i = i.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + i + (d !== undefined ? ',' + d : '');
  };
  const calc = (a, b, o) => { if (o === '+') return a + b; if (o === '−') return a - b; if (o === '×') return a * b; return b === 0 ? NaN : a / b; };
  const toStr = v => (Number.isFinite(v) ? String(+v.toPrecision(10)) : 'Errore');
  function render() {
    disp.textContent = fmt(cur);
    disp.style.fontSize = Math.max(44, 104 - Math.max(0, disp.textContent.length - 6) * 8) + 'px';
    $$('.ckey', root).forEach(b => b.classList.toggle('active', !!op && fresh && b.dataset.k === op));
    $('[data-k="AC"]', root).textContent = (cur === '0' && acc === null) ? 'AC' : 'C';
  }
  function press(k) {
    if (cur === 'Errore' && k !== 'AC') { cur = '0'; acc = null; op = null; fresh = true; }
    if (/^\d$/.test(k)) { cur = fresh ? k : (cur === '0' ? k : cur + k); fresh = false; if (cur.replace(/[-.]/g, '').length > 12) cur = cur.slice(0, -1); }
    else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
    else if (k === 'AC' || k === 'C') { cur = '0'; if (k === 'AC') { acc = null; op = null; } fresh = true; }
    else if (k === '±') { cur = cur.startsWith('-') ? cur.slice(1) : (cur === '0' ? cur : '-' + cur); }
    else if (k === '%') { cur = toStr(parseFloat(cur) / 100); }
    else if ('÷×−+'.includes(k)) { if (op && !fresh) { acc = calc(acc, parseFloat(cur), op); cur = toStr(acc); } else acc = parseFloat(cur); op = k; fresh = true; }
    else if (k === '=') { if (op) { const r = calc(acc, parseFloat(cur), op); cur = toStr(r); acc = null; op = null; fresh = true; } }
    render();
  }
  keys.forEach(([k, cls]) => {
    const b = el('button', 'ckey ' + (cls || ''), k); b.dataset.k = k; b.addEventListener('click', () => press(k)); wrap.append(b);
  });
  const kd = e => {
    const m = { '*': '×', '/': '÷', '-': '−', Enter: '=', Escape: 'AC', Backspace: 'AC', ',': '.' }, k = m[e.key] || e.key;
    if (/^[\d.+=×÷−%]$/.test(k) || k === 'AC') press(k);
  };
  window.addEventListener('keydown', kd); render();
  return { destroy() { window.removeEventListener('keydown', kd); } };
}

/* ============================== APP: NOTE ================================ */
function buildNotes(root) {
  root.classList.add('notes');
  root.innerHTML = `
    <div class="split">
      <nav class="side"><div class="nhead"><h1 class="lt">Note</h1><button class="icbtn" id="nNew" title="Nuova nota">✎</button></div>
        <input class="search" id="nSearch" placeholder="Cerca">
        <div id="nList" class="group nlist"></div></nav>
      <section class="main"><header class="navbar"><b id="nDate"></b><button class="icbtn danger" id="nDel" title="Elimina">🗑</button></header>
        <textarea id="nText" class="ntext" placeholder="Scrivi qualcosa…" spellcheck="false"></textarea></section>
    </div>`;
  let notes = LS.get('ipad.notes', null);
  if (!notes || !notes.length) notes = [{ id: 1, t: 'Benvenuto in Note\nGli appunti vengono salvati automaticamente in questo browser.', ts: Date.now() }];
  let sel = notes[0].id;
  const title = n => (n.t.split('\n')[0] || 'Nuova nota').slice(0, 40);
  const prev = n => (n.t.split('\n').slice(1).join(' ').trim() || 'Nessun testo aggiuntivo').slice(0, 52);
  const save = () => LS.set('ipad.notes', notes);
  function renderList() {
    const q = $('#nSearch', root).value.toLowerCase(), list = $('#nList', root); list.innerHTML = '';
    notes.filter(n => n.t.toLowerCase().includes(q)).sort((a, b) => b.ts - a.ts).forEach(n => {
      const r = el('div', 'row tap nrow' + (n.id === sel ? ' sel' : ''), `<div class="rt"><b>${title(n).replace(/</g, '&lt;')}</b><span>${new Date(n.ts).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} · ${prev(n).replace(/</g, '&lt;')}</span></div>`);
      r.addEventListener('click', () => { sel = n.id; openNote(); renderList(); });
      list.append(r);
    });
  }
  function openNote() {
    const n = notes.find(x => x.id === sel);
    $('#nText', root).value = n ? n.t : '';
    $('#nDate', root).textContent = n ? new Date(n.ts).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
  }
  $('#nText', root).addEventListener('input', e => {
    const n = notes.find(x => x.id === sel); if (!n) return; n.t = e.target.value; n.ts = Date.now(); save(); renderList();
  });
  $('#nSearch', root).addEventListener('input', renderList);
  $('#nNew', root).addEventListener('click', () => { const n = { id: Date.now(), t: '', ts: Date.now() }; notes.unshift(n); sel = n.id; save(); renderList(); openNote(); $('#nText', root).focus(); });
  $('#nDel', root).addEventListener('click', () => {
    notes = notes.filter(n => n.id !== sel);
    if (!notes.length) notes = [{ id: Date.now(), t: '', ts: Date.now() }];
    sel = notes[0].id; save(); renderList(); openNote();
  });
  renderList(); openNote();
}

/* ============================== APP: OROLOGIO ============================ */
function buildClock(root) {
  root.classList.add('clock');
  root.innerHTML = `
    <header class="efb-head"><div><h1 class="lt">Orologio</h1></div>
      <div class="seg" id="ckSeg"><button class="on" data-t="world">Mondo</button><button data-t="sw">Cronometro</button><button data-t="tm">Timer</button></div></header>
    <div class="efb-body" id="ckBody"></div>`;
  const body = $('#ckBody', root);
  let timer = 0, view = 'world';
  const zones = [['Roma', 'Europe/Rome'], ['Londra', 'Europe/London'], ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles'], ['Dubai', 'Asia/Dubai'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']];

  function worldView() {
    body.innerHTML = '<div class="group wlist"></div>';
    const list = $('.wlist', body);
    const paint = () => {
      const now = new Date(), base = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
      list.innerHTML = zones.map(([n, z]) => {
        const local = new Date(now.toLocaleString('en-US', { timeZone: z }));
        const off = Math.round((local - base) / 3600e3), dayDiff = local.getDate() - base.getDate();
        const when = dayDiff === 0 ? 'Oggi' : (dayDiff > 0 || dayDiff < -20 ? 'Domani' : 'Ieri');
        return `<div class="row wrow"><div class="rt"><b>${n}</b><span>${when}, ${off === 0 ? 'stesso fuso' : (off > 0 ? '+' : '') + off + ' h'}</span></div><div class="rr"><span class="wtime">${pad2(local.getHours())}:${pad2(local.getMinutes())}<small>:${pad2(local.getSeconds())}</small></span></div></div>`;
      }).join('');
    };
    paint(); timer = setInterval(paint, 1000);
  }
  function swView() {
    body.innerHTML = `<div class="swwrap"><div class="swdisp" id="swd">00:00.00</div><div class="swbtns"><button class="rbtn" id="swL">Giro</button><button class="rbtn go" id="swS">Avvia</button></div><div class="group laps" id="laps"></div></div>`;
    let t = 0, running = false, start = 0, laps = [], lastLap = 0;
    const fmt = ms => `${pad2(Math.floor(ms / 60000))}:${pad2(Math.floor(ms / 1000) % 60)}.${pad2(Math.floor(ms / 10) % 100)}`;
    const paint = () => { $('#swd', root).textContent = fmt(running ? t + performance.now() - start : t); };
    const S = $('#swS', root), L = $('#swL', root);
    S.addEventListener('click', () => {
      if (!running) { start = performance.now(); running = true; S.textContent = 'Stop'; S.classList.add('stop'); L.textContent = 'Giro'; timer = setInterval(paint, 33); }
      else { t += performance.now() - start; running = false; clearInterval(timer); S.textContent = 'Avvia'; S.classList.remove('stop'); L.textContent = 'Azzera'; paint(); }
    });
    L.addEventListener('click', () => {
      if (running) { const now = t + performance.now() - start; laps.unshift(now - lastLap); lastLap = now; }
      else { t = 0; laps = []; lastLap = 0; paint(); }
      $('#laps', root).innerHTML = laps.map((l, i) => `<div class="row"><div class="rt"><b>Giro ${laps.length - i}</b></div><div class="rr"><span class="wtime sm">${fmt(l)}</span></div></div>`).join('');
    });
  }
  function tmView() {
    body.innerHTML = `<div class="swwrap"><div class="swdisp" id="tmd">05:00</div><div class="tmin"><label>Minuti<input id="tmM" type="number" min="0" max="99" value="5"></label><label>Secondi<input id="tmS" type="number" min="0" max="59" value="0"></label></div><div class="swbtns"><button class="rbtn" id="tmR">Azzera</button><button class="rbtn go" id="tmG">Avvia</button></div></div>`;
    let left = 0, running = false, end = 0;
    const paint = () => { const s = Math.max(0, Math.ceil(left)); $('#tmd', root).textContent = `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`; };
    const G = $('#tmG', root);
    const stop = () => { running = false; clearInterval(timer); G.textContent = 'Avvia'; G.classList.remove('stop'); };
    G.addEventListener('click', () => {
      if (running) { left = (end - performance.now()) / 1000; stop(); return; }
      if (left <= 0) left = (+$('#tmM', root).value || 0) * 60 + (+$('#tmS', root).value || 0);
      if (left <= 0) return;
      end = performance.now() + left * 1000; running = true; G.textContent = 'Pausa'; G.classList.add('stop');
      timer = setInterval(() => { left = (end - performance.now()) / 1000; paint(); if (left <= 0) { stop(); left = 0; paint(); toast('Timer', 'Tempo scaduto!', iconSVG('clock')); } }, 100);
    });
    $('#tmR', root).addEventListener('click', () => { stop(); left = (+$('#tmM', root).value || 0) * 60 + (+$('#tmS', root).value || 0); paint(); });
    left = 300; paint();
  }
  const views = { world: worldView, sw: swView, tm: tmView };
  $$('#ckSeg button', root).forEach(b => b.addEventListener('click', () => {
    $$('#ckSeg button', root).forEach(x => x.classList.remove('on')); b.classList.add('on');
    clearInterval(timer); views[b.dataset.t]();
  }));
  worldView();
  return { destroy() { clearInterval(timer); } };
}

/* ============================== APP: METEO =============================== */
/* ============================ APP: CALENDARIO ============================ */
/* eventi: i tuoi (LS) + esempi opzionali (interruttore in Impostazioni › Dati di esempio) */
const DEMO = () => Object.assign({ cal: true, notif: true }, LS.get('ipad.demo', {}));
const calKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const CAL_COL = ['', 'g', 'o', 'r'];
function calEvents(key) {
  const mine = (LS.get('ipad.cal', []) || []).filter(e => e.d === key).map(e => Object.assign({ mine: true }, e));
  const demo = DEMO().cal && key === calKey(new Date()) ? [{ n: 'Briefing di volo', t: '14:00', e: '14:30', c: 0 }, { n: 'Controllo meteo', t: '16:30', e: '17:00', c: 1 }, { n: 'Volo simulato', t: '18:00', e: '19:00', c: 2 }] : [];
  return mine.concat(demo).sort((p, q) => p.t.localeCompare(q.t));
}
function calWidgetApply() {
  const w = $('.w-cal'); if (!w) return; const ev = calEvents(calKey(new Date())), nowS = new Date().toTimeString().slice(0, 5);
  const up = ev.filter(e => (e.e || e.t) >= nowS).slice(0, 2), list = up.length ? up : ev.slice(-1);
  const html = list.length ? list.map(e => `<div class="wev"><i class="${CAL_COL[e.c || 0]}"></i>${vfEsc(e.n)} · ${e.t}</div>`).join('') : '<div class="wev dim">Nessun evento oggi</div>';
  if (w.dataset.ev !== html) { w.dataset.ev = html; $$('.wev', w).forEach(x => x.remove()); w.insertAdjacentHTML('beforeend', html); }
}
function buildCalendar(root) {
  root.classList.add('calendar');
  root.innerHTML = '<header class="efb-head"><div><h1 class="lt" id="cMonth"></h1></div><div class="seg nav"><button id="cPrev">‹</button><button id="cToday">Oggi</button><button id="cNext">›</button></div></header><div class="cwrap"><div class="cgrid" id="cGrid"></div><aside class="cside"><h4 id="cDay">Oggi</h4><div id="cEv"></div><form id="cForm" class="cform"><input id="cN" placeholder="Nuovo evento" maxlength="60" required><div><input id="cT" type="time" value="09:00" required><input id="cE" type="time" value="10:00"></div><div class="cdots" id="cCol">' + CAL_COL.map((c, i) => `<button type="button" data-c="${i}" class="${i ? '' : 'on'}"><i class="${c}"></i></button>`).join('') + '</div><button class="btn" type="submit">Aggiungi</button></form></aside></div>';
  const base = new Date(); let y = base.getFullYear(), m = base.getMonth(), selD = calKey(base), col = 0;
  const fmtDay = k => { const [Y, M, D] = k.split('-'); return k === calKey(base) ? 'Oggi' : new Date(+Y, M - 1, +D).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase()); };
  function side() {
    $('#cDay', root).textContent = fmtDay(selD); const ev = calEvents(selD);
    $('#cEv', root).innerHTML = ev.length ? ev.map(e => `<div class="ev"><i class="${CAL_COL[e.c || 0]}"></i><div><b>${vfEsc(e.n)}</b><span>${e.t}${e.e ? ' – ' + e.e : ''}${e.mine ? '' : ' · esempio'}</span></div>${e.mine ? `<button class="evx" data-id="${e.id}" aria-label="Elimina">×</button>` : ''}</div>`).join('') : '<p class="note">Nessun evento.</p>';
  }
  function paint() {
    $('#cMonth', root).textContent = new Date(y, m, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase());
    const first = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate(), prev = new Date(y, m, 0).getDate();
    let h = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map(d => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const dn = i - first + 1, out = dn < 1 || dn > dim, n = dn < 1 ? prev + dn : (dn > dim ? dn - dim : dn), dd = new Date(y, m + (dn < 1 ? -1 : dn > dim ? 1 : 0), n), k = calKey(dd);
      const today = !out && dn === base.getDate() && m === base.getMonth() && y === base.getFullYear(), cnt = calEvents(k).length;
      h += `<div class="day${out ? ' out' : ''}${today ? ' today' : ''}${k === selD ? ' sel' : ''}" data-k="${k}"><span>${n}</span>${cnt ? `<em class="dot">${'●'.repeat(Math.min(cnt, 3))}</em>` : ''}</div>`;
    }
    $('#cGrid', root).innerHTML = h; side();
  }
  $('#cGrid', root).addEventListener('click', e => { const d = e.target.closest('.day'); if (!d) return; selD = d.dataset.k; paint(); });
  $('#cEv', root).addEventListener('click', e => { const b = e.target.closest('.evx'); if (!b) return; LS.set('ipad.cal', (LS.get('ipad.cal', []) || []).filter(x => String(x.id) !== b.dataset.id)); paint(); calWidgetApply(); });
  $('#cCol', root).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; col = +b.dataset.c; $$('#cCol button', root).forEach(x => x.classList.toggle('on', x === b)); });
  $('#cForm', root).addEventListener('submit', e => {
    e.preventDefault(); const n = $('#cN', root).value.trim(); if (!n) return;
    const L = LS.get('ipad.cal', []) || []; L.push({ id: Date.now(), d: selD, t: $('#cT', root).value || '09:00', e: $('#cE', root).value || '', n, c: col }); LS.set('ipad.cal', L);
    $('#cN', root).value = ''; paint(); calWidgetApply();
  });
  $('#cPrev', root).addEventListener('click', () => { m--; if (m < 0) { m = 11; y--; } paint(); });
  $('#cNext', root).addEventListener('click', () => { m++; if (m > 11) { m = 0; y++; } paint(); });
  $('#cToday', root).addEventListener('click', () => { y = base.getFullYear(); m = base.getMonth(); selD = calKey(base); paint(); });
  paint();
}
