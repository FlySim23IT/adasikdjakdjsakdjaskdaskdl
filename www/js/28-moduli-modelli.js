/* ==========================================================================
   Moduli · modelli "Aircraft Security Search Checklist" (stile compagnia aerea)
   Generati dal codice: intestazione, dati volo, sezioni a tabella con spunte,
   iniziali / osservazioni, dichiarazione finale e quattro firme.
   Tutto resta modificabile dall'editor (nome compagnia, voci, colori).
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const FM_SEC = [
  ['Cockpit / Flight Deck Security Search', 'Conducted by: Commander or First Officer', [
    ['Pilot & F/O Seats', ['Seat structure, seat back pockets and map cases', 'Underneath and behind rudder pedals', 'Seat rails, recline mechanism and cushion undersides']],
    ['Instrument / Glare Shield', ['Glare shield top and coaming, behind MCDU / FCU panels', 'Circuit breaker (CB) panels — overhead and side consoles']],
    ['Centre Pedestal', ['Pedestal stowage, thrust lever base, radio/nav panel recesses']],
    ['Stowage & Life-Saving Equipment', ['Crew oxygen mask stowage boxes (both crew positions)', 'Life vest stowage under/behind seats', 'Document stowage box, chart holders, coat hooks / stowage']],
    ['Sliding Windows & Escape Rope', ['Direct vision (DV) windows and sliding window mechanisms', 'Escape rope stowage (if fitted)']],
    ['Floor & Below Panels', ['Floor area beneath pedals, below seats and side consoles', 'Observer / jump seat (if fitted) and associated stowage']],
    ['Avionics / Electronics Bay Access', ['External avionics bay access door — seal and locking intact']]]],
  ['Cabin Security Search', 'Conducted by: Cabin Crew, zone by zone, under direction of the Cabin Manager', [
    ['Passenger Seats (row by row)', ['Seat back pockets, literature pockets and tray tables', 'Underneath seats and life vest pouches', 'Seat cushion undersides and structure, armrests']],
    ['Overhead Stowage Bins (PSU)', ['All overhead bins opened and visually cleared, full row length', 'PSU panels — oxygen mask doors closed & secure']],
    ['Cabin Sidewalls & Ceiling', ['Dado panels, sidewall stowage and window reveals', 'Ceiling panels, air-conditioning grilles and PSU strip lighting']],
    ['Doors & Emergency Equipment', ['Door areas, escape slide/raft covers, girt bar and viewing windows', 'Cabin crew jump seats, harnesses and adjacent stowage', 'Fire extinguishers, PBE, first-aid & emergency kit stowage']],
    ['Curtains & Class Dividers', ['Curtain stowage pockets and divider structures']]]],
  ['Galleys, Lavatories, Overhead Bins & Under-Seat Areas', 'Conducted by: Cabin Crew — assigned working position', [
    ['Galleys (fwd / aft)', ['Trolleys, drawers and stowage compartments — contents match manifest', 'Ovens, water boilers and coffee makers', 'Waste bins and waste bin covers', 'Overhead and under-counter stowage, circuit breaker panels']],
    ['Lavatories (all)', ['Waste bin (including sanitary disposal) opened and checked', 'Vanity unit, mirror surround and towel/soap dispensers', 'Underneath sink unit and toilet base', 'Smoke detector housing undisturbed / tamper-evident seal intact']],
    ['Overhead Bins', ['Bins opened along entire cabin length, contents cleared']],
    ['Under-Seat Areas', ['All rows — under-seat area and life vest pouch checked']]]],
  ['Cargo Holds & External Aircraft Check', 'Conducted by: Ground Handling Agent / Security Agent, in the presence of the Commander or delegate', [
    ['Forward Cargo Hold', ['Compartment walls, floor, netting and ULD/container positions', 'Contents cross-checked against load sheet / NOTOC']],
    ['Aft Cargo Hold', ['Compartment walls, floor, netting and ULD/container positions', 'Bulk cargo area (if applicable)']],
    ['External — Fuselage & Doors', ['Fuselage skin panels, access panels and door surrounds', 'Landing gear bays and wheel wells']],
    ['External — Engines & APU', ['Engine cowlings, intakes and exhaust (external visual only)', 'APU compartment and exhaust']],
    ['External — General', ['Static ports, antennas and ground service panels', 'Area beneath aircraft and around ground equipment']]]]
];

/* stili: navy = zona/voce/check/iniziali · aero = #/voce/checked/clear/n.a. · wizz = #/area/punto/✓/osservazioni */
const FM_THEMES = {
  navy: { name: 'Aircraft Security Search · A320 (navy/arancio)', dark: '#1b2a49', acc: '#e8590c', light: '#f3f4f7', grad: null, line: '#d5d8e0', cols: 'navy' },
  aero: { name: 'Aircraft Security Search · A320 (viola · Checked/Clear/N/A)', dark: '#3a0ca3', acc: '#c1007a', light: '#f7f3fc', grad: '#c1007a', line: '#e3dcef', cols: 'aero' },
  wizz: { name: 'Aircraft Security Search · A320/A321 (viola · Remarks)', dark: '#3a0ca3', acc: '#c1007a', light: '#f7f3fc', grad: '#c1007a', line: '#e3dcef', cols: 'wizz' }
};

function fmSecTemplate(key) {
  const T = FM_THEMES[key], W = 210, H = 297, X = v => v / W, Y = v => v / H, FS = pt => pt / 842;
  const pages = [{ img: null, w: FM_A4.w, h: FM_A4.h }], F = []; let pg = 0, y = 30;
  const add = f => F.push({ id: fmId('f'), pg, ...f });
  const rect = (x, yy, w, h, fill, o = {}) => add({ type: 'rect', x: X(x), y: Y(yy), w: X(w), h: Y(h), fill, ...o });
  const lab = (x, yy, w, text, pt, o = {}) => add({ type: 'label', x: X(x), y: Y(yy), w: X(w), h: Y(Math.max(3.5, pt * .42)), name: text, fs: FS(pt), ...o });
  const txt = (x, yy, w, h, name, pt, o = {}) => add({ type: 'text', x: X(x), y: Y(yy), w: X(w), h: Y(h), name, fs: FS(pt), ...o });
  const chk = (cx, yy, size, name, o = {}) => add({ type: 'check', x: X(cx - size / 2), y: Y(yy), w: X(size), h: Y(size), name, box: true, mark: 'v', ...o });
  const hline = (yy, x0 = 15, x1 = 195, col = T.line, th = .25) => rect(x0, yy, x1 - x0, th, col);
  const lines = (s, chars) => Math.max(1, Math.ceil(s.length / chars));
  const newPage = () => { pages.push({ img: null, w: FM_A4.w, h: FM_A4.h }); pg++; header(); };
  const header = () => {
    if (T.cols === 'navy') { lab(15, 10, 80, 'AIR OPERATOR', 12, { b: true, col: T.dark, name: 'AIR OPERATOR' }); lab(15, 16, 90, 'Ground & Flight Operations Manual · Part C', 7, { col: '#666' }); lab(100, 10, 95, 'AIRCRAFT SECURITY SEARCH CHECKLIST', 7.5, { b: true, al: 'r', col: T.dark }); lab(100, 15, 95, 'Doc Ref: OM-C/SEC-320/07 · Aircraft Type: A320 · Rev 4', 7, { al: 'r', col: '#666' }); rect(15, 22, 180, .6, T.dark); }
    else if (T.cols === 'aero') { lab(15, 9, 80, 'AirOperator', 15, { b: true, col: T.dark, name: 'AirOperator' }); lab(15, 16, 90, 'AIRLINES · GROUND & FLIGHT OPS', 6.5, { col: '#777' }); lab(100, 9, 95, 'ALX-SEC-A320-014', 8, { b: true, al: 'r', col: T.acc }); lab(100, 14, 95, 'Rev. 07 · Aircraft Security Search Checklist', 7, { al: 'r', col: '#777' }); rect(15, 22, 180, .5, T.acc); }
    else { lab(15, 11, 100, 'AirOperator · Security Search Checklist', 9.5, { b: true, col: T.dark }); lab(100, 11, 95, 'A320 / A321 | WSA-SEC-A320-001 | REV. 03', 7, { al: 'r', col: '#777' }); rect(15, 18, 180, .4, T.dark); }
    y = 30;
  };
  const tableHead = () => {
    if (T.cols === 'navy') { rect(15, y, 180, 8, T.dark); lab(17, y + 2.4, 34, 'ZONE / AREA', 7, { b: true, col: '#fff' }); lab(55, y + 1.2, 88, 'SEARCH ITEM — CHECK FOR SIGNS OF TAMPERING, UNAUTHORISED / UNACCOUNTED ITEMS', 6.3, { b: true, col: '#fff' }); lab(144, y + 2.4, 18, 'CHECK', 7, { b: true, col: '#fff', al: 'c' }); lab(166, y + 2.4, 28, 'INITIALS', 7, { b: true, col: '#fff', al: 'c' }); y += 8; }
    else if (T.cols === 'aero') { lab(16, y + 1, 10, '#', 6.5, { b: true, col: T.dark }); lab(28, y + 1, 90, 'SEARCH ITEM', 6.5, { b: true, col: T.dark }); lab(122, y + 1, 22, 'CHECKED', 6.5, { b: true, col: T.dark, al: 'c' }); lab(146, y + 1, 22, 'CLEAR', 6.5, { b: true, col: T.dark, al: 'c' }); lab(170, y + 1, 22, 'N/A', 6.5, { b: true, col: T.dark, al: 'c' }); y += 5; hline(y, 15, 195, T.dark, .4); y += .6; }
    else { lab(16, y + 1, 8, '#', 6.5, { b: true, col: T.dark }); lab(26, y + 1, 30, 'AREA', 6.5, { b: true, col: T.dark }); lab(58, y + 1, 80, 'SEARCH POINT', 6.5, { b: true, col: T.dark }); lab(140, y + 1, 10, '✓', 6.5, { b: true, col: T.dark, al: 'c' }); lab(154, y + 1, 38, 'REMARKS', 6.5, { b: true, col: T.dark }); y += 5; hline(y, 15, 195, T.dark, .4); y += .6; }
  };
  const banner = (n, title, by) => {
    const h = T.cols === 'navy' ? 17 : 15;
    if (T.grad) { rect(15, y, 180, h, T.dark, { fill2: T.grad, r: .01 }); } else rect(15, y, 180, h, T.dark);
    if (T.cols === 'navy') { lab(19, y + 2.4, 100, 'SECTION ' + n, 7, { b: true, col: '#f4a261' }); lab(19, y + 6, 170, title, 12, { b: true, col: '#fff' }); lab(19, y + 12, 170, by, 7.2, { col: '#d0d6e4' }); }
    else if (T.cols === 'aero') { lab(20, y + 3.5, 130, n + '. ' + title, 11.5, { b: true, col: '#fff' }); lab(20, y + 9.5, 130, by.replace('Conducted by', 'To be conducted by'), 7, { col: '#e4d8fb' }); lab(160, y + 5.5, 30, 'SECTION ' + n, 7, { b: true, col: '#fff', al: 'c' }); }
    else { lab(20, y + 2.5, 20, String(n), 11, { b: true, col: '#fff' }); lab(32, y + 2.2, 150, 'SECTION ' + n, 6.5, { col: '#e4d8fb' }); lab(32, y + 6, 160, title, 11.5, { b: true, col: '#fff' }); lab(32, y + 11, 160, by, 6.8, { col: '#e4d8fb' }); }
    y += h + 4;
  };
  const room = need => { if (y + need > 281) { newPage(); return true; } return false; };

  header();
  /* titolo e dati volo */
  if (T.cols === 'navy') {
    lab(15, y, 180, 'AIRBUS A320 · COMPANY SECURITY PROGRAMME · ANNEX 7', 7.5, { b: true, col: T.acc }); y += 5.5;
    lab(15, y, 180, 'Aircraft Security Search Checklist', 23, { b: true, col: T.dark }); y += 11;
    lab(15, y, 180, 'To be completed prior to departure from a non-secure location, following a bomb threat, or as directed by the Ground Security Coordinator / competent authority, in accordance with the National Aviation Security Programme.', 8.5, { col: '#444' }); y += 11;
  } else {
    lab(15, y, 180, 'Flight & Aircraft Identification', 16, { b: true, col: T.dark }); y += 9;
  }
  const cell = (x, yy, lw, vw, label, name, o = {}) => {
    rect(x, yy, lw, 9, T.cols === 'navy' ? T.dark : T.light, T.cols === 'navy' ? {} : { stroke: T.line });
    lab(x + 2, yy + 2.6, lw - 3, label, 6.6, { b: true, col: T.cols === 'navy' ? '#fff' : T.dark });
    rect(x + lw, yy, vw, 9, '#ffffff', { stroke: T.line });
    if (o.type === 'date') add({ type: 'date', x: X(x + lw + 2), y: Y(yy + 2), w: X(vw - 4), h: Y(5.2), name: name, fs: FS(9), today: true, ul: false });
    else if (o.checks) o.checks.forEach(([t, dx]) => { chk(x + lw + dx + 3, yy + 2.8, 3.4, t); lab(x + lw + dx + 6.8, yy + 3, 20, t, 6.2); });
    else txt(x + lw + 2, yy + 2, vw - 4, 5.2, name, 9, o.def ? { def: o.def } : {});
  };
  cell(15, y, 34, 52, 'FLIGHT NUMBER', 'Flight number'); cell(108, y, 34, 53, 'DATE (UTC)', 'Date', { type: 'date' }); y += 9;
  cell(15, y, 34, 52, 'AIRCRAFT REGISTRATION', 'Registration'); cell(108, y, 34, 53, 'AIRCRAFT TYPE', 'Aircraft type', { def: 'Airbus A320' }); y += 9;
  cell(15, y, 34, 52, 'DEPARTURE STATION', 'Departure station'); cell(108, y, 34, 53, 'SEARCH TYPE', 'Search type', { checks: [['Standard', 0], ['Bomb Threat', 14], ['Unattended', 30]] }); y += 9;
  cell(15, y, 34, 52, 'SEARCH COMMENCED (UTC)', 'Search commenced (UTC)'); cell(108, y, 34, 53, 'SEARCH COMPLETED (UTC)', 'Search completed (UTC)'); y += 13;
  if (T.cols === 'navy') {
    rect(15, y, 180, 21, '#fdf1e8', { stroke: T.acc }); lab(19, y + 2.5, 170, 'SEARCH PRIORITY', 8, { b: true, col: T.acc });
    lab(19, y + 7, 172, 'Search the aircraft systematically from front to rear (or in accordance with the Ground Security Coordinator\'s instructions), working from floor level upward within each zone. If a suspect item is found: DO NOT TOUCH OR MOVE IT. Evacuate the immediate area, notify the Commander and Ground Security Coordinator immediately, and follow the Company Bomb Threat / Suspect Item Procedure.', 7.6, { col: '#333' }); y += 27;
  } else {
    rect(15, y, 180, 15, T.light, { stroke: T.line }); rect(15, y, 1.4, 15, T.acc);
    lab(20, y + 2.4, 172, 'PURPOSE: This checklist ensures a systematic, verifiable search of the aircraft to confirm the absence of unauthorized persons, weapons, explosives, or other prohibited articles, in accordance with the National Aviation Security Programme and Company Security Manual. If a suspect item is found: DO NOT TOUCH OR MOVE IT.', 7.4, { col: '#444' }); y += 20;
  }
  /* sezioni */
  FM_SEC.forEach(([title, by, groups], si) => {
    room(60); if (si === 0 && y > 200) newPage();
    banner(si + 1, title, by); tableHead();
    let k = 0, row = 0;
    groups.forEach(([zone, items], gi) => {
      if (T.cols === 'aero') { room(18); if (y < 31) tableHead(); lab(18, y + 1.2, 177, zone.toUpperCase(), 7, { b: true, col: T.acc }); rect(15, y + .8, 1, 4.2, T.acc); y += 6.5; }
      items.forEach((it, ii) => {
        k++; const n = lines(it, T.cols === 'navy' ? 56 : T.cols === 'aero' ? 62 : 50), zn = T.cols === 'navy' && ii === 0 ? lines(zone, 20) : 1, rh = Math.max(6.8, n * 3.7 + 3, zn * 3.7 + 3);
        if (y + rh > 281) { newPage(); tableHead(); }
        if (row++ % 2 === 0 && T.cols !== 'aero') rect(15, y, 180, rh, T.light);
        const ty = y + (rh - n * 3.4) / 2 - .2, cy = y + (rh - 4.2) / 2;
        if (T.cols === 'navy') { if (ii === 0) lab(17, y + 1.8, 36, zone, 7.6, { b: true, col: T.dark }); lab(55, ty, 88, it, 8); chk(153, cy, 4.2, `${zone}: ${it}`.slice(0, 60)); txt(166, y + (rh - 5) / 2, 27, 5, 'Initials · ' + it.slice(0, 26), 8, { ul: true }); }
        else if (T.cols === 'aero') { lab(16, ty, 10, `${si + 1}.${k}`, 7, { b: true, col: '#8a6bc2' }); lab(28, ty, 92, it, 8); [133, 157, 181].forEach((cx, ci) => chk(cx, cy, 4.2, `${it.slice(0, 40)} · ${['Checked', 'Clear', 'N/A'][ci]}`)); }
        else { lab(16, ty, 9, String(k).padStart(2, '0'), 7.5, { b: true, col: T.acc }); if (ii === 0) lab(26, y + 1.8, 30, zone, 7.6, { b: true, col: T.dark }); lab(58, ty, 80, it, 7.8); chk(145, cy, 4.2, `${zone}: ${it}`.slice(0, 60)); txt(154, y + (rh - 5) / 2, 38, 5, 'Remarks · ' + it.slice(0, 26), 8, { ul: true }); }
        hline(y + rh, 15, 195, T.line, .2); y += rh;
      });
    });
    y += 6;
  });
  /* dichiarazione finale e firme */
  newPage();
  banner(5, 'Final Security Declaration', 'To be completed only once all preceding sections are checked and signed');
  [['I declare that a full security search of this aircraft has been carried out in accordance with the Company Security Programme and applicable National Aviation Security Programme, covering the flight deck, cabin, galleys, lavatories, overhead stowage, under-seat areas, cargo holds and external surfaces.', 'Declaration: full search carried out'],
    ['No unauthorised, suspicious or unaccounted items were found, and all items on board are accounted for and match the load sheet / NOTOC / catering and cleaning manifests.', 'Declaration: nothing found'],
    ['THE AIRCRAFT IS HEREBY DECLARED SECURE FOR FLIGHT.', 'Aircraft declared secure']].forEach(([t, nm], i) => { const n = lines(t, 105); chk(19, y + .6, 4.2, nm, { req: i === 2 }); lab(26, y, 165, t, 8.2, { b: i === 2 }); y += n * 3.9 + 3; });
  y += 3; lab(15, y, 180, 'AUTHORISATION & SIGN-OFF', 9, { b: true, col: T.dark }); y += 6;
  [['Captain / Commander', 'Overall responsibility for the security of the aircraft'], ['First Officer', 'Cockpit / flight deck search'], ['Cabin Manager / Purser', 'Cabin, galley, lavatory & bin search'], ['Security Agent / Ground Security Coordinator', 'Cargo & external aircraft search']].forEach(([role, sub], i) => {
    const x = 15 + (i % 2) * 91, yy = y + Math.floor(i / 2) * 46;
    rect(x, yy, 89, 43, '#ffffff', { stroke: T.line }); rect(x, yy, 89, 7.5, T.light); lab(x + 2, yy + 1.2, 85, role, 8, { b: true, col: T.dark }); lab(x + 2, yy + 4.6, 85, sub, 6.4, { col: '#777' });
    txt(x + 2, yy + 9, 85, 5, role + ' — name', 8, { ul: true, def: '' }); lab(x + 2, yy + 14.2, 40, 'Name (print)', 6, { col: '#888' });
    txt(x + 2, yy + 17.5, 40, 5, role + ' — staff / licence no.', 8, { ul: true }); lab(x + 2, yy + 22.7, 40, 'Staff / Licence No.', 6, { col: '#888' });
    add({ type: 'date', x: X(x + 46), y: Y(yy + 17.5), w: X(40), h: Y(5), name: role + ' — date', fs: FS(8), ul: true, today: true }); lab(x + 46, yy + 22.7, 40, 'Date', 6, { col: '#888' });
    add({ type: 'sign', x: X(x + 2), y: Y(yy + 25), w: X(60), h: Y(15), name: role + ' — signature' }); rect(x + 2, yy + 40.4, 60, .25, '#888'); lab(x + 64, yy + 37, 22, 'Signature', 6, { col: '#888' });
  });
  y += 94; room(0);
  rect(15, y, 180, 15, T.light, { stroke: T.line }); lab(19, y + 2.2, 172, 'DISTRIBUTION & RETENTION', 7.5, { b: true, col: T.dark }); lab(19, y + 6.8, 172, 'Original to be retained with the Technical Log / flight file for the sector; copy to Station Security Office. Retain for a minimum of 90 days in accordance with Company Records Retention Policy.', 7, { col: '#444' });
  /* piè di pagina con numerazione */
  const N = pages.length;
  for (let p = 0; p < N; p++) { pg = p; hline(285, 15, 195, T.line, .3); lab(15, 287, 130, 'RESTRICTED — OPERATIONAL USE ONLY | Not valid if altered | Company Security Programme', 6.2, { col: '#777' }); lab(150, 287, 45, `Page ${p + 1} of ${N}`, 6.8, { al: 'r', col: '#777' }); }
  return { id: fmId('t'), kind: 'tpl', name: T.name, ts: Date.now(), pages, fields: F };
}
const fmSecTemplates = () => ['navy', 'aero', 'wizz'].map(fmSecTemplate);
