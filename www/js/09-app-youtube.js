/* ==========================================================================
   YouTube (e shell per i video incorporati)
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ============================ APP: YOUTUBE / TWITCH ====================== */
/* Player reali via iframe (servono internet e, per Twitch, http://localhost: avvia server.py). */
const TW_DEFAULT = ['shroud', 'pokimane', 'kaicenat', 'xqc', 'summit1g', 'lirik', 'gaules', 'ibai'];
const YT_DEFAULT = [{ v: 'jfKfPfyJRdk', t: 'lofi hip hop radio – beats to relax/study to' }, { v: 'dQw4w9WgXcQ', t: 'Video di prova' }];
const IC_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
const IC_FWD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const IC_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';

/* Struttura comune: barra superiore, barra laterale, area contenuto, modalità "senza barre". */
function embedShell(root, cls, brand, placeholder) {
  root.classList.add('embed', cls);
  root.innerHTML = `<header class="etool">
      <button class="eic" id="eBack" aria-label="Indietro" disabled>${IC_BACK}</button>
      <button class="eic" id="eFwd" aria-label="Avanti" disabled>${IC_FWD}</button>
      ${brand}
      <label class="esearch"><input id="eIn" placeholder="${placeholder}" autocomplete="off" autocapitalize="off" spellcheck="false"><button id="eGo" aria-label="Cerca">${UI.search}</button></label>
      <span class="espace"></span><span id="eExtra"></span>
      <button class="eic" id="eHide" aria-label="Nascondi barre" title="Nascondi barre">${IC_FULL}</button>
    </header>
    <div class="ebody"><aside class="eside" id="eSide"></aside><main class="estage" id="eStage"></main></div>
    <button class="eshow" id="eShow" aria-label="Mostra barre">${IC_FULL}</button>`;
  const E = { input: $('#eIn', root), go: $('#eGo', root), stage: $('#eStage', root), side: $('#eSide', root), extra: $('#eExtra', root), back: $('#eBack', root), fwd: $('#eFwd', root) };
  const hide = f => { root.classList.toggle('bare', f); const app = root.closest('.app'); if (app) app.classList.toggle('nostat', f); };
  $('#eHide', root).addEventListener('click', () => hide(true));
  $('#eShow', root).addEventListener('click', () => hide(false));
  /* cronologia delle schermate: 'home' oppure un video/canale */
  const H = { st: [{ home: 1 }], i: 0 };
  E.nav = (view, show) => { H.st = H.st.slice(0, H.i + 1); H.st.push(view); H.i++; sync(); show(view); };
  E.home = () => { if (H.i) { H.st = H.st.slice(0, H.i + 1); H.st.push({ home: 1 }); H.i++; } sync(); E.onView(H.st[H.i]); };
  const go = d => { const n = H.i + d; if (n < 0 || n >= H.st.length) return; H.i = n; sync(); E.onView(H.st[H.i]); };
  const sync = () => { E.back.disabled = H.i === 0 && !H.st[0].x; E.fwd.disabled = H.i >= H.st.length - 1; E.back.disabled = H.i === 0; };
  E.back.addEventListener('click', () => go(-1)); E.fwd.addEventListener('click', () => go(1));
  /* Backspace / Alt+← = indietro (se non stai scrivendo) */
  const key = e => { if (/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (e.key === 'Backspace' || (e.altKey && e.key === 'ArrowLeft')) { e.preventDefault(); go(-1); } else if (e.altKey && e.key === 'ArrowRight') go(1); else if (e.key === 'f' || e.key === 'F') hide(!root.classList.contains('bare')); };
  addEventListener('keydown', key);
  E.cleanup = () => { removeEventListener('keydown', key); E.stage.innerHTML = ''; };
  return E;
}
function embedFrame(src, extra) {
  const f = document.createElement('iframe');
  f.src = src; f.allowFullscreen = true; f.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
  f.referrerPolicy = 'strict-origin-when-cross-origin'; if (extra) f.className = extra;
  return f;
}

/* ---------------------------------- YouTube ---------------------------------- */
/* Raccolta (tutti i video salvati) + Playlist (liste create da te). Filtri: Tutti, Video, Liste, Da vedere, Visti, Recenti. */
const YT_FILTERS = [['all', 'Tutti'], ['v', 'Video'], ['list', 'Liste YouTube'], ['new', 'Da vedere'], ['seen', 'Visti'], ['rec', 'Recenti']];
function buildYouTube(root) {
  const brand = `<div class="ytlogo"><i><svg viewBox="0 0 24 24"><path d="M9 7.5v9l8-4.5z" fill="#fff"/></svg></i><b>YouTube</b></div>`;
  const E = embedShell(root, 'yt', brand, 'Cerca nella raccolta o incolla un link');
  const ytEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let lib = LS.get('ipad.ytlib', null) || YT_DEFAULT.map(d => ({ ...d }));
  let pls = LS.get('ipad.ytpl', []);
  let qi = -1, qid = 'lib', frame = null, CUR = { home: 1 };
  let tab = 'lib', flt = 'all', query = '';
  const saveLib = () => LS.set('ipad.ytlib', lib), savePl = () => LS.set('ipad.ytpl', pls);

  const parse = t => {
    t = t.trim(); let m;
    if ((m = t.match(/[?&]list=([\w-]{10,})/)) && !/[?&]v=/.test(t) && !/youtu\.be\//.test(t)) return { list: m[1], t: 'Playlist YouTube' };
    if ((m = t.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/))) return { v: m[1] };
    if (/^[\w-]{11}$/.test(t)) return { v: t };
    if (/^(PL|UU|OL|FL|RD)[\w-]{10,}$/.test(t)) return { list: t, t: 'Playlist YouTube' };
    return null;
  };
  const key = p => p.v || p.list;
  const thumb = p => p.v ? `https://i.ytimg.com/vi/${p.v}/hqdefault.jpg` : '';
  const label = p => p.t || (p.v ? 'Video ' + p.v : 'Playlist');
  const byKey = k => lib.find(x => key(x) === k);
  const getPl = id => pls.find(x => x.id === id);
  const plItems = pl => pl.items.map(byKey).filter(Boolean);
  const listOf = id => id === 'lib' ? lib : (getPl(id) ? plItems(getPl(id)) : []);
  const ctxName = id => id === 'lib' ? 'Raccolta' : (getPl(id) ? getPl(id).name : 'Playlist');
  const inPls = p => pls.filter(pl => pl.items.includes(key(p))).length;
  const img = p => `<img alt="" loading="lazy" src="${thumb(p)}" onerror="this.style.visibility='hidden'">`;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  const fetchTitle = p => {
    if (!p.v || p.t) return;
    fetch('https://noembed.com/json?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + p.v)).then(r => r.json()).then(j => {
      if (!j.title) return; p.t = j.title; saveLib();
      if (!current || current.def.id !== 'youtube') return;
      if (CUR.home) paintHome(); else if (CUR.pl) plPage(CUR.pl); else if (root.classList.contains('playing')) side(listOf(qid));   // mai ricaricare il video in riproduzione
    }).catch(() => {});
  };
  const addLib = p => { let it = lib.find(x => key(x) === key(p)); if (!it) { it = { ...p }; lib.push(it); saveLib(); fetchTitle(it); } return it; };
  const removeLib = p => { const k = key(p); lib.splice(lib.indexOf(p), 1); pls.forEach(pl => { pl.items = pl.items.filter(x => x !== k); }); saveLib(); savePl(); };

  /* ---- finestre di dialogo (nome playlist, salva in playlist, aggiungi dalla raccolta) ---- */
  const modal = (html, bind) => {
    const m = el('div', 'plmodal', `<div class="plbox">${html}</div>`);
    const close = () => m.remove();
    m.addEventListener('click', e => { if (e.target === m) close(); });
    root.append(m); bind(m, close); return m;
  };
  const askName = (title, val, ok) => modal(`<h3>${title}</h3><input class="plin" maxlength="60" value="${ytEsc(val)}" placeholder="Nome della playlist" aria-label="Nome della playlist"><div class="plbtns"><button class="alt" data-x>Annulla</button><button data-ok>Salva</button></div>`, (m, close) => {
    const i = $('input', m); setTimeout(() => { i.focus(); i.select(); }, 30);
    const go = () => { const n = i.value.trim(); if (!n) return; close(); ok(n); };
    $('[data-ok]', m).onclick = go; $('[data-x]', m).onclick = close;
    i.addEventListener('keydown', e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') close(); });
  });
  const newPl = (name, firstKey) => { const pl = { id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 99), name, items: firstKey ? [firstKey] : [] }; pls.push(pl); savePl(); return pl; };
  const pickPl = p => modal(`<h3>Salva in playlist</h3><div class="pllist"></div><button class="plopt plnewbtn" data-new>＋ Nuova playlist</button><div class="plbtns"><button data-ok>Fatto</button></div>`, (m, close) => {
    const k = key(p), L = $('.pllist', m);
    const draw = () => {
      L.innerHTML = pls.length ? '' : '<div class="plempty">Non hai ancora playlist.</div>';
      pls.forEach(pl => {
        const on = pl.items.includes(k);
        const b = el('button', 'plopt' + (on ? ' on' : ''), `<i>${on ? '✓' : ''}</i><span>${ytEsc(pl.name)}</span><em>${pl.items.length} video</em>`);
        b.addEventListener('click', () => { pl.items = on ? pl.items.filter(x => x !== k) : [...pl.items, k]; savePl(); draw(); if (CUR.home) paintHome(); });
        L.append(b);
      });
    };
    draw();
    $('[data-new]', m).onclick = () => askName('Nuova playlist', '', n => { newPl(n, k); draw(); if (CUR.home) paintHome(); toast('Playlist', `Creata «${n}».`, iconSVG('youtube')); });
    $('[data-ok]', m).onclick = close;
  });
  const addFromLib = pl => modal(`<h3>Aggiungi alla playlist</h3><div class="pllist"></div><div class="plbtns"><button data-ok>Fatto</button></div>`, (m, close) => {
    const L = $('.pllist', m);
    const draw = () => {
      const c = lib.filter(p => !pl.items.includes(key(p)));
      L.innerHTML = c.length ? '' : '<div class="plempty">Tutti i video della raccolta sono già qui.</div>';
      c.forEach(p => {
        const b = el('button', 'plopt', `<div class="qth">${img(p)}</div><span>${ytEsc(label(p))}</span><em>＋</em>`);
        b.addEventListener('click', () => { pl.items.push(key(p)); savePl(); draw(); });
        L.append(b);
      });
    };
    draw();
    $('[data-ok]', m).onclick = () => { close(); if (CUR.pl === pl.id) plPage(pl.id); };
  });

  /* ---- barra laterale "Prossimi" (mentre guardi) ---- */
  const side = list => {
    E.side.innerHTML = `<h3>${ytEsc(ctxName(qid))} · ${list.length}</h3><button class="yact on qsave" id="qSave">＋ Salva in playlist</button>`;
    $('#qSave', E.side).addEventListener('click', () => { const p = list[qi]; if (p) pickPl(p); });
    list.forEach((p, i) => {
      const r = el('div', 'qitem' + (i === qi ? ' on' : ''), `<div class="qth">${img(p)}</div><div class="qm"><b>${ytEsc(label(p))}</b><span>${i === qi ? 'In riproduzione' : i === qi + 1 ? 'Prossimo' : ''}</span></div>`);
      r.addEventListener('click', () => E.nav({ q: qid, i }, show)); E.side.append(r);
    });
  };
  const next = () => {
    const list = listOf(qid);
    if (qi >= 0 && qi < list.length - 1) E.nav({ q: qid, i: qi + 1 }, show);
    else { toast(qid === 'lib' ? 'Raccolta finita' : 'Playlist finita', 'Scegli il prossimo video.', iconSVG('youtube')); E.home(); }
  };

  /* ---- home: schede Raccolta / Playlist ---- */
  const filtered = () => {
    let a = lib.slice();
    if (flt === 'v') a = a.filter(p => p.v); else if (flt === 'list') a = a.filter(p => p.list);
    else if (flt === 'new') a = a.filter(p => !p.seen); else if (flt === 'seen') a = a.filter(p => p.seen);
    else if (flt === 'rec') a = a.filter(p => p.seen).sort((x, y) => y.seen - x.seen);
    if (query) a = a.filter(p => label(p).toLowerCase().includes(query.toLowerCase()));
    return a;
  };
  const paintGrid = () => {
    const g = $('.ygrid', E.stage); if (!g) return;
    const L = filtered();
    $('#yCnt', E.stage).textContent = `${L.length} su ${lib.length} nella raccolta${query ? ' · ricerca «' + query + '»' : ''}`;
    g.innerHTML = L.length ? '' : `<div class="eempty">${lib.length ? 'Nessun video con questo filtro.' : 'La raccolta è vuota.<br>Incolla un link in alto per aggiungere un video.'}</div>`;
    L.forEach(p => {
      const i = lib.indexOf(p), n = inPls(p);
      const c = el('div', 'ycard', `<div class="yth">${img(p)}<span class="yn">${i + 1}</span><button class="yadd" aria-label="Salva in playlist" title="Salva in playlist">＋</button><button class="yx" aria-label="Rimuovi" title="Rimuovi dalla raccolta">✕</button></div>
        <div class="ymeta"><i class="yav">${ytEsc(label(p)[0].toUpperCase())}</i><div><b>${ytEsc(label(p))}</b><span>${p.seen ? 'Visto' : 'Da vedere'}${n ? ` · in ${n} playlist` : ''}</span></div></div>`);
      c.tabIndex = 0; c.setAttribute('role', 'button');
      const open = () => E.nav({ q: 'lib', i }, show);
      c.addEventListener('click', ev => {
        if (ev.target.closest('.yx')) { removeLib(p); paintGrid(); return; }
        if (ev.target.closest('.yadd')) { pickPl(p); return; }
        open();
      });
      c.addEventListener('keydown', ev => { if (ev.key === 'Enter') open(); });
      g.append(c);
    });
  };
  const paintLib = () => {
    $('#yBody', E.stage).innerHTML = `<div class="ychips">${YT_FILTERS.map(([k, n]) => `<button data-f="${k}"${k === flt ? ' class="on"' : ''}>${n}</button>`).join('')}<span class="espace"></span><button class="yact on" id="yAll">▶ Riproduci tutto</button><button class="yact" id="yShuf">Casuale</button></div><div class="ycount" id="yCnt"></div><div class="ygrid"></div>`;
    $$('.ychips [data-f]', E.stage).forEach(b => b.addEventListener('click', () => { flt = b.dataset.f; $$('.ychips [data-f]', E.stage).forEach(x => x.classList.toggle('on', x === b)); paintGrid(); }));
    $('#yAll', E.stage).addEventListener('click', () => { const f = filtered()[0]; if (f) E.nav({ q: 'lib', i: lib.indexOf(f) }, show); });
    $('#yShuf', E.stage).addEventListener('click', () => { if (!lib.length) return; shuffle(lib); saveLib(); E.nav({ q: 'lib', i: 0 }, show); });
    paintGrid();
  };
  const paintPls = () => {
    const cards = pls.map(pl => {
      const L = plItems(pl);
      return `<button class="plcard" data-id="${pl.id}"><div class="plth"><div class="plst s2"></div><div class="plst s1"></div><div class="plfront">${L[0] ? img(L[0]) : ''}<span class="plcnt"><b>${L.length}</b>video</span><span class="plplay">▶ Riproduci</span></div></div><div class="plm"><b>${ytEsc(pl.name)}</b><span>Playlist · ${L.length} ${L.length === 1 ? 'video' : 'video'}</span></div></button>`;
    }).join('');
    $('#yBody', E.stage).innerHTML = `<div class="plgrid"><button class="plcard plnew" id="plNew"><div class="plth"><div class="plfront plus">＋</div></div><div class="plm"><b>Nuova playlist</b><span>Crea una lista di video</span></div></button>${cards}</div>${pls.length ? '' : '<div class="plhint">Crea la tua prima playlist, poi aggiungi i video dalla Raccolta con il tasto ＋ sulla miniatura.</div>'}`;
    $('#plNew', E.stage).addEventListener('click', () => askName('Nuova playlist', '', n => { const pl = newPl(n); E.nav({ pl: pl.id }, show); }));
    $$('.plcard[data-id]', E.stage).forEach(c => c.addEventListener('click', () => E.nav({ pl: c.dataset.id }, show)));
  };
  const paintHome = () => {
    $$('.ytabs button', E.stage).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'lib') paintLib(); else paintPls();
  };
  const home = () => {
    root.classList.remove('playing'); qi = -1; frame = null; E.side.innerHTML = '';
    E.stage.innerHTML = `<div class="ytabs"><button data-t="lib">Raccolta</button><button data-t="pl">Playlist${pls.length ? ` <small>${pls.length}</small>` : ''}</button></div><div id="yBody"></div>`;
    $$('.ytabs button', E.stage).forEach(b => b.addEventListener('click', () => { tab = b.dataset.t; paintHome(); }));
    paintHome();
  };

  /* ---- pagina di una playlist ---- */
  const plPage = id => {
    const pl = getPl(id); if (!pl) { tab = 'pl'; home(); return; }
    root.classList.remove('playing'); qi = -1; frame = null; E.side.innerHTML = '';
    pl.items = pl.items.filter(byKey); savePl();
    const L = plItems(pl);
    E.stage.innerHTML = `<div class="plhead"><button class="plback" id="plBack">${IC_BACK}<span>Playlist</span></button>
      <div class="plinfo"><div class="plcover">${L[0] ? img(L[0]) : ''}</div><div class="plmeta"><input class="pltitle" id="plName" value="${ytEsc(pl.name)}" maxlength="60" aria-label="Nome della playlist"><span>${L.length} ${L.length === 1 ? 'video' : 'video'} · incolla un link in alto per aggiungerne altri</span>
      <div class="plact"><button class="yact on" id="plPlay">▶ Riproduci tutto</button><button class="yact" id="plShuf">Casuale</button><button class="yact" id="plAdd">＋ Dalla raccolta</button><button class="yact warn" id="plDel">Elimina playlist</button></div></div></div></div><div class="plrows"></div>`;
    const rows = $('.plrows', E.stage);
    if (!L.length) rows.innerHTML = '<div class="eempty">La playlist è vuota.<br>Usa «Dalla raccolta» oppure incolla un link in alto.</div>';
    L.forEach((p, i) => {
      const r = el('div', 'plrow', `<span class="plix">${i + 1}</span><div class="qth">${img(p)}</div><div class="qm"><b>${ytEsc(label(p))}</b><span>${p.list ? 'Playlist YouTube' : 'Video'}</span></div>
        <div class="plctl"><button data-a="up" aria-label="Sposta su"${i ? '' : ' disabled'}>▲</button><button data-a="dn" aria-label="Sposta giù"${i < L.length - 1 ? '' : ' disabled'}>▼</button><button data-a="rm" aria-label="Togli dalla playlist">✕</button></div>`);
      r.tabIndex = 0;
      const mv = d => { const a = pl.items; [a[i], a[i + d]] = [a[i + d], a[i]]; savePl(); plPage(id); };
      r.addEventListener('click', ev => {
        const b = ev.target.closest('[data-a]');
        if (!b) { E.nav({ q: id, i }, show); return; }
        if (b.dataset.a === 'up') mv(-1); else if (b.dataset.a === 'dn') mv(1);
        else { pl.items.splice(i, 1); savePl(); plPage(id); }
      });
      r.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target === r) E.nav({ q: id, i }, show); });
      rows.append(r);
    });
    $('#plBack', E.stage).addEventListener('click', () => { tab = 'pl'; E.home(); });
    $('#plName', E.stage).addEventListener('change', e => { const n = e.target.value.trim(); if (n) { pl.name = n; savePl(); } else e.target.value = pl.name; });
    $('#plPlay', E.stage).addEventListener('click', () => { if (L.length) E.nav({ q: id, i: 0 }, show); });
    $('#plShuf', E.stage).addEventListener('click', () => { if (!L.length) return; shuffle(pl.items); savePl(); E.nav({ q: id, i: 0 }, show); });
    $('#plAdd', E.stage).addEventListener('click', () => addFromLib(pl));
    const del = $('#plDel', E.stage); let armed = false;
    del.addEventListener('click', () => {
      if (!armed) { armed = true; del.textContent = 'Tocca ancora per eliminare'; setTimeout(() => { armed = false; if (del.isConnected) del.textContent = 'Elimina playlist'; }, 3000); return; }
      pls.splice(pls.indexOf(pl), 1); savePl(); tab = 'pl'; E.home();
    });
  };

  /* ---- riproduzione ---- */
  const show = v => {
    CUR = v;
    if (v.home) { home(); return; }
    if (v.pl) { plPage(v.pl); return; }
    qid = v.q || 'lib';
    const list = listOf(qid); qi = v.i; const p = list[qi];
    if (!p) { home(); return; }
    p.seen = Date.now(); saveLib();
    root.classList.add('playing'); side(list);
    E.stage.innerHTML = '';
    const origin = /^https?:/.test(location.protocol) ? `&origin=${encodeURIComponent(location.origin)}` : '';
    const src = p.v ? `https://www.youtube-nocookie.com/embed/${p.v}?autoplay=1&rel=0&playsinline=1&enablejsapi=1${origin}${p.pos > 15 ? '&start=' + p.pos : ''}`
      : `https://www.youtube-nocookie.com/embed/videoseries?list=${p.list}&autoplay=1&enablejsapi=1${origin}`;
    rated = false; frame = embedFrame(src); E.stage.append(frame);
    if (p.v && p.pos > 15) toast('YouTube', `Ripresa da ${Math.floor(p.pos / 60)}:${pad2(p.pos % 60)}`, iconSVG('youtube'));
    /* ascolta lo stato del player: 0 = finito → passa al video successivo */
    frame.addEventListener('load', () => { try { frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }), '*'); } catch (e) { /* ignora */ } });
  };
  let rate = 1, loop = false, rated = false, lastPos = 0, curT = 0, sleepT = null;
  const post = (func, args) => { try { frame && frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: args || [] }), '*'); } catch (e) { /* ignora */ } };
  const onMsg = e => {
    if (!frame || e.source !== frame.contentWindow || typeof e.data !== 'string') return;
    let d; try { d = JSON.parse(e.data); } catch (x) { return; }
    const st = d.event === 'onStateChange' ? d.info : d.info && d.info.playerState;
    const p = listOf(qid)[qi];
    if (d.info && typeof d.info.currentTime === 'number') { curT = d.info.currentTime; if (p && p.v && Date.now() - lastPos > 5000) { lastPos = Date.now(); p.pos = Math.floor(curT); saveLib(); } }
    if (st === 1 && !rated) { rated = true; post('setPlaybackRate', [rate]); }
    if (st === 0 && p && p.v) { p.pos = 0; saveLib(); if (loop) { post('seekTo', [0, true]); post('playVideo'); } else next(); }
  };
  addEventListener('message', onMsg);
  E.onView = v => show(v);

  /* ---- barra di ricerca: link = aggiungi/riproduci, testo = filtra la raccolta ---- */
  const run = () => {
    const txt = E.input.value, p = parse(txt);
    if (!p) {
      if (!txt.trim()) return;
      if (CUR.home && tab === 'lib') { query = txt.trim(); paintGrid(); } else toast('YouTube', 'Incolla un link o un ID video valido.', iconSVG('youtube'));
      return;
    }
    const it = addLib(p); E.input.value = ''; query = '';
    if (CUR.pl) {
      const pl = getPl(CUR.pl);
      if (pl && !pl.items.includes(key(it))) { pl.items.push(key(it)); savePl(); }
      plPage(CUR.pl); toast('Playlist', `Aggiunto a «${pl ? pl.name : 'playlist'}».`, iconSVG('youtube')); return;
    }
    E.nav({ q: 'lib', i: lib.indexOf(it) }, show);
  };
  E.go.addEventListener('click', run);
  E.input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  E.input.addEventListener('input', () => { if (CUR.home && tab === 'lib' && !parse(E.input.value)) { query = E.input.value.trim(); paintGrid(); } });
  /* ---- controlli extra: ±10 s, velocità, ripeti, timer di spegnimento ---- */
  const mk = (txt, fn) => { const b = el('button', 'etg', txt); b.addEventListener('click', () => fn(b)); E.extra.append(b); return b; };
  mk('−10 s', () => post('seekTo', [Math.max(0, curT - 10), true])); mk('+10 s', () => post('seekTo', [curT + 10, true]));
  const RATES = [1, 1.25, 1.5, 2, .75];
  mk('Velocità 1×', b => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; b.textContent = `Velocità ${rate}×`; b.classList.toggle('on', rate !== 1); post('setPlaybackRate', [rate]); });
  mk('Ripeti', b => { loop = !loop; b.classList.toggle('on', loop); });
  const SL = [0, 15, 30, 60]; let sl = 0;
  mk('Sleep: off', b => { sl = SL[(SL.indexOf(sl) + 1) % SL.length]; clearTimeout(sleepT); b.textContent = sl ? `Sleep: ${sl} min` : 'Sleep: off'; b.classList.toggle('on', !!sl); if (sl) sleepT = setTimeout(() => { post('pauseVideo'); toast('YouTube', 'Timer di spegnimento: video in pausa.', iconSVG('youtube')); b.textContent = 'Sleep: off'; b.classList.remove('on'); sl = 0; }, sl * 60000); });
  lib.forEach(fetchTitle);
  home();
  return { destroy() { clearTimeout(sleepT); removeEventListener('message', onMsg); E.cleanup(); } };
}

/* ---------------------------------- Twitch ----------------------------------- */
