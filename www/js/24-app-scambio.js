/* ==========================================================================
   Scambio: trasferimento file PC (Windows) <-> iPad
   - i file stanno in data/files/scambio (server.py, store "scambio")
   - dal PC si usa la pagina scambio.html (trascina i file); qui si vedono, si aprono e si scaricano
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const XF = {
  url: id => '/api/files/scambio/' + encodeURIComponent(id),
  list: () => fetch('/api/files/scambio', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(L => L.sort((a, b) => (b.meta.ts || 0) - (a.meta.ts || 0))),
  put(file, from = 'iPad', onProgress) {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '-' + file.name.replace(/[^\w.\-]+/g, '_').slice(-48);
    const meta = { name: file.name, size: file.size, mime: file.type || 'application/octet-stream', ts: Date.now(), from };
    return new Promise((ok, no) => {
      const x = new XMLHttpRequest();
      x.open('PUT', XF.url(id)); x.setRequestHeader('X-Meta', encodeURIComponent(JSON.stringify(meta)));
      if (onProgress) x.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded / e.total);
      x.onload = () => x.status === 200 ? ok(id) : no(new Error(x.status === 413 ? 'file troppo grande (max 300 MB)' : 'errore ' + x.status));
      x.onerror = () => no(new Error('errore di rete'));
      x.send(file);
    });
  },
  del: id => fetch(XF.url(id), { method: 'DELETE' }),
  kind: (m, n) => /^image\//.test(m || '') ? 'img' : /pdf/.test(m || '') || /\.pdf$/i.test(n || '') ? 'pdf' : /^text\/|json|csv|markdown/.test(m || '') || /\.(txt|md|csv|json)$/i.test(n || '') ? 'txt' : 'file',
  size: n => n > 1048576 ? xnum(n / 1048576, 1) + ' MB' : xnum(Math.max(1, Math.round(n / 1024))) + ' KB',
  when: t => t ? new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
};

/* avviso quando dal PC arriva un file nuovo (controllo ogni 5 s, solo con server.py) */
function xferWatch() {
  if (!SRV) return;
  const seen = LS.get('ipad.xfer.seen', null);
  const known = new Set(seen || []);
  let first = seen === null;
  const poll = () => XF.list().then(L => {
    const fresh = L.filter(x => !known.has(x.id));
    fresh.forEach(x => known.add(x.id));
    if (fresh.length) LS.set('ipad.xfer.seen', [...known].slice(-300));
    else if (first) LS.set('ipad.xfer.seen', []);
    if (!first) fresh.filter(x => x.meta.from !== 'iPad').forEach(x => pushNotif('xfer', 'Nuovo file dal PC', vfEsc(x.meta.name || x.id)));
    first = false;
  }).catch(() => {});
  setTimeout(poll, 1500); setInterval(poll, 5000);
}

function buildXfer(root) {
  root.classList.add('efb', 'xa');
  root.innerHTML = `<header class="efb-head"><div><h1 class="lt">Scambio</h1><span class="sub" id="xfSub">File tra PC e iPad</span></div><div class="rctl"><button class="btn ghost" id="xfPc">Come funziona</button><button class="btn" id="xfUp">Invia file…</button><input type="file" id="xfF" multiple hidden></div></header>
    <div class="efb-body"><div class="xsplit"><div class="group" id="xfL" style="width:420px"></div><div class="card" id="xfV" style="flex:1;overflow:auto;display:flex;flex-direction:column"><p class="sub">Seleziona un file per vederne l'anteprima.</p></div></div></div>`;
  let L = [], sel = null, dead = false, sig = '';
  const V = $('#xfV', root);

  const help = () => {
    sel = null; draw();
    V.innerHTML = `<h3>Dal PC all'iPad</h3><ol class="ms-steps"><li>Sul PC Windows avvia <code>avvia-lan.bat</code> (oppure <code>python server.py --lan</code>).</li><li>Sul PC si apre la pagina <b>Scambio file</b>: trascina dentro i file.</li><li>Sull'iPad apri nel browser l'indirizzo che compare in quella pagina (es. <code>http://192.168.1.20:8000</code>) e tocca <b>Scambio</b>: i file sono già qui.</li></ol>
      <p class="sub">PC e iPad devono essere sulla stessa rete Wi-Fi. Per portare un file <b>dall'iPad al PC</b> tocca «Invia file…»: sul PC compare nella stessa pagina, con il tasto Scarica.</p>
      <div class="rctl" style="margin-top:12px"><span class="sub" id="xfIp">Cerco l'indirizzo del PC…</span></div>`;
    fetch('/api/lan').then(r => r.json()).then(j => { const e = $('#xfIp', root); if (e) e.innerHTML = j.lan && j.ips.length ? 'Indirizzo per l\'iPad: ' + j.ips.map(ip => `<code>http://${ip}:${j.port}</code>`).join(' ') : 'Server non in modalità rete: riavvialo con <code>--lan</code> per usarlo dall\'iPad.'; }).catch(() => {});
  };

  const draw = () => {
    $('#xfSub', root).textContent = L.length ? `${L.length} file · ${XF.size(L.reduce((s, x) => s + (x.meta.size || 0), 0))}` : 'File tra PC e iPad';
    $('#xfL', root).innerHTML = L.map(({ id, meta: m }) => {
      const k = XF.kind(m.mime, m.name);
      return `<div class="row tap${id === sel ? ' sel' : ''}" data-id="${vfEsc(id)}"><div class="xf-ico">${k === 'img' ? `<img loading="lazy" src="${XF.url(id)}" alt="">` : k === 'pdf' ? 'PDF' : vfEsc((m.name || '').split('.').pop().slice(0, 4).toUpperCase())}</div><div class="rt" style="flex:1;min-width:0"><b class="xf-nm">${vfEsc(m.name || id)}</b><span>${XF.size(m.size || 0)} · ${m.from ? 'da ' + vfEsc(m.from) + ' · ' : ''}${XF.when(m.ts)}</span></div></div>`;
    }).join('') || '<div class="nempty" style="padding:28px">Nessun file.<br>Trascinali sulla pagina Scambio del PC oppure tocca «Invia file…».</div>';
  };

  const preview = async id => {
    sel = id; draw();
    const it = L.find(x => x.id === id); if (!it) return;
    const m = it.meta, k = XF.kind(m.mime, m.name), u = XF.url(id);
    V.innerHTML = `<div class="rctl" style="margin-bottom:12px"><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${vfEsc(m.name)}</b>${k === 'pdf' || k === 'img' ? '<button class="btn ghost" id="xfNew" title="Apri in Moduli per compilarlo e firmarlo">Compila…</button>' : ''}<a class="btn" id="xfDl" href="${u}?dl=1" download="${vfEsc(m.name)}" style="text-decoration:none">Scarica</a><button class="btn danger" id="xfDel">Elimina</button></div><div class="xf-prev" id="xfP"></div>`;
    const P = $('#xfP', V);
    if (k === 'img') P.innerHTML = `<img src="${u}" alt="">`;
    else if (k === 'pdf') P.innerHTML = `<iframe src="${u}" title="Anteprima PDF"></iframe><p class="sub" style="margin-top:8px">Se l'anteprima non compare, tocca <a href="${u}" target="_blank" rel="noopener" style="color:#0a84ff">Apri in una nuova scheda</a>.</p>`;
    else if (k === 'txt') { try { const t = await (await fetch(u)).text(); P.innerHTML = `<pre class="xpre">${vfEsc(t.slice(0, 60000))}${t.length > 60000 ? '\n…' : ''}</pre>`; } catch (e) { P.textContent = 'Anteprima non disponibile.'; } }
    else P.innerHTML = `<p class="sub">Nessuna anteprima per questo tipo di file: usa «Scarica».<br>${vfEsc(m.mime || '')} · ${XF.size(m.size || 0)}</p>`;
    $('#xfDel', V).onclick = e => {
      if (!e.target.dataset.s) { e.target.dataset.s = 1; e.target.textContent = 'Conferma?'; setTimeout(() => { if (e.target.isConnected) { delete e.target.dataset.s; e.target.textContent = 'Elimina'; } }, 3000); return; }
      XF.del(id).then(() => { sel = null; V.innerHTML = '<p class="sub">File eliminato.</p>'; load(true); });
    };
    const nb = $('#xfNew', V); if (nb) nb.onclick = () => { LS.set('ipad.forms.import', { xfer: id }); toast('Moduli', 'Apri l\'app Moduli: il file è pronto da importare.', iconSVG('forms')); };
  };

  const load = force => XF.list().then(l => {
    if (dead) return;
    const s = JSON.stringify(l.map(x => x.id)); if (!force && s === sig) return;
    sig = s; L = l; draw();
  }).catch(() => { if (!dead) $('#xfL', root).innerHTML = '<div class="nempty" style="padding:28px">Questa app richiede <code>python server.py</code>.<br>Aprendo il simulatore dal server i file passano dal PC all\'iPad.</div>'; });

  $('#xfL', root).addEventListener('click', e => { const r = e.target.closest('[data-id]'); if (r) preview(r.dataset.id); });
  $('#xfPc', root).onclick = help;
  $('#xfUp', root).onclick = () => $('#xfF', root).click();
  $('#xfF', root).addEventListener('change', async e => {
    const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return;
    const st = $('#xfSub', root);
    for (const [i, f] of fs.entries()) { try { await XF.put(f, 'iPad', p => { st.textContent = `Invio ${i + 1}/${fs.length}: ${f.name} ${Math.round(p * 100)}%`; }); } catch (err) { toast('Scambio', vfEsc(f.name) + ': ' + err.message, iconSVG('xfer')); } }
    toast('Scambio', fs.length > 1 ? fs.length + ' file inviati.' : 'File inviato.', iconSVG('xfer')); load(true);
  });
  const iv = setInterval(() => load(false), 3000);
  load(true).then(() => { if (!L.length) help(); });
  return { destroy() { dead = true; clearInterval(iv); } };
}
