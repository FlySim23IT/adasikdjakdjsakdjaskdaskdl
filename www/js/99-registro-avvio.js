/* ==========================================================================
   99-registro-avvio.js
   ELENCO DELLE APP (qui aggiungi una nuova app) + avvio del simulatore.
   Va caricato per ultimo: le funzioni build* sono nei file precedenti.
   ========================================================================== */
'use strict';

/* ============================ APP DEFINIZIONI ============================ */
const APPS = [
  { id: 'settings', name: 'Impostazioni', build: buildSettings, themed: true },
  { id: 'sim',      name: 'Simulatore',   build: buildSim },
  { id: 'efb',      name: 'EFB',          build: buildEFB, themed: true },
  { id: 'vfly',     name: 'VATSIM',       build: buildVfly, themed: true },
  { id: 'calc',     name: 'Calcolatrice', build: buildCalc },
  { id: 'notes',    name: 'Note',         build: buildNotes, themed: true },
  { id: 'clock',    name: 'Orologio',     build: buildClock, themed: true },
  { id: 'weather',  name: 'Meteo',        build: buildWeather },
  { id: 'calendar', name: 'Calendario',   build: buildCalendar, themed: true },
  { id: 'photos', name: 'Foto', build: buildPhotos, themed: true }, { id: 'safari', name: 'Safari', build: buildSafari, themed: true },
  { id: 'maps', name: 'Mappe', build: buildMaps, themed: true }, { id: 'store', name: 'App Store', build: buildStore, themed: true },
  { id: 'messages', name: 'Messaggi', build: buildMessages, themed: true }, { id: 'mail', name: 'Mail', build: buildMail, themed: true },
  { id: 'youtube', name: 'YouTube', build: buildYouTube, themed: true }, { id: 'twitch', name: 'Twitch', build: buildTwitch }, { id: 'tiktok', name: 'TikTok', build: buildTikTok },
  { id: 'camera', name: 'Fotocamera', build: buildCamera }, { id: 'music', name: 'Musica', build: buildMusic }, { id: 'games', name: 'Giochi', build: buildGames }, { id: 'radio', name: 'Radio', build: buildRadio },
  { id: 'radar', name: 'Radar', build: buildRadar, themed: true }, { id: 'charts', name: 'Carte', build: buildCharts, themed: true },
  { id: 'wb', name: 'Peso e bil.', build: buildWB, themed: true }, { id: 'perf', name: 'Prestazioni', build: buildPerf, themed: true },
  { id: 'logbook', name: 'Logbook', build: buildLogbook, themed: true }, { id: 'navcalc', name: 'Calcolatori', build: buildNavCalc, themed: true },
  { id: 'phrase', name: 'Frasario', build: buildPhrase, themed: true }, { id: 'quiz', name: 'Quiz ATPL', build: buildQuiz, themed: true },
  { id: 'reminders', name: 'Promemoria', build: buildReminders, themed: true }, { id: 'files', name: 'File', build: buildFiles, themed: true },
  { id: 'draw', name: 'Disegno', build: buildDraw, themed: true }, { id: 'health', name: 'Salute', build: buildHealth, themed: true },
  { id: 'stocks', name: 'Borsa', build: buildStocks, themed: true },
  { id: 'wxdec', name: 'Meteo ATIS', build: buildWxDec, themed: true }, { id: 'hold', name: 'Holding', build: buildHold, themed: true },
  { id: 'brief', name: 'Briefing', build: buildBrief, themed: true }, { id: 'fuelplan', name: 'Carburante', build: buildFuelPlan, themed: true },
  { id: 'freq', name: 'Frequenze', build: buildFreq, themed: true }, { id: 'ftimer', name: 'Timer volo', build: buildFTimer, themed: true },
  { id: 'chkt', name: 'Checklist', build: buildChkType, themed: true },
  { id: 'msfs', name: 'MSFS', build: buildMsfs, themed: true },
  { id: 'forms', name: 'Moduli', build: buildForms, themed: true },
  { id: 'xfer', name: 'Scambio', build: buildXfer, themed: true }
];
const GRID = ['settings', 'sim', 'efb', 'calc', 'notes', 'clock', 'weather', 'calendar', 'photos', 'safari', 'maps', 'store', 'youtube', 'twitch'];
const GRID2 = ['games', 'radar', 'charts', 'wb', 'perf', 'logbook', 'navcalc', 'phrase', 'quiz', 'reminders', 'files', 'draw', 'health', 'stocks', 'wxdec', 'hold', 'brief', 'fuelplan', 'freq', 'ftimer', 'chkt', 'tiktok', 'radio', 'msfs', 'forms', 'xfer'];
const DOCK = ['messages', 'mail', 'camera', 'music'];
const RECENT = ['vfly', 'sim', 'efb'];
const appById = id => APPS.find(a => a.id === id);


/* timer dei widget (calendario e meteo) */
setTimeout(calWidgetApply, 600); setInterval(calWidgetApply, 30000);
setTimeout(() => { wxSkyApply(); wxWidgetLoad(); }, 500); setInterval(wxSkyApply, 30000); setInterval(wxWidgetLoad, 600000);

/* ================================ AVVIO ================================== */
function init() {
  buildHome(); buildCC(); initLock(); remWatch(); autoThemeTick(); setInterval(autoThemeTick, 20000);
  applyState(); fit(); tick(); initExtras(); todAuto(); msfsStart(); xferWatch();
  addEventListener('resize', fit);
  setInterval(tick, 1000);
  const drain = () => { battery = Math.max(5, battery - 1); drawStatus(); setTimeout(drain, state.lowPower ? 480000 : 240000); };
  setTimeout(drain, 240000);

  /* barra di stato → Centro di Controllo */
  $('#sbRight').addEventListener('click', () => ccToggle());
  $('#ccBack').addEventListener('click', () => { ccToggle(false); ncToggle(false); });

  /* indicatore home: clic o scorrimento verso l'alto */
  const ind = $('#indicator'); let y0 = null;
  ind.addEventListener('pointerdown', e => { y0 = e.clientY; ind.setPointerCapture(e.pointerId); });
  ind.addEventListener('pointercancel', () => { y0 = null; });
  ind.addEventListener('pointerup', e => {
    if (y0 === null) return; const dy = (e.clientY - y0) / scaleK; y0 = null;
    if (ccOpen) ccToggle(false);
    if (current && (dy < -30 || Math.abs(dy) < 5)) closeApp();
  });

  /* tasto laterale: blocca / sblocca */
  $('#powerBtn').addEventListener('click', () => (locked ? unlock() : lockScreen()));

  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); spotToggle(true); return; }
    if (e.key === 'Escape') { if (spotOpen) spotToggle(false); else if (ccOpen || ncOpen) { ccToggle(false); ncToggle(false); } else closeApp(); }
    if (e.key === 'Enter' && locked) unlock();
  });
}
init();
