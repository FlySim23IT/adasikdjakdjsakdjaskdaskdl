/* ==========================================================================
   App Impostazioni
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

/* =============================== APP: IMPOSTAZIONI ======================= */
function buildSettings(root) {
  root.classList.add('settings');
  root.innerHTML = `
    <div class="split">
      <nav class="side"><h1 class="lt">Impostazioni</h1>
        <div class="profile"><div class="av">P</div><div><b>Pilota</b><span>Account simulato · iCloud</span></div></div>
        <div id="sidelist"></div></nav>
      <section class="main"><header class="navbar"><b id="paneTitle"></b></header><div class="pane" id="pane"></div></section>
    </div>`;

  const sw = (on, fn) => {
    const s = el('label', 'sw', '<input type="checkbox"><i></i>');
    const i = $('input', s); i.checked = !!on; i.addEventListener('change', () => fn(i.checked));
    return s;
  };
  const row = (title, right, sub, onclick) => {
    const r = el('div', 'row' + (onclick ? ' tap' : ''));
    r.innerHTML = `<div class="rt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    const rr = el('div', 'rr');
    if (right !== null && right !== undefined) rr.append(right instanceof Node ? right : document.createTextNode(right));
    r.append(rr);
    if (onclick) r.addEventListener('click', onclick);
    return r;
  };
  const group = (head, ...rows) => {
    const w = el('div', 'gwrap');
    if (head) w.append(el('div', 'ghead', head));
    const g = el('div', 'group'); rows.forEach(r => g.append(r)); w.append(g);
    return w;
  };
  const check = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  const span = html => el('span', 'val', html);

  const PANES = {
    wifi: { title: 'Wi-Fi', ico: ['#0a84ff', G.wifi], live: true, value: () => (state.wifi ? 'Casa-5G' : 'Non attivo'),
      render() {
        const p = el('div');
        p.append(group('', row('Wi-Fi', sw(state.wifi, v => setState({ wifi: v })))));
        if (state.airplane) p.append(el('p', 'note', 'Modalità aereo attiva. Attiva il Wi-Fi per disattivarla.'));
        if (state.wifi) p.append(group('Reti',
          row('Casa-5G', span(check + ' ' + '🔒'), null), row('Hangar_WiFi', span('🔒'), null),
          row('Aeroporto-Free', span(''), null), row('Pilot_Lounge', span('🔒'), null)));
        return p;
      } },
    bluetooth: { title: 'Bluetooth', ico: ['#0a84ff', G.bt], live: true, value: () => (state.bluetooth ? 'Sì' : 'No'),
      render() {
        const p = el('div');
        p.append(group('', row('Bluetooth', sw(state.bluetooth, v => setState({ bluetooth: v })))));
        if (state.bluetooth) p.append(group('I miei dispositivi',
          row('Cuffie ANR', span('Connesso'), null), row('Apple Pencil', span('Connesso'), null), row('Tastiera', span('Non connesso'), null)));
        return p;
      } },
    battery: { title: 'Batteria', ico: ['#30d158', G.batt], live: true, value: () => battery + '%',
      render() {
        const p = el('div');
        const big = el('div', 'bigbatt');
        big.innerHTML = `<div class="bnum">${battery}%</div><div class="bbar"><i style="width:${battery}%;background:${state.lowPower ? '#ffd60a' : '#30d158'}"></i></div>`;
        p.append(big);
        p.append(group('', row('Risparmio energetico', sw(state.lowPower, v => setState({ lowPower: v })), 'Riduce attività in background e luminosità')));
        const bars = el('div', 'bars');
        bars.innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="height:${18 + Math.abs(Math.sin(i * 1.7) * 52)}%"></i>`).join('');
        p.append(group('Utilizzo · ultime 24 ore', row('', bars)));
        return p;
      } },
    display: { title: 'Schermo e luminosità', ico: ['#0a84ff', G.sun], value: () => (state.theme === 'dark' ? 'Scuro' : 'Chiaro'),
      render() {
        const p = el('div');
        const cards = el('div', 'themecards');
        ['light', 'dark'].forEach(t => {
          const c = el('div', 'tc' + (state.theme === t ? ' on' : ''), `<div class="tprev ${t}"><i></i><i></i><i></i></div><span>${t === 'light' ? 'Chiaro' : 'Scuro'}</span><u></u>`);
          c.addEventListener('click', () => { setState({ theme: t }); $$('.tc', cards).forEach(x => x.classList.remove('on')); c.classList.add('on'); });
          cards.append(c);
        });
        p.append(group('Aspetto', row('', cards)));
        const A = Object.assign({ on: false, light: '07:00', dark: '19:00' }, LS.get('ipad.autotheme', {}));
        const sa = () => { LS.set('ipad.autotheme', A); autoThemeTick(true); $$('.tc', cards).forEach((x, i) => x.classList.toggle('on', state.theme === ['light', 'dark'][i])); };
        const ti = k => { const i = el('input', 'timein'); i.type = 'time'; i.value = A[k]; i.addEventListener('change', () => { A[k] = i.value || A[k]; sa(); }); return i; };
        p.append(group('Tema automatico', row('Cambia automaticamente', sw(A.on, v => { A.on = v; sa(); }), 'Chiaro e scuro agli orari scelti; il cambio manuale vale fino al prossimo orario'), row('Chiaro dalle', ti('light')), row('Scuro dalle', ti('dark'))));
        const range = el('input', 'range'); range.type = 'range'; range.min = 15; range.max = 100; range.value = Math.round(state.brightness * 100);
        range.addEventListener('input', () => setState({ brightness: range.value / 100 }));
        p.append(group('Luminosità', row('', range)));
        return p;
      } },
    wallpaper: { title: 'Sfondo', ico: ['#5e5ce6', G.img], value: () => ['Aurora', 'Tramonto', 'Oceano', 'Foresta', 'Notte', 'Cielo'][state.wallpaper],
      render() {
        const p = el('div'); const g = el('div', 'wpgrid');
        const names = ['Aurora', 'Tramonto', 'Oceano', 'Foresta', 'Notte', 'Cielo'];
        names.forEach((n, i) => {
          const t = el('div', 'wpt' + (state.wallpaper === i ? ' on' : ''), `<div class="wp wp${i}"></div><span>${n}</span>`);
          t.addEventListener('click', () => { setState({ wallpaper: i }); $$('.wpt', g).forEach(x => x.classList.remove('on')); t.classList.add('on'); });
          g.append(t);
        });
        p.append(el('p', 'note', 'Lo sfondo scelto viene usato sia nella schermata Home che in quella di blocco.'), g);
        return p;
      } },
    color: { title: 'Colore dell\'iPad', ico: ['#ff9f0a', G.tab], value: () => ({ spacegray: 'Grigio siderale', blue: 'Blu', purple: 'Viola', starlight: 'Galassia' }[state.color]),
      render() {
        const p = el('div'); const g = el('div', 'swatches');
        [['spacegray', 'Grigio siderale', '#6b6c72'], ['blue', 'Blu', '#7d9cc4'], ['purple', 'Viola', '#a893cc'], ['starlight', 'Galassia', '#e4dccb']].forEach(([k, n, c]) => {
          const s = el('div', 'swc' + (state.color === k ? ' on' : ''), `<i style="background:${c}"></i><span>${n}</span>`);
          s.addEventListener('click', () => { setState({ color: k }); $$('.swc', g).forEach(x => x.classList.remove('on')); s.classList.add('on'); });
          g.append(s);
        });
        p.append(el('p', 'note', 'Cambia la finitura in alluminio del dispositivo.'), g);
        return p;
      } },
    demo: { title: 'Dati di esempio', ico: ['#ff9f0a', G.tab], value: () => (DEMO().cal || DEMO().notif ? 'Attivi' : 'Spenti'),
      render() {
        const p = el('div'), set = (k, v) => { LS.set('ipad.demo', Object.assign(DEMO(), { [k]: v })); if (k === 'cal') calWidgetApply(); };
        p.append(group('Scegli tu', row('Eventi di esempio', sw(DEMO().cal, v => set('cal', v)), 'Briefing di volo, Controllo meteo… nel calendario e nel widget'),
          row('Notifiche di esempio', sw(DEMO().notif, v => set('notif', v)), 'Messaggi e avvisi dimostrativi (valgono dal prossimo avvio)')));
        p.append(el('p', 'note', 'Con gli esempi spenti vedi solo i tuoi eventi (si aggiungono dall\'app Calendario) e i dati reali.'));
        return p;
      } },
    dati: { title: 'Dati e backup', ico: ['#30d158', G.tab], value: () => '',
      render() {
        const p = el('div'), f = el('input'); f.type = 'file'; f.accept = 'application/json'; f.hidden = true;
        f.addEventListener('change', () => { const x = f.files[0]; f.value = ''; if (x) restoreFlow(x); });
        const b1 = el('button', 'btn', 'Crea backup'), b2 = el('button', 'btn ghost', 'Ripristina…'), b3 = el('button', 'btn ghost', 'Ripristina');
        b1.addEventListener('click', () => backupAll().then(n => toast('Backup', `Backup completo creato (${n} elementi).`, iconSVG('settings'))).catch(() => toast('Backup', 'Backup non riuscito.', iconSVG('settings'))));
        b2.addEventListener('click', () => f.click());
        b3.addEventListener('click', () => { if (homeApi) { homeApi.reset(); toast('Home', 'Disposizione originale ripristinata.', iconSVG('settings')); } });
        p.append(group('Backup', row('Backup completo', b1, 'Impostazioni, note, logbook, playlist, carte PDF e disegni in un solo file'), row('Ripristina da backup', b2, 'Sostituisce tutti i dati attuali')), group('Schermata Home', row('Disposizione icone e cartelle', b3, 'Torna all\'ordine originale')), f);
        p.append(el('p', 'note', SRV ? 'I dati sono salvati anche nel database della cartella del progetto (data/).' : 'Senza server.py i dati restano solo in questo browser: fai backup regolari.'));
        return p;
      } },
    about: { title: 'Informazioni', ico: ['#8e8e93', G.info], value: () => '',
      render() {
        const p = el('div');
        p.append(group('', row('Nome', 'iPad Air'), row('Modello', 'iPad Air 11" (M4)'), row('Chip', 'Apple M4'),
          row('Display', 'Liquid Retina 11" · 2360×1640'), row('Capacità', '256 GB'), row('Versione software', 'iPadOS (simulato)'),
          row('Numero di serie', 'SIM4AIR11M4')));
        p.append(el('p', 'note', 'Questo è un simulatore a scopo dimostrativo: non è affiliato né approvato da Apple.'));
        return p;
      } }
  };
  const ORDER = [['wifi', 'bluetooth', 'battery'], ['display', 'wallpaper', 'color', 'demo', 'dati', 'about']];
  let cur = 'wifi';

  function renderSide() {
    const list = $('#sidelist', root); list.innerHTML = '';
    ORDER.forEach(g => {
      const grp = el('div', 'group sidegroup');
      g.forEach(k => {
        const P = PANES[k];
        const r = el('div', 'row tap side-row' + (k === cur ? ' sel' : ''));
        r.innerHTML = `<div class="sico" style="background:${P.ico[0]}">${P.ico[1]}</div><div class="rt"><b>${P.title}</b></div><div class="rr"><span class="val">${P.value()}</span></div>`;
        r.addEventListener('click', () => { cur = k; renderSide(); renderPane(); });
        grp.append(r);
      });
      list.append(grp);
    });
  }
  function renderPane() {
    const P = PANES[cur];
    $('#paneTitle', root).textContent = P.title;
    const pane = $('#pane', root); pane.innerHTML = ''; pane.append(P.render());
  }
  let rpT = 0;
  const onState = () => { renderSide(); if (PANES[cur].live) { clearTimeout(rpT); rpT = setTimeout(() => { if (root.isConnected) renderPane(); }, 380); } };
  listeners.add(onState);
  renderSide(); renderPane();
  return { destroy() { clearTimeout(rpT); listeners.delete(onState); } };
}
