/* ==========================================================================
   Twitch e TikTok
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

function buildTwitch(root) {
  const brand = `<div class="twlogo"><svg viewBox="0 0 24 24"><path d="M4 3h17v11l-5 5h-4l-3 3v-3H4z" fill="#a970ff"/><path d="M10 7.5v5M15 7.5v5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg><b>twitch</b></div>`;
  const E = embedShell(root, 'tw', brand, 'Canale, video o clip (nome o link)');
  let fav = LS.get('ipad.tw', []), pin = LS.get('ipad.twpin', []), vods = LS.get('ipad.twvod', []), multi = LS.get('ipad.twmulti', []), cur = '', chat = true, mm = false;
  const host = location.hostname, esc = vfEsc;
  const sav = () => { LS.set('ipad.tw', fav); LS.set('ipad.twpin', pin); LS.set('ipad.twvod', vods); LS.set('ipad.twmulti', multi); };
  const names = () => [...pin, ...fav.filter(c => !pin.includes(c)), ...TW_DEFAULT.filter(c => !pin.includes(c) && !fav.includes(c))];
  const bStar = el('button', 'etg', '☆ Preferito'), bMulti = el('button', 'etg', 'Multi'), bAdd = el('button', 'etg', '+ Multi'), bChat = el('button', 'etg on', 'Chat');
  const setMM = f => { mm = f; bMulti.classList.toggle('on', f); };
  const updStar = () => { const on = pin.includes(cur); bStar.textContent = (on ? '★' : '☆') + ' Preferito'; bStar.classList.toggle('on', on); };
  const side = () => {
    E.side.innerHTML = '<h3>Canali</h3>';
    names().slice(0, 12).forEach(c => {
      const b = el('button', 'eitem' + (c === cur ? ' on' : ''), `<i class="tav">${c[0].toUpperCase()}</i><span><b>${c}</b><em>${pin.includes(c) ? 'Preferito' : fav.includes(c) ? 'Guardato' : 'Consigliato'}</em></span><u></u>`);
      b.addEventListener('click', () => E.nav({ c }, show)); E.side.append(b);
    });
    if (vods.length) {
      E.side.insertAdjacentHTML('beforeend', '<h3>Video e clip</h3>');
      vods.forEach(x => { const b = el('button', 'eitem' + (x.k === cur ? ' on' : ''), `<i class="tav">${x.k[0] === 'v' ? 'V' : 'C'}</i><span><b>${esc(x.t)}</b><em>${x.k[0] === 'v' ? 'Video' : 'Clip'}</em></span>`); b.addEventListener('click', () => E.nav({ k: x.k }, show)); E.side.append(b); });
    }
  };
  const home = () => {
    cur = ''; setMM(false); updStar(); side();
    E.stage.innerHTML = '<h2 class="tw-h">Canali in evidenza</h2><div class="etiles"></div>';
    const g = $('.etiles', E.stage);
    names().forEach(c => {
      const t = el('button', 'etile', `<div class="tth"><img alt="" loading="lazy" src="https://static-cdn.jtvnw.net/previews-ttv/live_user_${c}-440x248.jpg" onerror="this.style.visibility='hidden'"><em class="live">LIVE</em></div>
        <div class="tmeta"><i class="tav">${c[0].toUpperCase()}</i><div><b>${c}</b><span>Apri la diretta</span></div></div>`);
      t.addEventListener('click', () => E.nav({ c }, show)); g.append(t);
    });
  };
  const noHost = () => { E.stage.innerHTML = '<div class="eempty">Twitch non funziona da file locale.<br>Avvia <b>python server.py</b> e apri <b>http://localhost:8000</b>.</div>'; };
  const multiView = () => {
    cur = ''; setMM(true); updStar(); side();
    E.stage.innerHTML = `<div class="tw-mbar"><b>Multi-view</b><span>Scrivi un canale e premi Cerca per aggiungerlo (max 4). Solo il primo ha l'audio.</span><button class="etg" id="mClr">Svuota</button></div><div class="tw-multi n${multi.length}"></div>`;
    const g = $('.tw-multi', E.stage);
    multi.forEach((c, i) => {
      const w = el('div', 'tw-cell'); w.append(embedFrame(`https://player.twitch.tv/?channel=${c}&parent=${host}&autoplay=true&muted=${i > 0}`));
      const x = el('button', 'tw-x', '✕'); x.title = 'Rimuovi ' + c; x.addEventListener('click', () => { multi = multi.filter(y => y !== c); sav(); multiView(); }); w.append(x); g.append(w);
    });
    $('#mClr', E.stage).onclick = () => { multi = []; sav(); multiView(); };
  };
  const addMulti = c => {
    if (!multi.includes(c)) { if (multi.length >= 4) { toast('Twitch', 'Massimo 4 canali in multi-view.', iconSVG('twitch')); return false; } multi.push(c); sav(); }
    return true;
  };
  const show = v => {
    E.input.value = ''; E.stage.innerHTML = '';
    if (!host) { noHost(); return; }
    if (v.multi) { multiView(); return; }
    setMM(false);
    if (v.k) {
      cur = v.k; const id = v.k.slice(2);
      E.stage.append(embedFrame(v.k[0] === 'v' ? `https://player.twitch.tv/?video=v${id}&parent=${host}&autoplay=true` : `https://clips.twitch.tv/embed?clip=${id}&parent=${host}&autoplay=true`, 'tw-player'));
      updStar(); side(); return;
    }
    const c = v.c; cur = c;
    E.stage.append(embedFrame(`https://player.twitch.tv/?channel=${c}&parent=${host}&autoplay=true`, 'tw-player'));
    if (chat) E.stage.append(embedFrame(`https://www.twitch.tv/embed/${c}/chat?parent=${host}${$('#screen').dataset.theme === 'light' ? '' : '&darkpopout'}`, 'tw-chat'));
    if (!fav.includes(c)) { fav = [c, ...fav].slice(0, 12); sav(); }
    updStar(); side();
  };
  E.onView = v => v.home ? home() : show(v);
  const parse = t => {
    t = t.trim(); let m;
    if ((m = t.match(/twitch\.tv\/videos\/(\d+)/i)) || (m = t.match(/^v(?:ideo)?[:\s]*(\d{6,})$/i))) return { k: 'v:' + m[1], t: 'Video ' + m[1] };
    if ((m = t.match(/clips\.twitch\.tv\/([\w-]+)/i)) || (m = t.match(/twitch\.tv\/\w+\/clip\/([\w-]+)/i))) return { k: 'c:' + m[1], t: 'Clip ' + m[1].slice(0, 22) };
    const c = t.replace(/^.*twitch\.tv\//i, '').replace(/[/?#].*$/, '').toLowerCase();
    return /^\w{3,25}$/.test(c) ? { c } : null;
  };
  const run = () => {
    const p = parse(E.input.value);
    if (!p) { toast('Twitch', 'Inserisci un nome canale o un link a video o clip.', iconSVG('twitch')); return; }
    if (mm) { if (!p.c) { toast('Twitch', 'In multi-view si aggiungono solo canali.', iconSVG('twitch')); return; } if (addMulti(p.c)) { E.input.value = ''; multiView(); } return; }
    if (p.k && !vods.some(x => x.k === p.k)) { vods = [{ k: p.k, t: p.t }, ...vods].slice(0, 10); sav(); }
    E.nav(p, show);
  };
  E.go.addEventListener('click', run);
  E.input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  bChat.addEventListener('click', () => { chat = !chat; bChat.classList.toggle('on', chat); if (cur && !cur.includes(':')) show({ c: cur }); });
  bStar.addEventListener('click', () => { if (!cur || cur.includes(':')) return; pin = pin.includes(cur) ? pin.filter(c => c !== cur) : [cur, ...pin].slice(0, 20); sav(); updStar(); side(); });
  bMulti.addEventListener('click', () => { if (mm) E.home(); else E.nav({ multi: 1 }, show); });
  bAdd.addEventListener('click', () => { if (cur && !cur.includes(':') && addMulti(cur)) toast('Twitch', `${cur} aggiunto alla multi-view (${multi.length}/4).`, iconSVG('twitch')); });
  E.extra.append(bStar, bAdd, bMulti, bChat);
  home();
  return { destroy: E.cleanup };
}

/* ---------------------------------- TikTok ----------------------------------- */
/* Incolla link di video TikTok: restano nella tua raccolta (database) e si guardano col player ufficiale incorporato.
   I link brevi (vm.tiktok.com, tiktok.com/t/…) richiedono python server.py. */
function buildTikTok(root) {
  const brand = `<div class="ttlogo"><svg viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" stroke="#25f4ee" transform="translate(-1 1)"/><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" stroke="#fe2c55" transform="translate(1 -1)"/><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.6" stroke="#fff"/></svg><b>TikTok</b></div>`;
  const E = embedShell(root, 'tt', brand, 'Incolla un link TikTok');
  let lib = LS.get('ipad.tt', []), flt = 'all', auto = true, loop = false, frame = null, curId = '';
  const sav = () => LS.set('ipad.tt', lib), srv = /^https?:/.test(location.protocol), esc = vfEsc;
  const idOf = t => (String(t).match(/\/(?:video|photo)\/(\d{8,})/) || String(t).match(/^(\d{15,})$/) || [])[1];
  const add = async t => {
    t = t.trim(); let id = idOf(t), info = { url: t };
    if (srv && /tiktok\.com/i.test(t)) { try { const r = await fetch('/api/tt?url=' + encodeURIComponent(t)); if (r.ok) { info = await r.json(); id = id || info.id; } } catch (e) { /* uso solo l'ID */ } }
    if (!id) return null;
    let it = lib.find(x => x.id === id);
    if (!it) { it = { id, url: info.url || t, title: info.title || 'Video TikTok', author: info.author || '', thumb: info.thumb || '', ts: Date.now() }; lib.unshift(it); sav(); }
    return it;
  };
  const shown = () => lib.filter(x => flt === 'all' || x.fav);
  const side = () => {
    E.side.innerHTML = '<h3>Raccolta</h3>';
    shown().slice(0, 40).forEach(x => {
      const b = el('button', 'eitem' + (x.id === curId ? ' on' : ''), `<i class="tav tt-av">${x.thumb ? `<img alt="" src="${esc(x.thumb)}">` : '♪'}</i><span><b>${esc(x.title)}</b><em>${esc(x.author || 'TikTok')}${x.fav ? ' · ♥' : ''}</em></span>`);
      b.addEventListener('click', () => E.nav({ id: x.id }, show)); E.side.append(b);
    });
  };
  const home = () => {
    curId = ''; side(); const L = shown();
    E.stage.innerHTML = `<div class="tt-filt"><button class="etg${flt === 'all' ? ' on' : ''}" data-f="all">Tutti (${lib.length})</button><button class="etg${flt === 'fav' ? ' on' : ''}" data-f="fav">Preferiti (${lib.filter(x => x.fav).length})</button></div>` +
      (L.length ? `<div class="tt-tiles">${L.map(x => `<button class="tt-tile" data-id="${x.id}">${x.thumb ? `<img alt="" loading="lazy" src="${esc(x.thumb)}">` : ''}<span class="tm"><b>${esc(x.title)}</b>${esc(x.author)}</span>${x.fav ? '<i class="tt-heart">♥</i>' : ''}</button>`).join('')}</div>`
        : '<div class="eempty">Incolla in alto il link di un video TikTok (anche dal pulsante «Condividi» → «Copia link»).<br>I link brevi richiedono <b>python server.py</b>.</div>');
    $$('[data-f]', E.stage).forEach(b => b.onclick = () => { flt = b.dataset.f; home(); });
    $$('.tt-tile', E.stage).forEach(b => b.onclick = () => E.nav({ id: b.dataset.id }, show));
  };
  const show = v => {
    if (v.home) { home(); return; }
    const x = lib.find(y => y.id === v.id); if (!x) { home(); return; }
    curId = x.id; side(); E.stage.innerHTML = '';
    frame = embedFrame(`https://www.tiktok.com/player/v1/${x.id}?autoplay=1&music_info=1&description=1&rel=0&loop=${loop ? 1 : 0}`, 'tt-player'); E.stage.append(frame);
    const i = shown().indexOf(x), c = el('div', 'tt-ctl', `<button data-a="prev" title="Precedente">↑</button><button data-a="fav" title="Preferito" class="${x.fav ? 'on' : ''}">♥</button><button data-a="next" title="Successivo">↓</button><button data-a="open" title="Apri su TikTok">↗</button><button data-a="del" title="Rimuovi dalla raccolta">✕</button>`);
    c.addEventListener('click', e => {
      const a = e.target.dataset.a, L = shown();
      if (a === 'prev' && i > 0) E.nav({ id: L[i - 1].id }, show);
      else if (a === 'next') { if (i < L.length - 1) E.nav({ id: L[i + 1].id }, show); else toast('TikTok', 'Hai finito la raccolta.', iconSVG('tiktok')); }
      else if (a === 'fav') { x.fav = !x.fav; sav(); e.target.classList.toggle('on', x.fav); side(); }
      else if (a === 'open') window.open(x.url, '_blank', 'noopener');
      else if (a === 'del') { lib = lib.filter(y => y !== x); sav(); E.home(); }
    });
    E.stage.append(c);
  };
  E.onView = show;
  const next = () => { const L = shown(), i = L.findIndex(y => y.id === curId); if (i >= 0 && i < L.length - 1) E.nav({ id: L[i + 1].id }, show); };
  const onMsg = e => { if (!frame || e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object' || !e.data['x-tiktok-player']) return; if (e.data.type === 'onStateChange' && e.data.value === 0 && auto && !loop) next(); };
  addEventListener('message', onMsg);
  const run = async () => {
    const t = E.input.value; if (!t.trim()) return;
    const it = await add(t);
    if (!it) { toast('TikTok', srv ? 'Link non valido o non raggiungibile.' : 'Per i link brevi avvia python server.py: qui servono link con /video/ID.', iconSVG('tiktok')); return; }
    E.input.value = ''; E.nav({ id: it.id }, show);
  };
  E.go.addEventListener('click', run);
  E.input.addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  const bAuto = el('button', 'etg on', 'Auto-avanti'), bLoop = el('button', 'etg', 'Ripeti');
  bAuto.addEventListener('click', () => { auto = !auto; bAuto.classList.toggle('on', auto); });
  bLoop.addEventListener('click', () => { loop = !loop; bLoop.classList.toggle('on', loop); if (curId) show({ id: curId }); });
  E.extra.append(bAuto, bLoop);
  home();
  return { destroy() { removeEventListener('message', onMsg); E.cleanup(); } };
}
