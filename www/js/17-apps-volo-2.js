/* ==========================================================================
   Meteo ATIS, Holding, Briefing, Carburante, Frequenze, Timer volo, Checklist
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* ============================ NUOVE APP v3 ================================ */
const rwyHdg = s => { const m = String(s).trim().toUpperCase().match(/^(\d{1,2})[LRC]?$/); return m ? (+m[1] % 36 || 36) * 10 : NaN; };
const xa = (n, d = 0) => Number.isFinite(n) ? n : d;

/* ------------------------- METEO DECODIFICATO (IT) ------------------------- */
const WX_RWY = {
  LIRN: '06 24', LIRF: '07 16L 16R 25 34L 34R', LIML: '18 36', LIMC: '17L 17R 35L 35R', LIPZ: '04L 04R 22L 22R', LIRA: '15 33', LIPE: '12 30',
  LICC: '08 26', LICJ: '07 25', LIBD: '08 26', LIRP: '04R 22L', LIEE: '14 32', LIME: '10 28', LIPX: '04 22', LIMF: '18L 18R 36L 36R', LICA: '10 28', LIEO: '05 23'
};
const WX_PH = { RA: 'pioggia', SN: 'neve', DZ: 'pioviggine', TS: 'temporale', FG: 'nebbia', BR: 'foschia', HZ: 'caligine', FU: 'fumo', GR: 'grandine', GS: 'granelli di grandine', SH: 'rovescio', FZ: 'congelante', MI: 'bassa', BC: 'a banchi', PR: 'parziale', DR: 'sollevata', BL: 'trasportata dal vento', SQ: 'groppo', FC: 'tromba d\'aria', DS: 'tempesta di polvere', SS: 'tempesta di sabbia', SG: 'cristalli di neve', IC: 'cristalli di ghiaccio', PL: 'ghiaccio granulare', UP: 'precipitazione non identificata', SA: 'sabbia', DU: 'polvere', VA: 'cenere vulcanica', PO: 'mulinelli di polvere' };
const WX_PH_RE = /^(?:[-+]|VC)?(?:(?:MI|BC|PR|DR|BL|SH|TS|FZ|DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PO|SQ|FC|SS|DS))+$/;
const wxPhen = t => {
  const m = t.match(/^([-+]|VC)?(.+)$/), pre = { '-': 'debole ', '+': 'forte ', VC: 'nelle vicinanze: ' }[m[1]] || '';
  return pre + m[2].match(/../g).map(c => WX_PH[c] || c).join(' ');
};
const wxDT = t => { const m = t.match(/^(\d{2})(\d{2})\/(\d{2})(\d{2})$/); return m ? `gg ${m[1]} ${m[2]}Z → gg ${m[3]} ${m[4]}Z` : t; };
function wxGroups(tk) {
  const out = []; let m;
  tk.forEach(t => {
    if ((m = t.match(/^(VRB|\d{3})(\d{2,3})(?:G(\d{2,3}))?KT$/))) out.push(['Vento', `${m[1] === 'VRB' ? 'direzione variabile' : 'da ' + m[1] + '°'}, ${+m[2]} kt${m[3] ? ', raffiche fino a ' + +m[3] + ' kt' : ''}${+m[2] === 0 && m[1] !== 'VRB' ? ' (calmo)' : ''}`]);
    else if ((m = t.match(/^(\d{3})V(\d{3})$/))) out.push(['Direzione variabile', `tra ${m[1]}° e ${m[2]}°`]);
    else if (t === 'CAVOK') out.push(['CAVOK', 'visibilità 10 km o più, nessuna nube significativa, nessun fenomeno']);
    else if (/^\d{4}$/.test(t)) out.push(['Visibilità', t === '9999' ? '10 km o più' : +t + ' m']);
    else if ((m = t.match(/^R(\d{2}[LRC]?)\/([PM]?)(\d{4})/))) out.push(['RVR pista ' + m[1], (m[2] === 'P' ? 'oltre ' : m[2] === 'M' ? 'meno di ' : '') + +m[3] + ' m']);
    else if ((m = t.match(/^(FEW|SCT|BKN|OVC)(\d{3})(CB|TCU)?$/))) out.push(['Nubi', `${{ FEW: 'poche (1-2/8)', SCT: 'sparse (3-4/8)', BKN: 'frammentate (5-7/8)', OVC: 'coperto (8/8)' }[m[1]]} a ${+m[2] * 100} ft${m[3] ? ' · ' + (m[3] === 'CB' ? 'cumulonembi' : 'cumuli torreggianti') : ''}`]);
    else if ((m = t.match(/^VV(\d{3})$/))) out.push(['Cielo invisibile', `visibilità verticale ${+m[1] * 100} ft`]);
    else if (['NSC', 'NCD', 'SKC', 'CLR'].includes(t)) out.push(['Nubi', 'nessuna nube significativa']);
    else if (t === 'NSW') out.push(['Fenomeni', 'fine dei fenomeni significativi']);
    else if (WX_PH_RE.test(t)) out.push(['Fenomeni', wxPhen(t)]);
    else if ((m = t.match(/^(M?\d{2})\/(M?\d{2})$/))) out.push(['Temperatura / rugiada', `${m[1].replace('M', '-')}° / ${m[2].replace('M', '-')}°`]);
    else if ((m = t.match(/^Q(\d{4})$/))) out.push(['QNH', m[1] + ' hPa']);
    else if ((m = t.match(/^A(\d{4})$/))) out.push(['Altimetro', (+m[1] / 100).toFixed(2) + ' inHg (≈ ' + Math.round(+m[1] / 100 * 33.8639) + ' hPa)']);
  });
  return out;
}
function wxDecMetar(txt) {
  const tk = String(txt).replace(/^(METAR|SPECI)\s+/, '').trim().split(/\s+/).filter(Boolean), rows = [];
  if (!tk.length) return rows;
  let i = tk.findIndex(t => /^RMK$/.test(t)); if (i < 0) i = tk.length;
  let core = tk.slice(0, i), trend = [], k = core.findIndex(t => /^(NOSIG|BECMG|TEMPO)$/.test(t));
  if (k >= 0) { trend = core.slice(k); core = core.slice(0, k); }
  core.forEach(t => {
    let m;
    if (/^[A-Z]{4}$/.test(t) && !rows.length) rows.push(['Stazione', t]);
    else if ((m = t.match(/^(\d{2})(\d{2})(\d{2})Z$/))) rows.push(['Osservazione', `giorno ${m[1]} alle ${m[2]}:${m[3]} UTC`]);
    else if (t === 'AUTO') rows.push(['Tipo', 'automatico']);
    else if (t === 'COR') rows.push(['Tipo', 'corretto']);
  });
  rows.push(...wxGroups(core));
  if (trend.length) rows.push(['Tendenza', trend[0] === 'NOSIG' ? 'nessun cambiamento significativo nelle prossime 2 ore' : (trend[0] === 'BECMG' ? 'in evoluzione: ' : 'temporaneamente: ') + wxGroups(trend.slice(1)).map(r => r[1]).join('; ')]);
  const m = vfMetar(txt); if (m.cat) rows.unshift(['Categoria di volo', m.cat]);
  return rows;
}
function wxDecTaf(txt) {
  const tk = String(txt).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); if (!tk.length) return [];
  const P = []; let cur = { t: 'Previsione base', tok: [] };
  tk.forEach(t => {
    let m;
    if (t === 'TAF' || t === 'AMD' || t === 'COR') return;
    if (/^[A-Z]{4}$/.test(t) && !P.length && !cur.tok.length && !cur.icao) { cur.icao = t; return; }
    if (/^\d{6}Z$/.test(t) && !cur.tok.length) { cur.issue = t; return; }
    if (/^\d{4}\/\d{4}$/.test(t) && !cur.rng) { cur.rng = t; return; }
    if (t === 'BECMG' || t === 'TEMPO' || /^PROB\d{2}$/.test(t) || (m = t.match(/^FM(\d{2})(\d{2})(\d{2})$/))) {
      if (/^PROB\d{2}$/.test(t) && cur.prob === undefined && !cur.tok.length && cur.fresh) { cur.prob = t; return; }
      P.push(cur);
      cur = { fresh: 1, tok: [], t: m ? `Da giorno ${m[1]} ore ${m[2]}:${m[3]}Z` : t === 'BECMG' ? 'Evoluzione (BECMG)' : t === 'TEMPO' ? 'Temporaneo (TEMPO)' : `Probabilità ${t.slice(4)} %` };
      return;
    }
    if (/^\d{4}\/\d{4}$/.test(t)) { cur.rng = t; return; }
    cur.tok.push(t);
  });
  P.push(cur);
  return P.map(p => ({ title: p.t + (p.rng ? ' · ' + wxDT(p.rng) : ''), rows: wxGroups(p.tok) })).filter(p => p.rows.length || p.title !== 'Previsione base');
}
function buildWxDec(root) {
  const S = Object.assign({ ic: 'LICC', metar: '', taf: '', rw: '', hw: '' }, LS.get('ipad.wxdec', {}));
  const key = 'ipad.wxdec';
  return xShell(root, 'Meteo ATIS', 'METAR e TAF in italiano · componenti del vento per pista', [['m', 'Meteo']], {
    m: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Sorgente</h3><div class="vf-row"><input data-k="ic" value="${vfEsc(S.ic)}" class="up" maxlength="4" placeholder="ICAO" autocomplete="off"><button class="btn" id="wdGo">Scarica</button></div><div class="stat" id="wdSt"></div>
        <label>METAR<textarea data-k="metar" rows="3" spellcheck="false">${vfEsc(S.metar)}</textarea></label><label>TAF<textarea data-k="taf" rows="6" spellcheck="false">${vfEsc(S.taf)}</textarea></label>
        <label>Piste (se l'aeroporto non è nel database, es. 08 26)<input data-k="rw" value="${vfEsc(S.rw)}" autocomplete="off"></label>
        <p class="sub">Fonti: aviationweather.gov, poi metar-taf.com se la prima è bloccata dal browser. Il vento dei METAR è riferito al nord vero: per le piste magnetiche l'errore è di pochi gradi.</p></div>
        <div style="display:flex;flex-direction:column;gap:20px"><div class="card"><h3>METAR decodificato</h3><div class="res" id="wdM"></div></div><div class="card"><h3>Componenti del vento</h3><div id="wdR"></div></div></div></div>
        <div class="card" style="margin-top:20px"><h3>TAF decodificato</h3><div id="wdT"></div></div>`;
      const dec = () => {
        $('#wdM', body).innerHTML = S.metar.trim() ? wxDecMetar(S.metar).map(([a, b]) => xr(a, vfEsc(b))).join('') || xr('Nessun dato', '—') : '<div><span>Incolla o scarica un METAR.</span></div>';
        const tf = wxDecTaf(S.taf);
        $('#wdT', body).innerHTML = tf.length ? tf.map(p => `<h4 class="vf-h">${vfEsc(p.title)}</h4><div class="res">${p.rows.map(([a, b]) => xr(a, vfEsc(b))).join('') || xr('—', '—')}</div>`).join('') : '<p class="sub">Nessun TAF.</p>';
        const w = vfMetar(S.metar).wind, list = (S.rw.trim() || WX_RWY[S.ic] || '').split(/[\s,;]+/).filter(Boolean);
        if (!w || w.dir === null || !list.length) { $('#wdR', body).innerHTML = `<p class="sub">${!list.length ? 'Piste sconosciute: inseriscile a sinistra.' : 'Serve un vento con direzione definita.'}</p>`; return; }
        const rows = list.map(r => { const h = rwyHdg(r); if (!Number.isFinite(h)) return null; const a = vfRad(w.dir - h), g = Math.max(w.spd, w.gust || 0); return { r, hw: w.spd * Math.cos(a), xw: w.spd * Math.sin(a), gx: g * Math.sin(a), gh: g * Math.cos(a) }; }).filter(Boolean);
        const best = rows.reduce((b, x) => (!b || x.hw > b.hw ? x : b), null);
        $('#wdR', body).innerHTML = `<table class="vt"><thead><tr><th>Pista</th><th>Prua/coda</th><th>Traverso</th><th>Raffica tr.</th></tr></thead><tbody>${rows.map(x => `<tr${x === best ? ' style="font-weight:700"' : ''}><td>${vfEsc(x.r)}${x === best ? ' ★' : ''}</td><td style="color:${x.hw < -5 ? '#ff9f0a' : 'inherit'}">${x.hw >= 0 ? 'prua' : 'coda'} ${Math.abs(Math.round(x.hw))} kt</td><td style="color:${Math.abs(x.xw) > 20 ? '#ff9f0a' : 'inherit'}">${Math.abs(Math.round(x.xw))} kt ${x.xw >= 0 ? 'dx' : 'sx'}</td><td>${Math.abs(Math.round(x.gx))} kt</td></tr>`).join('')}</tbody></table><p class="sub">★ = maggior vento in prua. Arancione: coda &gt; 5 kt o traverso &gt; 20 kt.</p>`;
      };
      xBind(body, S, k => { if (k === 'ic') S.ic = S.ic.toUpperCase(); LS.set(key, S); dec(); }, key); dec();
      $('#wdGo', body).onclick = async () => {
        const st = $('#wdSt', body), ic = S.ic.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(ic)) { st.textContent = 'ICAO di 4 lettere.'; st.className = 'stat warn'; return; }
        st.textContent = 'Download in corso…'; st.className = 'stat';
        try { const r = await wxFetchAll(ic); if (!body.isConnected) return; S.metar = r.metar; S.taf = r.taf; LS.set(key, S); $$('textarea[data-k]', body).forEach(t => { t.value = S[t.dataset.k]; }); dec(); st.textContent = `Aggiornato ${vfZ(Date.now())} · fonte: ${r.src}`; st.className = 'stat ok'; }
        catch (e) { if (body.isConnected) { st.textContent = 'Download bloccato dal browser. Avvia server.py e apri http://localhost:8000 (oppure incolla il testo a mano).'; st.className = 'stat warn'; } }
      };
    }
  });
}

/* ---------------------------------- HOLDING --------------------------------- */
function buildHold(root) {
  const key = 'ipad.hold', S = Object.assign({ ic: '090', dir: 'R', hdg: '250', tas: '220', alt: '8000', fix: 'FIX' }, LS.get(key, {}));
  return xShell(root, 'Holding', 'Ingresso: diretto, parallelo o deviato · disegno', [['h', 'Holding']], {
    h: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Dati</h3><div class="fg">${xf(S, 'Nome fix', 'fix', 'class="up"')}${xs(S, 'Virate', 'dir', [['R', 'A destra (standard)'], ['L', 'A sinistra']])}${xf(S, 'Rotta in avvicinamento al fix (inbound, °)', 'ic')}${xf(S, 'Prua di arrivo al fix (°)', 'hdg')}${xf(S, 'TAS (kt)', 'tas')}${xf(S, 'Quota (ft)', 'alt')}</div>
        <p class="sub">Settori ICAO: parallelo 110°, deviato 70°, diretto 180°. Tempo del tratto: 1 min fino a 14.000 ft, 1,5 min sopra.</p><div class="res" id="hR"></div></div>
        <div class="card"><h3>Disegno</h3><div id="hS"></div></div></div>`;
      const draw = () => {
        const ic = xn(S, 'ic'), hd = xn(S, 'hdg'), tas = xn(S, 'tas'), alt = xn(S, 'alt'), s = S.dir === 'L' ? -1 : 1;
        if (![ic, hd].every(Number.isFinite)) { $('#hR', body).innerHTML = xr('Dati', 'non validi'); $('#hS', body).innerHTML = ''; return; }
        let r = (((hd - ic) % 360) + 360) % 360; const rr = s === 1 ? r : (360 - r) % 360;
        const kind = rr > 110 && rr <= 180 ? 'deviato' : rr > 180 && rr < 290 ? 'parallelo' : 'diretto';
        const oc = (ic + 180) % 360, pad3 = v => String(Math.round(((v % 360) + 360) % 360) || 360).padStart(3, '0');
        const tdh = (oc - 30 * s + 360) % 360, mins = alt > 14000 ? 1.5 : 1, leg = xa(tas) / 60 * mins;
        const how = { diretto: `Sul fix vira ${s === 1 ? 'a destra' : 'a sinistra'} sulla prua di allontanamento ${pad3(oc)}° e prosegui il circuito.`, parallelo: `Sul fix vira sulla prua di allontanamento ${pad3(oc)}° e vola ${mins} min sul lato opposto al circuito; poi vira ${s === 1 ? 'a sinistra' : 'a destra'} (oltre 180°) per reintercettare l'inbound ${pad3(ic)}° e rientra al fix.`, deviato: `Sul fix vira sulla prua ${pad3(tdh)}° (30° verso il lato del circuito) e vola ${mins} min; poi vira ${s === 1 ? 'a destra' : 'a sinistra'} per intercettare l'inbound ${pad3(ic)}°.` }[kind];
        $('#hR', body).innerHTML = xr('Ingresso', `<span style="color:#0a84ff">${kind.toUpperCase()}</span>`) + xr('Angolo di arrivo (relativo)', Math.round(rr) + '°') + xr('Inbound', pad3(ic) + '°') + xr('Outbound', pad3(oc) + '°') + xr('Tratto di allontanamento', `${mins} min${Number.isFinite(leg) ? ' ≈ ' + xnum(leg, 1) + ' NM' : ''}`) + `<div style="display:block;padding:10px 0"><span>${vfEsc(how)}</span></div>`;
        const F = [260, 130], X = a => 260 + s * a, hr = vfRad(hd - ic), st = [F[0] - Math.sin(hr) * 200, F[1] + Math.cos(hr) * 200];
        const race = `M260,${F[1]} C260,${F[1] - 45} ${X(100)},${F[1] - 45} ${X(100)},${F[1]} L${X(100)},300 C${X(100)},345 260,345 260,300 Z`;
        const pth = { diretto: '', parallelo: `M${F[0]},${F[1]} L${X(-70)},${F[1] + 30} L${X(-70)},290 Q${X(-70)},335 260,310 L260,${F[1]}`, deviato: `M${F[0]},${F[1]} L${X(95)},300 Q${X(95)},350 260,330 L260,${F[1]}` }[kind];
        $('#hS', body).innerHTML = `<svg viewBox="0 0 520 400" width="100%" style="max-width:520px;display:block;margin:0 auto"><defs><marker id="ha" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#ffd60a"/></marker></defs>
          <path d="${race}" fill="rgba(10,132,255,.1)" stroke="#0a84ff" stroke-width="3"/>${pth ? `<path d="${pth}" fill="none" stroke="#30d158" stroke-width="3" stroke-dasharray="7 6"/>` : ''}
          <line x1="${st[0]}" y1="${st[1]}" x2="${F[0]}" y2="${F[1]}" stroke="#ffd60a" stroke-width="3" marker-end="url(#ha)"/>
          <circle cx="${F[0]}" cy="${F[1]}" r="8" fill="#ff453a"/><g font-size="14" fill="currentColor" font-weight="600"><text x="${F[0] + 12}" y="${F[1] - 12}">${vfEsc(S.fix || 'FIX')}</text><text x="${X(-6) - (s === 1 ? 62 : -8)}" y="230">IN ${pad3(ic)}°</text><text x="${X(106)}" y="230">OUT ${pad3(oc)}°</text></g></svg><p class="sub" style="text-align:center">Giallo: tua rotta di arrivo · verde: procedura d'ingresso · blu: circuito</p>`;
      };
      xBind(body, S, () => { LS.set(key, S); draw(); }, key); draw();
    }
  });
}

/* ------------------------- BRIEFING DI AVVICINAMENTO ------------------------ */
function buildBrief(root) {
  const key = 'ipad.brief', S = Object.assign({ apt: '', rwy: '', type: 'ILS', ident: '', crs: '', freq: '', dh: '200', vis: '550', elev: '', faf: '', qnh: '1013', atis: '', vref: '', flap: '', ab: '', mapAlt: '', mapTxt: 'Climb straight ahead to ... then turn ... direct ...', fuel: '', divert: '', threats: '', ck: {} }, LS.get(key, {}));
  if (!S.ck || typeof S.ck !== 'object') S.ck = {};
  return xShell(root, 'Briefing', 'Briefing di avvicinamento guidato', [['b', 'Briefing']], {
    b: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Dati</h3><div class="fg">${xf(S, 'Aeroporto (ICAO)', 'apt', 'class="up"')}${xf(S, 'Pista', 'rwy')}${xs(S, 'Procedura', 'type', ['ILS', 'LOC', 'RNAV (GNSS)', 'VOR', 'NDB', 'Visuale'].map(v => [v, v]))}${xf(S, 'Identificativo', 'ident')}${xf(S, 'Rotta finale (°)', 'crs')}${xf(S, 'Frequenza', 'freq')}${xf(S, 'DA/DH o MDA (ft)', 'dh')}${xf(S, 'Visibilità / RVR (m)', 'vis')}${xf(S, 'Elevazione (ft)', 'elev')}${xf(S, 'Quota FAF (ft)', 'faf')}${xf(S, 'QNH', 'qnh')}${xf(S, 'ATIS (info)', 'atis')}${xf(S, 'VREF (kt)', 'vref')}${xf(S, 'Flap', 'flap')}${xf(S, 'Autobrake / frenata', 'ab')}${xf(S, 'Quota riattaccata (ft)', 'mapAlt')}${xf(S, 'Carburante all\'atterraggio', 'fuel')}${xf(S, 'Alternato (ICAO)', 'divert')}</div>
        <label>Riattaccata (testo della carta)<textarea data-k="mapTxt" rows="3">${vfEsc(S.mapTxt)}</textarea></label><label>Minacce / note (meteo, NOTAM, terreno, traffico)<textarea data-k="threats" rows="3">${vfEsc(S.threats)}</textarea></label></div>
        <div class="card"><h3>Da leggere ad alta voce</h3><div id="bTxt"></div><div class="vf-actions"><button class="btn" id="bCp">Copia</button><button class="btn ghost" id="bRs">Azzera spunte</button><span class="stat" id="bSt"></span></div></div></div>`;
      const steps = () => {
        const v = k => (S[k] || '').toString().trim() || '___', min = S.type === 'ILS' ? 'DH' : S.type === 'Visuale' ? '—' : 'MDA';
        return [
          ['Meteo', `ATIS information ${v('atis')}, QNH ${v('qnh')}. Visibilità/RVR ${v('vis')} m.`],
          ['Pista e procedura', `Approach ${S.type} runway ${v('rwy')}, ${v('ident')}, frequenza ${v('freq')}, rotta finale ${v('crs')}°. Elevazione ${v('elev')} ft.`],
          ['Profilo', `FAF ${v('faf')} ft. Minimi: ${min} ${v('dh')} ft.`],
          ['Configurazione', `VREF ${v('vref')} kt, flap ${v('flap')}, autobrake/frenata ${v('ab')}.`],
          ['Riattaccata', `Missed approach: ${v('mapTxt')} Quota ${v('mapAlt')} ft.`],
          ['Carburante e alternato', `Carburante previsto all'atterraggio ${v('fuel')}, alternato ${v('divert')}.`],
          ['Minacce', S.threats.trim() || 'Nessuna minaccia particolare.'],
          ['Rullaggio dopo l\'atterraggio', `Libera la pista come da istruzioni, contatta Ground, parcheggio assegnato.`]
        ];
      };
      const draw = () => { $('#bTxt', body).innerHTML = steps().map(([t, s], i) => `<label class="chk"><input type="checkbox" data-bi="${i}"${S.ck[i] ? ' checked' : ''}><span><b>${vfEsc(t)}</b><br>${vfEsc(s)}</span></label>`).join(''); };
      xBind(body, S, () => { LS.set(key, S); draw(); }, key); draw();
      body.addEventListener('change', e => { const i = e.target.dataset && e.target.dataset.bi; if (i === undefined) return; if (e.target.checked) S.ck[i] = 1; else delete S.ck[i]; LS.set(key, S); });
      $('#bRs', body).onclick = () => { S.ck = {}; LS.set(key, S); draw(); };
      $('#bCp', body).onclick = async () => { const st = $('#bSt', body), t = 'APPROACH BRIEFING\n' + steps().map(([a, b]) => `${a.toUpperCase()}: ${b}`).join('\n'); try { await navigator.clipboard.writeText(t); st.textContent = 'Copiato'; st.className = 'stat ok'; } catch (e) { st.textContent = 'Copia non riuscita'; st.className = 'stat warn'; } };
    }
  });
}

/* ---------------------------- PIANIFICATORE CARBURANTE ---------------------- */
function buildFuelPlan(root) {
  const key = 'ipad.fuelplan', S = Object.assign({ unit: 'kg', dist: '300', tas: '440', wind: '0', burn: '2400', taxi: '200', cont: '5', altDist: '100', altBurn: '', res: '30', extra: '0', cap: '' }, LS.get(key, {}));
  const RES = [['30', 'Turbina/jet · 30 min a 1500 ft'], ['45', 'Pistone IFR · 45 min'], ['30v', 'VFR giorno · 30 min'], ['45v', 'VFR notte · 45 min'], ['60', 'Personalizzata 60 min']];
  return xShell(root, 'Carburante', 'Trip · contingency · alternato · riserva finale', [['f', 'Pianificatore']], {
    f: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Dati</h3><div class="fg">${xs(S, 'Unità', 'unit', [['kg', 'kg'], ['lb', 'lb'], ['L', 'litri'], ['gal', 'galloni']])}${xs(S, 'Riserva finale', 'res', RES)}${xf(S, 'Distanza trip (NM)', 'dist')}${xf(S, 'TAS (kt)', 'tas')}${xf(S, 'Vento (kt, + coda / − prua)', 'wind')}${xf(S, 'Consumo (unità/h)', 'burn')}${xf(S, 'Consumo alternato (vuoto = uguale)', 'altBurn')}${xf(S, 'Distanza alternato (NM)', 'altDist')}${xf(S, 'Taxi', 'taxi')}${xf(S, 'Contingency (%)', 'cont')}${xf(S, 'Extra / discrezionale', 'extra')}${xf(S, 'Capacità serbatoi (opz.)', 'cap')}</div><div class="err" id="fpE"></div></div>
        <div class="card"><h3>Risultato</h3><div class="res" id="fpR"></div><p class="sub">Indicativo. La riserva legale dipende da normativa e operatore: verifica sempre AIP, regolamento e manuale.</p></div></div>`;
      const calc = () => {
        const u = S.unit, tas = xn(S, 'tas'), w = xn(S, 'wind') || 0, gs = tas + w, d = xn(S, 'dist'), b = xn(S, 'burn'), ab = Number.isFinite(xn(S, 'altBurn')) ? xn(S, 'altBurn') : b;
        if (!(gs > 0 && d >= 0 && b > 0)) { $('#fpE', body).textContent = 'Controlla distanza, TAS, vento e consumo.'; $('#fpR', body).innerHTML = ''; return; }
        $('#fpE', body).textContent = '';
        const trip = d / gs * b, tt = d / gs, cont = Math.max(trip * (xn(S, 'cont') || 0) / 100, b * 5 / 60), ad = xn(S, 'altDist') || 0, altF = ad > 0 ? (ad / Math.max(tas, 1) + 5 / 60) * ab : 0, rm = parseInt(S.res), resF = rm / 60 * b, taxi = xn(S, 'taxi') || 0, ex = xn(S, 'extra') || 0;
        const block = taxi + trip + cont + altF + resF + ex, minF = altF + resF, f = n => xnum(n) + ' ' + u, cap = xn(S, 'cap');
        $('#fpR', body).innerHTML = xr('Trip', `${f(trip)} · ${vfHM(tt)} h`) + xr('Contingency', f(cont)) + xr('Alternato', f(altF)) + xr('Riserva finale', f(resF)) + xr('Taxi', f(taxi)) + xr('Extra', f(ex)) +
          xr('<b>Blocco (ramp)</b>', `<span style="color:#0a84ff">${f(block)}</span>`) + xr('Autonomia al blocco', vfHM((block - taxi) / b) + ' h') + xr('MIN FUEL (alternato + riserva)', f(minF)) + xr('MAYDAY FUEL (solo riserva)', f(resF)) +
          (Number.isFinite(cap) ? xr('Serbatoi', block > cap ? `<span style="color:#ff453a">insufficienti (−${f(block - cap)})</span>` : `<span style="color:#30d158">ok, margine ${f(cap - block)}</span>`) : '');
      };
      xBind(body, S, () => { LS.set(key, S); calc(); }, key); calc();
    }
  });
}

/* ---------------------------- RUBRICA FREQUENZE ----------------------------- */
const FQ_DEF = [['—', 'EMERG', '121.500', 'Emergenza internazionale (guard)'], ['—', 'UNICOM', '122.800', 'Traffico senza ATC (VATSIM e uso comune)'], ['—', 'ARIA-ARIA', '123.450', 'Comunicazioni aria-aria (non ufficiale)']];
function buildFreq(root) {
  const key = 'ipad.freq'; let L = LS.get(key, null) || FQ_DEF.map(x => x.slice()); const save = () => LS.set(key, L); let q = '';
  return xShell(root, 'Frequenze', 'Rubrica personale · ATC online da VATSIM', [['r', 'Rubrica'], ['v', 'VATSIM online']], {
    r: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Aggiungi</h3><div class="fg"><label>ICAO<input id="fqI" class="up" maxlength="4"></label><label>Tipo<select id="fqT">${['TWR', 'GND', 'DEL', 'ATIS', 'APP', 'DEP', 'CTR', 'UNICOM', 'ALTRO'].map(t => `<option>${t}</option>`).join('')}</select></label><label>MHz<input id="fqF" inputmode="decimal" placeholder="118.700"></label><label>Note<input id="fqN"></label></div><button class="btn wide" id="fqA">Salva</button><div class="err" id="fqE"></div><p class="sub">Le frequenze reali vanno prese da AIP/carte aggiornate: qui le inserisci tu, così restano corrette per la tua rete e il tuo scenario.</p></div>
        <div class="card"><input class="search" id="fqQ" placeholder="Cerca ICAO, tipo o nota" autocomplete="off"><div id="fqL"></div></div></div>`;
      const draw = () => { const f = L.map((x, i) => [x, i]).filter(([x]) => x.join(' ').toLowerCase().includes(q)); $('#fqL', body).innerHTML = f.length ? `<div class="group">${f.map(([x, i]) => `<div class="row"><div class="rt"><b>${vfEsc(x[0])} · ${vfEsc(x[1])}</b><span>${vfEsc(x[3] || '')}</span></div><div class="rr"><span class="wtime sm">${vfEsc(x[2])}</span><button class="icbtn" data-d="${i}" style="position:static;color:#ff453a">✕</button></div></div>`).join('')}</div>` : '<div class="nempty">Nessuna frequenza</div>'; };
      $('#fqQ', body).oninput = e => { q = e.target.value.toLowerCase(); draw(); };
      $('#fqL', body).addEventListener('click', e => { const d = e.target.closest('[data-d]'); if (d) { L.splice(+d.dataset.d, 1); save(); draw(); } });
      $('#fqA', body).onclick = () => { const ic = $('#fqI', body).value.trim().toUpperCase(), f = $('#fqF', body).value.trim().replace(',', '.'), e = $('#fqE', body); if (!/^[A-Z]{4}$/.test(ic)) { e.textContent = 'ICAO di 4 lettere.'; return; } if (!/^1[1-3]\d\.\d{1,3}$/.test(f)) { e.textContent = 'Frequenza VHF aeronautica non valida (118.000–137.000).'; return; } e.textContent = ''; L.push([ic, $('#fqT', body).value, f, $('#fqN', body).value]); save(); ['#fqI', '#fqF', '#fqN'].forEach(s => { $(s, body).value = ''; }); draw(); };
      draw();
    },
    v: body => {
      body.innerHTML = `<div class="card" style="max-width:820px"><h3>Controllori e ATIS online</h3><div class="vf-row"><input id="vqI" class="up" placeholder="ICAO o prefisso (es. LICC, LIRR)" autocomplete="off"><button class="btn" id="vqG">Cerca</button></div><div class="stat" id="vqS"></div><div id="vqL"></div></div>`;
      let alive = true;
      $('#vqG', body).onclick = async () => {
        const st = $('#vqS', body), p = $('#vqI', body).value.trim().toUpperCase(); if (p.length < 2) { st.textContent = 'Inserisci almeno 2 lettere.'; st.className = 'stat warn'; return; }
        st.textContent = 'Download…'; st.className = 'stat';
        try {
          const u = 'https://data.vatsim.net/v3/vatsim-data.json'; let t; try { t = await wxGet(u, 12000); } catch (e) { t = await wxFirst(WX_PROXIES.map(f => f(u))); }
          const j = JSON.parse(t); vfFeed = j; vfFeedAt = Date.now(); if (!alive) return;
          const c = [...(j.controllers || []), ...(j.atis || [])].filter(x => x.callsign.startsWith(p) && x.facility !== 0 || (x.callsign.startsWith(p) && x.text_atis));
          st.textContent = `${c.length} risultati · dati delle ${vfZ(vfFeedAt)}`; st.className = 'stat ok';
          $('#vqL', body).innerHTML = c.length ? `<div class="group">${c.map(x => `<div class="row"><div class="rt"><b>${vfEsc(x.callsign)}</b><span>${vfEsc(x.name || (x.text_atis ? 'ATIS' : ''))}${x.atis_code ? ' · info ' + vfEsc(x.atis_code) : ''}</span></div><div class="rr"><span class="wtime sm">${vfEsc(x.frequency)}</span></div></div>`).join('')}</div>` : '<div class="nempty">Nessun ATC online per questa ricerca</div>';
        } catch (e) { if (alive) { st.textContent = 'Feed VATSIM non raggiungibile.'; st.className = 'stat warn'; } }
      };
      return () => { alive = false; };
    }
  });
}

/* ------------------------------- TIMER DI VOLO ------------------------------- */
function buildFTimer(root) {
  const key = 'ipad.ftimer', S = Object.assign({ dist: '250', gs: '440', crz: '36000', tgt: '3000', t0: 0, d0: 0, g0: 0 }, LS.get(key, {}));
  return xShell(root, 'Timer di volo', 'ETA · ora di arrivo · conto alla rovescia al TOD', [['t', 'Timer']], {
    t: body => {
      body.innerHTML = `<div class="xg2"><div class="card"><h3>Dati al momento dell'avvio</h3><div class="fg">${xf(S, 'Distanza residua (NM)', 'dist')}${xf(S, 'Velocità al suolo (kt)', 'gs')}${xf(S, 'Quota attuale (ft)', 'crz')}${xf(S, 'Quota target discesa (ft)', 'tgt')}</div>
        <div class="vf-actions"><button class="btn" id="tmGo">Avvia / ricalcola</button><button class="btn ghost" id="tmPl">Da piano VATSIM</button><button class="btn ghost" id="tmRs">Azzera</button><span class="stat" id="tmSt"></span></div></div>
        <div class="card"><h3>In corso</h3><div class="swdisp" id="tmBig" style="font-size:64px;margin:10px 0">—</div><div class="res" id="tmR"></div></div></div>`;
      const tick = () => {
        const A = $('#tmBig', body); if (!A) return;
        if (!S.t0) { A.textContent = '—'; $('#tmR', body).innerHTML = xr('Stato', 'non avviato') + xr('UTC', vfZ(Date.now())); return; }
        const el = (Date.now() - S.t0) / 3600e3, ete = S.d0 / S.g0, rem = Math.max(0, ete - el), todNM = Math.max(0, ((xn(S, 'crz') - xn(S, 'tgt')) / 1000) * 3), toTod = (S.d0 - todNM) / S.g0 - el;
        const hms = h => { const s = Math.max(0, Math.round(h * 3600)); return `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s % 3600 / 60))}:${pad2(s % 60)}`; };
        A.textContent = toTod > 0 ? hms(toTod) : hms(rem);
        $('#tmR', body).innerHTML = xr(toTod > 0 ? 'Al TOD' : 'Discesa in corso · all\'arrivo', toTod > 0 ? hms(toTod) : hms(rem)) + xr('ETA (UTC)', vfZ(S.t0 + ete * 3600e3)) + xr('ETA (locale)', new Date(S.t0 + ete * 3600e3).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })) + xr('Tempo residuo', hms(rem)) +
          xr('Distanza residua stimata', xnum(Math.max(0, S.d0 - el * S.g0), 0) + ' NM') + xr('Distanza TOD (3 NM/1000 ft)', xnum(todNM, 0) + ' NM') + xr('Rateo di discesa indicativo', xnum(S.g0 * 5 / 10, 0) * 10 + ' ft/min');
      };
      const iv = setInterval(tick, 500);
      xBind(body, S, () => LS.set(key, S), key);
      $('#tmGo', body).onclick = () => { const d = xn(S, 'dist'), g = xn(S, 'gs'), st = $('#tmSt', body); if (!(d > 0 && g > 0)) { st.textContent = 'Distanza e velocità devono essere maggiori di zero.'; st.className = 'stat warn'; return; } Object.assign(S, { t0: Date.now(), d0: d, g0: g, warned: 0 }); LS.set(key, S); todAuto(); st.textContent = 'Avviato'; st.className = 'stat ok'; tick(); };
      $('#tmRs', body).onclick = () => { Object.assign(S, { t0: 0, warned: 0 }); LS.set(key, S); todAuto(); $('#tmSt', body).textContent = ''; tick(); };
      $('#tmPl', body).onclick = () => { const v = LS.get('ipad.vfly', {}), a = VF_APTS[v.dep], b = VF_APTS[v.dest], st = $('#tmSt', body); if (!a || !b) { st.textContent = 'Nel piano VATSIM mancano partenza/arrivo noti.'; st.className = 'stat warn'; return; } S.dist = String(Math.round(vfDist({ lat: a[1], lon: a[2] }, { lat: b[1], lon: b[2] }))); S.gs = String(Math.round(+v.tas || 440)); LS.set(key, S); $$('[data-k]', body).forEach(i => { i.value = S[i.dataset.k] ?? ''; }); st.textContent = `Da ${v.dep} a ${v.dest}: ${S.dist} NM (linea retta)`; st.className = 'stat ok'; };
      tick();
      return () => clearInterval(iv);
    }
  });
}

/* ---------------------------- CHECKLIST PER TIPO ---------------------------- */
const CHK_PH = ['Prima del volo', 'Avviamento', 'Rullaggio', 'Prima del decollo', 'Salita e crociera', 'Discesa', 'Avvicinamento e atterraggio', 'Spegnimento'];
const CHK_SEED = {
  'Cessna 172': [['Documenti a bordo, peso e bilanciamento calcolato', 'Ispezione esterna: ali, comandi, carrello, gomme', 'Carburante verificato visivamente e drenato', 'Olio nei limiti', 'Eliche, presa Pitot e prese statiche libere'], ['Cinture, sedili, porte chiuse', 'Interruttore generale ON, luci anticollisione ON', 'Miscela RICCA, pompa carburante ON, comando gas leggermente aperto', 'Elica libera, avviamento, pressione olio salita in 30 s'], ['Freni provati, strumenti verificati', 'Bussola e girodirezionale coerenti'], ['Prove motore: magneti, carburatore, pressione e temperatura olio', 'Flap come da procedura, trim in posizione di decollo', 'Comandi liberi e corretti, strumenti a posto', 'Briefing di decollo, porte e cinture'], ['Potenza di salita, miscela come da quota', 'Luci e pompa carburante spente', 'Regola potenza di crociera, miscela povera', 'Controlla carburante e consumo'], ['Miscela ricca, carburatore sul caldo se necessario', 'QNH regolato, briefing di avvicinamento', 'Cinture strette'], ['Pompa carburante ON, miscela ricca, flap come richiesto', 'Velocità di avvicinamento stabilizzata', 'Atterraggio autorizzato'], ['Gas al minimo, avionica OFF', 'Miscela povera di arresto, magneti OFF, generale OFF', 'Blocca i comandi, compila il registro']],
  'Piper PA-28': [['Documenti e carico ok', 'Ispezione esterna completa', 'Carburante e olio nei limiti', 'Pitot e prese statiche libere'], ['Freno di stazionamento, cinture e porte', 'Generale ON, pompa carburante ON, miscela ricca', 'Avviamento e pressione olio'], ['Freni, strumenti e radio verificati'], ['Prove motore e magneti', 'Trim e flap per il decollo', 'Briefing di decollo, porte e cabina ok'], ['Potenza di salita, pompa carburante OFF', 'Crociera: potenza, miscela, trim', 'Cambio serbatoio come da procedura'], ['Miscela ricca, pompa ON', 'QNH, briefing di avvicinamento'], ['Flap e velocità come da procedura', 'GUMPS: gas, carburante, miscela, eliche, sicurezza', 'Atterraggio autorizzato'], ['Radio e avionica OFF', 'Miscela povera, magneti OFF, generale OFF']],
  'Airbus A320': [['Documenti, NOTAM, meteo, carburante, peso', 'Walk-around eseguito', 'ADIRS in NAV, FMGS inizializzato', 'Briefing di partenza'], ['Pushback autorizzato', 'Motori avviati secondo sequenza (ECAM verificato)', 'Flap e trim impostati, Autobrake MAX/RTO come da briefing'], ['Rullaggio e controlli dei comandi', 'Flight controls check', 'Sistemi in rullaggio verificati'], ['Briefing di decollo: SID, V1/VR/V2, motore guasto', 'Transponder ON, luci esterne', 'Cabin ready, TOGA al momento'], ['Accelerazione a 250 kt, pulizia', 'STD al livello di transizione', 'Crociera: carburante controllato con OFP'], ['Briefing di discesa e STAR', 'ATIS ascoltato, QNH regolato', 'Controllo del carburante, FMS aggiornato'], ['Briefing di avvicinamento, minimi impostati', 'Landing checklist: gear down, flap, spoilers armed, autobrake', 'Stabilizzati entro 1000 ft'], ['Libera la pista, flap UP, APU start', 'Parking: brake, motori OFF, fasten belts OFF', 'ADIRS OFF, batterie OFF']],
  'Boeing 737-800': [['Documenti, NOTAM, meteo, carburante', 'Ispezione esterna', 'Pannello preparato, FMC inizializzato', 'Briefing di partenza'], ['Pushback autorizzato', 'Avviamento motori', 'Flap e trim, V-speed impostate'], ['Rullaggio, controlli dei comandi, flap set', 'Checklist before taxi'], ['Briefing di decollo, SID, motore guasto', 'Transponder TA/RA, luci', 'Checklist before takeoff'], ['Salita, 250 kt sotto FL100', 'STD al livello di transizione', 'Crociera, controllo carburante'], ['Briefing STAR/approccio, QNH', 'Minimi impostati, autobrake selezionato'], ['Landing gear down, flap, speedbrake armed', 'Checklist landing', 'Stabilizzati entro 1000 ft'], ['Libera la pista, flap up, APU', 'Parking brake, motori OFF, checklist di fine volo']]
};
/* buildChkType (Checklist) → ora in js/27-app-checklist.js: liste personalizzabili, upload, nuove voci e opzioni */
