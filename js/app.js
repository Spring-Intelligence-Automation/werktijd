/* Werktijd-enquête: de pagina zelf. Zoveel mogelijk taken in software, van groot naar klein. Bewaren gaat via js/opslag.js. */
(() => {
  const L = window.LIJSTEN;
  const SLEUTEL = 'werktijd-v1';
  /* MAX is alleen een technische grens; voor de respondent is er geen limiet */
  const MIN = 1, MAX = 200, WEKEN_PER_MAAND = 4.33;
  /* er is geen minimum: niet voor het aantal taken en niet voor het deel van de werkweek (besluit Beau, 08-12) */
  const JUICH = ['Mooi, die staat erin.', 'Lekker bezig.', 'Weer een stuk van je week in beeld.', 'Dat gaat hard.', 'Top, door naar de volgende.', 'Je bent goed op dreef.', 'Kijk die ring groeien.'];
  const PAAR = { Lezen: 'Schrijven', Schrijven: 'Lezen', Uploaden: 'Downloaden', Downloaden: 'Uploaden' };
  const VRAAG = { Lezen: 'Lees', Schrijven: 'Schrijf', Uploaden: 'Upload', Downloaden: 'Download' };
  const WERKWOORD = { Lezen: 'lees', Zoeken: 'zoek', Schrijven: 'schrijf', Aanmaken: 'maak aan', Bewerken: 'bewerk', Verwerken: 'verwerk', Ontwerpen: 'ontwerp', Kopiëren: 'kopieer', Versturen: 'verstuur', Overleggen: 'overleg', Uploaden: 'upload', Downloaden: 'download', Verwijderen: 'verwijder', Archiveren: 'archiveer' };
  const UITLEG = {
    Lezen: 'Bekijken, begrijpen, beoordelen of vergelijken',
    Zoeken: 'Informatie, een bestand of een record opzoeken',
    Schrijven: 'Tekst of gegevens intikken: velden, formules, berichten',
    Aanmaken: 'Iets nieuws beginnen: een record, document, map of afspraak',
    Bewerken: 'Iets bestaands aanpassen, bijwerken of opmaken',
    Verwerken: 'Iets afhandelen dat binnenkomt: een factuur, expense of aanvraag',
    Ontwerpen: 'Tekenen, modelleren of vormgeven: een plattegrond, 3D-model of brochure',
    Kopiëren: 'Gegevens overnemen van de ene plek naar de andere',
    Versturen: 'Mailen, delen of doorsturen naar iemand',
    Overleggen: 'Vergaderen of afstemmen, bijvoorbeeld in Teams',
    Uploaden: 'Ergens wegzetten zonder iets te veranderen',
    Downloaden: 'Ergens ophalen zonder er iets mee te doen',
    Verwijderen: 'Opruimen, weggooien of opschonen',
    Archiveren: 'Opbergen in het dossier of archief, op de vaste plek',
  };
  const FACTOR = Object.fromEntries(L.perioden.map(p => [p.naam, p.factor]));
  const ICOON = {
    bewerk: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    kopie: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    weg: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/></svg>',
  };

  const $ = id => document.getElementById(id);
  const AI_OUD = ['Claude', 'ChatGPT', 'Copilot'];
  /* de onderwerpen waar iedereen langs loopt (site/onderwerpen.js). Een voorbeeld dat niet in de lijsten past laten we weg. */
  const THEMAS = (() => {
    const ruw = Array.isArray(window.ONDERWERPEN) ? window.ONDERWERPEN : [], uit = [];
    for (const o of ruw) {
      if (!o || !o.id || !o.naam || o.vrij) continue;
      const sys = (o.sys || []).filter(s => L.systemen.includes(s)); if (!sys.length) continue;
      const voorbeelden = (o.voorbeelden || []).filter(v => v && v.naam && L.activiteiten.includes(v.act) && (v.sys ? sys.includes(v.sys) : true) && (v.typ ? typeof v.typ === 'string' && !!v.typ.trim() : (v.sys ? [v.sys] : sys).every(s => (L.subonderwerpen[s] || []).includes(v.sub))));
      /* de taak die er logisch op volgt, zoals notulen na een overleg */
      const w = o.vervolg, vervolg = w && w.naam && w.sub && L.activiteiten.includes(w.act)
        ? { naam: w.naam, act: w.act, sub: String(w.sub), eenheid: w.eenheid === 'uur' ? 'uur' : 'keer', sys: (w.sys || []).filter(s => L.systemen.includes(s)) } : null;
      uit.push({ id: String(o.id), naam: o.naam, vraag: o.vraag || o.naam, sys, ander: o.ander || '', voorbeelden, vervolg, vrij: false });
    }
    const vrij = ruw.find(o => o && o.vrij) || {};
    uit.push({ id: String(vrij.id || 'open'), naam: vrij.naam || (uit.length ? 'Open invulling' : 'Je taken'), vraag: vrij.vraag || 'Welke terugkerende taken kosten je tijd?', sys: [], ander: '', voorbeelden: [], vrij: true });
    return uit;
  })();
  const el = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e; };
  const getal = s => parseFloat(String(s).replace(',', '.'));
  const nl = (n, d = 1) => n.toLocaleString('nl-NL', { maximumFractionDigits: d });
  const smal = () => matchMedia('(max-width:760px)').matches;
  /* tijd opgeven kan op drie manieren: een aantal keer met de tijd per keer (eenheid = 'keer', de standaard), of uren of minuten in totaal */
  function leegConcept() { return { act: '', sys: '', sysAnders: '', sub: '', subAnders: '', uren: '', eenheid: 'keer', periode: '', duur: '', duurEenheid: 'minuten', ai: '', zin: '' }; }
  const VOORINGEVULD = ['eenheid', 'duurEenheid'];
  function beginStaat() { return { profiel: { bu: '', buAnders: false, rol: '', uren: '', dagen: '', naam: '' }, regels: [], concept: leegConcept(), bewerkt: null, opzij: null, voorstel: null, laatste: null, programmas: [], thema: 0, themaMax: 0, mijlpalen: [], haltes: 0, gevraagd: false, extra: '', gemeld: false, bevestigd: false, scherm: 'welkom' }; }
  const heeftInhoud = d => !!d && Object.entries(d).some(([k, v]) => !VOORINGEVULD.includes(k) && String(v).trim());

  /* ?opnieuw=1 in de link begint schoon op dit apparaat; bedoeld voor een demo of een nieuwe testronde. Niet in de link voor de organisatie zetten. */
  try {
    const p = new URLSearchParams(location.search);
    if (p.has('opnieuw')) { localStorage.removeItem(SLEUTEL); p.delete('opnieuw'); const q = p.toString(); history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); }
  } catch { /* geen opslag of geen geschiedenis: gewoon doorgaan */ }
  let staat = laad() || beginStaat();
  let actief = null, geprobeerd = false;

  /* ---------- bewaren ---------- */
  function laad() {
    try {
      const s = JSON.parse(localStorage.getItem(SLEUTEL));
      if (!s || !s.profiel || !Array.isArray(s.regels)) return null;
      const b = beginStaat();
      s.profiel = { ...b.profiel, ...s.profiel }; s.profiel.buAnders = !!s.profiel.buAnders;
      /* de lijsten kunnen sinds het bewaren zijn gewijzigd: een keuze die niet meer bestaat, vragen we opnieuw */
      if (!s.profiel.buAnders && !L.bus.includes(s.profiel.bu)) s.profiel.bu = '';
      if (!L.rollen.includes(s.profiel.rol)) s.profiel.rol = '';
      /* een programma dat niet meer in de lijst staat wordt een eigen programma; de AI-assistenten waren tot 8-12 een programma */
      const naarEigen = r => { if (r.sys && r.sys !== 'Anders' && !L.systemen.includes(r.sys)) { if (AI_OUD.includes(r.sys) && !r.ai) r.ai = 'ja'; r.sysAnders = r.sys; r.sys = 'Anders'; if (r.sub !== 'Anders') { r.subAnders = r.sub; r.sub = 'Anders'; } } return r; };
      /* een taak zonder eenheid komt uit de tijd dat alleen uren konden; een zin waar nog niets in staat begint met de standaard (keer) */
      const oudConcept = r => ({ ...leegConcept(), eenheid: 'uur', ...r });
      s.regels = s.regels.filter(r => r && r.id && r.act).map(r => naarEigen(oudConcept(r)));
      for (const r of s.regels) if (r.thema === 'overig') r.thema = 'open';   /* het vrije onderwerp heette tot 14-12 Overig */
      s.concept = naarEigen(oudConcept(s.concept || {})); if (!heeftInhoud(s.concept)) s.concept = leegConcept();
      s.opzij = s.opzij ? oudConcept(s.opzij) : null;
      s.voorstel = s.voorstel || null; s.laatste = s.laatste || null; delete s.rest; s.gemeld = !!s.gemeld; s.gevraagd = !!s.gevraagd; s.haltes = typeof s.haltes === 'number' ? s.haltes : null; s.mijlpalen = Array.isArray(s.mijlpalen) ? s.mijlpalen : null;   /* null: oude opslag, stil bijwerken */ s.extra = typeof s.extra === 'string' ? s.extra : '';
      s.programmas = Array.isArray(s.programmas) ? s.programmas.filter(x => typeof x === 'string' && x.trim()) : []; s.bevestigd = !!s.bevestigd;
      /* de onderwerpen: wie al taken had uit de tijd vóór de onderwerpen hoeft ze niet alsnog langs en begint bij het vrije deel */
      const oud = typeof s.thema !== 'number', laatste = THEMAS.length - 1;
      s.themaMax = oud ? (s.regels.length ? laatste : 0) : Math.min(laatste, Math.max(0, Math.round(+s.themaMax) || 0));
      s.thema = oud ? s.themaMax : Math.min(s.themaMax, Math.max(0, Math.round(s.thema) || 0));
      if (s.scherm === 'programmas') s.scherm = 'bouw';
      delete s.vervolgVoor;
      if (!s.regels.some(r => r.id === s.bewerkt)) { s.bewerkt = null; if (s.opzij) { s.concept = s.opzij; s.opzij = null; } }
      return s;
    } catch { return null; }
  }
  let statusTimer;
  function toonStatus(tekst, blijf) {
    const s = $('status'); s.textContent = tekst; s.classList.toggle('zicht', !!tekst);
    clearTimeout(statusTimer); if (!blijf) statusTimer = setTimeout(() => s.classList.remove('zicht'), 1600);
  }
  /* met Supabase ingericht komt de status van de wolk; zonder blijft alles op dit apparaat */
  const OPSLAG_TEKST = { bezig: 'Bewaren…', bewaard: 'Bewaard', offline: 'Offline. We bewaren het zodra je weer verbinding hebt.', fout: 'Bewaren lukt nu niet. Je antwoorden staan wel op dit apparaat.', gesloten: 'De enquête is gesloten.', geen_toegang: 'Deze link klopt niet. Vraag een nieuwe link.' };
  const wolk = () => !!(window.Opslag && window.Opslag.actief);
  if (window.Opslag && Opslag.opStatus) Opslag.opStatus(s => toonStatus(OPSLAG_TEKST[s] || '', s !== 'bewaard' && s !== 'bezig'));
  function bewaar(toon = true) {
    /* de onderwerpen waar de respondent is geweest; een onderwerp zonder taak is dan bewust overgeslagen */
    staat.bezocht = ['bouw', 'controle', 'spiegel'].includes(staat.scherm) || staat.regels.length || staat.themaMax > 0 ? THEMAS.slice(0, (staat.themaMax || 0) + 1).map(t => t.id) : [];
    try { localStorage.setItem(SLEUTEL, JSON.stringify(staat)); } catch { /* privévenster of vol: de wolk kan nog wel */ }
    if (wolk()) Opslag.plan(staat); else if (toon) toonStatus('Bewaard');
  }

  /* ---------- ongedaan maken ---------- */
  let toastTimer, terugNaar = null;
  const foto = () => JSON.stringify({ regels: staat.regels, concept: staat.concept, bewerkt: staat.bewerkt, opzij: staat.opzij });
  function toast(tekst, vorige) {
    terugNaar = vorige; $('toast-tekst').textContent = tekst; $('toast').hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; terugNaar = null; }, 7000);
  }
  $('toast-knop').addEventListener('click', () => {
    if (!terugNaar) return;
    Object.assign(staat, JSON.parse(terugNaar)); terugNaar = null; $('toast').hidden = true; clearTimeout(toastTimer);
    actief = null; geprobeerd = false; bewaar(); tekenBouw();
  });

  /* ---------- rekenen ---------- */
  /* werkdagen per week van de respondent; zonder geldig antwoord vijf */
  const werkdagen = () => { const g = getal(staat.profiel.dagen); return g >= 1 && g <= 7 ? g : 5; };
  function urenMaand(r) {
    /* de factor voor per dag (21) gaat uit van vijf werkdagen per week */
    const n = getal(r.uren) || 0, f = r.periode === 'per dag' ? (FACTOR[r.periode] || 0) * werkdagen() / 5 : FACTOR[r.periode] || 0;
    /* zelfde volgorde als opslag.js en de database: eerst vermenigvuldigen, dan één keer delen */
    if (r.eenheid === 'minuten') return n * f / 60;
    if (r.eenheid === 'keer') { const du = getal(r.duur) || 0; return n * f * du / (r.duurEenheid === 'uur' ? 1 : 60); }
    return n * f;
  }
  /* de invoer zoals de respondent hem gaf, voor op het kaartje */
  function tijdTekst(r) {
    const kort = e => e === 'minuten' ? 'min' : 'uur';
    if (r.eenheid === 'keer') return r.uren + ' keer ' + r.periode + ', ' + r.duur + ' ' + kort(r.duurEenheid) + ' per keer';
    return r.uren + ' ' + kort(r.eenheid) + ' ' + r.periode;
  }
  const totaal = () => staat.regels.reduce((s, r) => s + urenMaand(r), 0);
  /* de werkmaand dient alleen om een te ruime schatting op te merken; een percentage tonen we niet, volledigheid is geen doel */
  const werkMaand = () => (getal(staat.profiel.uren) || 0) * WEKEN_PER_MAAND;
  /* de lengte van een eigen werkdag: werkuren per week gedeeld door werkdagen per week (36 uur over 5 dagen = 7,2); zonder werkuren acht */
  const urenPerWerkdag = () => { const u = getal(staat.profiel.uren) || 0; return u > 0 ? u / werkdagen() : 8; };
  const teRuim = () => { const m = werkMaand(); return m > 0 && totaal() > m * 1.05; };
  const perWeek = () => totaal() / WEKEN_PER_MAAND;
  const dekking = () => { const m = werkMaand(); return m ? totaal() / m * 100 : 0; };
  const uurTekst = u => nl(u, u < 10 ? 1 : 0);
  /* de eigen omschrijving is optioneel; zonder omschrijving maken we zelf een titel, zoals "Opportunity aanmaken" */
  const titel = r => (r.zin || '').trim() || (r.act === 'Overleggen' ? subNaam(r) : subNaam(r) + ' ' + String(r.act).toLowerCase());
  const sysNaam = r => r.sys === 'Anders' ? r.sysAnders.trim() : r.sys;
  const subNaam = r => r.sub === 'Anders' ? r.subAnders.trim() : r.sub;
  const GRENS = { uur: 200, minuten: 600, keer: 1000 };
  const urenGoed = d => { const u = getal(d.uren); return u > 0 && u <= (GRENS[d.eenheid] || 200); };
  const duurGoed = d => { if (d.eenheid !== 'keer') return true; const u = getal(d.duur); return u > 0 && u <= (GRENS[d.duurEenheid] || 600); };
  function ontbreekt(d) {
    const o = [];
    if (!d.act) o.push(['act', 'wat je doet']);
    if (!sysNaam(d)) o.push([d.sys === 'Anders' ? 'sysAnders' : 'sys', 'het programma']);
    if (!subNaam(d)) o.push([d.sub === 'Anders' ? 'subAnders' : 'sub', d.sub === 'Anders' && d.subStam ? 'met wie' : 'het onderwerp']);
    if (!urenGoed(d)) o.push(['uren', d.eenheid === 'keer' ? 'hoe vaak' : d.eenheid === 'minuten' ? 'de minuten' : 'de uren']);
    if (!d.periode) o.push(['periode', 'de periode']);
    if (!duurGoed(d)) o.push(['duur', 'de tijd per keer']);
    if (d.ai !== 'ja' && d.ai !== 'nee') o.push(['ai', 'met of zonder AI']);
    return o;
  }
  const geldig = d => !ontbreekt(d).length;

  /* ---------- schermen ---------- */
  /* elk scherm heeft een vorige, tot aan het voorblad; de terugknop van de browser volgt dezelfde weg */
  const SCHERMEN = ['welkom', 'start', 'bouw', 'controle', 'spiegel'];
  const VORIGE = { start: 'welkom', bouw: 'start', controle: 'bouw', spiegel: 'controle' };
  let eersteScherm = true;
  /* het voorblad is een uitleg in een paar stappen; je klikt erdoorheen en de terugknop gaat een stap terug */
  const W_STAPPEN = [...document.querySelectorAll('#scherm-welkom .w-stap')], W_N = W_STAPPEN.length;
  let wStap = 1;
  const klemStap = n => Math.min(W_N, Math.max(1, Math.round(+n) || 1));
  function tekenWelkom(richting) {
    W_STAPPEN.forEach((s, i) => { s.style.setProperty('--kant', richting ? Math.sign(richting) : 0); s.classList.toggle('aan', i === wStap - 1); });
    [...$('w-stippen').children].forEach((b, i) => { b.classList.toggle('aan', i === wStap - 1); b.classList.toggle('gehad', i < wStap - 1); if (i === wStap - 1) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('w-teller').textContent = wStap + ' van ' + W_N;
    $('w-verder').classList.toggle('uit', wStap === W_N); $('welkom-knop').classList.toggle('uit', wStap !== W_N);
    $('terug').hidden = wStap === 1; $('terug').title = 'Terug naar de vorige stap van de uitleg';
  }
  function naarStap(n, viaGeschiedenis) {
    n = klemStap(n); if (n === wStap) return;
    const richting = n - wStap; wStap = n;
    try { if (!viaGeschiedenis) history.pushState({ scherm: 'welkom', stap: n }, ''); } catch { /* zonder geschiedenis werken de knoppen nog */ }
    tekenWelkom(richting); scrollTo({ top: 0 });
  }
  for (let i = 1; i <= W_N; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'w-stip'; b.setAttribute('aria-label', 'Stap ' + i + ' van ' + W_N); b.addEventListener('click', () => naarStap(i)); $('w-stippen').append(b); }
  $('w-verder').addEventListener('click', () => { const had = document.activeElement === $('w-verder'); naarStap(wStap + 1); if (had && wStap === W_N) $('welkom-knop').focus(); });
  /* de pagina over gegevens hoort niet bij de vaste volgorde: hij is vanaf elk scherm te openen en je keert terug waar je was */
  let gegevensOpen = false;
  function toonGegevens(viaGeschiedenis) {
    try { if (!viaGeschiedenis && (history.state || {}).scherm !== 'gegevens') history.pushState({ scherm: 'gegevens' }, ''); } catch { /* zonder geschiedenis werkt de knop nog */ }
    gegevensOpen = true; sluitLijst(); verbergWolkje(); clearTimeout(stilTimer);
    for (const s of SCHERMEN.concat('gegevens')) $('scherm-' + s).hidden = s !== 'gegevens';
    $('terug').hidden = false; $('terug').title = 'Terug naar de enquête'; $('geluid-knop').hidden = true; $('profiel-chip').hidden = true; $('toast').hidden = true;
    /* het kenmerk van je inzending, om verwijdering te kunnen vragen; bestaat pas als er iets is verstuurd */
    let kenmerk = ''; try { kenmerk = (JSON.parse(localStorage.getItem('werktijd-inzending')) || {}).id || ''; } catch { /* geen opslag */ }
    $('g-kenmerk').textContent = wolk() && kenmerk ? kenmerk : 'Je hebt nog niets naar ons verstuurd.'; $('g-kopieer').hidden = !(wolk() && kenmerk); $('g-kenmerk-blok').classList.toggle('leeg', !(wolk() && kenmerk));
    scrollTo({ top: 0 });
  }
  function toon(scherm, viaGeschiedenis) {
    if (scherm === 'gegevens') return toonGegevens(viaGeschiedenis);
    gegevensOpen = false; $('scherm-gegevens').hidden = true;
    try {
      const plek = scherm === 'welkom' ? { scherm, stap: wStap } : { scherm };
      if (eersteScherm) history.replaceState(plek, '');
      else if (!viaGeschiedenis && (history.state || {}).scherm !== scherm) history.pushState(plek, '');
    } catch { /* geen geschiedenis beschikbaar: de knop in de pagina werkt nog wel */ }
    eersteScherm = false;
    staat.scherm = scherm; bewaar(false); sluitLijst();
    $('terug').hidden = !VORIGE[scherm];
    $('geluid-knop').hidden = scherm !== 'bouw';
    stilTeller = 0; verbergWolkje(); planStil();
    $('terug').title = { start: 'Terug naar de uitleg', bouw: staat.thema > 0 ? 'Terug naar het vorige onderwerp' : 'Terug naar je gegevens', controle: 'Terug naar je taken', spiegel: 'Terug naar de controle' }[scherm] || '';
    $('toast').hidden = true; terugNaar = null;
    for (const s of SCHERMEN) $('scherm-' + s).hidden = s !== scherm;
    tekenChip();
    if (scherm === 'welkom') tekenWelkom(0);
    if (scherm === 'start') tekenStart();
    /* een zin waar je mee bezig was pakken we weer op; een lege zin laten we met rust, de voorbeelden wijzen de weg */
    if (scherm === 'bouw') { tekenBouw(); if (!staat.bewerkt && staat.regels.length < MAX && heeftInhoud(staat.concept)) ga(eersteLege()); }
    if (scherm === 'controle') tekenControle();
    if (scherm === 'spiegel') tekenSpiegel();
    scrollTo({ top: 0 });
  }
  function tekenChip() {
    const p = staat.profiel, c = $('profiel-chip');
    c.hidden = staat.scherm === 'start' || staat.scherm === 'welkom' || !p.bu;
    c.textContent = p.bu.trim() + ' · ' + p.rol;
  }
  $('profiel-chip').addEventListener('click', () => toon('start'));
  document.querySelectorAll('[data-gegevens]').forEach(k => k.addEventListener('click', () => toon('gegevens')));
  $('g-terug').addEventListener('click', () => toon(staat.scherm));
  $('g-kopieer').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('g-kenmerk').textContent); $('g-kopieer').textContent = 'Gekopieerd'; } catch { /* dan selecteert de respondent het zelf */ } });
  const tekenGeluid = () => { const g = $('geluid-knop'), a = Feest.geluidAan(); g.classList.toggle('aan', a); g.setAttribute('aria-pressed', a); g.lastChild.textContent = a ? 'Geluid aan' : 'Geluid uit'; };
  $('geluid-knop').addEventListener('click', () => { Feest.zetGeluid(!Feest.geluidAan()); tekenGeluid(); });
  tekenGeluid();
  $('terug').addEventListener('click', () => { if (gegevensOpen) return toon(staat.scherm); if (staat.scherm === 'welkom') return naarStap(wStap - 1); if (staat.scherm === 'start') wStap = W_N;   /* vanaf je gegevens kom je terug op de laatste stap van de uitleg */
    if (staat.scherm === 'bouw' && staat.bewerkt) stopBewerken();
    if (staat.scherm === 'bouw' && staat.thema > 0) return naarThema(staat.thema - 1);   /* op het takenscherm eerst een onderwerp terug */
    toon(VORIGE[staat.scherm] || 'welkom'); });
  addEventListener('popstate', e => {
    let doel = e.state && e.state.scherm; if (!doel || !$('scherm-' + doel)) return;
    if (doel === 'gegevens') return toon('gegevens', true);
    if (doel === 'welkom') { const n = klemStap(e.state.stap); if (staat.scherm === 'welkom' && !gegevensOpen) return naarStap(n, true); wStap = n; }
    if (gegevensOpen && doel === staat.scherm) return toon(doel, true);
    /* nooit een scherm tonen dat nog niet kan: zonder gegevens naar start, zonder genoeg taken naar de taken */
    if (doel !== 'welkom' && doel !== 'start' && startFout()) doel = 'start';
    else if ((doel === 'controle' || doel === 'spiegel') && staat.regels.length < MIN) doel = 'bouw';
    else if (doel === 'spiegel' && !staat.bevestigd) doel = 'controle';
    if (doel !== staat.scherm) toon(doel, true);
  });

  /* ---------- start ---------- */
  function startFout() {
    const p = staat.profiel, u = getal(p.uren), dg = getal(p.dagen);
    if (!p.bu.trim()) return p.buAnders ? ['Vul in bij welke Business Unit je werkt.', 'p-bu-anders'] : ['Kies eerst je Business Unit.', 'p-bu'];
    if (!p.rol) return ['Kies eerst je rol.', 'p-rol'];
    if (!(u >= 1 && u <= 80)) return ['Vul je werkuren per week in, tussen 1 en 80.', 'p-uren'];
    if (!(dg >= 1 && dg <= 7)) return ['Vul in op hoeveel dagen per week je werkt, tussen 1 en 7.', 'p-dagen'];
    return null;
  }
  function tekenStart() {
    const p = staat.profiel;
    $('p-bu').textContent = p.buAnders ? 'Anders, namelijk …' : p.bu; $('p-rol').textContent = p.rol;
    $('p-bu-anders-veld').hidden = !p.buAnders; if (p.buAnders && $('p-bu-anders').value !== p.bu) $('p-bu-anders').value = p.bu;
    if ($('p-uren').value !== p.uren) $('p-uren').value = p.uren;
    if ($('p-dagen').value !== p.dagen) $('p-dagen').value = p.dagen;
    if ($('p-naam').value !== p.naam) $('p-naam').value = p.naam;
    $('start-knop').classList.toggle('dof', !!startFout());
    $('start-knop').textContent = staat.regels.length || heeftInhoud(staat.concept) ? 'Verder waar je was' : 'Verder';
    $('wis-knop').hidden = !(staat.regels.length || heeftInhoud(staat.concept));
    if (!startFout()) $('start-melding').textContent = '';
  }
  $('p-bu').addEventListener('click', e => openLijst(e.currentTarget, L.bus.map(w => ({ w })).concat({ w: 'Anders', t: 'Anders, namelijk …' }), (w, getypt) => {
    const p = staat.profiel;
    if (w === 'Anders') { if (!p.buAnders) p.bu = ''; p.buAnders = true; if (getypt) p.bu = getypt; bewaar(); tekenStart(); $('p-bu-anders').focus(); return; }
    p.bu = w; p.buAnders = false; bewaar(); tekenStart(); if (!p.rol) $('p-rol').click();
  }, { zoek: true }));
  $('p-bu-anders').addEventListener('input', e => { staat.profiel.bu = e.target.value.slice(0, 120); bewaar(false); tekenStart(); });
  $('p-rol').addEventListener('click', e => openLijst(e.currentTarget, L.rollen.map(w => ({ w })), w => { staat.profiel.rol = w; bewaar(); tekenStart(); $('p-uren').focus(); $('p-uren').select(); }, {}));
  $('p-uren').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^0-9.,]/g, '').slice(0, 5); staat.profiel.uren = e.target.value; bewaar(false); tekenStart(); });
  $('p-dagen').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^0-9.,]/g, '').slice(0, 3); staat.profiel.dagen = e.target.value; bewaar(false); tekenStart(); });
  $('p-naam').addEventListener('input', e => { staat.profiel.naam = e.target.value; bewaar(false); });
  $('welkom-knop').addEventListener('click', () => toon(startFout() ? 'start' : 'bouw'));
  for (const id of ['p-bu-anders', 'p-uren', 'p-dagen', 'p-naam']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('start-knop').click(); });
  $('start-knop').addEventListener('click', () => {
    const fout = startFout();
    if (!fout) return toon('bouw');
    $('start-melding').textContent = fout[0];
    const veld = $(fout[1]); if (veld.tagName === 'INPUT') { veld.focus(); veld.select(); } else veld.click();
  });
  $('wis-knop').addEventListener('click', () => {
    if (!confirm('Alles wissen? Je regels en je gegevens verdwijnen van dit apparaat.')) return;
    staat = beginStaat(); actief = null; geprobeerd = false; bewaar(false); tekenStart();
  });

  /* ---------- altijd een doel dichtbij: de volgende halte van de toren of de volgende medaille ---------- */
  const blokkenNu = () => [...staat.regels].reverse().map(r => ({ id: r.id, kleur: Beeld.kleur(sysNaam(r)), letters: Beeld.letters(sysNaam(r)), uren: urenMaand(r) }));
  function volgendDoel() {
    const halte = Elfje.volgende(blokkenNu()), n = staat.regels.length;
    const medaille = [[1, 'je eerste medaille'], [5, 'de medaille voor vijf taken'], [10, 'de medaille voor tien taken'], [20, 'de medaille voor twintig taken']].find(x => n < x[0]);
    const doel = medaille && medaille[0] - n <= halte.blokken ? { n: medaille[0] - n, naam: medaille[1] } : { n: halte.blokken, naam: halte.naam };
    return 'Nog ' + (doel.n === 1 ? 'één taak' : doel.n + ' taken') + ' tot ' + doel.naam;
  }
  function tekenVolgende() { $('volgende').textContent = volgendDoel(); }

  /* ---------- mijlpalen: medailles die je verdient tijdens het invullen ---------- */
  const MIJLPALEN = [
    { id: 'eerste', kort: '1', naam: 'Eerste taak', tekst: 'De eerste staat erin. Zo gaat het verder.', haal: () => staat.regels.length >= 1 },
    { id: 'vijf', kort: '5', naam: 'Vijf taken', tekst: 'Vijf taken staan erin.', haal: () => staat.regels.length >= 5 },
    { id: 'breed', kort: '4×', naam: 'Vier programma’s', tekst: 'Je werk staat er nu breed in.', haal: () => aantallen().size >= 4 },
    { id: 'tien', kort: '10', naam: 'Tien taken', tekst: 'Tien taken in beeld. Mooi werk.', groot: true, haal: () => staat.regels.length >= 10 },
    { id: 'week25', kort: '25%', naam: 'Kwart van je week', tekst: 'Een kwart van je werkweek staat erin.', groot: true, haal: () => dekking() >= 25 },
    { id: 'langs', kort: '✓', naam: 'Alles langs geweest', tekst: 'Je bent alle onderwerpen langs geweest.', groot: true, haal: () => THEMAS.length > 1 && staat.themaMax >= THEMAS.length - 1 && staat.regels.length >= 3 },
    { id: 'twintig', kort: '20', naam: 'Twintig taken', tekst: 'Twintig taken. Hier hebben we veel aan.', groot: true, haal: () => staat.regels.length >= 20 },
    { id: 'week50', kort: '50%', naam: 'Halve werkweek', tekst: 'De helft van je week staat erin.', groot: true, haal: () => dekking() >= 50 },
    { id: 'week100', kort: '100%', naam: 'Hele werkweek', tekst: 'Je hele werkweek in beeld. Indrukwekkend.', groot: true, haal: () => dekking() >= 95 },
  ];
  function tekenMedailles(nieuw = []) {
    const doos = $('medailles'); doos.textContent = '';
    for (const m of MIJLPALEN) {
      const heeft = (staat.mijlpalen || []).includes(m.id);
      const e = el('span', 'medaille' + (heeft ? ' behaald' : '') + (nieuw.includes(m.id) ? ' nieuw' : ''), m.kort);
      e.title = m.naam + (heeft ? ': behaald' : ': nog te halen'); doos.append(e);
    }
  }
  /* nieuw gehaalde mijlpalen vieren; wat al gevierd is komt niet terug, ook niet na herladen of na het weghalen van een taak */
  function vierMijlpalen() {
    const nieuw = MIJLPALEN.filter(m => !staat.mijlpalen.includes(m.id) && m.haal());
    if (!nieuw.length) return 0;
    staat.mijlpalen.push(...nieuw.map(m => m.id)); bewaar(false); tekenMedailles(nieuw.map(m => m.id));
    for (const m of [...nieuw].sort((x, y) => !!y.groot - !!x.groot)) Feest.banner(m);
    if (nieuw.some(m => m.groot)) setTimeout(() => Beeld.confetti([...aantallen().keys()].map(Beeld.kleur).concat(Beeld.FEEST)), 250);
    return nieuw.some(m => m.groot) ? 2 : 1;
  }

  /* ---------- ideeën: onderwerpen in je eigen programma's waar nog geen taak voor staat ---------- */
  let huidigeIdeeen = [];
  function ideeen(max) {
    const tel = aantallen(), uit = [];
    const vrij = themaProgrammas().filter(p => L.systemen.includes(p) && (L.subonderwerpen[p] || []).length)
      .sort((a, b) => (tel.get(a) || 0) - (tel.get(b) || 0))                     /* programma's zonder taak eerst */
      .map(p => { const gebruikt = new Set(staat.regels.filter(r => sysNaam(r) === p).map(subNaam)); return [p, L.subonderwerpen[p].filter(o => !gebruikt.has(o))]; })
      .filter(x => x[1].length);
    for (let ronde = 0; uit.length < max && ronde < 3; ronde++) for (const [p, o] of vrij) {
      if (uit.length >= max) break;
      const sub = o[(staat.regels.length + ronde * 3) % o.length];              /* na elke taak andere ideeën */
      if (!uit.some(u => u.sys === p && u.sub === sub)) uit.push({ sys: p, sub });
    }
    return uit;
  }

  /* ---------- het elfje helpt als het stil blijft: een vraag die een taak naar boven haalt ---------- */
  const VRAGEN = ['Wat doe je elke maandagochtend als eerste?', 'Welke taak stel je altijd uit?', 'Wat deed je gisteren het laatste uur?', 'Wat doe je elke maand rond de afsluiting?', 'Waar ben je elke week weer te lang mee bezig?', 'Welk overzicht werk je telkens bij?', 'Wat doe je na elk klantgesprek?', 'Wat zou je het liefst aan iemand anders geven?', 'Waarvoor open je je mail het vaakst?'];
  let stilTimer, wolkTimer, stilTeller = 0, vraagNr = 0;
  function verbergWolkje() { const wk = $('elf-wolkje'); clearTimeout(wolkTimer); if (!wk.hidden) { wk.hidden = true; Elfje.vraag(false); } }
  function planStil() { clearTimeout(stilTimer); if (staat.scherm === 'bouw' && !gegevensOpen && stilTeller < 3) stilTimer = setTimeout(toonVraag, stilTeller ? 26000 : 20000); }
  function stilReset() { verbergWolkje(); stilTeller = 0; planStil(); }
  function toonVraag() {
    if (staat.scherm !== 'bouw' || gegevensOpen) return;
    if (document.hidden || Elfje.bezig() || staat.bewerkt) return planStil();
    const wk = $('elf-wolkje');
    wk.textContent = VRAGEN[(vraagNr + staat.regels.length) % VRAGEN.length];
    wk.hidden = false; vraagNr++; stilTeller++; Elfje.vraag(true);
    wolkTimer = setTimeout(() => { verbergWolkje(); planStil(); }, 11000);
  }
  for (const soort of ['keydown', 'pointerdown', 'input']) document.addEventListener(soort, e => { if (staat.scherm === 'bouw' && !(e.target.closest && e.target.closest('#elf-wolkje'))) stilReset(); }, true);
  $('elf-wolkje').addEventListener('click', () => { stilReset(); ga(eersteLege()); });

  /* ---------- onderwerpen: iedereen loopt dezelfde vaste onderwerpen langs, daarna is er ruimte voor de rest ---------- */
  const zelfde = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const GROEPEN = L.groepen || { ai: [], zonder: '' };
  const ZONDER = GROEPEN.zonder;
  const themaNu = () => THEMAS[Math.min(THEMAS.length - 1, Math.max(0, staat.thema || 0))];
  /* bij welk onderwerp een taak hoort: eerst een voorbeeld met hetzelfde programma en onderwerp, dan een onderwerp dat als enige dat programma heeft */
  function leidThemaAf(r) {
    for (const t of THEMAS) if (t.voorbeelden.some(v => v.sys === r.sys && v.sub === r.sub)) return t.id;
    for (const t of THEMAS) if (t.sys.includes(r.sys) && !THEMAS.some(o => o !== t && o.sys.includes(r.sys))) return t.id;
    return THEMAS[THEMAS.length - 1].id;
  }
  const themaVan = r => r.thema && THEMAS.some(t => t.id === r.thema) ? r.thema : leidThemaAf(r);
  function themaTelling() { const m = new Map(); for (const r of staat.regels) m.set(themaVan(r), (m.get(themaVan(r)) || 0) + 1); return m; }
  /* de programma's van het onderwerp waar je bent; in het vrije deel alles waar je al een taak in hebt */
  const themaProgrammas = () => themaNu().vrij ? [...aantallen().keys()] : themaNu().sys;
  const voorbeeldGebruikt = v => v.typ ? staat.regels.some(r => r.vb === v.naam) : staat.regels.some(r => r.act === v.act && r.sub === v.sub && (!v.sys || r.sys === v.sys) && (!v.zin || r.zin === v.zin));
  /* komt de taak nog overeen met het voorbeeld waaruit hij is begonnen? dan gaat de naam van de knop mee naar de database */
  function vanVoorbeeld(r) {
    if (!r.vb) return '';
    for (const t of THEMAS) {
      const v = t.voorbeelden.find(x => x.naam === r.vb);
      if (v) return r.act === v.act && (!v.sys || r.sys === v.sys) && (v.typ ? r.sub === 'Anders' && r.subAnders.startsWith(v.typ.trim() + ' ') : r.sub === v.sub) ? v.naam : '';
      if (t.vervolg && t.vervolg.naam === r.vb) return r.act === t.vervolg.act && r.sub === 'Anders' && r.subAnders.trim() === t.vervolg.sub ? r.vb : '';
    }
    return '';
  }
  let skipVraag = false;   /* de vraag "echt geen taken hier?" staat open */
  let meerVraag = false;   /* de vraag "is één taak echt alles hier?" staat open */
  /* de voorbeelden van een onderwerp waar nog geen taak van is gemaakt: zolang die er zijn, ben je er nog niet vanzelf klaar mee */
  const openVoorbeelden = t => t.vrij ? [] : t.voorbeelden.filter(v => !voorbeeldGebruikt(v)).map(v => v.naam).concat(t.vervolg && !staat.regels.some(r => r.vervolg === t.id) ? [t.vervolg.naam] : []);
  let rondMelding = false; /* op Afronden geklikt voordat alle onderwerpen zijn gehad */
  let kopieMelding = false; /* geprobeerd een kopie toe te voegen waar niets aan veranderd is */
  /* Een kopie (Dupliceren en aanpassen) waar nog niets aan veranderd is, is dezelfde taak nog een keer. Die nemen we nooit mee:
     niet vanzelf bij doorgaan of afronden, en niet met Toevoegen. Pas na een wijziging is het een eigen taak. */
  const KOPIE_VELDEN = ['act', 'sys', 'sysAnders', 'sub', 'subAnders', 'uren', 'eenheid', 'periode', 'duur', 'duurEenheid', 'ai', 'zin'];
  const afdruk = d => JSON.stringify(KOPIE_VELDEN.map(k => String(d[k] == null ? '' : d[k]).trim()));
  const kaleKopie = d => !!d && !!d.kopie && d.kopie === afdruk(d) && staat.regels.some(r => r.id === d.kopieVan);
  function kiesVoorbeeld(v) {
    skipVraag = false;
    const t = themaNu(), vorige = staat.regels.find(r => t.sys.includes(r.sys));   /* zonder vast programma: het programma dat je hier het laatst gebruikte */
    const basis = { ...leegConcept(), act: v.act, zin: v.zin || '', eenheid: v.eenheid === 'uur' ? 'uur' : 'keer', vb: v.naam };
    /* typ: het onderwerp begint vast ("Telefoongesprek met") en de respondent typt zelf met wie */
    staat.concept = v.typ ? { ...basis, sys: v.sys || (t.sys.length === 1 ? t.sys[0] : ''), sub: 'Anders', subAnders: '', subStam: v.typ.trim() }
      : { ...basis, sys: v.sys || (vorige ? vorige.sys : t.sys.length === 1 ? t.sys[0] : ''), sub: v.sub };
    staat.voorstel = null; geprobeerd = false; $('precies').value = staat.concept.zin;
    bewaar(false); tekenThema(); ga(eersteLege());
  }
  /* de taak die logisch bij het onderwerp hoort (notulen bij een overleg, een notitie bij het bellen): een gewone knop in de rij,
     met een eigen onderwerp in de zin en eigen programma's; er komt geen aparte vraag meer na het toevoegen (besluit Beau, 14-12) */
  function kiesVervolg(t) {
    const v = t.vervolg;
    skipVraag = false;
    staat.concept = { ...leegConcept(), act: v.act, sub: 'Anders', subAnders: v.sub, eenheid: v.eenheid, vervolg: t.id, vb: v.naam };
    staat.voorstel = null; geprobeerd = false; $('precies').value = '';
    bewaar(false); tekenThema(); ga(eersteLege());
  }
  function tekenThema() {
    const t = themaNu(), tel = themaTelling(), n = aantallen(), bezig = !!staat.bewerkt;
    const rail = $('thema-rail'); rail.textContent = '';
    THEMAS.forEach((x, k) => {
      const aantal = tel.get(x.id) || 0, gehad = k <= staat.themaMax && k !== staat.thema;
      const b = el('button', 'thema' + (k === staat.thema ? ' nu' : '') + (gehad ? ' gehad' : '')); b.type = 'button'; b.dataset.id = x.id;
      b.append(el('i', '', gehad && k < staat.themaMax ? '✓' : String(k + 1)), el('span', '', x.naam)); if (aantal) b.append(el('em', '', String(aantal)));
      b.disabled = k > staat.themaMax; if (k === staat.thema) b.setAttribute('aria-current', 'step');
      b.title = k > staat.themaMax ? 'Komt later aan de beurt' : x.naam + ': ' + (aantal ? aantal + (aantal === 1 ? ' taak' : ' taken') : 'nog geen taken');
      b.addEventListener('click', () => naarThema(k));
      rail.append(b);
    });
    $('thema-vraag').textContent = t.vraag;
    $('thema-vb-blok').hidden = bezig;
    const kop = $('thema-vb-kop'), rij = $('thema-vb'); kop.textContent = ''; rij.textContent = '';
    if (t.vrij) {
      kop.append('Kies een programma', el('small', '', 'of bouw je zin hieronder zelf'));
      /* de programma's die nog niet bij een vast onderwerp aan bod kwamen, plus wat je er zelf bij hebt getypt */
      const gehad = new Set(THEMAS.flatMap(x => x.sys).filter(s => s !== ZONDER));
      const eigen = [...new Set(staat.regels.filter(r => r.sys === 'Anders' && themaVan(r) === t.id).map(sysNaam))];
      const namen = L.systemen.filter(s => !gehad.has(s)).concat(eigen);
      for (const naam of namen) { const b = sysChip(naam, n.get(naam) || 0); b.classList.add('vb'); b.addEventListener('click', () => { kiesSysteem(naam); tekenThema(); ga(eersteLege()); }); rij.append(b); }
      const plus = el('button', 'sys plus', '+ ander programma'); plus.type = 'button';
      plus.addEventListener('click', () => { const d = staat.concept; d.sys = 'Anders'; d.sub = 'Anders'; staat.voorstel = null; bewaar(false); ga(d.act ? 'sysAnders' : 'act'); }); rij.append(plus);
    } else {
      /* staat er al een taak, dan worden de overige voorbeelden een vraag: zo loop je ze langs voordat je doorgaat */
      kop.append((tel.get(t.id) || 0) && openVoorbeelden(t).length ? 'Doe je dit ook?' : 'Bijvoorbeeld', el('small', '', 'klik aan en vul alleen de tijd in'));
      for (const v of t.voorbeelden) {
        const b = el('button', 'sys vb' + (voorbeeldGebruikt(v) ? ' aan' : ''), v.naam); b.type = 'button';
        b.style.setProperty('--k', Beeld.kleur(v.sys || t.sys[0])); b.prepend(v.sys ? Beeld.tegel(v.sys, 18) : Beeld.icoon(v.act, 16));
        b.title = voorbeeldGebruikt(v) ? 'Staat er al in. Klik om er nog een te maken.' : 'Klik om deze taak klaar te zetten';
        b.addEventListener('click', () => kiesVoorbeeld(v)); rij.append(b);
      }
      if (t.vervolg) {
        const gebruikt = staat.regels.some(r => r.vervolg === t.id), b = el('button', 'sys vb' + (gebruikt ? ' aan' : ''), t.vervolg.naam); b.type = 'button';
        b.style.setProperty('--k', Beeld.kleur(t.sys[0])); b.prepend(Beeld.icoon(t.vervolg.act, 16)); b.title = 'Klik om deze taak klaar te zetten';
        b.addEventListener('click', () => kiesVervolg(t)); rij.append(b);
      }
      const plus = el('button', 'sys plus', '+ iets anders'); plus.type = 'button'; plus.title = 'Bouw je eigen zin';
      plus.addEventListener('click', () => { staat.concept = leegConcept(); $('precies').value = ''; if (t.sys.length === 1) kiesSysteem(t.sys[0]); else bewaar(false); ga('act'); }); rij.append(plus);
    }
    tekenVerder();
  }
  /* de knop naar het volgende onderwerp: wie hier niets doet zegt dat met één klik */
  function tekenVerder() {
    const t = themaNu(), k = $('thema-verder'), laatste = staat.thema >= THEMAS.length - 1, volgend = THEMAS[staat.thema + 1];
    const hier = (themaTelling().get(t.id) || 0) + (geldig(staat.concept) && !staat.bewerkt && !kaleKopie(staat.concept) ? 1 : 0);
    k.hidden = !!staat.bewerkt || (laatste && staat.regels.length < MIN && !geldig(staat.concept));
    /* doorgaan is geen volgende stap maar een uitspraak: "dit was alles bij Mail". Zolang er voorbeelden open staan of je aan een zin bouwt
       is het een rustige knop; pas als alle voorbeelden zijn gebruikt wordt hij de donkere knop met een pijl. Overslaan is een link die om een tweede klik vraagt. */
    if (hier || laatste) skipVraag = false;
    const bouwt = heeftInhoud(staat.concept) && !kaleKopie(staat.concept), open = laatste ? [] : openVoorbeelden(t);
    if (hier !== 1 || !open.length || laatste) meerVraag = false;
    k.className = laatste ? 'pil ' + (hier || staat.regels.length >= MIN ? 'groot' : 'licht') : hier ? (bouwt || open.length ? 'pil licht' : 'pil groot door') : 'link overslaan';
    k.textContent = laatste ? 'Klaar met invullen' : hier ? (meerVraag ? 'Ja, door naar ' + volgend.naam : 'Dit was alles bij ' + t.naam) : skipVraag ? 'Ja, door naar ' + volgend.naam : 'Dit onderwerp overslaan';
  }
  function naarThema(k) {
    k = Math.min(THEMAS.length - 1, Math.max(0, k)); if (k === staat.thema) return;
    sluitLijst();
    /* een complete zin die nog niet is toegevoegd nemen we mee; een halve zin en een kopie zonder wijziging laten we los */
    if (geldig(staat.concept) && !kaleKopie(staat.concept) && (staat.bewerkt || staat.regels.length < MAX)) voegToe(); else if (staat.bewerkt) stopBewerken();
    staat.concept = leegConcept(); staat.opzij = null; staat.voorstel = null; staat.laatste = null; geprobeerd = false; actief = null; rondMelding = false; kopieMelding = false; skipVraag = false; meerVraag = false;
    staat.thema = k; staat.themaMax = Math.max(staat.themaMax || 0, k);
    bewaar(false); tekenBouw(); vierMijlpalen();
    $('terug').title = k > 0 ? 'Terug naar het vorige onderwerp' : 'Terug naar je gegevens';
    const links = document.querySelector('#scherm-bouw .links'); links.classList.remove('wissel'); void links.offsetWidth; links.classList.add('wissel');
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('thema-verder').addEventListener('click', () => {
    /* overslaan zonder één taak bij dit onderwerp: eerst vragen of dat klopt */
    const leeg = staat.thema < THEMAS.length - 1 && !staat.bewerkt && (!geldig(staat.concept) || kaleKopie(staat.concept)) && !(themaTelling().get(themaNu().id) || 0);
    if (leeg && !skipVraag) { skipVraag = true; tekenRand(); return; }
    /* een complete zin gaat mee, behalve een kopie waar niets aan veranderd is */
    if (geldig(staat.concept) && !kaleKopie(staat.concept) && !staat.bewerkt && staat.regels.length < MAX) voegToe();
    /* precies één taak terwijl er nog voorbeelden open staan: één keer vragen of dat echt alles is */
    const eentje = staat.thema < THEMAS.length - 1 && !staat.bewerkt && (themaTelling().get(themaNu().id) || 0) === 1 && openVoorbeelden(themaNu()).length > 0;
    if (eentje && !meerVraag) { meerVraag = true; tekenRand(); return; }
    if (staat.thema >= THEMAS.length - 1) $('klaar-knop').click(); else naarThema(staat.thema + 1);
  });

  /* ---------- zinnenbouwer ---------- */
  function volgorde() {
    const d = staat.concept, v = ['act'];
    if (d.sys === 'Anders') v.push('sysAnders', 'subAnders');
    else v.push('sys', d.sub === 'Anders' ? 'subAnders' : 'sub');
    return v.concat('uren', 'periode', d.eenheid === 'keer' ? ['duur'] : [], 'ai', 'zin');
  }
  const volgende = slot => { const v = volgorde(); return v[Math.min(v.indexOf(slot) + 1, v.length - 1)]; };
  const vorige = slot => { const v = volgorde(); return v[Math.max(v.indexOf(slot) - 1, 0)]; };
  /* na een keuze door naar de eerstvolgende lege plek; wat al gevuld is slaan we over */
  const volgendeLege = slot => { const v = volgorde(), d = staat.concept; return v.slice(v.indexOf(slot) + 1).find(s => s === 'zin' || !String(d[s] || '').trim()) || 'zin'; };
  function eersteLege() {
    const d = staat.concept;
    return volgorde().find(s => s === 'zin' || !String(d[s] || '').trim()) || 'zin';
  }

  function plekKnop(slot, tekst, gevuld) {
    const b = el('button', 'plek' + (gevuld ? ' gevuld' : '') + (actief === slot ? ' actief' : ''), tekst);
    b.type = 'button'; b.dataset.slot = slot;
    b.addEventListener('click', () => ga(slot));
    return b;
  }
  function plekInvoer(slot, waarde, leeg, tekst) {
    const hulsel = el('span', 'plek' + (String(waarde).trim() ? ' gevuld' : '') + (actief === slot ? ' actief' : ''));
    hulsel.dataset.slot = slot;
    const i = el('input', 'plek-in' + (tekst ? ' tekst' : ''));
    i.value = waarde; i.placeholder = leeg; i.autocomplete = 'off'; i.setAttribute('aria-label', tekst ? leeg : slot === 'duur' ? 'tijd per keer' : 'aantal');
    if (!tekst) i.inputMode = 'decimal'; else i.maxLength = 40;
    i.addEventListener('focus', () => { actief = slot; sluitLijst(); markeer(); tekenRand(); });
    i.addEventListener('input', () => {
      if (!tekst) i.value = i.value.replace(/[^0-9.,]/g, '').slice(0, 6);
      staat.concept[slot] = i.value;
      hulsel.classList.toggle('gevuld', !!i.value.trim());
      bewaar(false); tekenRand();
    });
    i.addEventListener('keydown', e => {
      if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) {
        e.preventDefault();
        if (!i.value.trim() || (!tekst && !(slot === 'duur' ? duurGoed : urenGoed)(staat.concept))) { schud(slot); tekenRand(); return; }
        ga(volgendeLege(slot));
      }
      /* sneltoetsen in een getalveld: u = uur, m = minuten, k = keer (alleen bij het eerste getal) */
      if (!tekst && !e.metaKey && !e.ctrlKey && !e.altKey && /^[umk]$/i.test(e.key)) {
        e.preventDefault();
        const naar = { u: 'uur', m: 'minuten', k: 'keer' }[e.key.toLowerCase()];
        if (slot === 'duur' && naar !== 'keer') zetEenheid('duurEenheid', naar); else if (slot === 'uren') zetEenheid('eenheid', naar);
      }
      if (e.key === 'Backspace' && !i.value && tekst) {
        e.preventDefault();
        if (slot === 'sysAnders') { staat.concept.sys = ''; staat.concept.sub = ''; ga('sys'); } else { staat.concept.sub = ''; delete staat.concept.subStam; ga('sub'); }
      }
    });
    hulsel.append(i);
    hulsel.addEventListener('click', () => i.focus());
    return hulsel;
  }
  function markeer() { document.querySelectorAll('#zin .plek').forEach(p => p.classList.toggle('actief', p.dataset.slot === actief)); }
  function schud(slot) {
    const p = slot === 'zin' ? $('precies') : document.querySelector('#zin [data-slot="' + slot + '"]');
    if (!p) return; p.classList.remove('schud'); void p.offsetWidth; p.classList.add('schud');
  }

  function tekenZin() {
    const d = staat.concept, z = $('zin');
    z.textContent = '';
    const vast = t => z.append(el('span', 'vast', t));
    vast('Ik ');
    const pa = plekKnop('act', d.act ? WERKWOORD[d.act] : 'doe iets', !!d.act); if (d.act) pa.prepend(Beeld.icoon(d.act));
    z.append(pa);
    vast(d.sys === ZONDER && ZONDER ? ' ' : ' in ');
    if (d.sys === 'Anders') z.append(plekInvoer('sysAnders', d.sysAnders, 'welk programma', true));
    else { const ps = plekKnop('sys', d.sys === ZONDER && ZONDER ? ZONDER.toLowerCase() : d.sys || 'een programma', !!d.sys); if (d.sys) { ps.classList.add('kleur'); ps.style.setProperty('--k', Beeld.kleur(d.sys)); ps.prepend(Beeld.tegel(d.sys)); } z.append(ps); }
    vast(' › ');
    if (d.sub === 'Anders' && d.subStam) vast(d.subStam + ' ');
    z.append(d.sub === 'Anders' ? plekInvoer('subAnders', d.subAnders, d.subStam ? 'wie' : 'waarover', true) : plekKnop('sub', d.sub || 'een onderwerp', !!d.sub));
    vast(', ongeveer ');
    z.append(plekInvoer('uren', d.uren, '0', false));
    vast(' ');
    const wissel = (slot, tekst, titel) => { const b = plekKnop(slot, tekst, true); b.classList.add('wissel'); b.title = titel; return b; };
    z.append(wissel('eenheid', d.eenheid, 'Uur, minuten of keer'));
    vast(' ');
    z.append(plekKnop('periode', d.periode || 'per …', !!d.periode));
    if (d.eenheid === 'keer') {
      vast(', ');
      z.append(plekInvoer('duur', d.duur, '0', false));
      vast(' ');
      z.append(wissel('duurEenheid', d.duurEenheid, 'Minuten of uur'));
      vast(' per keer');
    }
    /* de tijd is het totaal van de taak; of er AI bij helpt vragen we er apart bij */
    vast(', ');
    z.append(plekKnop('ai', d.ai === 'ja' ? 'met AI' : d.ai === 'nee' ? 'zonder AI' : 'met of zonder AI', d.ai === 'ja' || d.ai === 'nee'));
    vast('.');
  }
  /* eenheid wisselen zonder de plek te verlaten waar je aan het typen bent */
  function zetEenheid(slot, waarde) {
    const d = staat.concept; d[slot] = waarde;
    if (slot === 'eenheid' && waarde !== 'keer') d.duur = '';
    bewaar(false); tekenZin(); tekenRand();
    const i = document.querySelector('#zin [data-slot="' + actief + '"] input');
    if (i) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n); } catch { /* niet elk veld kan dit */ } }
  }
  /* de link in de hint wisselt tussen per keer en het totaal in uren */
  $('keer-knop').addEventListener('click', () => { const d = staat.concept; if (d.eenheid === 'keer') { d.eenheid = 'uur'; d.duur = ''; } else d.eenheid = 'keer'; bewaar(false); ga('uren'); });

  function tekenRand() {
    const d = staat.concept, n = staat.regels.length, vol = n >= MAX && !staat.bewerkt;
    $('bouw-kicker').textContent = staat.bewerkt ? 'Taak aanpassen' : vol ? 'Maximum bereikt' : THEMAS.length > 1 ? (staat.thema + 1) + ' van ' + THEMAS.length + ' · ' + themaNu().naam : n === 0 ? 'Je grootste taak' : 'Taak ' + (n + 1);
    const mist = ontbreekt(d);
    $('voeg-toe').classList.toggle('dof', vol || !!mist.length);
    $('voeg-toe').classList.toggle('gereed', !vol && !mist.length);
    /* een streepje per onderdeel van de zin; elk ingevuld onderdeel licht op */
    const plekken = volgorde().filter(p => p !== 'zin'), mistPlek = mist.map(m => m[0]);
    const balk = $('zin-balk'); while (balk.children.length > plekken.length) balk.lastChild.remove(); while (balk.children.length < plekken.length) balk.append(el('i'));
    const gevuld = plekken.filter(p => !mistPlek.includes(p)).length;
    [...balk.children].forEach((b, k) => b.classList.toggle('aan', !mistPlek.includes(plekken[k])));
    balk.classList.toggle('vol', gevuld === plekken.length);
    if (vorigGevuld >= 0 && gevuld > vorigGevuld) Feest.tik();
    vorigGevuld = gevuld;
    $('voeg-toe').firstChild.textContent = staat.bewerkt ? 'Bijwerken ' : 'Toevoegen ';
    $('annuleer').hidden = !staat.bewerkt;
    $('precies').disabled = vol;
    $('leeg-knop').hidden = !!staat.bewerkt || !heeftInhoud(d);
    const u = getal(d.uren), h = $('hint');
    let tekst = '', let_op = false, keerLink = false;
    if (vol) tekst = 'Je hebt het maximum bereikt. Pas een regel aan of rond af.';
    else if (skipVraag) { tekst = 'Echt geen enkele taak bij ' + themaNu().naam + '? Kijk nog even naar de voorbeelden. Klopt het, klik dan nog een keer.'; let_op = true; }
    else if (meerVraag) { tekst = 'Is één taak echt alles bij ' + themaNu().naam + '? Kijk nog even naar de voorbeelden, zoals ' + openVoorbeelden(themaNu()).slice(0, 2).join(' en ') + '. Klopt het, klik dan nog een keer.'; let_op = true; }
    else if (String(d.uren).trim() && !urenGoed(d)) { tekst = d.eenheid === 'keer' ? 'Vul in hoe vaak je dit doet, hoogstens 1000 keer.' : 'Vul een aantal ' + (d.eenheid === 'minuten' ? 'minuten in, hoogstens 600.' : 'uren in, hoogstens 200.'); let_op = true; }
    else if (String(d.duur).trim() && !duurGoed(d)) { tekst = 'Vul de tijd per keer in, hoogstens ' + (d.duurEenheid === 'uur' ? '200 uur.' : '600 minuten.'); let_op = true; }
    else if (geprobeerd && mist.length) { tekst = 'Nog invullen: ' + mist.map(m => m[1]).join(', ') + '.'; let_op = true; }
    else if (rondMelding && staat.themaMax < THEMAS.length - 1) { tekst = 'Loop eerst alle onderwerpen langs. Doe je ergens niets mee, klik dan door.'; let_op = true; }
    else if (kopieMelding && kaleKopie(d)) { tekst = 'Dit is nog precies dezelfde taak. Verander eerst iets, bijvoorbeeld het onderwerp of de tijd.'; let_op = true; }
    else if (kaleKopie(d)) tekst = 'Dit is een kopie. Klik op het deel van de zin dat je wilt veranderen.';
    else if (actief === 'subAnders' && d.sub === 'Anders' && d.subStam && !d.subAnders.trim()) tekst = 'Met wie? Typ bijvoorbeeld huurders, leveranciers of een notaris.';
    else if (actief === 'ai' && !d.ai) tekst = 'Gebruik je bij deze taak al AI, zoals Claude, ChatGPT of Copilot? De tijd is het totaal van de taak, ook met AI erbij.';
    else if (urenMaand(d) > 0 && duurGoed(d)) tekst = 'Dat is ' + nl(urenMaand(d)) + ' uur per maand.' + (!mist.length && !d.zin.trim() ? ' Toelichten hoeft niet. Doe het wel als de zin niet precies zegt wat je doet.' : '');
    else if (!vol && d.eenheid === 'keer' && actief === 'uren' && !String(d.uren).trim()) { tekst = 'Hoe vaak doe je dit, en hoe lang duurt het per keer? Wij rekenen het om.'; keerLink = true; }
    else if (!vol && d.eenheid === 'keer' && actief === 'duur' && !String(d.duur).trim()) tekst = 'Hoe lang duurt het per keer? Een schatting is genoeg.';
    else if (!vol && d.eenheid !== 'keer' && (actief === 'uren' || actief === 'periode') && !String(d.uren).trim()) { tekst = 'Lastig te schatten? Vul in hoe vaak je het doet en hoe lang het per keer duurt.'; keerLink = true; }
    else if (staat.bewerkt) tekst = 'Klik op het deel van de zin dat je wilt veranderen.';
    else if (!heeftInhoud(d) && !(themaTelling().get(themaNu().id) || 0)) tekst = themaNu().vrij ? 'Kies hierboven een programma, of klik op "doe iets" en bouw je eigen zin.' : 'Klik een voorbeeld aan en vul alleen de tijd in. Past er niets? Klik op "doe iets" en bouw je eigen zin.';
    else if (!heeftInhoud(d) && (themaTelling().get(themaNu().id) || 0) && openVoorbeelden(themaNu()).length) tekst = JUICH[n % JUICH.length] + ' Wat doe je nog meer bij ' + themaNu().naam + '?';
    else if (!heeftInhoud(d)) tekst = JUICH[n % JUICH.length] + ' ' + volgendDoel() + '.';
    h.textContent = tekst; h.classList.toggle('let', let_op);
    $('keer-knop').hidden = !keerLink; $('keer-knop').textContent = d.eenheid === 'keer' ? 'Liever het totaal in uren' : 'Per keer invullen';
    tekenVerder();
  }

  function ga(slot) {
    skipVraag = false; meerVraag = false; rondMelding = false; kopieMelding = false; actief = slot; sluitLijst(); tekenZin(); tekenRand();
    const d = staat.concept;
    if (slot === 'zin') { $('precies').focus(); return; }
    if (slot === 'sub' && !d.sys) { ga('sys'); return; }
    const anker = document.querySelector('#zin [data-slot="' + slot + '"]');
    if (!anker) return;
    if (slot === 'uren' || slot === 'duur' || slot === 'sysAnders' || slot === 'subAnders') { const i = anker.querySelector('input'); i.focus(); i.select(); return; }
    if (slot === 'eenheid' || slot === 'duurEenheid') {
      const opties = [{ w: 'uur', s: slot === 'eenheid' ? 'Het totaal in uren' : 'Uren per keer' }, { w: 'minuten', s: slot === 'eenheid' ? 'Het totaal in minuten' : 'Minuten per keer' }];
      if (slot === 'eenheid') opties.unshift({ w: 'keer', s: 'Hoe vaak je het doet, met de tijd per keer' });
      openLijst(anker, opties, w => { d[slot] = w; if (slot === 'eenheid' && w !== 'keer') d.duur = ''; bewaar(false); ga(slot === 'eenheid' && !String(d.uren).trim() ? 'uren' : slot === 'duurEenheid' && !String(d.duur).trim() ? 'duur' : eersteLege()); }, {});
      return;
    }
    const kies = (w, getypt) => {
      const v = staat.voorstel; staat.voorstel = null;
      if (typeof w === 'string' && w.startsWith('__idee:')) { const idee = huidigeIdeeen[+w.slice(7)]; if (idee) { d.sys = idee.sys; d.sysAnders = ''; d.sub = idee.sub; d.subAnders = ''; staat.voorstel = null; bewaar(false); } ga('act'); return; }
      if (w === '__voorstel') { Object.assign(d, leegConcept(), v, { zin: d.zin }); bewaar(false); ga('uren'); return; }
      if (w === '__meer') { const l = staat.laatste; d.sys = l.sys; d.sysAnders = l.sysAnders; if (l.sys === 'Anders') d.sub = 'Anders'; bewaar(false); ga('act'); return; }
      if (slot === 'sys') {
        /* een eigen programma uit je lijst, of een bekend programma dat je intypt in plaats van aanklikt */
        const eigen = w.startsWith('__eigen:') ? w.slice(8) : '';
        const bekend = w === 'Anders' && getypt ? L.systemen.find(sys => zelfde(sys, getypt)) : '';
        if (eigen || bekend) { kiesSysteem(eigen || bekend); ga(eersteLege()); return; }
      }
      d[slot] = w;
      if (slot === 'sys') {
        if (w === 'Anders') { if (d.sub && d.sub !== 'Anders' && !d.subAnders) d.subAnders = d.sub;   /* het onderwerp dat er al stond blijft staan */ d.sub = 'Anders'; if (getypt) d.sysAnders = getypt; }
        else {
          /* een zelf getypt of klaargezet onderwerp blijft staan; bestaat het in dit programma, dan nemen we dat uit de lijst */
          d.sysAnders = ''; const eigen = d.sub === 'Anders' ? d.subAnders.trim() : '', lijstje = L.subonderwerpen[w] || [];
          if (eigen && lijstje.includes(eigen)) { d.sub = eigen; d.subAnders = ''; }
          else if (!eigen && !d.subStam && !lijstje.includes(d.sub)) { d.sub = ''; d.subAnders = ''; }
        }
      }
      if (slot === 'sub') d.subAnders = w === 'Anders' ? (getypt || d.subAnders) : '';
      bewaar(false);
      ga(w === 'Anders' ? slot + 'Anders' : volgendeLege(slot));
      const net = document.querySelector('#zin [data-slot="' + slot + '"]'); if (net) net.classList.add('net');
    };
    const terug = slot === 'act' ? null : () => ga(vorige(slot));
    const anders = { w: 'Anders', t: 'Anders, namelijk …' };
    if (slot === 'act') {
      const opties = L.activiteiten.map(w => ({ w, s: UITLEG[w], voor: () => Beeld.icoon(w, 19) })), v = staat.voorstel;
      huidigeIdeeen = [];
      if (!staat.bewerkt && !heeftInhoud(d)) {
        /* herkennen is makkelijker dan herinneren: een paar onderwerpen waar nog geen taak voor staat */
        huidigeIdeeen = staat.regels.length ? ideeen(smal() || v || staat.laatste ? 2 : 4) : [];
        huidigeIdeeen.slice().reverse().forEach((idee, k, alle) => opties.unshift({ w: '__idee:' + (alle.length - 1 - k), t: idee.sys + ' › ' + idee.sub, s: 'Idee: doe je hier iets mee?', k: 'idee', voor: () => Beeld.tegel(idee.sys, 22) }));
        /* eerst het programma afmaken: nog een taak in hetzelfde programma, en de tegenhanger van lezen of schrijven */
        const l = staat.laatste;
        if (l && (themaNu().vrij || themaNu().sys.includes(l.sys))) opties.unshift({ w: '__meer', t: 'Nog een taak in ' + sysNaam(l), s: 'Als je daar nog een taak hebt die veel tijd kost.', k: 'voorstel', voor: () => Beeld.tegel(sysNaam(l), 24) });
        if (v) opties.unshift({ w: '__voorstel', t: VRAAG[v.act] + ' je ook in ' + sysNaam(v) + '?', s: 'Zelfde onderwerp: ' + subNaam(v) + '. Eén Enter en de zin staat klaar.', k: 'voorstel', voor: () => Beeld.tegel(sysNaam(v), 24) });
      }
      openLijst(anker, opties, kies, { zoek: true, terug, raster: true });
    }
    if (slot === 'sys') {
      /* bij een vast onderwerp alleen de programma's van dat onderwerp; in het vrije deel (en bij aanpassen) alles */
      const t = themaNu(), eigen = [...aantallen().keys()].filter(naam => !L.systemen.includes(naam));
      const vt = !staat.bewerkt && d.vervolg ? THEMAS.find(x => x.id === d.vervolg && x.vervolg) : null;   /* een vervolgtaak heeft zijn eigen programma's */
      const namen = vt && vt.vervolg.sys.length ? vt.vervolg.sys : t.vrij || staat.bewerkt || vt ? L.systemen.concat(eigen) : t.sys;
      openLijst(anker, namen.map(naam => L.systemen.includes(naam) ? { w: naam, voor: () => Beeld.tegel(naam, 22) } : { w: '__eigen:' + naam, t: naam, voor: () => Beeld.tegel(naam, 22) })
        .concat({ w: 'Anders', t: (!vt && !t.vrij && !staat.bewerkt && t.ander) || 'Ander programma, namelijk …' }), kies, { zoek: true, terug });
    }
    if (slot === 'sub') openLijst(anker, (L.subonderwerpen[d.sys] || []).map(w => ({ w })).concat(anders), kies, { zoek: true, terug });
    if (slot === 'periode') openLijst(anker, L.perioden.map(p => ({ w: p.naam })), kies, { terug });
    if (slot === 'ai') openLijst(anker, [{ w: 'nee', t: 'Zonder AI', s: 'Ik doe dit nu zonder AI' }, { w: 'ja', t: 'Met AI', s: 'Ik gebruik hier al AI bij, zoals Claude, ChatGPT of Copilot' }], kies, { terug });
  }

  $('precies').addEventListener('focus', () => { actief = 'zin'; sluitLijst(); markeer(); });
  $('precies').addEventListener('input', e => { staat.concept.zin = e.target.value; bewaar(false); tekenRand(); });
  $('precies').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); voegToe(); } });
  $('voeg-toe').addEventListener('click', voegToe);
  $('annuleer').addEventListener('click', stopBewerken);
  $('leeg-knop').addEventListener('click', () => { const vorig = foto(); staat.concept = leegConcept(); geprobeerd = false; bewaar(false); toast('Zin leeggemaakt', vorig); tekenBouw(); ga('act'); });

  function voegToe() {
    const d = staat.concept;
    if (staat.regels.length >= MAX && !staat.bewerkt) return;
    const mist = ontbreekt(d);
    if (mist.length) { geprobeerd = true; ga(mist[0][0]); schud(mist[0][0]); return; }
    if (!staat.bewerkt && kaleKopie(d)) { kopieMelding = true; tekenRand(); const k = $('voeg-toe'); k.classList.remove('schud'); void k.offsetWidth; k.classList.add('schud'); return; }
    const regel = { ...d, zin: d.zin.trim(), id: staat.bewerkt || Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
    delete regel.kopie; delete regel.kopieVan; kopieMelding = false;
    if (regel.subStam && regel.sub === 'Anders') regel.subAnders = (regel.subStam + ' ' + regel.subAnders.trim()).slice(0, 80);
    delete regel.subStam; regel.vb = vanVoorbeeld(regel);
    const i = staat.regels.findIndex(r => r.id === staat.bewerkt);
    /* het onderwerp waar de taak bij hoort: waar je nu bent als het programma daar past, anders afgeleid uit programma en onderwerp */
    { const nu = themaNu(), oud = i >= 0 ? staat.regels[i] : null;
      regel.thema = regel.vervolg && THEMAS.some(x => x.id === regel.vervolg) ? regel.vervolg : oud && oud.sys === regel.sys ? themaVan(oud) : !oud && !nu.vrij && (regel.sys === 'Anders' || nu.sys.includes(regel.sys)) ? nu.id : leidThemaAf(regel); }
    if (i >= 0) staat.regels[i] = regel; else staat.regels.unshift(regel);
    /* lezen en schrijven komen meestal als paar: stel de tegenhanger voor als die er nog niet is */
    const ander = PAAR[regel.act];
    staat.voorstel = i < 0 && ander && !staat.regels.some(r => r.act === ander && sysNaam(r) === sysNaam(regel))
      ? { act: ander, sys: regel.sys, sysAnders: regel.sysAnders, sub: regel.sub, subAnders: regel.subAnders } : null;
    if (i < 0) staat.laatste = { sys: regel.sys, sysAnders: regel.sysAnders };
    if (!staat.programmas.some(p => zelfde(p, sysNaam(regel)))) staat.programmas.push(sysNaam(regel));
    staat.bevestigd = false; rondMelding = false;
    staat.concept = staat.opzij || leegConcept(); staat.opzij = null; staat.bewerkt = null; geprobeerd = false;
    if (i < 0) erbijId = regel.id;
    bewaar(); tekenBouw(regel.id);
    if (i < 0) {
      /* de beloning: een toon die elke taak hoger klinkt, vonken, en de uren die naar de ring vliegen */
      const k = Beeld.kleur(sysNaam(regel)), knop = $('voeg-toe');
      Feest.plop(staat.regels.length); Feest.tril(12); Beeld.vonk(knop, k);
      Feest.vlieg(knop, $('ring'), '+' + uurTekst(urenMaand(regel) / WEKEN_PER_MAAND) + ' u', k, () => { Feest.puls($('ring'), 'puls'); Beeld.vonk($('ring'), k); });
      const chip = [...document.querySelectorAll('#thema-rail .thema')].find(c => c.dataset.id === regel.thema);
      if (chip && themaTelling().get(regel.thema) === 1) { Feest.puls(chip, 'afgevinkt'); setTimeout(() => Beeld.vonk(chip, k), 150); }
    }
    vierMijlpalen();
    if (i < 0) {
      const blokken = blokkenNu(), haltes = Elfje.bereikt(blokken), goud = Elfje.isGoud(regel.id), wacht = Feest.rustig() ? 0 : 2700;
      if (haltes > (staat.haltes || 0)) { const naam = Elfje.halteNaam(haltes - 1); staat.haltes = haltes; bewaar(false); setTimeout(() => Feest.banner({ kort: '↑', naam: 'Je toren is bij ' + naam, tekst: 'Volgende halte: ' + Elfje.volgende(blokken).naam + '.' }), wacht); }
      if (goud) setTimeout(() => Feest.banner({ kort: '◆', naam: 'Een gouden blok', tekst: 'Die komt maar af en toe voorbij. Het elfje is er trots op.' }), wacht + 200);
    }
    /* even de tijd om de nieuwe taak te zien landen voordat de keuzelijst weer opent; bij een grote mijlpaal iets langer */
    /* de zin blijft leeg staan: de voorbeelden en de knop naar het volgende onderwerp wijzen de weg, er klapt geen keuzelijst meer open */
    actief = null; tekenZin(); tekenRand();
    if (i < 0 && !smal()) { const volgend = document.querySelector('#thema-vb .sys:not(.aan)') || $('thema-verder'); if (volgend && !volgend.hidden) volgend.focus({ preventScroll: true }); }
  }

  function startBewerken(r) {
    sluitLijst();
    if (!staat.bewerkt) staat.opzij = heeftInhoud(staat.concept) ? staat.concept : null;
    staat.concept = { ...leegConcept(), ...r }; delete staat.concept.id;
    staat.bewerkt = r.id; actief = null; geprobeerd = false;
    bewaar(false); tekenBouw();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  function stopBewerken() {
    if (!staat.bewerkt) return;
    staat.concept = staat.opzij || leegConcept(); staat.opzij = null; staat.bewerkt = null; geprobeerd = false;
    bewaar(false); tekenBouw();
    if (staat.regels.length < MAX && heeftInhoud(staat.concept)) ga(eersteLege());
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lijst && staat.scherm === 'bouw' && staat.bewerkt) stopBewerken(); });

  /* ---------- regels en ring ---------- */
  function tekenRegels(nieuwId) {
    const ol = $('regels'); ol.textContent = '';
    /* per programma gegroepeerd, het laatst gebruikte programma bovenaan */
    const groepen = new Map();
    for (const r of staat.regels) { const k = sysNaam(r); if (!groepen.has(k)) groepen.set(k, []); groepen.get(k).push(r); }
    for (const [naam, regels] of groepen) {
      const kop = el('li', 'groep');
      kop.append(Beeld.tegel(naam, 26), el('b', '', naam), el('span', '', regels.length + (regels.length === 1 ? ' taak · ' : ' taken · ') + nl(regels.reduce((t, r) => t + urenMaand(r), 0)) + ' u /mnd'));
      const meer = el('button', 'link', '+ taak in ' + naam); meer.type = 'button';
      meer.addEventListener('click', () => { kiesSysteem(naam); ga(eersteLege()); scrollTo({ top: 0, behavior: 'smooth' }); });
      kop.append(meer); ol.append(kop);
      for (const r of regels) ol.append(regelKaart(r, nieuwId));
    }
  }
  function regelKaart(r, nieuwId) {
    const li = el('li', 'regel' + (r.id === staat.bewerkt ? ' bezig' : '') + (r.id === nieuwId ? ' vers' : '')); if (r.id !== nieuwId) li.style.animation = 'none';
    const midden = el('div', 'midden'); midden.title = 'Klik om aan te passen';
    /* de eigen omschrijving is de taak; activiteit en onderwerp staan eronder */
    midden.append(el('b', '', titel(r)), el('span', '', (r.zin ? r.act + ' · ' + subNaam(r) + ' · ' : '') + tijdTekst(r) + (r.ai === 'ja' ? ' · met AI' : '')));
    midden.addEventListener('click', () => startBewerken(r));
    const acties = el('div', 'acties');
    const uren = el('div', 'uren', nl(urenMaand(r)) + ' u'); uren.append(el('small', '', ' /mnd'));
    acties.append(uren);
    const knop = (soort, titel, doe) => { const b = el('button', 'ico'); b.type = 'button'; b.title = titel; b.setAttribute('aria-label', titel); b.innerHTML = ICOON[soort]; b.addEventListener('click', doe); acties.append(b); };
    knop('bewerk', 'Aanpassen', () => startBewerken(r));
    knop('kopie', 'Dupliceren en aanpassen', () => {
      if (staat.regels.length >= MAX) { toast('Je zit op het maximum aantal taken', null); $('toast-knop').hidden = true; return; }
      const vorig = foto(), hadIets = heeftInhoud(staat.concept) || staat.bewerkt;
      staat.concept = { ...leegConcept(), ...r, zin: '' }; delete staat.concept.id; staat.bewerkt = null; staat.opzij = null; geprobeerd = false;
      staat.concept.kopieVan = r.id; staat.concept.kopie = afdruk(staat.concept);
      bewaar(false); tekenBouw();
      if (hadIets) toast('Je zin is vervangen door een kopie', vorig);
      ga('zin'); scrollTo({ top: 0, behavior: 'smooth' });
    });
    knop('weg', 'Verwijderen', () => {
      const vorig = foto(); li.classList.add('weg');
      setTimeout(() => {
        staat.regels = staat.regels.filter(x => x.id !== r.id);
        if (staat.bewerkt === r.id) { staat.bewerkt = null; staat.concept = staat.opzij || leegConcept(); staat.opzij = null; }
        bewaar(); tekenBouw(); toast('Taak verwijderd', vorig);
      }, 240);
    });
    const badge = el('span', 'badge'); badge.style.setProperty('--k', Beeld.kleur(sysNaam(r))); badge.title = r.act; badge.append(Beeld.icoon(r.act, 17));
    li.append(badge, midden, acties);
    return li;
  }

  let getoondUren = 0, telTimer, vorigAantal = 0, vorigGevuld = -1, erbijId = null;
  function tekenRing() {
    const week = perWeek(), n = staat.regels.length;
    /* de ring toont de verhouding tussen je programma's, in de volgorde waarin je ze hebt toegevoegd; hij is altijd rond, er valt niets vol te maken */
    const uren = new Map(); for (const r of [...staat.regels].reverse()) uren.set(sysNaam(r), (uren.get(sysNaam(r)) || 0) + urenMaand(r));
    Beeld.ring($('ring-svg'), [...uren].map(([naam, u]) => ({ naam, uren: u })), 0);
    cancelAnimationFrame(telTimer);
    const van = getoondUren, begin = performance.now();
    const tel = nu => { const k = Math.min((nu - begin) / 700, 1), e = 1 - Math.pow(1 - k, 3); getoondUren = van + (week - van) * e; $('ring-uren').textContent = uurTekst(getoondUren); if (k < 1) telTimer = requestAnimationFrame(tel); };
    telTimer = requestAnimationFrame(tel);
    /* de stand: het aantal taken en het deel van de werkweek. Geen van beide heeft een minimum. */
    const echt = Math.round(dekking());
    /* taken: een stip per taak, zonder eind */
    const pips = $('doel-pips'), tonen = Math.min(n, 60);
    while (pips.children.length > tonen) pips.lastChild.remove();
    while (pips.children.length < tonen) pips.append(el('span'));
    [...pips.children].forEach((p, i) => { p.className = 'pip vol' + (i === n - 1 && n > vorigAantal ? ' nieuw' : ''); });
    vorigAantal = n;
    $('doel-taken-tekst').textContent = String(n);
    /* werkweek: de balk loopt tot 100% van de werkweek */
    $('doel-week-tekst').textContent = echt + '%';
    $('doel-week').querySelector('u').style.width = Math.min(100, echt) + '%';
    const sub = $('ring-sub'); sub.classList.toggle('let', teRuim());
    sub.textContent = !n ? 'Begin met wat je de meeste tijd kost'
      : teRuim() ? 'Meer dan je werkweek. Is een schatting te ruim?'
      : echt >= 95 ? 'Je hele werkweek staat erin. Mooi werk.'
      : 'Elke taak erbij maakt het beeld rijker.';
    const k = $('klaar-knop'), rond = staat.themaMax >= THEMAS.length - 1;
    /* Afronden bestaat pas als alle onderwerpen zijn gehad; tot die tijd is doorgaan naar het volgende onderwerp de enige weg vooruit */
    k.hidden = !rond;
    k.classList.toggle('dof', n < MIN); k.classList.toggle('klaar', n >= MIN && rond);
  }
  /* wie alle onderwerpen langs is en iets heeft ingevuld, is rond; het elfje zet dan zijn zonnebril op */
  const allesLangs = () => staat.themaMax >= THEMAS.length - 1 && staat.regels.length >= MIN;
  function tekenBouw(nieuwId) {
    $('toast-knop').hidden = false;
    if ($('precies').value !== staat.concept.zin) $('precies').value = staat.concept.zin;
    if (!staat.mijlpalen) staat.mijlpalen = MIJLPALEN.filter(m => m.haal()).map(m => m.id);
    tekenZin(); tekenRand(); tekenRegels(nieuwId); tekenRing(); tekenThema(); tekenMedailles();
    /* de toren van het elfje: een blok per taak, oudste onderaan; bij een nieuwe taak stapelt het elfje hem erbij */
    const blokken = blokkenNu();
    if (staat.haltes == null) staat.haltes = Elfje.bereikt(blokken);
    tekenVolgende();
    if (erbijId && erbijId === nieuwId && blokken.length && blokken[blokken.length - 1].id === nieuwId) Elfje.erbij(blokken, { drempel: allesLangs() }); else Elfje.zet(blokken, { drempel: allesLangs() });
    erbijId = null;
  }
  $('klaar-knop').addEventListener('click', () => {
    /* eerst alle onderwerpen langs: wie ergens niets mee doet klikt door */
    if (staat.themaMax < THEMAS.length - 1) { rondMelding = true; tekenRand(); const v = $('thema-verder'); v.classList.remove('schud'); void v.offsetWidth; v.classList.add('schud'); return; }
    /* een complete zin die nog niet is toegevoegd nemen we mee; een kopie zonder wijziging laten we los */
    if (kaleKopie(staat.concept)) { staat.concept = leegConcept(); kopieMelding = false; }
    else if (geldig(staat.concept) && (staat.bewerkt || staat.regels.length < MAX)) voegToe();
    else if (staat.bewerkt) stopBewerken();
    /* nog geen taak: niet stil weigeren, maar laten zien wat er nog moet */
    if (staat.regels.length < MIN) { voegToe(); return; }
    toon('controle');
  });
  $('terug-knop').addEventListener('click', () => toon('bouw'));

  /* ---------- programma's: snelkoppeling naar een nieuwe taak, meerdere taken per programma ---------- */
  function aantallen() { const m = new Map(); for (const r of staat.regels) m.set(sysNaam(r), (m.get(sysNaam(r)) || 0) + 1); return m; }
  function kiesSysteem(naam) {
    const d = staat.concept;
    if (L.systemen.includes(naam)) { d.sys = naam; d.sysAnders = ''; if (!d.subStam && !(L.subonderwerpen[naam] || []).includes(d.sub)) { d.sub = ''; d.subAnders = ''; } }
    else { d.sys = 'Anders'; d.sysAnders = naam; d.sub = 'Anders'; }
    staat.voorstel = null; bewaar(false);
  }
  function sysChip(naam, n) {
    const b = el('button', 'sys' + (n ? ' aan' : ' open'), naam + (n > 1 ? ' · ' + n : '')); b.type = 'button'; b.dataset.naam = naam;
    b.style.setProperty('--k', Beeld.kleur(naam)); b.prepend(Beeld.tegel(naam, 18));
    b.title = n ? 'Nog een taak in ' + naam : 'Nog geen taak in ' + naam + '. Klik om er een te beginnen.';
    return b;
  }
  /* ---------- controle voor het afronden ---------- */
  function tekenControle() {
    if (staat.regels.length < MIN) return toon('bouw');
    const n = aantallen().size, aantal = staat.regels.length, pct = Math.round(dekking());
    const stand = 'Je hebt ' + aantal + (aantal === 1 ? ' taak' : ' taken') + ' in ' + n + (n === 1 ? ' programma' : " programma's") + ', samen ongeveer ' + uurTekst(perWeek()) + ' uur per week. Dat is ' + pct + '% van je werkweek. ';
    $('c-titel').textContent = teRuim() ? 'Klopt dit nog?' : 'Staat alles erin?';
    $('c-tekst').textContent = teRuim() ? 'Samen is dit meer dan je werkweek. Loop je taken nog even na; misschien is een schatting te ruim.'
      : stand + 'Schiet je nog een taak te binnen, ook een kleine? Dan kun je die nog toevoegen.';
    const ol = $('c-lijst'), groot = [...staat.regels].sort((x, y) => urenMaand(y) - urenMaand(x)), TOON = 8; ol.textContent = '';
    for (const r of groot.slice(0, TOON)) {
      const li = el('li');
      li.append(Beeld.tegel(sysNaam(r), 22), el('span', 'c-taak', titel(r)), el('em', '', uurTekst(urenMaand(r) / WEKEN_PER_MAAND) + ' u /wk'));
      ol.append(li);
    }
    if (groot.length > TOON) ol.append(el('li', 'meer', 'en nog ' + (groot.length - TOON) + (groot.length - TOON === 1 ? ' kleinere taak' : ' kleinere taken')));
    if ($('c-extra').value !== staat.extra) $('c-extra').value = staat.extra;
  }
  $('c-extra').addEventListener('input', e => { staat.extra = e.target.value; bewaar(false); });
  $('c-ja').addEventListener('click', () => { staat.bevestigd = true; feest = true; bewaar(); if (wolk()) Opslag.nu(staat); toon('spiegel'); });
  $('c-nee').addEventListener('click', () => toon('bouw'));

  /* ---------- spiegel ---------- */
  let feest = false;
  function tekenSpiegel() {
    if (!staat.regels.length) return toon('bouw');
    if (staat.gemeld && !$('mail-melding').textContent) { $('mail-melding').textContent = 'Je staat op de lijst voor de uitkomsten.'; $('mail-melding').classList.add('goed'); }
    const som = sleutel => { const m = {}; for (const r of staat.regels) m[sleutel(r)] = (m[sleutel(r)] || 0) + urenMaand(r); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const perSys = som(sysNaam), perAct = som(r => r.act), alles = totaal();
    const delen = perSys.map(([naam, uren]) => ({ naam, uren }));
    const metAI = staat.regels.filter(r => r.ai === 'ja').length;
    $('spiegel-zin').textContent = staat.regels.length + (staat.regels.length === 1 ? ' taak in ' : ' taken in ') + perSys.length + (perSys.length === 1 ? ' programma' : " programma's") + '. Het meeste gaat naar ' + perSys[0][0] + ': ongeveer ' + nl(perSys[0][1] / urenPerWerkdag()) + ' werkdagen per maand.' + (metAI ? ' Bij ' + metAI + (metAI === 1 ? ' taak' : ' taken') + ' gebruik je al AI.' : '');
    const svg = $('spiegel-ring'); svg.querySelectorAll('.deel').forEach(c => c.remove());
    setTimeout(() => Beeld.ring(svg, delen, 0), 200);
    telOp($('spiegel-totaal'), alles);
    const leg = $('spiegel-legenda'); leg.textContent = '';
    for (const d of delen) {
      const rij = el('div', 'leg-rij');
      rij.append(Beeld.tegel(d.naam, 26), el('span', 'leg-naam', d.naam), el('b', '', nl(d.uren, 0) + ' u'), el('em', '', Math.round(d.uren / alles * 100) + '%'));
      leg.append(rij);
    }
    const b = $('spiegel-balken'); b.textContent = '';
    const max = perAct[0][1] || 1;
    for (const [naam, uren] of perAct) {
      const rij = el('div', 'balk-rij'), spoor = el('div', 'spoor'), i = el('i'), kop = el('span', 'balk-naam');
      kop.append(Beeld.icoon(naam, 17), document.createTextNode(naam));
      spoor.append(i); rij.append(kop, spoor, el('em', '', nl(uren, 0) + ' uur')); b.append(rij);
      requestAnimationFrame(() => requestAnimationFrame(() => { i.style.width = (uren / max * 100) + '%'; }));
    }
    const t = $('spiegel-top'); t.textContent = '';
    for (const r of [...staat.regels].sort((x, y) => urenMaand(y) - urenMaand(x)).slice(0, 3)) {
      const d = el('div'), kop = el('div', 'top-kop'); kop.append(Beeld.tegel(sysNaam(r), 24), el('b', '', nl(urenMaand(r), 0) + ' u'));
      d.append(kop, el('span', 'top-taak', titel(r)), el('span', '', r.act + ' in ' + sysNaam(r))); t.append(d);
    }
    if (feest) { feest = false; setTimeout(() => Beeld.confetti(delen.map(d => Beeld.kleur(d.naam)).concat(Beeld.FEEST)), 350); }
  }
  function telOp(doel, eind) {
    const begin = performance.now();
    (function stap(nu) { const k = Math.min((nu - begin) / 900, 1), e = 1 - Math.pow(1 - k, 3); doel.textContent = nl(eind * e, 0); if (k < 1) requestAnimationFrame(stap); })(begin);
  }

  /* ---------- je eigen overzicht als pdf ---------- */
  function pdfGegevens() {
    const som = sleutel => { const m = {}; for (const r of staat.regels) m[sleutel(r)] = (m[sleutel(r)] || 0) + urenMaand(r); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const teksten = (window.Tekst && Tekst.werk) || {}, zonderSter = t => String(t || '').replace(/\*/g, '');
    return {
      titel: zonderSter(teksten['eind.titel']), dank: (zonderSter(teksten['eind.klein']) + ' Bewaar dit overzicht: zodra de uitkomsten voor heel Spring er zijn, leg je ze ernaast.').trim(),
      datum: new Date().toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }),
      bu: staat.profiel.bu, rol: staat.profiel.rol, naam: staat.profiel.naam.trim(), werkuren: getal(staat.profiel.uren) || 0,
      urenWeek: perWeek(), urenMaand: totaal(), dekkingPct: dekking(),
      programmas: som(sysNaam).map(([naam, uren]) => ({ naam, uren, kleur: Beeld.kleur(naam), letters: Beeld.letters(naam) })),
      activiteiten: som(r => r.act).map(([naam, uren]) => ({ naam, uren })),
      taken: [...staat.regels].sort((x, y) => urenMaand(y) - urenMaand(x)).map(r => ({
        titel: titel(r), programma: sysNaam(r), activiteit: r.act, onderwerp: r.zin ? subNaam(r) : '', invoer: tijdTekst(r),
        urenMaand: urenMaand(r), kleur: Beeld.kleur(sysNaam(r)), letters: Beeld.letters(sysNaam(r)),
      })),
    };
  }
  /* de pdf-bibliotheek is groot en wordt pas opgehaald als iemand het overzicht wil */
  const laadScript = src => new Promise((klaar, mis) => { const s = document.createElement('script'); s.src = src; s.onload = klaar; s.onerror = () => mis(new Error('laden mislukt: ' + src)); document.head.append(s); });
  $('pdf-knop').addEventListener('click', async () => {
    const knop = $('pdf-knop'), melding = $('pdf-melding');
    if (knop.disabled || !staat.regels.length) return;
    knop.disabled = true; melding.textContent = 'Je overzicht wordt gemaakt…';
    try {
      if (!window.jspdf) await laadScript('vendor/jspdf.umd.min.js');
      window.WerktijdPdf.maak(window.jspdf.jsPDF, pdfGegevens()).save('Mijn werk in software - Spring.pdf');
      melding.textContent = 'Je overzicht staat bij je downloads.';
    } catch (e) {
      console.error('pdf', e); melding.textContent = 'Het lukt nu niet om de pdf te maken. Probeer het zo nog eens.';
    }
    knop.disabled = false;
  });

  /* ---------- e-mailadres voor de uitkomsten: gaat los van de antwoorden naar een eigen lijst ---------- */
  const MAIL_TEKST = {
    ok: 'Gelukt. Je krijgt de uitkomsten zodra ze er zijn.',
    uit: 'Deze proefversie is nog niet aangesloten op de opslag. Je adres is niet bewaard.',
    ongeldig: 'Dit lijkt geen geldig e-mailadres. Kijk het nog even na.',
    geen_toegang: 'Deze link klopt niet. Vraag een nieuwe link.',
    offline: 'Geen verbinding. Probeer het zo nog eens.',
    fout: 'Het lukt nu niet. Probeer het later nog eens.',
  };
  $('mail-knop').addEventListener('click', async () => {
    const knop = $('mail-knop'), veld = $('mail-adres'), melding = $('mail-melding'), adres = veld.value.trim();
    if (knop.disabled) return;
    melding.classList.remove('goed');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adres) || adres.length > 254) { melding.textContent = MAIL_TEKST.ongeldig; veld.focus(); return; }
    knop.disabled = true; melding.textContent = 'Even geduld…';
    let uit = 'uit';
    try { if (window.Opslag && Opslag.meldAan) uit = await Opslag.meldAan(adres); } catch (e) { console.error('aanmelden', e); uit = 'fout'; }
    knop.disabled = false; melding.textContent = uit === 'uit' && wolk() ? 'Testmodus: je adres is niet bewaard.' : MAIL_TEKST[uit] || MAIL_TEKST.fout;
    if (uit === 'ok') { melding.classList.add('goed'); veld.value = ''; staat.gemeld = true; bewaar(false); }
  });
  $('mail-adres').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('mail-knop').click(); } });

  /* ---------- keuzelijst ---------- */
  let lijst = null;
  function openLijst(anker, opties, opKies, { zoek = false, terug = null, raster = false }) {
    sluitLijst();
    const doos = $('lijst'), veld = $('lijst-zoek'), ul = $('lijst-opties');
    let zichtbaar = opties, aan = 0, typtekst = '', typtijd = 0;
    veld.hidden = !zoek; veld.value = ''; veld.placeholder = 'Typ om te zoeken';
    doos.classList.toggle('raster', raster);
    const teken = () => {
      ul.textContent = '';
      zichtbaar.forEach((o, i) => {
        const li = el('li', (i === aan ? 'aan ' : '') + (o.k || '') + (o.voor ? ' met' : '')); li.setAttribute('role', 'option');
        const tekst = el('div', '', o.t || o.w); if (o.s) tekst.append(el('small', '', o.s));
        if (o.voor) li.append(o.voor()); li.append(tekst);
        li.addEventListener('mousemove', () => { if (aan !== i) { aan = i; teken(); } });
        li.addEventListener('click', () => kies(o));
        ul.append(li);
      });
      if (!zichtbaar.length) ul.append(el('li', 'leeg', 'Niets gevonden'));
      const li = ul.children[aan]; if (li) li.scrollIntoView({ block: 'nearest' });
    };
    /* in het raster volgen de pijltjes wat je ziet: omlaag is de optie eronder, rechts de optie ernaast */
    const stap = (dx, dy) => {
      const items = [...ul.children], nu = items[aan]; if (!nu) return;
      const r = nu.getBoundingClientRect(); let beste = -1, score = Infinity;
      items.forEach((li, i) => {
        if (i === aan) return;
        const q = li.getBoundingClientRect(), vert = (q.top - r.top) * dy, hor = (q.left - r.left) * dx;
        if (dy && vert <= 1) return;
        if (dx && (hor <= 1 || Math.abs(q.top - r.top) > 4)) return;
        const s = dy ? vert * 10 + Math.abs(q.left - r.left) : hor;
        if (s < score) { score = s; beste = i; }
      });
      if (beste >= 0) { aan = beste; teken(); }
    };
    /* kiest iemand Anders na het typen van iets wat niet in de lijst staat, dan nemen we die tekst mee */
    const kies = o => { const q = veld.value.trim(), alleenAnders = zichtbaar.length === 1 && o.w === 'Anders'; sluitLijst(); opKies(o.w, alleenAnders ? q : ''); };
    const filter = () => {
      const q = veld.value.trim().toLowerCase();
      zichtbaar = opties.filter(o => (o.t || o.w).toLowerCase().includes(q) || o.w === 'Anders');
      aan = 0; teken();
    };
    const toets = e => {
      if (raster && !smal() && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); stap(0, e.key === 'ArrowDown' ? 1 : -1); }
      else if (raster && !smal() && !veld.value && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); stap(e.key === 'ArrowRight' ? 1 : -1, 0); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); aan = Math.min(aan + 1, zichtbaar.length - 1); teken(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); aan = Math.max(aan - 1, 0); teken(); }
      else if (e.key === 'Tab' && e.shiftKey) { if (terug) { e.preventDefault(); sluitLijst(); terug(); } }
      else if (e.key === 'Enter' || e.key === 'Tab') { if (zichtbaar[aan]) { e.preventDefault(); kies(zichtbaar[aan]); } }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); sluitLijst(); anker.focus(); }
      else if (!zoek && e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey) {
        /* doortypen: "maand" kiest per maand, niet per dag omdat de d als laatste komt */
        typtekst = (performance.now() - typtijd < 900 ? typtekst : '') + e.key.toLowerCase(); typtijd = performance.now();
        const begint = t => zichtbaar.findIndex(o => o.w.toLowerCase().replace(/^per /, '').startsWith(t));
        let i = begint(typtekst); if (i < 0) { typtekst = e.key.toLowerCase(); i = begint(typtekst); }
        if (i >= 0) { aan = i; teken(); }
      }
    };
    const buiten = e => { if (!doos.contains(e.target) && !anker.contains(e.target)) sluitLijst(); };
    veld.oninput = filter;
    document.addEventListener('keydown', toets, true);
    setTimeout(() => { if (lijst && lijst.toets === toets) document.addEventListener('pointerdown', buiten, true); }, 0);
    lijst = { toets, buiten, anker };
    anker.classList.add('open');
    doos.hidden = false; teken(); plaatsLijst();
    if (zoek && !smal()) veld.focus(); else if (!smal()) anker.focus();
  }
  function plaatsLijst() {
    if (!lijst) return;
    const r = lijst.anker.getBoundingClientRect(), doos = $('lijst');
    doos.style.left = Math.max(10, Math.min(r.left + scrollX, scrollX + innerWidth - doos.offsetWidth - 10)) + 'px';
    doos.style.top = (r.bottom + scrollY + 8) + 'px';
  }
  addEventListener('resize', plaatsLijst);
  function sluitLijst() {
    if (!lijst) return;
    document.removeEventListener('keydown', lijst.toets, true);
    document.removeEventListener('pointerdown', lijst.buiten, true);
    lijst.anker.classList.remove('open');
    $('lijst').hidden = true; lijst = null;
  }

  /* ---------- voor de bewerkstand van de teksten ---------- */
  /* een scherm tonen zonder iets te bewaren; de eindpagina zo nodig met voorbeeldtaken, zodat hij er gevuld uitziet */
  const voorbeeldTaken = () => [['Lezen', 'Outlook', '1,5', 'per dag'], ['Aanmaken', 'Dynamics', '4', 'per week'], ['Schrijven', 'Word', '3', 'per week'], ['Bewerken', 'Excel', '6', 'per maand']]
    .filter(v => L.systemen.includes(v[1]))
    .map((v, i) => ({ ...leegConcept(), id: 'vb' + i, act: v[0], sys: v[1], sub: (L.subonderwerpen[v[1]] || ['Voorbeeld'])[0], uren: v[2], eenheid: 'uur', periode: v[3] }));
  window.Werktijd = {
    bekijk(scherm) {
      sluitLijst();
      for (const s of SCHERMEN.concat('gegevens')) $('scherm-' + s).hidden = s !== scherm;
      $('terug').hidden = true; $('profiel-chip').hidden = true; $('toast').hidden = true; $('geluid-knop').hidden = true;
      if (scherm === 'spiegel') { const echt = staat.regels; if (!echt.length) staat.regels = voorbeeldTaken(); tekenSpiegel(); staat.regels = echt; }
      scrollTo({ top: 0 });
    },
  };

  /* ---------- begin ---------- */
  Beeld.held($('held'));
  Elfje.maak($('toneel'));
  const sluit = (window.WERKTIJD_CONFIG || {}).sluitdatum, dicht = !!sluit && new Date(sluit + 'T23:59:59') < new Date();
  if (dicht) { $('w-voet').hidden = true; $('welkom-melding').textContent = 'De enquête is gesloten. Bedankt voor het meedoen.'; staat.scherm = 'welkom'; }
  document.addEventListener('keydown', e => {
    if (dicht || staat.scherm !== 'welkom' || gegevensOpen || (window.Tekst && Tekst.bewerk) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') naarStap(wStap + 1); else if (e.key === 'ArrowLeft') naarStap(wStap - 1);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plaatsLijst);
  toon(dicht ? 'welkom' : startFout() ? (staat.scherm === 'start' ? 'start' : 'welkom') : staat.scherm === 'spiegel' && staat.bevestigd && staat.regels.length >= MIN ? 'spiegel' : staat.scherm === 'bouw' || staat.scherm === 'controle' || staat.scherm === 'spiegel' ? 'bouw' : staat.scherm);
})();
