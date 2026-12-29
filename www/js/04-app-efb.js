/* ==========================================================================
   App EFB
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ================================= APP: EFB ============================== */
function buildEFB(root) {
  root.classList.add('efb');
  root.innerHTML = `
    <header class="efb-head"><div><h1 class="lt">EFB</h1><span class="sub">Electronic Flight Bag</span></div>
      <div class="seg" id="efbSeg"><button class="on" data-t="notes">Note di volo</button><button data-t="calc">Calcolatore</button></div></header>
    <div class="efb-body" id="efbBody"></div>`;
  const body = $('#efbBody', root);
  const fmtHM = h => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${pad2(m % 60)} min`; };
  const num = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const val = (id) => { const e = $(id, root); const r = e.value.trim().replace(',', '.'); if (!r) return NaN; return Number(r); };

  function notesView() {
    body.innerHTML = `<textarea class="efb-notes" id="efbText" placeholder="Annota ATIS, clearance, QNH, frequenze, piano di volo…" spellcheck="false"></textarea>
      <div class="efb-foot"><span id="efbCount" class="sub"></span><span id="efbStat" class="stat"></span><button class="btn ghost" id="efbClear">Pulisci</button><button class="btn" id="efbSave">Salva su file</button></div>`;
    const ta = $('#efbText', root); ta.value = LS.get('ipad.efb.notes', '');
    const upd = () => { $('#efbCount', root).textContent = ta.value.length + ' caratteri'; LS.set('ipad.efb.notes', ta.value); };
    ta.addEventListener('input', upd); upd();
    let armed = 0;
    $('#efbClear', root).addEventListener('click', e => {
      if (!ta.value) return;
      if (!armed) { e.target.textContent = 'Conferma?'; e.target.classList.add('danger'); armed = setTimeout(() => { armed = 0; e.target.textContent = 'Pulisci'; e.target.classList.remove('danger'); }, 3000); }
      else { clearTimeout(armed); armed = 0; ta.value = ''; upd(); e.target.textContent = 'Pulisci'; e.target.classList.remove('danger'); }
    });
    $('#efbSave', root).addEventListener('click', () => {
      const st = $('#efbStat', root);
      if (!ta.value.trim()) { st.textContent = 'Niente da salvare'; st.className = 'stat warn'; return; }
      const d = new Date(), name = `flight_notes_${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}.txt`;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ta.value], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      st.textContent = 'Salvato: ' + name; st.className = 'stat ok';
    });
  }

  function calcView() {
    body.innerHTML = `
      <div class="unitbar"><span class="sub">Unità carburante</span><div class="seg" id="uSeg"><button class="on">L</button><button>gal</button><button>kg</button><button>lb</button></div></div>
      <div class="cards2">
        <div class="card"><h3>Autonomia carburante</h3><p class="sub">Quanto puoi volare con il carburante a bordo.</p>
          <label>Carburante a bordo (<u class="u">L</u>)<input id="f1" inputmode="decimal" placeholder="es. 120"></label>
          <label>Consumo (<u class="u">L</u>/h)<input id="f2" inputmode="decimal" placeholder="es. 28"></label>
          <label>Velocità al suolo (kt)<input id="f3" inputmode="decimal" placeholder="es. 110"></label>
          <label>Riserva finale (minuti)<input id="f4" inputmode="decimal" value="45"></label>
          <button class="btn wide" id="c1">Calcola autonomia</button><div class="err" id="e1"></div>
          <div class="res"><div><span>Autonomia totale</span><b id="r1">—</b></div><div><span>Autonomia utilizzabile</span><b id="r2">—</b></div><div><span>Raggio utilizzabile</span><b id="r3">—</b></div><div><span>Max andata e ritorno</span><b id="r4">—</b></div></div>
        </div>
        <div class="card"><h3>Tempo e distanza</h3><p class="sub">ETE, ETA e carburante necessario con componente di vento.</p>
          <label>Distanza (NM)<input id="g1" inputmode="decimal" placeholder="es. 180"></label>
          <label>TAS · velocità vera (kt)<input id="g2" inputmode="decimal" placeholder="es. 115"></label>
          <label>Vento (kt) +coda / −prua<input id="g3" inputmode="decimal" value="0"></label>
          <label>Consumo (<u class="u">L</u>/h) · opzionale<input id="g4" inputmode="decimal" placeholder="opzionale"></label>
          <button class="btn wide" id="c2">Calcola tratta</button><div class="err" id="e2"></div>
          <div class="res"><div><span>Velocità al suolo</span><b id="s1">—</b></div><div><span>Tempo stimato (ETE)</span><b id="s2">—</b></div><div><span>ETA (UTC)</span><b id="s3">—</b></div><div><span>Carburante necessario</span><b id="s4">—</b></div></div>
        </div>
      </div>`;
    let unit = 'L';
    $$('#uSeg button', root).forEach(b => b.addEventListener('click', () => {
      $$('#uSeg button', root).forEach(x => x.classList.remove('on')); b.classList.add('on'); unit = b.textContent; $$('.u', root).forEach(u => u.textContent = unit);
    }));
    const err = (id, m) => { $(id, root).textContent = m || ''; };
    $('#c1', root).addEventListener('click', () => {
      err('#e1');
      const f = val('#f1'), c = val('#f2'), g = val('#f3'), r = val('#f4');
      const bad = [[f, 'Carburante'], [c, 'Consumo'], [g, 'Velocità al suolo']].find(([v]) => !(v > 0));
      if (bad) { err('#e1', `Controlla «${bad[1]}»: serve un numero maggiore di zero.`); ['r1', 'r2', 'r3', 'r4'].forEach(i => $('#' + i, root).textContent = '—'); return; }
      if (!(r >= 0)) { err('#e1', 'Controlla «Riserva»: serve un numero ≥ 0.'); return; }
      const end = f / c, use = Math.max(0, end - r / 60), rng = use * g;
      $('#r1', root).textContent = fmtHM(end); $('#r2', root).textContent = fmtHM(use);
      $('#r3', root).textContent = num(rng) + ' NM'; $('#r4', root).textContent = num(rng / 2) + ' NM';
      if (end * 60 < r) err('#e1', 'Attenzione: il carburante a bordo è inferiore alla riserva finale.');
    });
    $('#c2', root).addEventListener('click', () => {
      err('#e2');
      const d = val('#g1'), t = val('#g2'), w = val('#g3'), c = val('#g4');
      const bad = [[d, 'Distanza'], [t, 'TAS']].find(([v]) => !(v > 0));
      if (bad) { err('#e2', `Controlla «${bad[1]}»: serve un numero maggiore di zero.`); return; }
      if (Number.isNaN(w)) { err('#e2', 'Controlla «Vento»: valore non valido.'); return; }
      const gs = t + w;
      if (gs <= 0) { err('#e2', 'Il vento di prua supera la TAS: velocità al suolo nulla.'); return; }
      const ete = d / gs, eta = new Date(Date.now() + ete * 3600e3);
      $('#s1', root).textContent = Math.round(gs) + ' kt'; $('#s2', root).textContent = fmtHM(ete);
      $('#s3', root).textContent = `${pad2(eta.getUTCHours())}:${pad2(eta.getUTCMinutes())}Z` + (eta.getUTCDate() !== new Date().getUTCDate() ? ' (+1g)' : '');
      $('#s4', root).textContent = c > 0 ? num(ete * c) + ' ' + unit : '—';
    });
  }

  $$('#efbSeg button', root).forEach(b => b.addEventListener('click', () => {
    $$('#efbSeg button', root).forEach(x => x.classList.remove('on')); b.classList.add('on');
    b.dataset.t === 'notes' ? notesView() : calcView();
  }));
  notesView();
}
