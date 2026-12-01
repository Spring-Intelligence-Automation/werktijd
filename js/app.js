/* Werktijd-enquête: de pagina zelf. Zoveel mogelijk taken in software, van groot naar klein. Bewaren gaat via js/opslag.js. */
(() => {
  const L = window.LIJSTEN;
  const SLEUTEL = 'werktijd-v1';
  /* MAX is alleen een technische grens; voor de respondent is er geen limiet */
  const MIN = 1, MAX = 200, WEKEN_PER_MAAND = 4.33;
  /* de drempel: minstens tien taken en minstens een vijfde van de werkweek. Het is een ondergrens, geen eindpunt:
     wie verder wil, vult door tot zijn hele werkweek erin staat. */
  /* 10% volgens de tekst op de beginpagina die Beau op 1-12 zelf heeft vastgelegd (was 20%) */
  const DOEL_TAKEN = 10, DOEL_PCT = 10;
  /* spreiding: voor het doel telt één programma voor hoogstens een kwart mee (5% van de werkweek), zodat niemand klaar is met alleen
     Teams-vergaderingen. De uren zelf tellen overal volledig mee; dit raakt alleen de voortgang naar het doel. */
  const DOEL_AANDEEL = 0.25;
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
  const el = (tag, klasse, tekst) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (tekst != null) e.textContent = tekst; return e; };
  const getal = s => parseFloat(String(s).replace(',', '.'));
  const nl = (n, d = 1) => n.toLocaleString('nl-NL', { maximumFractionDigits: d });
  const smal = () => matchMedia('(max-width:760px)').matches;
  /* tijd opgeven kan op drie manieren: uren of minuten in totaal, of een aantal keer met de tijd per keer (eenheid = 'keer') */
  function leegConcept() { return { act: '', sys: '', sysAnders: '', sub: '', subAnders: '', uren: '', eenheid: 'uur', periode: '', duur: '', duurEenheid: 'minuten', zin: '' }; }
  const VOORINGEVULD = ['eenheid', 'duurEenheid'];
  function beginStaat() { return { profiel: { bu: '', buAnders: false, rol: '', uren: '40', naam: '' }, regels: [], concept: leegConcept(), bewerkt: null, opzij: null, voorstel: null, laatste: null, programmas: [], mijlpalen: [], haltes: 0, gevraagd: false, extra: '', gemeld: false, bevestigd: false, scherm: 'welkom' }; }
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
      s.regels = s.regels.filter(r => r && r.id && r.act).map(r => ({ ...leegConcept(), ...r }));
      s.concept = { ...leegConcept(), ...(s.concept || {}) };
      s.opzij = s.opzij ? { ...leegConcept(), ...s.opzij } : null;
      s.voorstel = s.voorstel || null; s.laatste = s.laatste || null; delete s.rest; s.gemeld = !!s.gemeld; s.gevraagd = !!s.gevraagd; s.haltes = typeof s.haltes === 'number' ? s.haltes : null; s.mijlpalen = Array.isArray(s.mijlpalen) ? s.mijlpalen : null;   /* null: oude opslag, stil bijwerken */ s.extra = typeof s.extra === 'string' ? s.extra : '';
      s.programmas = Array.isArray(s.programmas) ? s.programmas.filter(x => typeof x === 'string' && x.trim()) : []; s.bevestigd = !!s.bevestigd;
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
  function urenMaand(r) {
    const n = getal(r.uren) || 0, f = FACTOR[r.periode] || 0;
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
  const teRuim = () => { const m = werkMaand(); return m > 0 && totaal() > m * 1.05; };
  const perWeek = () => totaal() / WEKEN_PER_MAAND;
  const dekking = () => { const m = werkMaand(); return m ? totaal() / m * 100 : 0; };
  function doelStand() {
    const w = werkMaand(), grens = DOEL_PCT * DOEL_AANDEEL, per = new Map(), vol = []; let pct = 0;
    for (const r of staat.regels) per.set(sysNaam(r), (per.get(sysNaam(r)) || 0) + urenMaand(r));
    if (w) for (const [naam, u] of per) { const p = u / w * 100; if (p > grens + 1e-9) vol.push(naam); pct += Math.min(p, grens); }
    return { pct, vol, grens };
  }
  const doelGehaald = () => staat.regels.length >= DOEL_TAKEN && doelStand().pct >= DOEL_PCT - 1e-9;
  const opsomming = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];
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
    if (!subNaam(d)) o.push([d.sub === 'Anders' ? 'subAnders' : 'sub', 'het onderwerp']);
    if (!urenGoed(d)) o.push(['uren', d.eenheid === 'keer' ? 'hoe vaak' : d.eenheid === 'minuten' ? 'de minuten' : 'de uren']);
    if (!d.periode) o.push(['periode', 'de periode']);
    if (!duurGoed(d)) o.push(['duur', 'de tijd per keer']);
    return o;
  }
  const geldig = d => !ontbreekt(d).length;

  /* ---------- schermen ---------- */
  /* elk scherm heeft een vorige, tot aan het voorblad; de terugknop van de browser volgt dezelfde weg */
  const SCHERMEN = ['welkom', 'start', 'programmas', 'bouw', 'controle', 'spiegel'];
  const VORIGE = { start: 'welkom', programmas: 'start', bouw: 'programmas', controle: 'bouw', spiegel: 'controle' };
  let eersteScherm = true;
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
    /* de taken kunnen pas als er programma's zijn aangeklikt */
    if ((scherm === 'bouw' || scherm === 'controle') && !gekozen().length) scherm = 'programmas';
    try {
      if (eersteScherm) history.replaceState({ scherm }, '');
      else if (!viaGeschiedenis && (history.state || {}).scherm !== scherm) history.pushState({ scherm }, '');
    } catch { /* geen geschiedenis beschikbaar: de knop in de pagina werkt nog wel */ }
    eersteScherm = false;
    staat.scherm = scherm; bewaar(false); sluitLijst();
    $('terug').hidden = !VORIGE[scherm];
    $('geluid-knop').hidden = scherm !== 'bouw';
    stilTeller = 0; verbergWolkje(); planStil();
    $('terug').title = { start: 'Terug naar de uitleg', programmas: 'Terug naar je gegevens', bouw: 'Terug naar je programma’s', controle: 'Terug naar je taken', spiegel: 'Terug naar de controle' }[scherm] || '';
    $('toast').hidden = true; terugNaar = null;
    for (const s of SCHERMEN) $('scherm-' + s).hidden = s !== scherm;
    tekenChip();
    if (scherm === 'start') tekenStart();
    if (scherm === 'programmas') tekenProgrammas();
    if (scherm === 'bouw') { tekenBouw(); if (!staat.bewerkt && staat.regels.length < MAX) ga(eersteLege()); }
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
  $('terug').addEventListener('click', () => { if (gegevensOpen) return toon(staat.scherm); if (staat.scherm === 'bouw' && staat.bewerkt) stopBewerken(); toon(VORIGE[staat.scherm] || 'welkom'); });
  addEventListener('popstate', e => {
    let doel = e.state && e.state.scherm; if (!doel || !$('scherm-' + doel)) return;
    if (doel === 'gegevens') return toon('gegevens', true);
    if (gegevensOpen && doel === staat.scherm) return toon(doel, true);
    /* nooit een scherm tonen dat nog niet kan: zonder gegevens naar start, zonder genoeg taken naar de taken */
    if (doel !== 'welkom' && doel !== 'start' && startFout()) doel = 'start';
    else if ((doel === 'bouw' || doel === 'controle' || doel === 'spiegel') && !gekozen().length) doel = 'programmas';
    else if ((doel === 'controle' || doel === 'spiegel') && staat.regels.length < MIN) doel = 'bouw';
    else if (doel === 'spiegel' && !staat.bevestigd) doel = 'controle';
    if (doel !== staat.scherm) toon(doel, true);
  });

  /* ---------- start ---------- */
  function startFout() {
    const p = staat.profiel, u = getal(p.uren);
    if (!p.bu.trim()) return p.buAnders ? ['Vul in bij welke Business Unit je werkt.', 'p-bu-anders'] : ['Kies eerst je Business Unit.', 'p-bu'];
    if (!p.rol) return ['Kies eerst je rol.', 'p-rol'];
    if (!(u >= 1 && u <= 80)) return ['Vul je werkuren per week in, tussen 1 en 80.', 'p-uren'];
    return null;
  }
  function tekenStart() {
    const p = staat.profiel;
    $('p-bu').textContent = p.buAnders ? 'Anders, namelijk …' : p.bu; $('p-rol').textContent = p.rol;
    $('p-bu-anders-veld').hidden = !p.buAnders; if (p.buAnders && $('p-bu-anders').value !== p.bu) $('p-bu-anders').value = p.bu;
    if ($('p-uren').value !== p.uren) $('p-uren').value = p.uren;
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
  $('p-naam').addEventListener('input', e => { staat.profiel.naam = e.target.value; bewaar(false); });
  $('welkom-knop').addEventListener('click', () => toon(startFout() ? 'start' : 'bouw'));   /* zonder programma's stuurt toon door naar die stap */
  for (const id of ['p-bu-anders', 'p-uren', 'p-naam']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('start-knop').click(); });
  $('start-knop').addEventListener('click', () => {
    const fout = startFout();
    if (!fout) return toon(staat.regels.length ? 'bouw' : 'programmas');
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
    const medaille = [[1, 'je eerste medaille'], [5, 'de medaille voor vijf taken'], [DOEL_TAKEN, 'de drempel'], [20, 'de medaille voor twintig taken']].find(x => n < x[0]);
    const doel = medaille && medaille[0] - n <= halte.blokken ? { n: medaille[0] - n, naam: medaille[1] } : { n: halte.blokken, naam: halte.naam };
    return 'Nog ' + (doel.n === 1 ? 'één taak' : doel.n + ' taken') + ' tot ' + doel.naam;
  }
  function tekenVolgende() { $('volgende').textContent = volgendDoel(); }

  /* ---------- mijlpalen: medailles die je verdient tijdens het invullen ---------- */
  const MIJLPALEN = [
    { id: 'eerste', kort: '1', naam: 'Eerste taak', tekst: 'De eerste staat erin. Zo gaat het verder.', haal: () => staat.regels.length >= 1 },
    { id: 'vijf', kort: '5', naam: 'Vijf taken', tekst: 'Je bent halverwege de drempel.', haal: () => staat.regels.length >= 5 },
    { id: 'breed', kort: '4×', naam: 'Vier programma’s', tekst: 'Je werk staat er nu breed in.', haal: () => aantallen().size >= 4 },
    { id: 'tien', kort: '10', naam: 'Tien taken', tekst: 'De drempel voor taken is gehaald.', groot: true, haal: () => staat.regels.length >= DOEL_TAKEN },
    { id: 'week20', kort: DOEL_PCT + '%', naam: DOEL_PCT + '% van je week', tekst: 'De drempel voor je werkweek is gehaald.', groot: true, haal: () => doelStand().pct >= DOEL_PCT - 1e-9 },
    { id: 'drempel', kort: '★', naam: 'Drempel gehaald', tekst: 'De ondergrens staat. Ga gerust door.', groot: true, haal: () => doelGehaald() },
    { id: 'langs', kort: '✓', naam: 'Alles langs geweest', tekst: 'Elk programma dat je aanklikte heeft nu een taak.', groot: true, haal: () => { const g = gekozen(), t = aantallen(); return g.length >= 3 && g.every(p => t.has(p)); } },
    { id: 'twintig', kort: '20', naam: 'Twintig taken', tekst: 'Ver boven de drempel. Hier hebben we veel aan.', groot: true, haal: () => staat.regels.length >= 20 },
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
    /* vallen de drempels samen, dan één banner voor de hele drempel in plaats van drie achter elkaar */
    const samen = nieuw.some(m => m.id === 'drempel');
    const banners = nieuw.filter(m => !(samen && (m.id === 'tien' || m.id === 'week20'))).sort((x, y) => (y.id === 'drempel') - (x.id === 'drempel') || !!y.groot - !!x.groot);
    /* de drempel is een tussenstation: de banner wijst meteen naar wat erna komt */
    for (const m of banners) Feest.banner(m.id === 'drempel' ? { ...m, tekst: 'De ondergrens staat. Volgende halte: ' + Elfje.volgende(blokkenNu()).naam + '.' } : m);
    if (nieuw.some(m => m.groot)) setTimeout(() => Beeld.confetti([...aantallen().keys()].map(Beeld.kleur).concat(Beeld.FEEST)), 250);
    return nieuw.some(m => m.groot) ? 2 : 1;
  }

  /* ---------- ideeën: onderwerpen in je eigen programma's waar nog geen taak voor staat ---------- */
  let huidigeIdeeen = [];
  function ideeen(max) {
    const tel = aantallen(), uit = [];
    const vrij = gekozen().filter(p => L.systemen.includes(p) && (L.subonderwerpen[p] || []).length)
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
    const open = gekozen().filter(p => !aantallen().has(p)), wk = $('elf-wolkje');
    const prog = open.length && vraagNr % 2 === 0 ? open[(vraagNr / 2) % open.length] : '';
    wk.textContent = prog ? 'Nog niets bij ' + prog + '. Wat doe je daar het vaakst?' : VRAGEN[(vraagNr + staat.regels.length) % VRAGEN.length];
    wk.dataset.prog = prog; wk.hidden = false; vraagNr++; stilTeller++; Elfje.vraag(true);
    wolkTimer = setTimeout(() => { verbergWolkje(); planStil(); }, 11000);
  }
  for (const soort of ['keydown', 'pointerdown', 'input']) document.addEventListener(soort, e => { if (staat.scherm === 'bouw' && !(e.target.closest && e.target.closest('#elf-wolkje'))) stilReset(); }, true);
  $('elf-wolkje').addEventListener('click', e => { const prog = e.currentTarget.dataset.prog; stilReset(); if (prog) kiesSysteem(prog); ga(eersteLege()); });

  /* ---------- programma's kiezen: het lijstje dat de respondent daarna langsloopt ---------- */
  const zelfde = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  /* aangeklikt of al in gebruik bij een taak; vaste programma's eerst, in de volgorde van de lijst */
  function gekozen() {
    const uit = [], taken = [...aantallen().keys()];
    for (const sys of L.systemen) if (staat.programmas.some(p => zelfde(p, sys)) || taken.some(t => zelfde(t, sys))) uit.push(sys);
    for (const p of staat.programmas.concat(taken)) if (p && !uit.some(u => zelfde(u, p))) uit.push(p);
    return uit;
  }
  /* drie groepen: gewone programma's (met wat je er zelf bij typt), AI-assistenten, en werk dat nu nog zonder software gaat */
  const GROEPEN = L.groepen || { ai: [], zonder: '' };
  const ZONDER = GROEPEN.zonder;
  function tekenProgrammas(net) {
    const doos = $('prog-groepen'), aan = gekozen(), n = aantallen(); doos.textContent = '';
    const bijzonder = GROEPEN.ai.concat(ZONDER ? [ZONDER] : []);
    const eigen = aan.filter(p => !L.systemen.includes(p));
    const tegel = naam => {
      const staatAan = aan.includes(naam), taken = n.get(naam) || 0;
      const b = el('button', 'prog' + (staatAan ? ' aan' : '') + (naam === net ? ' net' : '')); b.type = 'button';
      b.style.setProperty('--k', Beeld.kleur(naam)); b.setAttribute('aria-pressed', staatAan);
      b.append(Beeld.tegel(naam, 30), el('span', 'naam', naam));
      b.addEventListener('click', () => {
        if (staatAan && taken) { $('prog-melding').textContent = 'Bij ' + naam + ' staan al taken. Verwijder die eerst als je dit toch niet gebruikt.'; return; }
        if (staatAan) staat.programmas = staat.programmas.filter(p => !zelfde(p, naam)); else staat.programmas.push(naam);
        bewaar(); tekenProgrammas(naam);
        if (!staatAan) Beeld.vonk(doos.querySelector('.prog.net'), Beeld.kleur(naam));
      });
      return b;
    };
    const groep = (kop, uitleg, namen) => {
      if (!namen.length) return;
      if (kop) doos.append(el('p', 'label prog-kop', kop));
      if (uitleg) doos.append(el('p', 'prog-uitleg', uitleg));
      const raster = el('div', 'prog-raster'); for (const naam of namen) raster.append(tegel(naam)); doos.append(raster);
    };
    groep('', '', L.systemen.filter(p => !bijzonder.includes(p)).concat(eigen));
    groep('AI-assistenten', 'Voor werk dat in het gesprek met AI zelf gebeurt. Maak je er iets mee in een ander programma, zet die taak dan bij dat programma.', GROEPEN.ai);
    groep('Nog niet in software', 'Bellen, afspraken, bezichtigingen, papier: werk dat nu buiten een programma gebeurt en straks misschien met AI kan.', ZONDER ? [ZONDER] : []);
    const k = aan.length;
    $('prog-knop').classList.toggle('klaar', k > 0); $('prog-knop').classList.toggle('dof', !k);
    $('prog-melding').textContent = !k ? '' : k + (k === 1 ? ' keuze' : ' keuzes') + ' aangeklikt. Twijfel je? Klik het aan; je kunt later terug.';
  }
  function voegProgrammaToe() {
    const veld = $('prog-nieuw'), naam = veld.value.trim().replace(/\s+/g, ' '); if (!naam) { veld.focus(); return; }
    const bekend = L.systemen.find(sys => zelfde(sys, naam)) || gekozen().find(p => zelfde(p, naam));
    if (!staat.programmas.some(p => zelfde(p, bekend || naam))) staat.programmas.push(bekend || naam);
    veld.value = ''; bewaar(); tekenProgrammas(bekend || naam); veld.focus();
  }
  $('prog-voeg').addEventListener('click', voegProgrammaToe);
  $('prog-nieuw').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (e.target.value.trim()) voegProgrammaToe(); else $('prog-knop').click(); } });
  $('prog-knop').addEventListener('click', () => {
    if ($('prog-nieuw').value.trim()) voegProgrammaToe();
    if (!gekozen().length) { $('prog-melding').textContent = 'Klik eerst minstens één programma aan.'; return; }
    toon('bouw');
  });

  /* ---------- zinnenbouwer ---------- */
  function volgorde() {
    const d = staat.concept, v = ['act'];
    if (d.sys === 'Anders') v.push('sysAnders', 'subAnders');
    else v.push('sys', d.sub === 'Anders' ? 'subAnders' : 'sub');
    return v.concat('uren', 'periode', d.eenheid === 'keer' ? ['duur'] : [], 'zin');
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
        if (slot === 'sysAnders') { staat.concept.sys = ''; staat.concept.sub = ''; ga('sys'); } else { staat.concept.sub = ''; ga('sub'); }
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
    z.append(d.sub === 'Anders' ? plekInvoer('subAnders', d.subAnders, 'waarover', true) : plekKnop('sub', d.sub || 'een onderwerp', !!d.sub));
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
  $('keer-knop').addEventListener('click', () => { staat.concept.eenheid = 'keer'; bewaar(false); ga('uren'); });

  function tekenRand() {
    const d = staat.concept, n = staat.regels.length, vol = n >= MAX && !staat.bewerkt;
    $('bouw-kicker').textContent = staat.bewerkt ? 'Taak aanpassen' : vol ? 'Maximum bereikt' : n === 0 ? 'Je grootste taak' : 'Taak ' + (n + 1);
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
    else if (String(d.uren).trim() && !urenGoed(d)) { tekst = d.eenheid === 'keer' ? 'Vul in hoe vaak je dit doet, hoogstens 1000 keer.' : 'Vul een aantal ' + (d.eenheid === 'minuten' ? 'minuten in, hoogstens 600.' : 'uren in, hoogstens 200.'); let_op = true; }
    else if (String(d.duur).trim() && !duurGoed(d)) { tekst = 'Vul de tijd per keer in, hoogstens ' + (d.duurEenheid === 'uur' ? '200 uur.' : '600 minuten.'); let_op = true; }
    else if (geprobeerd && mist.length) { tekst = 'Nog invullen: ' + mist.map(m => m[1]).join(', ') + '.'; let_op = true; }
    else if (urenMaand(d) > 0 && duurGoed(d)) tekst = 'Dat is ' + nl(urenMaand(d)) + ' uur per maand.' + (!mist.length && !d.zin.trim() ? ' Toelichten hoeft niet. Doe het wel als de zin niet precies zegt wat je doet.' : '');
    else if (!vol && d.eenheid === 'keer' && actief === 'uren' && !String(d.uren).trim()) tekst = 'Hoe vaak doe je dit? Kies daarna per dag, week, maand of jaar.';
    else if (!vol && d.eenheid === 'keer' && actief === 'duur' && !String(d.duur).trim()) tekst = 'Hoe lang duurt het per keer? Een schatting is genoeg.';
    else if (!vol && d.eenheid !== 'keer' && (actief === 'uren' || actief === 'periode') && !String(d.uren).trim()) { tekst = 'Lastig te schatten? Vul in hoe vaak je het doet en hoe lang het per keer duurt.'; keerLink = true; }
    else if (staat.bewerkt) tekst = 'Klik op het deel van de zin dat je wilt veranderen.';
    else if (n === 0) tekst = 'Typ om te zoeken, Enter om te kiezen. Het kan helemaal zonder muis.';
    else if (!heeftInhoud(d)) tekst = JUICH[n % JUICH.length] + ' ' + volgendDoel() + '.';
    h.textContent = tekst; h.classList.toggle('let', let_op);
    $('keer-knop').hidden = !keerLink;
  }

  function ga(slot) {
    actief = slot; sluitLijst(); tekenZin(); tekenRand();
    const d = staat.concept;
    if (slot === 'zin') { $('precies').focus(); return; }
    if (slot === 'sub' && !d.sys) { ga('sys'); return; }
    const anker = document.querySelector('#zin [data-slot="' + slot + '"]');
    if (!anker) return;
    if (slot === 'uren' || slot === 'duur' || slot === 'sysAnders' || slot === 'subAnders') { const i = anker.querySelector('input'); i.focus(); i.select(); return; }
    if (slot === 'eenheid' || slot === 'duurEenheid') {
      const opties = [{ w: 'uur', s: slot === 'eenheid' ? 'Het totaal in uren' : 'Uren per keer' }, { w: 'minuten', s: slot === 'eenheid' ? 'Het totaal in minuten' : 'Minuten per keer' }];
      if (slot === 'eenheid') opties.push({ w: 'keer', s: 'Hoe vaak je het doet, met de tijd per keer' });
      openLijst(anker, opties, w => { d[slot] = w; if (slot === 'eenheid' && w !== 'keer') d.duur = ''; bewaar(false); ga(slot === 'eenheid' && !String(d.uren).trim() ? 'uren' : slot === 'duurEenheid' && !String(d.duur).trim() ? 'duur' : eersteLege()); }, {});
      return;
    }
    const kies = (w, getypt) => {
      const v = staat.voorstel; staat.voorstel = null;
      if (typeof w === 'string' && w.startsWith('__idee:')) { const idee = huidigeIdeeen[+w.slice(7)]; if (idee) { d.sys = idee.sys; d.sysAnders = ''; d.sub = idee.sub; d.subAnders = ''; staat.voorstel = null; bewaar(false); } ga('act'); return; }
      if (w === '__voorstel') { Object.assign(d, leegConcept(), v, { zin: d.zin }); bewaar(false); ga('uren'); return; }
      if (w === '__meer') { const l = staat.laatste; d.sys = l.sys; d.sysAnders = l.sysAnders; if (l.sys === 'Anders') d.sub = 'Anders'; bewaar(false); ga('act'); return; }
      if (slot === 'sys') {
        if (w === '__lijst') { toon('programmas'); return; }
        /* een eigen programma uit je lijst, of een bekend programma dat je intypt in plaats van aanklikt */
        const eigen = w.startsWith('__eigen:') ? w.slice(8) : '';
        const bekend = w === 'Anders' && getypt ? L.systemen.find(sys => zelfde(sys, getypt)) : '';
        if (eigen || bekend) { kiesSysteem(eigen || bekend); ga(eersteLege()); return; }
      }
      d[slot] = w;
      if (slot === 'sys') {
        if (w === 'Anders') { d.sub = 'Anders'; if (getypt) d.sysAnders = getypt; }
        else { d.sysAnders = ''; if (!(L.subonderwerpen[w] || []).includes(d.sub)) { d.sub = ''; d.subAnders = ''; } }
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
        if (l) opties.unshift({ w: '__meer', t: 'Nog een taak in ' + sysNaam(l), s: 'Als je daar nog een taak hebt die veel tijd kost.', k: 'voorstel', voor: () => Beeld.tegel(sysNaam(l), 24) });
        if (v) opties.unshift({ w: '__voorstel', t: VRAAG[v.act] + ' je ook in ' + sysNaam(v) + '?', s: 'Zelfde onderwerp: ' + subNaam(v) + '. Eén Enter en de zin staat klaar.', k: 'voorstel', voor: () => Beeld.tegel(sysNaam(v), 24) });
      }
      openLijst(anker, opties, kies, { zoek: true, terug, raster: true });
    }
    if (slot === 'sys') openLijst(anker, gekozen().map(naam => L.systemen.includes(naam) ? { w: naam, voor: () => Beeld.tegel(naam, 22) } : { w: '__eigen:' + naam, t: naam, voor: () => Beeld.tegel(naam, 22) })
      .concat({ w: 'Anders', t: 'Ander programma, namelijk …' }, { w: '__lijst', t: 'Programma’s aanpassen', s: 'Terug naar je lijst met programma’s' }), kies, { zoek: true, terug });
    if (slot === 'sub') openLijst(anker, (L.subonderwerpen[d.sys] || []).map(w => ({ w })).concat(anders), kies, { zoek: true, terug });
    if (slot === 'periode') openLijst(anker, L.perioden.map(p => ({ w: p.naam })), kies, { terug });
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
    const regel = { ...d, zin: d.zin.trim(), id: staat.bewerkt || Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
    const i = staat.regels.findIndex(r => r.id === staat.bewerkt);
    if (i >= 0) staat.regels[i] = regel; else staat.regels.unshift(regel);
    /* lezen en schrijven komen meestal als paar: stel de tegenhanger voor als die er nog niet is */
    const ander = PAAR[regel.act];
    staat.voorstel = i < 0 && ander && !staat.regels.some(r => r.act === ander && sysNaam(r) === sysNaam(regel))
      ? { act: ander, sys: regel.sys, sysAnders: regel.sysAnders, sub: regel.sub, subAnders: regel.subAnders } : null;
    if (i < 0) staat.laatste = { sys: regel.sys, sysAnders: regel.sysAnders };
    if (!staat.programmas.some(p => zelfde(p, sysNaam(regel)))) staat.programmas.push(sysNaam(regel));
    staat.bevestigd = false;
    staat.concept = staat.opzij || leegConcept(); staat.opzij = null; staat.bewerkt = null; geprobeerd = false;
    if (i < 0) erbijId = regel.id;
    bewaar(); tekenBouw(regel.id);
    if (i < 0) {
      /* de beloning: een toon die elke taak hoger klinkt, vonken, en de uren die naar de ring vliegen */
      const k = Beeld.kleur(sysNaam(regel)), knop = $('voeg-toe');
      Feest.plop(staat.regels.length); Feest.tril(12); Beeld.vonk(knop, k);
      Feest.vlieg(knop, $('ring'), '+' + uurTekst(urenMaand(regel) / WEKEN_PER_MAAND) + ' u', k, () => { Feest.puls($('ring'), 'puls'); Beeld.vonk($('ring'), k); });
      const chip = [...document.querySelectorAll('#systemen .sys')].find(c => c.dataset.naam === sysNaam(regel));
      if (chip && aantallen().get(sysNaam(regel)) === 1) { Feest.puls(chip, 'afgevinkt'); setTimeout(() => Beeld.vonk(chip, k), 150); }
    }
    const gevierd = vierMijlpalen();
    if (i < 0) {
      const blokken = blokkenNu(), haltes = Elfje.bereikt(blokken), goud = Elfje.isGoud(regel.id), wacht = Feest.rustig() ? 0 : 2700;
      if (haltes > (staat.haltes || 0)) { const naam = Elfje.halteNaam(haltes - 1); staat.haltes = haltes; bewaar(false); setTimeout(() => Feest.banner({ kort: '↑', naam: 'Je toren is bij ' + naam, tekst: 'Volgende halte: ' + Elfje.volgende(blokken).naam + '.' }), wacht); }
      if (goud) setTimeout(() => Feest.banner({ kort: '◆', naam: 'Een gouden blok', tekst: 'Die komt maar af en toe voorbij. Het elfje is er trots op.' }), wacht + 200);
    }
    /* even de tijd om de nieuwe taak te zien landen voordat de keuzelijst weer opent; bij een grote mijlpaal iets langer */
    const verder = () => { if (staat.scherm !== 'bouw' || staat.bewerkt || heeftInhoud(staat.concept)) return; if (staat.regels.length < MAX) ga(eersteLege()); else { actief = null; tekenZin(); tekenRand(); } };
    if (i < 0 && !Feest.rustig() && !smal()) { actief = null; tekenZin(); tekenRand(); setTimeout(verder, gevierd === 2 ? 2300 : 750); } else verder();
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
    if (staat.regels.length < MAX) ga(eersteLege());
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
    midden.append(el('b', '', titel(r)), el('span', '', (r.zin ? r.act + ' · ' + subNaam(r) + ' · ' : '') + tijdTekst(r)));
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
    /* de twee doelen: aantal taken en deel van de werkweek */
    const ds = doelStand(), echt = Math.round(dekking()), weekOk = ds.pct >= DOEL_PCT - 1e-9, takenOk = n >= DOEL_TAKEN;
    /* taken: een stip per taak. De eerste tien vormen de drempel; daarna komen er gewoon stippen bij, er is geen eind. */
    const pips = $('doel-pips'), tonen = Math.min(Math.max(n, DOEL_TAKEN), 60);
    while (pips.children.length > tonen) pips.lastChild.remove();
    while (pips.children.length < tonen) pips.append(el('span'));
    [...pips.children].forEach((p, i) => { p.className = 'pip' + (i < n ? ' vol' : '') + (i >= DOEL_TAKEN ? ' extra' : '') + (i === DOEL_TAKEN - 1 ? ' grens' : '') + (i === n - 1 && n > vorigAantal ? ' nieuw' : ''); });
    if (n === DOEL_TAKEN && vorigAantal === DOEL_TAKEN - 1) Feest.puls(pips, 'golf');
    vorigAantal = n;
    $('doel-taken').classList.toggle('gehaald', takenOk); $('doel-taken-tekst').textContent = String(n);
    /* werkweek: de balk loopt tot 100% van de werkweek; het streepje op 20% is de drempel */
    $('doel-week').classList.toggle('gehaald', weekOk); $('doel-week-tekst').textContent = echt + '%';
    $('doel-week').querySelector('u').style.width = Math.min(100, echt) + '%';
    $('doel-week').querySelector('.drempel').style.left = DOEL_PCT + '%';
    const vast = ds.vol.length > 0 && !weekOk;
    $('doel-noot').textContent = vast ? 'voor de eerste ' + DOEL_PCT + '% telt een programma hoogstens ' + nl(ds.grens) + '% mee' : 'minstens ' + DOEL_PCT + '%, doorgaan mag tot 100%';
    $('doel-noot').classList.toggle('aan', vast);
    const sub = $('ring-sub'); sub.classList.toggle('let', teRuim()); sub.classList.toggle('tip', vast && !teRuim());
    sub.textContent = !n ? 'Begin met wat je de meeste tijd kost'
      : teRuim() ? 'Meer dan je werkweek. Is een schatting te ruim?'
      : doelGehaald() ? (echt >= 95 ? 'Je hele werkweek staat erin. Mooi werk.' : 'De drempel staat. Elke taak erbij maakt het beeld rijker.')
      : vast ? opsomming(ds.vol) + (ds.vol.length === 1 ? ' telt' : ' tellen') + ' voor de drempel al maximaal mee. Voeg taken in andere programma’s toe.'
      : 'De drempel is ' + DOEL_TAKEN + ' taken en ' + DOEL_PCT + '% van je werkweek, in meerdere programma’s. Meer mag altijd.';
    const k = $('klaar-knop');
    k.classList.toggle('dof', n < MIN); k.classList.toggle('klaar', doelGehaald());
  }
  function tekenBouw(nieuwId) {
    $('toast-knop').hidden = false;
    if ($('precies').value !== staat.concept.zin) $('precies').value = staat.concept.zin;
    if (!staat.mijlpalen) staat.mijlpalen = MIJLPALEN.filter(m => m.haal()).map(m => m.id);
    tekenZin(); tekenRand(); tekenRegels(nieuwId); tekenRing(); tekenSystemen(); tekenMedailles();
    /* de toren van het elfje: een blok per taak, oudste onderaan; bij een nieuwe taak stapelt het elfje hem erbij */
    const blokken = blokkenNu();
    if (staat.haltes == null) staat.haltes = Elfje.bereikt(blokken);
    tekenVolgende();
    if (erbijId && erbijId === nieuwId && blokken.length && blokken[blokken.length - 1].id === nieuwId) Elfje.erbij(blokken, { drempel: doelGehaald() }); else Elfje.zet(blokken, { drempel: doelGehaald() });
    erbijId = null;
  }
  $('klaar-knop').addEventListener('click', () => {
    /* een complete zin die nog niet is toegevoegd nemen we mee */
    if (geldig(staat.concept) && (staat.bewerkt || staat.regels.length < MAX)) voegToe();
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
    if (L.systemen.includes(naam)) { d.sys = naam; d.sysAnders = ''; if (!(L.subonderwerpen[naam] || []).includes(d.sub)) { d.sub = ''; d.subAnders = ''; } }
    else { d.sys = 'Anders'; d.sysAnders = naam; d.sub = 'Anders'; }
    staat.voorstel = null; bewaar(false);
  }
  function sysChip(naam, n) {
    const b = el('button', 'sys' + (n ? ' aan' : ' open'), naam + (n > 1 ? ' · ' + n : '')); b.type = 'button'; b.dataset.naam = naam;
    b.style.setProperty('--k', Beeld.kleur(naam)); b.prepend(Beeld.tegel(naam, 18));
    b.title = n ? 'Nog een taak in ' + naam : 'Nog geen taak in ' + naam + '. Klik om er een te beginnen.';
    return b;
  }
  function tekenSystemen() {
    const rij = $('systemen'), n = aantallen(); rij.textContent = '';
    for (const naam of gekozen()) {
      const b = sysChip(naam, n.get(naam) || 0);
      b.addEventListener('click', () => { kiesSysteem(naam); ga(eersteLege()); });
      rij.append(b);
    }
    const plus = el('button', 'sys plus', '+ programma'); plus.type = 'button'; plus.title = 'Je lijst met programma’s aanpassen';
    plus.addEventListener('click', () => toon('programmas')); rij.append(plus);
  }

  /* ---------- controle voor het afronden ---------- */
  function tekenControle() {
    if (staat.regels.length < MIN) return toon('bouw');
    const n = aantallen().size, aantal = staat.regels.length, pct = Math.round(dekking()), ok = doelGehaald(), ds = doelStand(), gespreid = Math.floor(ds.pct + 1e-9);
    const stand = 'Je hebt ' + aantal + (aantal === 1 ? ' taak' : ' taken') + ' in ' + n + (n === 1 ? ' programma' : " programma's") + ', samen ongeveer ' + uurTekst(perWeek()) + ' uur per week. Dat is ' + pct + '% van je werkweek. ';
    /* onder de drempel: één concreet verzoek, één keer. Daarna is het goed. Geen gevoel van tekortschieten. */
    const kort = 'Je hebt ' + aantal + (aantal === 1 ? ' taak' : ' taken') + ' in ' + n + (n === 1 ? ' programma' : " programma's") + ' ingevuld, samen ongeveer ' + uurTekst(perWeek()) + ' uur per week. ';
    const openProg = gekozen().filter(p => !aantallen().has(p))[0], idee = ideeen(1)[0];
    const vraagNog = !ok && !teRuim() && !staat.gevraagd && (openProg || idee);
    controleVraag = vraagNog ? (openProg ? { sys: openProg } : idee) : null;
    $('c-titel').textContent = teRuim() ? 'Klopt dit nog?' : ok ? 'Staat alles erin?' : vraagNog ? 'Nog één, en dan is het mooi?' : 'Dank je, dit is mooi zo.';
    $('c-tekst').textContent = teRuim() ? 'Samen is dit meer dan je werkweek. Loop je taken nog even na; misschien is een schatting te ruim.'
      : ok ? stand + 'De drempel heb je gehaald. Je mag doorgaan tot je hele werkweek erin staat. Schiet je nog een taak te binnen, ook een kleine?'
      : vraagNog ? kort + 'Daar hebben we al veel aan. Lukt er nog één?'
      : kort + 'Elke taak helpt ons verder. Je kunt nu afronden.';
    $('c-knoppen').classList.toggle('omgekeerd', !!vraagNog);
    $('c-ja').className = vraagNog ? 'pil licht' : 'pil groot klaar';
    $('c-ja').textContent = ok ? 'Ja, dit zijn mijn taken in software' : vraagNog ? 'Nee, dit was het' : 'Afronden';
    $('c-nee').className = vraagNog ? 'pil groot klaar' : 'pil licht';
    $('c-nee').textContent = vraagNog ? 'Nog één' + (controleVraag.sub ? ': ' + controleVraag.sys + ' › ' + controleVraag.sub : ' uit ' + controleVraag.sys) : 'Ik vul nog wat aan';
    const ol = $('c-lijst'), groot = [...staat.regels].sort((x, y) => urenMaand(y) - urenMaand(x)), TOON = 8; ol.textContent = '';
    for (const r of groot.slice(0, TOON)) {
      const li = el('li');
      li.append(Beeld.tegel(sysNaam(r), 22), el('span', 'c-taak', titel(r)), el('em', '', uurTekst(urenMaand(r) / WEKEN_PER_MAAND) + ' u /wk'));
      ol.append(li);
    }
    if (groot.length > TOON) ol.append(el('li', 'meer', 'en nog ' + (groot.length - TOON) + (groot.length - TOON === 1 ? ' kleinere taak' : ' kleinere taken')));
    /* programma's die je aanklikte maar waar nog geen taak in staat */
    const tel = aantallen(), open = gekozen().filter(p => !tel.has(p)), rij = $('c-open'); rij.textContent = '';
    $('c-open-blok').hidden = !open.length || !!vraagNog;
    for (const naam of open) { const b = sysChip(naam, 0); b.addEventListener('click', () => { kiesSysteem(naam); toon('bouw'); }); rij.append(b); }
    if ($('c-extra').value !== staat.extra) $('c-extra').value = staat.extra;
  }
  $('c-extra').addEventListener('input', e => { staat.extra = e.target.value; bewaar(false); });
  $('c-ja').addEventListener('click', () => { staat.bevestigd = true; feest = true; bewaar(); if (wolk()) Opslag.nu(staat); toon('spiegel'); });
  let controleVraag = null;
  $('c-nee').addEventListener('click', () => {
    const v = controleVraag;
    if (v) { staat.gevraagd = true; kiesSysteem(v.sys); if (v.sub) { staat.concept.sub = v.sub; staat.concept.subAnders = ''; } bewaar(false); }
    toon('bouw');
  });

  /* ---------- spiegel ---------- */
  let feest = false;
  function tekenSpiegel() {
    if (!staat.regels.length) return toon('bouw');
    if (staat.gemeld && !$('mail-melding').textContent) { $('mail-melding').textContent = 'Je staat op de lijst voor de uitkomsten.'; $('mail-melding').classList.add('goed'); }
    const som = sleutel => { const m = {}; for (const r of staat.regels) m[sleutel(r)] = (m[sleutel(r)] || 0) + urenMaand(r); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const perSys = som(sysNaam), perAct = som(r => r.act), alles = totaal();
    const delen = perSys.map(([naam, uren]) => ({ naam, uren }));
    $('spiegel-zin').textContent = staat.regels.length + ' taken in ' + perSys.length + (perSys.length === 1 ? ' programma' : " programma's") + '. Het meeste gaat naar ' + perSys[0][0] + ': ongeveer ' + nl(perSys[0][1] / 8) + ' werkdagen per maand.';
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
    .map((v, i) => ({ ...leegConcept(), id: 'vb' + i, act: v[0], sys: v[1], sub: (L.subonderwerpen[v[1]] || ['Voorbeeld'])[0], uren: v[2], periode: v[3] }));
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
  if (dicht) { $('welkom-knop').hidden = true; $('welkom-melding').textContent = 'De enquête is gesloten. Bedankt voor het meedoen.'; staat.scherm = 'welkom'; }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plaatsLijst);
  toon(dicht ? 'welkom' : startFout() ? (staat.scherm === 'start' ? 'start' : 'welkom') : staat.scherm === 'spiegel' && staat.bevestigd && staat.regels.length >= MIN ? 'spiegel' : staat.scherm === 'bouw' || staat.scherm === 'controle' || staat.scherm === 'spiegel' ? 'bouw' : staat.scherm);   /* 'programmas' blijft 'programmas' */
})();
