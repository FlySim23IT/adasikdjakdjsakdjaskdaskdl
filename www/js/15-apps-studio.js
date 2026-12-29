/* ==========================================================================
   Frasario ATC e Quiz ATPL
   (file caricato da index.html: tutti i file js/ condividono lo stesso ambito globale)
   ========================================================================== */
'use strict';

const PH = [
  ['Generale', 'Say again', 'Ripeti'], ['Generale', 'Roger', 'Messaggio ricevuto (non significa «sì»)'], ['Generale', 'Wilco', 'Ricevuto e lo eseguirò'], ['Generale', 'Affirm', 'Sì'], ['Generale', 'Negative', 'No / non è corretto'],
  ['Generale', 'Standby', 'Attendi, ti richiamo'], ['Generale', 'Unable', 'Non posso eseguire'], ['Generale', 'Go ahead', 'Avanti, trasmetti'], ['Generale', 'Correction', 'Errore nella trasmissione: ecco la versione corretta'],
  ['Generale', 'Disregard', 'Ignora la trasmissione precedente'], ['Generale', 'Read back', 'Ripeti il messaggio come ricevuto'], ['Generale', 'Speak slower', 'Parla più lentamente'],
  ['Partenza', 'Request start-up', 'Richiesta autorizzazione avviamento'], ['Partenza', 'Request IFR clearance to …', 'Richiesta autorizzazione IFR per …'], ['Partenza', 'Cleared to … via … departure, squawk …', 'Autorizzato a … con SID …, trasponder …'], ['Partenza', 'Request pushback', 'Richiesta pushback'],
  ['Rullaggio', 'Taxi to holding point runway …', 'Rulla al punto attesa pista …'], ['Rullaggio', 'Hold short of runway …', 'Fermati prima della pista …'], ['Rullaggio', 'Line up and wait', 'Allineati e attendi'],
  ['Decollo', 'Cleared for take-off runway …', 'Autorizzato al decollo pista …'], ['Decollo', 'Contact Departure …', 'Contatta Departure …'],
  ['In volo', 'Climb to flight level …', 'Sali al livello di volo …'], ['In volo', 'Descend to altitude …, QNH …', 'Scendi a quota …, QNH …'], ['In volo', 'Maintain …', 'Mantieni …'], ['In volo', 'Report passing …', 'Riporta passando …'], ['In volo', 'Direct to …', 'Procedi direttamente a …'],
  ['Avvicinamento', 'Cleared ILS approach runway …', "Autorizzato all'avvicinamento ILS pista …"], ['Avvicinamento', 'Cleared to land runway …', "Autorizzato all'atterraggio pista …"], ['Avvicinamento', 'Go around', 'Riattaccata'], ['Avvicinamento', 'Vacate runway via …', 'Libera la pista tramite …'],
  ['Emergenza', 'Mayday, Mayday, Mayday', 'Pericolo grave e imminente (distress)'], ['Emergenza', 'Pan-Pan, Pan-Pan, Pan-Pan', 'Urgenza: situazione grave ma senza pericolo imminente'], ['Emergenza', 'Squawk 7700 / 7600 / 7500', 'Emergenza generale / perdita radio / interferenza illecita']
];
const ICAO = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
const NUMS = [['0', 'ZE-RO'], ['1', 'WUN'], ['2', 'TOO'], ['3', 'TREE'], ['4', 'FOW-er'], ['5', 'FIFE'], ['6', 'SIX'], ['7', 'SEV-en'], ['8', 'AIT'], ['9', 'NIN-er'], ['.', 'DAY-SEE-MAL'], ['100', 'HUN-dred'], ['1000', 'TOU-SAND']];
function buildPhrase(root) {
  const shuf = a => [...a].sort(() => Math.random() - .5);
  const views = {
    f: body => {
      body.innerHTML = '<input class="search" id="phQ" placeholder="Cerca frase o significato" autocomplete="off" style="max-width:420px"><div id="phL"></div>';
      const r = () => { const q = $('#phQ', body).value.toLowerCase(), cats = {}; PH.filter(p => p.join(' ').toLowerCase().includes(q)).forEach(p => (cats[p[0]] = cats[p[0]] || []).push(p));
        $('#phL', body).innerHTML = Object.entries(cats).map(([c, l]) => `<h4 class="vf-h">${c}</h4><div class="group">${l.map(p => `<div class="row"><div class="rt"><b>${vfEsc(p[1])}</b><span>${vfEsc(p[2])}</span></div></div>`).join('')}</div>`).join('') || '<div class="nempty">Nessun risultato</div>'; };
      $('#phQ', body).oninput = r; r();
    },
    a: body => {
      body.innerHTML = '<input class="search" id="phQ" placeholder="Cerca lettera o parola" autocomplete="off" style="max-width:420px"><div class="phg" id="phA"></div><h4 class="vf-h">Numeri</h4><div class="phg" id="phN"></div><p class="sub">Pronuncia ICAO: in radiotelefonia i numeri si dicono cifra per cifra.</p>';
      const r = () => { const q = $('#phQ', body).value.toLowerCase();
        $('#phA', body).innerHTML = ICAO.map((w, i) => [String.fromCharCode(65 + i), w]).filter(p => (p[0] + p[1]).toLowerCase().includes(q)).map(p => `<div class="ph"><b>${p[0]}</b><span>${p[1]}</span></div>`).join('');
        $('#phN', body).innerHTML = NUMS.filter(p => (p[0] + p[1]).toLowerCase().includes(q)).map(p => `<div class="ph"><b>${p[0]}</b><span>${p[1]}</span></div>`).join(''); };
      $('#phQ', body).oninput = r; r();
    },
    q: body => {
      let alive = true;
      const run = mode => {
        let n = 0, ok = 0;
        const next = () => {
          let p, c, o;
          if (mode === 'a') { const i = Math.floor(Math.random() * 26); p = `Qual è la parola per la lettera ${String.fromCharCode(65 + i)}?`; c = ICAO[i]; o = shuf(ICAO.filter(x => x !== c)).slice(0, 3); }
          else { const x = PH[Math.floor(Math.random() * PH.length)]; p = `Cosa significa «${x[1]}»?`; c = x[2]; o = shuf(PH.filter(y => y[2] !== c)).slice(0, 3).map(y => y[2]); }
          const opts = shuf([c, ...o]);
          body.innerHTML = `<div class="card qq" style="max-width:720px"><p class="sub">Punteggio ${ok} / ${n}</p><h2>${vfEsc(p)}</h2><div class="qopts">${opts.map(t => `<button class="btn ghost">${vfEsc(t)}</button>`).join('')}</div><button class="btn ghost" id="qEnd" style="margin-top:14px">Termina</button></div>`;
          $('#qEnd', body).onclick = start;
          $$('.qopts button', body).forEach(b => b.onclick = () => { n++; const good = b.textContent === c; if (good) ok++; $$('.qopts button', body).forEach(x => { x.disabled = true; if (x.textContent === c) x.classList.add('good'); }); if (!good) b.classList.add('bad'); setTimeout(() => { if (alive) next(); }, 900); });
        };
        next();
      };
      const start = () => { body.innerHTML = '<div class="card" style="max-width:520px"><h3>Quiz</h3><button class="btn wide" id="qa">Alfabeto fonetico</button><button class="btn wide ghost" id="qf">Significato delle frasi</button></div>'; $('#qa', body).onclick = () => run('a'); $('#qf', body).onclick = () => run('f'); };
      start(); return () => { alive = false; };
    }
  };
  return xShell(root, 'Frasario ATC', 'Radiofonia standard · alfabeto fonetico · quiz', [['f', 'Frasi'], ['a', 'Alfabeto'], ['q', 'Quiz']], views);
}

/* --------------------------------- QUIZ ATPL --------------------------------- */
const QS = { PERF: 'Performance', WB: 'Peso e bilanciamento', MET: 'Meteorologia', NAV: 'Navigazione', PRV: 'Principi del volo', REG: 'Regolamenti', STR: 'Strumenti', COM: 'Comunicazioni' };
/* [materia, domanda, [risposta corretta, errate…], spiegazione] — le risposte vengono mescolate */
const QZ = [
  ['PERF', 'Con temperatura più alta (a pari pressione) la distanza di decollo…', ['aumenta', 'diminuisce', 'resta invariata', 'dipende solo dal vento'], 'Aria meno densa: meno portanza e meno spinta, quindi corsa più lunga.'],
  ['PERF', 'Cosa indica V1?', ["La velocità massima alla quale si può iniziare l'interruzione del decollo", 'La velocità di rotazione', 'La velocità minima di controllo a terra', 'La velocità di salita migliore'], "Oltre V1 il decollo prosegue anche con avaria motore."],
  ['PERF', 'A parità di condizioni, un peso maggiore fa la velocità di stallo…', ['aumentare', 'diminuire', 'restare uguale', 'azzerarsi'], 'Vs cresce con la radice quadrata del peso.'],
  ['PERF', 'Una quota di densità elevata comporta prestazioni…', ['peggiori', 'migliori', 'invariate', 'migliori solo in crociera'], 'Meno densità: meno portanza, meno spinta o potenza.'],
  ['PERF', 'Il vento in coda sul decollo rende la distanza richiesta…', ['maggiore', 'minore', 'uguale', 'minore solo con pista bagnata'], 'Serve più velocità al suolo per raggiungere la stessa velocità relativa.'],
  ['WB', 'Il baricentro si ottiene come…', ['momento totale ÷ peso totale', 'peso totale ÷ momento totale', 'peso × braccio medio', 'somma dei bracci'], 'CG = Σ(peso × braccio) / Σ peso.'],
  ['WB', 'Spostando un carico verso la coda, il baricentro…', ['si sposta indietro', 'si sposta in avanti', 'non cambia', 'si abbassa soltanto'], 'Il carico aggiunge momento a braccio maggiore.'],
  ['WB', 'Un baricentro troppo avanzato provoca…', ['Vs più alta e rotazione più difficile', 'minore stabilità longitudinale', 'maggiore autonomia', 'nessun effetto sul controllo'], "Più stabilità, ma meno efficacia dell'equilibratore."],
  ['WB', 'Il braccio è la distanza…', ['dal datum al baricentro del carico', 'tra le estremità alari', 'tra il CG e il suolo', 'tra ala e coda'], 'È la distanza orizzontale dal datum.'],
  ['WB', '100 kg a 2 m dal datum producono un momento di…', ['200 kg·m', '50 kg·m', '102 kg·m', '20 000 kg·m'], 'Momento = peso × braccio.'],
  ['MET', 'Il gradiente adiabatico secco è circa…', ['3 °C ogni 1000 ft', '1 °C ogni 1000 ft', '6 °C ogni 1000 ft', '0,5 °C ogni 1000 ft'], '≈ 9,8 °C/km.'],
  ['MET', 'Il QNH è la pressione…', ['ridotta al livello del mare con atmosfera standard', 'misurata sulla pista', 'sempre uguale a 1013,25 hPa', 'a 5500 m'], "Con QNH regolato l'altimetro indica l'altitudine sul mare."],
  ['MET', 'Nel METAR «BKN020» indica…', ['nubi 5-7 ottavi con base a 2000 ft', 'nubi 1-2 ottavi a 20 ft', 'cielo coperto a 200 ft', 'nubi sparse a 20 000 ft'], 'BKN = broken; 020 = 2000 ft.'],
  ['MET', 'Al passaggio di un fronte freddo (emisfero nord) il vento tipicamente…', ['ruota a destra e la temperatura scende', 'ruota a sinistra e la temperatura sale', 'resta invariato', 'cala senza ruotare'], 'Veering e calo termico.'],
  ['MET', "L'accumulo di ghiaccio è più probabile in nubi con temperature…", ['tra 0 e −20 °C', 'sopra +10 °C', 'sotto −40 °C', 'solo in cielo sereno'], 'Le gocce sopraffuse gelano a contatto con la struttura.'],
  ['NAV', 'Un miglio nautico equivale a…', ['1852 m', '1609 m', '1000 m', '1500 m'], ''],
  ['NAV', 'Rotta vera 090°, variazione 5° E: rotta magnetica?', ['085°', '095°', '090°', '175°'], 'Variation East, magnetic least.'],
  ['NAV', 'La linea più breve tra due punti sulla sfera è…', ["l'ortodromia", 'la lossodromia', 'il parallelo', "l'isogonica"], ''],
  ['NAV', 'Con vento da destra, per mantenere la rotta la prua va…', ['spostata a destra della rotta', 'spostata a sinistra', 'uguale alla rotta', 'opposta alla rotta'], 'Si corregge verso il vento.'],
  ['NAV', 'Un grado di latitudine corrisponde a circa…', ['60 NM', '30 NM', '111 NM', '1 NM'], "Un primo d'arco di meridiano = 1 NM."],
  ['PRV', 'La portanza è proporzionale a…', ['ρ · V² · S · CL', 'ρ · V · S', 'V · CL', 'V³'], ''],
  ['PRV', 'Lo stallo avviene…', ["all'angolo d'attacco critico, a qualsiasi velocità", 'solo a bassa velocità', 'solo a motore spento', 'solo con flap estesi'], ''],
  ['PRV', "Con l'aumento della velocità la resistenza indotta…", ['diminuisce', 'aumenta', 'resta costante', 'raddoppia'], 'Dipende dal coefficiente di portanza, che cala con V.'],
  ['PRV', 'In virata livellata a 60° di inclinazione il fattore di carico è…', ['2 g', '1,5 g', '3 g', '1 g'], 'n = 1 / cos φ.'],
  ['PRV', 'In virata a 60° la velocità di stallo aumenta di circa…', ['41 %', '20 %', '100 %', '10 %'], 'Vs cresce con √n: √2 ≈ 1,41.'],
  ['REG', 'I livelli di volo si riferiscono alla pressione…', ['1013,25 hPa', 'QNH', 'QFE', 'QFF'], ''],
  ['REG', 'Il codice transponder per emergenza generale è…', ['7700', '7600', '7500', '7000'], '7600: perdita radio; 7500: interferenza illecita.'],
  ['REG', 'In Europa, un IFR senza assegnazione ATC usa tipicamente lo squawk…', ['2000', '7000', '1200', '0000'], ''],
  ['REG', 'La frequenza VHF internazionale di emergenza è…', ['121,5 MHz', '122,8 MHz', '118,0 MHz', '123,45 MHz'], ''],
  ['REG', 'Gli indicatori ICAO degli aeroporti italiani iniziano con…', ['LI', 'EI', 'LF', 'LE'], ''],
  ['STR', "L'altimetro barometrico misura…", ['la pressione statica', 'la pressione dinamica', 'la densità', 'la temperatura'], ''],
  ['STR', "L'anemometro si basa sulla differenza tra…", ['pressione totale e statica', 'statica e densità', 'totale e temperatura', 'dinamica e quota'], ''],
  ['STR', 'Il variometro indica…', ['la variazione della pressione statica nel tempo', 'la velocità orizzontale', "l'assetto", 'la temperatura'], ''],
  ['STR', "L'orizzonte artificiale sfrutta…", ['la rigidità giroscopica', 'il tubo di Pitot', 'la bussola', 'la pressione statica'], ''],
  ['STR', 'Il TCAS fornisce…', ['avvisi di traffico (TA) e di risoluzione (RA)', 'avvisi di terreno', 'dati meteo', 'il calcolo del carburante'], ''],
  ['COM', '«Wilco» significa…', ['ho capito e eseguirò', 'ripeti', 'negativo', 'attendi'], ''],
  ['COM', '«Mayday» si pronuncia…', ['tre volte', 'una volta', 'due volte', 'quattro volte'], 'Mayday, Mayday, Mayday.'],
  ['COM', '«Pan-Pan» segnala…', ['urgenza', 'pericolo grave e imminente', 'cambio frequenza', 'fine trasmissione'], ''],
  ['COM', 'Il numero 9 in radiotelefonia si dice…', ['NIN-er', 'NINE', 'NYNE', 'NOWN'], ''],
  ['COM', '«Affirm» significa…', ['sì', 'no', 'ripeti', 'attendi'], '']
];
function buildQuiz(root) {
  const ST = LS.get('ipad.quiz', {});
  const views = {
    q: body => {
      const start = () => {
        body.innerHTML = `<div class="card" style="max-width:520px"><h3>Nuova sessione</h3><label>Materia<select id="qM"><option value="">Tutte</option>${Object.entries(QS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><button class="btn wide" id="qGo">Avvia (10 domande)</button></div>`;
        $('#qGo', body).onclick = () => run($('#qM', body).value);
      };
      const run = m => {
        const set = QZ.filter(q => !m || q[0] === m).sort(() => Math.random() - .5).slice(0, 10); let i = 0, ok = 0;
        const next = () => {
          if (i >= set.length) { body.innerHTML = `<div class="card" style="max-width:520px"><h3>Sessione conclusa</h3><p class="sub">Punteggio: ${ok} / ${set.length}</p><button class="btn wide" id="qAg">Nuova sessione</button></div>`; $('#qAg', body).onclick = start; return; }
          const [s, t, o, ex] = set[i], opts = o.map((x, k) => [x, k === 0]).sort(() => Math.random() - .5);
          body.innerHTML = `<div class="card qq" style="max-width:720px"><p class="sub">${QS[s]} · domanda ${i + 1} di ${set.length}</p><h2>${vfEsc(t)}</h2><div class="qopts">${opts.map(([x]) => `<button class="btn ghost">${vfEsc(x)}</button>`).join('')}</div><p class="sub" id="qEx"></p></div>`;
          $$('.qopts button', body).forEach((b, k) => b.onclick = () => {
            const good = opts[k][1]; ST[s] = ST[s] || [0, 0]; ST[s][1]++; if (good) { ST[s][0]++; ok++; } LS.set('ipad.quiz', ST);
            $$('.qopts button', body).forEach((x, j) => { x.disabled = true; if (opts[j][1]) x.classList.add('good'); }); if (!good) b.classList.add('bad');
            $('#qEx', body).innerHTML = `${good ? 'Esatto.' : 'Non esatto.'} ${vfEsc(ex)} <button class="btn" id="qNx">Avanti</button>`; $('#qNx', body).onclick = () => { i++; next(); };
          });
        };
        next();
      };
      start();
    },
    s: (body, again) => {
      const T = Object.values(ST).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
      body.innerHTML = `<div class="card" style="max-width:720px"><h3>Statistiche per materia</h3><p class="sub">${T[1] ? `Totale: ${T[0]} / ${T[1]} (${Math.round(T[0] / T[1] * 100)}%)` : 'Nessuna risposta ancora.'}</p>${Object.entries(QS).map(([k, n]) => { const v = ST[k] || [0, 0], p = v[1] ? Math.round(v[0] / v[1] * 100) : 0; return `<div style="margin:12px 0"><div class="res" style="padding:0"><div><span>${n}</span><b>${v[1] ? `${v[0]}/${v[1]} · ${p}%` : '—'}</b></div></div><div class="xbar"><i style="width:${p}%"></i></div></div>`; }).join('')}<button class="btn ghost" id="qRs">Azzera statistiche</button></div>`;
      $('#qRs', body).onclick = () => { Object.keys(ST).forEach(k => delete ST[k]); LS.set('ipad.quiz', ST); again(); };
    }
  };
  return xShell(root, 'Quiz ATPL', `${QZ.length} domande a risposta multipla`, [['q', 'Quiz'], ['s', 'Statistiche']], views);
}

/* -------------------------------- PROMEMORIA --------------------------------- */
