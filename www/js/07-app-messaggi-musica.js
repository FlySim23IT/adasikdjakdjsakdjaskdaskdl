/* ==========================================================================
   App Messaggi e Musica
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* =============================== APP: MESSAGGI =========================== */
function buildMessages(root) {
  root.classList.add('msgs');
  const convs = [
    { name: 'Torre di Controllo', ini: 'T', col: '#0a84ff', msgs: [['them', 'Buongiorno, qui Torre. Pista 16L libera.'], ['me', 'Richiedo autorizzazione al decollo.'], ['them', 'Autorizzato al decollo, vento 160° a 8 nodi.']],
      rep: ['Ricevuto, buon volo.', 'Mantenete quota e contattate Approach.', 'Affermativo, segnalate in quota di crociera.'] },
    { name: 'Istruttore Rossi', ini: 'R', col: '#ff9f0a', msgs: [['them', 'Domani ripassiamo i sistemi idraulici.'], ['me', 'Perfetto, porto gli appunti.']],
      rep: ['Ottimo. Studia bene i circuiti di emergenza.', 'Ci vediamo alle 9 in aula.', 'Ricordati la checklist prima del volo.'] },
    { name: 'Hangar 3', ini: 'H', col: '#30d158', msgs: [['them', 'Il velivolo è pronto per il controllo prevolo.']],
      rep: ['Perfetto, arrivo tra dieci minuti.', 'Carburante rifornito.', 'Tutto in ordine, buon volo.'] }
  ];
  let cur = 0;
  root.innerHTML = `<div class="split"><div class="side"><h1 class="lt" style="padding:10px 4px 14px">Messaggi</h1><div class="group" id="mList"></div></div>
    <div class="main"><div class="navbar" id="mTitle"></div><div class="chat" id="mChat"></div>
    <form class="composer" id="mForm"><input id="mIn" placeholder="iMessage" autocomplete="off" aria-label="Scrivi un messaggio"><button type="submit" aria-label="Invia">${UI.send}</button></form></div></div>`;
  const paintList = () => {
    $('#mList', root).innerHTML = convs.map((c, i) => {
      const last = c.msgs[c.msgs.length - 1][1];
      return `<button class="row tap crow${i === cur ? ' sel' : ''}" data-i="${i}"><div class="av sm" style="background:${c.col}">${c.ini}</div><div class="rt"><b>${c.name}</b><span>${last}</span></div></button>`;
    }).join('');
  };
  const paintChat = () => {
    $('#mTitle', root).textContent = convs[cur].name;
    const ch = $('#mChat', root);
    ch.innerHTML = convs[cur].msgs.map(([w, t]) => `<div class="bub ${w}">${t}</div>`).join('');
    ch.scrollTop = ch.scrollHeight;
  };
  $('#mList', root).addEventListener('click', e => { const r = e.target.closest('.crow'); if (!r) return; cur = +r.dataset.i; paintList(); paintChat(); });
  $('#mForm', root).addEventListener('submit', e => {
    e.preventDefault();
    const inp = $('#mIn', root), t = inp.value.trim(); if (!t) return;
    const c = convs[cur], idx = cur;
    inp.value = ''; c.msgs.push(['me', t.replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]))]);
    snd.tick(); paintChat(); paintList();
    const ch = $('#mChat', root), ty = el('div', 'bub them typing', '<i></i><i></i><i></i>'); ch.append(ty); ch.scrollTop = ch.scrollHeight;
    setTimeout(() => {
      if (!root.isConnected) return;
      c.msgs.push(['them', c.rep[Math.floor(Math.random() * c.rep.length)]]);
      snd.notif();
      if (idx === cur) paintChat();
      paintList();
    }, 1100 + Math.random() * 900);
  });
  paintList(); paintChat();
}

/* ================================ APP: MUSICA ============================ */
/* Lettore con i TUOI file: li aggiungi dal PC (file, cartella o trascinandoli) e restano salvati
   (con server.py nella cartella del progetto: data/files/music, altrimenti nel browser).
   Legge titolo, artista, album e copertina dai tag ID3 degli MP3. La musica continua anche quando esci dall'app. */
const MPS = LS.get('ipad.music', {});
const MP = { audio: null, tracks: [], cur: null, url: '', cover: '', shuffle: !!MPS.shuffle, repeat: MPS.repeat || 'off', sort: MPS.sort || 'added', hist: [], ui: null, seq: 0, loaded: false, last: MPS.last || '', loading: null };
const MP_EXT = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|weba|wma)$/i;
const MP_MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', weba: 'audio/webm' };
const mpSave = () => LS.set('ipad.music', { shuffle: MP.shuffle, repeat: MP.repeat, sort: MP.sort, last: MP.cur ? MP.cur.id : MP.last });
const mpT = s => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const mpHue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

/** legge i tag ID3v2 (2.2, 2.3, 2.4) di un MP3: titolo, artista, album e, se richiesta, la copertina */
async function mpId3(blob, wantCover) {
  const res = { title: '', artist: '', album: '', cover: null };
  try {
    const h = new Uint8Array(await blob.slice(0, 10).arrayBuffer());
    if (h[0] !== 0x49 || h[1] !== 0x44 || h[2] !== 0x33) return res;
    const ver = h[3], size = ((h[6] & 127) << 21) | ((h[7] & 127) << 14) | ((h[8] & 127) << 7) | (h[9] & 127);
    const buf = new Uint8Array(await blob.slice(10, 10 + Math.min(size, 12 * 1048576)).arrayBuffer());
    const dec = (enc, a) => {
      try {
        if (enc === 1 || enc === 2) {
          let le = true, s = 0;
          if (a[0] === 0xFE && a[1] === 0xFF) { le = false; s = 2; } else if (a[0] === 0xFF && a[1] === 0xFE) s = 2; else if (enc === 2) le = false;
          return new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(a.subarray(s));
        }
        return new TextDecoder(enc === 3 ? 'utf-8' : 'windows-1252').decode(a);
      } catch (e) { return ''; }
    };
    const clean = s => s.replace(/\0+$/g, '').replace(/^\uFEFF/, '').trim();
    const idLen = ver === 2 ? 3 : 4, hl = ver === 2 ? 6 : 10, map = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist', TALB: 'album', TAL: 'album' };
    let i = 0;
    while (i + hl <= buf.length) {
      const id = String.fromCharCode(...buf.subarray(i, i + idLen));
      if (!/^[A-Z0-9]{3,4}$/.test(id)) break;
      const sz = ver === 2 ? (buf[i + 3] << 16) | (buf[i + 4] << 8) | buf[i + 5]
        : ver === 4 ? ((buf[i + 4] & 127) << 21) | ((buf[i + 5] & 127) << 14) | ((buf[i + 6] & 127) << 7) | (buf[i + 7] & 127)
          : ((buf[i + 4] << 24) | (buf[i + 5] << 16) | (buf[i + 6] << 8) | buf[i + 7]) >>> 0;
      const body = buf.subarray(i + hl, i + hl + sz); i += hl + sz;
      if (!body.length) continue;
      if (map[id]) { if (!res[map[id]]) res[map[id]] = clean(dec(body[0], body.subarray(1))); }
      else if (wantCover && (id === 'APIC' || id === 'PIC') && !res.cover) {
        let p = 1, mime = 'image/jpeg';
        if (id === 'APIC') { let e = p; while (e < body.length && body[e]) e++; mime = String.fromCharCode(...body.subarray(p, e)) || 'image/jpeg'; p = e + 1; }
        else { mime = String.fromCharCode(...body.subarray(1, 4)).toLowerCase() === 'png' ? 'image/png' : 'image/jpeg'; p = 4; }
        p += 1;                                                    // tipo di immagine
        if (body[0] === 1 || body[0] === 2) { while (p + 1 < body.length && !(body[p] === 0 && body[p + 1] === 0)) p += 2; p += 2; }
        else { while (p < body.length && body[p]) p++; p++; }
        if (p < body.length) res.cover = new Blob([body.subarray(p)], { type: /^image\//.test(mime) ? mime : 'image/jpeg' });
      }
    }
  } catch (e) { /* tag illeggibili: si usa il nome del file */ }
  return res;
}
/** "01 - Artista - Titolo.mp3" → { artist, title } */
function mpNameInfo(name) {
  let s = name.replace(MP_EXT, '').replace(/_/g, ' ').replace(/^\s*\d{1,3}\s*[.\-)]\s*/, '').trim();
  const m = s.match(/^(.+?)\s+[-–]\s+(.+)$/);
  return m ? { artist: m[1].trim(), title: m[2].trim() } : { artist: '', title: s || name };
}
const mpDur = blob => new Promise(res => {
  const a = new Audio(), u = URL.createObjectURL(blob);
  const done = v => { a.onloadedmetadata = a.onerror = null; a.src = ''; URL.revokeObjectURL(u); res(v); };
  a.preload = 'metadata'; a.onloadedmetadata = () => done(isFinite(a.duration) ? Math.round(a.duration) : 0); a.onerror = () => done(0);
  setTimeout(() => done(0), 6000); a.src = u;
});

/* ---- libreria ---- */
const mpLoad = () => MP.loading || (MP.loading = xidb('music').all().then(L => { MP.tracks = L.map(t => Object.assign({ title: t.name || 'Senza titolo', artist: '', album: '', dur: 0, added: 0 }, t)); MP.loaded = true; MP.loading = null; return MP.tracks; }).catch(() => { MP.loading = null; MP.loaded = true; return MP.tracks; }));
const mpList = () => {
  const c = MP.sort === 'title' ? (x, y) => x.title.localeCompare(y.title) : MP.sort === 'artist' ? (x, y) => (x.artist || '~').localeCompare(y.artist || '~') || x.title.localeCompare(y.title) : (x, y) => x.added - y.added;
  return MP.tracks.slice().sort(c);
};
const mpBlob = t => t.blob ? Promise.resolve(t.blob) : fetch(t.url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); });
async function mpImport(files) {
  const list = [...files].filter(f => MP_EXT.test(f.name) || /^audio\//.test(f.type));
  if (!list.length) { toast('Musica', 'Nessun file audio trovato.', iconSVG('music')); return; }
  if (!MP.loaded) await mpLoad();
  const db = xidb('music'); let n = 0, added = 0, skip = 0;
  for (const f of list) {
    MP.ui && MP.ui.progress(`Aggiungo ${++n} di ${list.length}…`);
    if (MP.tracks.some(t => t.name === f.name.slice(0, 120) && t.size === f.size)) { skip++; continue; }
    const tg = await mpId3(f, false), nm = mpNameInfo(f.name), ext = ((f.name.match(/\.(\w+)$/) || [])[1] || '').toLowerCase();
    const blob = f.type ? f : f.slice(0, f.size, MP_MIME[ext] || 'audio/mpeg');
    const rec = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: f.name.slice(0, 120), title: (tg.title || nm.title).slice(0, 120), artist: (tg.artist || nm.artist).slice(0, 120), album: (tg.album || '').slice(0, 120), size: f.size, added: Date.now(), dur: await mpDur(blob) };
    try {
      await db.put(Object.assign({ blob }, rec));
      MP.tracks.push(SRV ? Object.assign({ url: `/api/files/music/${rec.id}` }, rec) : Object.assign({ blob }, rec));
      added++; MP.ui && MP.ui.lib();
    } catch (e) { toast('Musica', `Non riesco a salvare «${rec.title}».`, iconSVG('music')); }
  }
  MP.ui && MP.ui.progress('');
  toast('Musica', `${added} ${added === 1 ? 'brano aggiunto' : 'brani aggiunti'}${skip ? ` · ${skip} già presenti` : ''}.`, iconSVG('music'));
}
async function mpDelete(t) {
  try { await xidb('music').del(t.id); } catch (e) { toast('Musica', 'Eliminazione non riuscita.', iconSVG('music')); return; }
  MP.tracks = MP.tracks.filter(x => x.id !== t.id);
  if (MP.cur && MP.cur.id === t.id) { MP.seq++; MP.audio.pause(); MP.audio.removeAttribute('src'); MP.cur = null; MP.cover = ''; MP.ui && MP.ui.track(); }
  MP.ui && MP.ui.lib();
}

/* ---- riproduzione ---- */
function mpAudio() {
  if (MP.audio) return MP.audio;
  const a = MP.audio = new Audio(); a.preload = 'auto'; a.volume = state.volume;
  a.addEventListener('timeupdate', () => MP.ui && MP.ui.tick());
  a.addEventListener('play', () => { MP.ui && MP.ui.state(); mpSession(); });
  a.addEventListener('pause', () => MP.ui && MP.ui.state());
  a.addEventListener('ended', () => mpStep(1, true));
  a.addEventListener('loadedmetadata', () => { if (MP.cur && !MP.cur.dur && isFinite(a.duration)) { MP.cur.dur = Math.round(a.duration); MP.ui && MP.ui.lib(); } MP.ui && MP.ui.tick(); });
  a.addEventListener('error', () => { if (MP.cur && a.getAttribute('src')) toast('Musica', `Impossibile riprodurre «${MP.cur.title}».`, iconSVG('music')); });
  listeners.add(() => { a.volume = state.volume; });
  return a;
}
function mpSession() {
  if (!('mediaSession' in navigator) || !MP.cur) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: MP.cur.title, artist: MP.cur.artist, album: MP.cur.album });
    navigator.mediaSession.setActionHandler('play', () => mpToggle());
    navigator.mediaSession.setActionHandler('pause', () => mpToggle());
    navigator.mediaSession.setActionHandler('previoustrack', () => mpPrev());
    navigator.mediaSession.setActionHandler('nexttrack', () => mpStep(1, false));
  } catch (e) { /* non supportato */ }
}
async function mpPlay(t, go = true) {
  const a = mpAudio(), my = ++MP.seq;
  MP.cur = t; MP.cover = ''; mpSave(); MP.ui && (MP.ui.track(), MP.ui.state(), MP.ui.lib());
  try {
    const blob = await mpBlob(t);
    if (my !== MP.seq) return;
    if (MP.url) URL.revokeObjectURL(MP.url);
    MP.url = URL.createObjectURL(blob); a.src = MP.url;
    mpId3(blob, true).then(tg => {
      if (my !== MP.seq) return;
      if (!t.artist && tg.artist) t.artist = tg.artist;
      if (tg.cover) MP.cover = URL.createObjectURL(tg.cover);
      MP.ui && MP.ui.track();
    });
    if (go) await a.play();
  } catch (e) { if (e && e.name !== 'AbortError' && my === MP.seq) toast('Musica', `Impossibile riprodurre «${t.title}».`, iconSVG('music')); }
}
function mpStep(dir, auto) {
  const L = mpList(); if (!L.length) return;
  const a = mpAudio(), i = L.findIndex(x => MP.cur && x.id === MP.cur.id);
  if (auto && MP.repeat === 'one' && i >= 0) { a.currentTime = 0; a.play(); return; }
  let n;
  if (MP.shuffle && L.length > 1) { do { n = Math.floor(Math.random() * L.length); } while (n === i); }
  else {
    n = i + dir;
    if (n >= L.length) { if (MP.repeat === 'all' || !auto) n = 0; else { a.pause(); a.currentTime = 0; MP.ui && MP.ui.state(); return; } }
    if (n < 0) n = L.length - 1;
  }
  if (dir > 0 && i >= 0) MP.hist.push(L[i].id);
  mpPlay(L[n]);
}
function mpPrev() {
  const a = mpAudio();
  if (a.currentTime > 3) { a.currentTime = 0; return; }
  const id = MP.hist.pop(), t = id && MP.tracks.find(x => x.id === id);
  if (t) mpPlay(t); else mpStep(-1, false);
}
function mpToggle() {
  const a = mpAudio();
  if (!MP.cur || !a.getAttribute('src')) { const L = mpList(), t = MP.cur || L.find(x => x.id === MP.last) || L[0]; if (t) mpPlay(t); return; }
  if (a.paused) a.play().catch(() => {}); else a.pause();
}
const mpWalk = entry => new Promise(res => {
  if (entry.isFile) entry.file(f => res([f]), () => res([]));
  else if (entry.isDirectory) {
    const rd = entry.createReader(), all = [];
    const next = () => rd.readEntries(async es => { if (!es.length) res((await Promise.all(all.map(mpWalk))).flat()); else { all.push(...es); next(); } }, () => res([]));
    next();
  } else res([]);
});

function buildMusic(root) {
  root.classList.add('music');
  root.innerHTML = `<div class="mp">
    <div class="mp-player">
      <div class="mp-art" id="mpArt"><span class="mp-note">♪</span></div>
      <div class="mp-meta"><b id="mpT">Nessun brano</b><span id="mpA">Aggiungi la tua musica dal PC</span></div>
      <input class="mp-seek" id="mpSeek" type="range" min="0" max="1000" value="0" aria-label="Posizione">
      <div class="mp-times"><span id="mpP">0:00</span><span id="mpD">0:00</span></div>
      <div class="mp-ctl"><button class="sm" id="mpShuf" aria-label="Casuale" title="Casuale">⇄</button><button id="mpPrev" aria-label="Precedente">${UI.prev}</button><button class="big" id="mpPlay" aria-label="Riproduci">${UI.play}</button><button id="mpNext" aria-label="Successivo">${UI.next}</button><button class="sm" id="mpRep" aria-label="Ripeti" title="Ripeti">↻</button></div>
      <input class="range mvol" id="mpVol" type="range" min="0" max="1" step="0.0625" aria-label="Volume">
    </div>
    <div class="mp-lib">
      <div class="mp-head"><h3>Libreria <small id="mpCnt"></small></h3><div class="mp-acts"><button class="mp-btn" id="mpAddF">＋ File</button><button class="mp-btn" id="mpAddD">＋ Cartella</button></div></div>
      <div class="mp-tools"><input id="mpQ" type="search" placeholder="Cerca titolo, artista o album" autocomplete="off" aria-label="Cerca nella libreria"><select id="mpSort" aria-label="Ordina"><option value="added">Aggiunti</option><option value="title">Titolo</option><option value="artist">Artista</option></select></div>
      <div class="mp-prog" id="mpPg"></div>
      <div class="mp-list" id="mpL"></div>
      <input type="file" id="mpF" accept="audio/*,.mp3,.m4a,.aac,.flac,.ogg,.oga,.opus,.wav,.weba" multiple hidden>
      <input type="file" id="mpDirIn" webkitdirectory multiple hidden>
    </div>
    <div class="mp-drop" id="mpDrop" hidden>Rilascia qui per aggiungere alla libreria</div>
  </div>`;
  const a = mpAudio(), seek = $('#mpSeek', root); let q = '', drag = false;
  const track = () => {
    const t = MP.cur, art = $('#mpArt', root), h = mpHue(t ? t.title + t.artist : 'x');
    $('#mpT', root).textContent = t ? t.title : 'Nessun brano';
    $('#mpA', root).textContent = t ? [t.artist, t.album].filter(Boolean).join(' · ') || 'Artista sconosciuto' : 'Aggiungi la tua musica dal PC';
    art.style.background = MP.cover ? `center / cover no-repeat url("${MP.cover}")` : `radial-gradient(120% 90% at 20% 10%,hsl(${h} 85% 60%),transparent 60%),radial-gradient(100% 100% at 90% 90%,hsl(${(h + 60) % 360} 75% 45%),transparent 62%),hsl(${(h + 200) % 360} 50% 14%)`;
    art.classList.toggle('has', !!MP.cover); art.querySelector('.mp-note').hidden = !!MP.cover;
    tick();
  };
  const paintState = () => {
    $('#mpPlay', root).innerHTML = a.paused ? UI.play : UI.pause;
    $('#mpArt', root).classList.toggle('playing', !a.paused);
    $('#mpShuf', root).classList.toggle('on', MP.shuffle);
    const r = $('#mpRep', root); r.classList.toggle('on', MP.repeat !== 'off'); r.textContent = MP.repeat === 'one' ? '↻¹' : '↻'; r.title = 'Ripeti: ' + ({ off: 'no', all: 'tutti', one: 'brano' }[MP.repeat]);
    $$('.mp-row', root).forEach(r2 => { const on = MP.cur && r2.dataset.id === MP.cur.id; r2.classList.toggle('on', !!on); r2.querySelector('.mp-ix').textContent = on ? (a.paused ? '❚❚' : '▶') : r2.dataset.n; });
  };
  const tick = () => {
    const d = isFinite(a.duration) && a.duration > 0 ? a.duration : (MP.cur ? MP.cur.dur : 0) || 0;
    $('#mpP', root).textContent = mpT(a.currentTime); $('#mpD', root).textContent = mpT(d);
    if (!drag) seek.value = d ? Math.round(a.currentTime / d * 1000) : 0;
    seek.style.setProperty('--p', (seek.value / 10) + '%');
  };
  const lib = () => {
    const L = mpList(), ql = q.trim().toLowerCase();
    const F = ql ? L.filter(t => (t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(ql)) : L;
    $('#mpCnt', root).textContent = L.length ? `· ${L.length} ${L.length === 1 ? 'brano' : 'brani'}` : '';
    const box = $('#mpL', root);
    if (!MP.loaded) { box.innerHTML = '<div class="mp-empty">Carico la libreria…</div>'; return; }
    if (!L.length) { box.innerHTML = `<div class="mp-empty"><b>La libreria è vuota</b><span>Trascina qui i tuoi file musicali, oppure scegli <em>＋ File</em> o <em>＋ Cartella</em> dal PC.<br>Formati: MP3, M4A, AAC, FLAC, OGG, WAV.</span><button class="mp-btn big" id="mpEmpty">Scegli dal PC</button></div>`; $('#mpEmpty', root).onclick = () => $('#mpF', root).click(); return; }
    box.innerHTML = F.length ? F.map((t, i) => {
      const on = MP.cur && t.id === MP.cur.id;
      return `<div class="mp-row${on ? ' on' : ''}" data-id="${t.id}" data-n="${i + 1}" tabindex="0"><span class="mp-ix">${on ? (a.paused ? '❚❚' : '▶') : i + 1}</span><div class="mp-rt"><b>${vfEsc(t.title)}</b><span>${vfEsc([t.artist, t.album].filter(Boolean).join(' · ') || 'Artista sconosciuto')}</span></div><em>${t.dur ? mpT(t.dur) : ''}</em><button class="mp-x" aria-label="Rimuovi dalla libreria" title="Rimuovi">✕</button></div>`;
    }).join('') : '<div class="mp-empty">Nessun risultato.</div>';
  };
  MP.ui = { track, state: paintState, tick, lib, progress: t => { $('#mpPg', root).textContent = t; } };

  $('#mpPlay', root).onclick = mpToggle;
  $('#mpNext', root).onclick = () => mpStep(1, false);
  $('#mpPrev', root).onclick = mpPrev;
  $('#mpShuf', root).onclick = () => { MP.shuffle = !MP.shuffle; mpSave(); paintState(); };
  $('#mpRep', root).onclick = () => { MP.repeat = { off: 'all', all: 'one', one: 'off' }[MP.repeat]; mpSave(); paintState(); };
  seek.addEventListener('pointerdown', () => { drag = true; });
  seek.addEventListener('input', () => { const d = isFinite(a.duration) ? a.duration : 0; if (d) { a.currentTime = seek.value / 1000 * d; $('#mpP', root).textContent = mpT(a.currentTime); } seek.style.setProperty('--p', (seek.value / 10) + '%'); });
  const endDrag = () => { drag = false; };
  seek.addEventListener('pointerup', endDrag); seek.addEventListener('change', endDrag);
  const vol = $('#mpVol', root); vol.value = state.volume;
  vol.addEventListener('input', () => setState({ volume: +vol.value }));
  const syncVol = () => { vol.value = state.volume; };
  listeners.add(syncVol);

  $('#mpL', root).addEventListener('click', e => {
    const row = e.target.closest('.mp-row'); if (!row) return;
    const t = MP.tracks.find(x => x.id === row.dataset.id); if (!t) return;
    const x = e.target.closest('.mp-x');
    if (x) {
      if (!x.classList.contains('arm')) { x.classList.add('arm'); x.textContent = 'Elimina?'; setTimeout(() => { if (x.isConnected) { x.classList.remove('arm'); x.textContent = '✕'; } }, 2500); return; }
      mpDelete(t); return;
    }
    if (MP.cur && MP.cur.id === t.id) mpToggle(); else mpPlay(t);
  });
  $('#mpL', root).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('mp-row')) e.target.click(); });
  $('#mpQ', root).addEventListener('input', e => { q = e.target.value; lib(); paintState(); });
  const sortSel = $('#mpSort', root); sortSel.value = MP.sort;
  sortSel.addEventListener('change', () => { MP.sort = sortSel.value; mpSave(); lib(); paintState(); });
  const pick = inp => { inp.onchange = async () => { const fs = [...inp.files]; inp.value = ''; await mpImport(fs); }; };
  pick($('#mpF', root)); pick($('#mpDirIn', root));
  $('#mpAddF', root).onclick = () => $('#mpF', root).click();
  $('#mpAddD', root).onclick = () => $('#mpDirIn', root).click();

  /* trascina file o cartelle dal PC */
  const drop = $('#mpDrop', root); let dc = 0;
  root.addEventListener('dragenter', e => { e.preventDefault(); dc++; drop.hidden = false; });
  root.addEventListener('dragover', e => e.preventDefault());
  root.addEventListener('dragleave', () => { if (--dc <= 0) { dc = 0; drop.hidden = true; } });
  root.addEventListener('drop', async e => {
    e.preventDefault(); dc = 0; drop.hidden = true;
    const items = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    const files = items.length ? (await Promise.all(items.map(mpWalk))).flat() : [...e.dataTransfer.files];
    mpImport(files);
  });

  track(); paintState(); lib();
  if (!MP.loaded) mpLoad().then(() => { if (MP.ui) { if (!MP.cur) { const t = MP.tracks.find(x => x.id === MP.last); if (t) { MP.cur = t; mpSave(); } } MP.ui.track(); MP.ui.lib(); MP.ui.state(); } });
  return { destroy() { listeners.delete(syncVol); MP.ui = null; } };
}
