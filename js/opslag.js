/* Werktijd-enquête: antwoorden bewaren in Supabase.

   Gewoon browserscript, zonder buildstap en zonder bibliotheken. Laad het na config.js en
   lijsten.js en vóór js/app.js. Het zet window.Opslag:

     actief              true als config.js een supabaseUrl en supabaseSleutel bevat
     plan(staat)         bewaart over 1,5 seconde; alleen de laatste staat gaat weg
     nu(staat)           bewaart direct; Promise met de uitkomst ('bewaard', 'offline', 'fout',
                         'gesloten', 'geen_toegang') of null als er niets te versturen was
     opStatus(fn)        fn krijgt 'bezig', 'bewaard', 'offline', 'fout', 'gesloten' of 'geen_toegang'
     naarGegevens(staat, lijsten, opties)
                         pure functie: zet de paginastaat om naar p_gegevens voor de database,
                         of null zolang het profiel onvolledig is. opties.test zet de testmarkering.
     meldAan(email)      zet een e-mailadres op de meldlijst voor de uitkomsten; Promise met 'ok',
                         'uit' (geen opslag of testmodus), 'ongeldig', 'geen_toegang', 'offline' of
                         'fout'. Los van het bewaren: zonder id of sleutel, zonder statusmelding,
                         zonder wachtrij en zonder opnieuw proberen.

   De tijd van een taak staat in r.uren (het getal dat de respondent typt) met r.eenheid 'uur', 'minuten'
   of 'keer'; bij 'keer' ook r.duur met r.duurEenheid 'minuten' of 'uur'. Zonder eenheid geldt 'uur',
   zonder duurEenheid 'minuten'. Een regel voor de database bevat aantal, eenheid, periode, duur en
   duur_eenheid (duur en duur_eenheid alleen bij 'keer', anders null).

   staat.extra is het antwoord op de open slotvraag; het gaat getrimd mee als extra_werkzaamheid
   (leeg wordt null, langer dan 1000 tekens wordt afgekapt).

   staat.programmas is de lijst programma's waarmee de respondent regelmatig werkt (namen zoals
   getoond, ook zelf getypte). Die gaat mee als programmas: alleen tekst, getrimd, zonder lege namen,
   elke naam hoogstens 80 tekens (langer wordt afgekapt), zonder dubbele (hoofdletterongevoelig, de
   eerste schrijfwijze blijft), in dezelfde volgorde en hoogstens de eerste 40. Ontbreekt de lijst of
   is het geen lijst (oude opgeslagen staat), dan gaat er een lege lijst mee.

   Zonder config doen plan, nu en opStatus niets, geeft meldAan 'uit' en werkt de pagina alleen lokaal.
   De database (supabase/schema.sql) keurt alles opnieuw en rekent uren_maand zelf uit. */
(() => {
  'use strict';

  /* gelijk aan de controles in bewaar_inzending */
  const ACTIVITEITEN = ['Lezen', 'Zoeken', 'Schrijven', 'Aanmaken', 'Bewerken', 'Verwerken', 'Ontwerpen', 'Kopiëren', 'Versturen', 'Overleggen', 'Uploaden', 'Downloaden', 'Verwijderen', 'Archiveren'];
  const FACTOREN = { 'per dag': 21, 'per week': 4.33, 'per maand': 1, 'per jaar': 1 / 12 };
  const MAX_AANTAL = { uur: 200, minuten: 600, keer: 1000 };     /* per eenheid */
  const MAX_DUUR = { minuten: 600, uur: 200 };                    /* per keer, per duureenheid */
  const WEKEN_PER_MAAND = 4.33;
  const MAX_REGELS = 200;   /* technische grens, gelijk aan de database; voor de respondent is er geen limiet */
  const MAX_EXTRA = 1000;                                          /* tekens in extra_werkzaamheid */
  const MAX_PROGRAMMAS = 40;
  const MAX_PROGRAMMANAAM = 80;                                    /* tekens per programmanaam */

  const MAX_EMAIL = 254;                                           /* tekens, gelijk aan meld_aan */
  const EMAIL_VORM = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;                 /* gelijk aan meld_aan */

  const VERTRAGING = 1500;
  const WACHTTIJDEN = [2000, 5000, 15000, 30000];
  const TIJDELIJK = [408, 429, 502, 503, 504];   /* tijdelijke storing bij Supabase: telt als offline */
  const OPSLAG_SLEUTEL = 'werktijd-inzending';
  const TEST_SLEUTEL = 'werktijd-test';

  /* ---------- omzetten (puur) ---------- */
  const tekst = w => typeof w === 'string' ? w.trim() : typeof w === 'number' && isFinite(w) ? String(w) : '';
  const lengte = s => Array.from(s).length;                    /* tekens zoals Postgres ze telt */
  const getal = w => typeof w === 'number' ? w : parseFloat(String(w == null ? '' : w).replace(',', '.'));
  /* afronden op 2 decimalen zoals round(x, 2) in Postgres (2,165 wordt 2,17, niet 2,16) */
  const rond2 = x => { const r = Number(Math.round(Number(x + 'e2')) + 'e-2'); return isFinite(r) ? r : Math.round(x * 100) / 100; };
  const heeft = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function factorenUit(lijsten) {
    const f = Object.assign({}, FACTOREN);
    const perioden = lijsten && Array.isArray(lijsten.perioden) ? lijsten.perioden : [];
    for (const p of perioden) if (p && p.naam in FACTOREN && typeof p.factor === 'number') f[p.naam] = p.factor;
    return f;
  }

  /* één taak van de pagina naar een regel voor de database; null als de taak niet geldig is */
  function naarRegel(r) {
    if (!r || typeof r !== 'object') return null;
    const activiteit = tekst(r.act);
    if (!ACTIVITEITEN.includes(activiteit)) return null;
    const systeem = tekst(r.sys), subonderwerp = tekst(r.sub);
    if (!systeem || !subonderwerp || lengte(systeem) > 80 || lengte(subonderwerp) > 80) return null;
    const systeem_anders = systeem === 'Anders' ? tekst(r.sysAnders) : '';
    const subonderwerp_anders = subonderwerp === 'Anders' ? tekst(r.subAnders) : '';
    if (systeem === 'Anders' && !systeem_anders) return null;
    if (subonderwerp === 'Anders' && !subonderwerp_anders) return null;
    if (lengte(systeem_anders) > 80 || lengte(subonderwerp_anders) > 80) return null;
    const eenheid = tekst(r.eenheid) || 'uur';                  /* oude opgeslagen staat heeft geen eenheid */
    if (!heeft(MAX_AANTAL, eenheid)) return null;
    const aantal = getal(r.uren);
    if (!(aantal > 0 && aantal <= MAX_AANTAL[eenheid])) return null;
    let duur = null, duur_eenheid = null;
    if (eenheid === 'keer') {
      duur_eenheid = tekst(r.duurEenheid) || 'minuten';
      if (!heeft(MAX_DUUR, duur_eenheid)) return null;
      duur = getal(r.duur);
      if (!(duur > 0 && duur <= MAX_DUUR[duur_eenheid])) return null;
    }
    const periode = tekst(r.periode);
    if (!heeft(FACTOREN, periode)) return null;
    const omschrijving = tekst(r.zin);
    /* de eigen omschrijving is optioneel */
    if (lengte(omschrijving) > 200) return null;
    /* gebruikt de respondent bij deze taak al AI? ja, nee, of (oude taken) onbekend */
    const met_ai = r.ai === 'ja' ? true : r.ai === 'nee' ? false : null;
    /* bij welk onderwerp van de enquête de taak is ingevuld, en uit welk voorbeeld hij komt (leeg = zelf gebouwd) */
    const onderwerp = Array.from(tekst(r.thema)).slice(0, 40).join('') || null;
    const voorbeeld = Array.from(tekst(r.vb)).slice(0, 80).join('') || null;
    return { activiteit, systeem, systeem_anders, subonderwerp, subonderwerp_anders, aantal, eenheid, periode, duur, duur_eenheid, omschrijving, met_ai, onderwerp, voorbeeld };
  }

  /* uren per maand van één regel, zoals bewaar_inzending ze rekent: eerst vermenigvuldigen, dan delen,
     en alleen het eindresultaat afronden */
  function urenPerMaand(regel, factor) {
    if (regel.eenheid === 'minuten') return rond2(regel.aantal * factor / 60);
    if (regel.eenheid === 'keer') return rond2(regel.aantal * factor * regel.duur / (regel.duur_eenheid === 'minuten' ? 60 : 1));
    return rond2(regel.aantal * factor);
  }

  /* de programma's waarmee de respondent regelmatig werkt, zoals bewaar_inzending ze accepteert */
  function naarProgrammas(lijst) {
    const programmas = [], gezien = new Set();
    if (!Array.isArray(lijst)) return programmas;              /* oude opgeslagen staat */
    for (const w of lijst) {
      if (programmas.length >= MAX_PROGRAMMAS) break;
      if (typeof w !== 'string') continue;
      let naam = w.trim();
      /* tekens zoals Postgres ze telt: afkappen per teken, niet per code-eenheid */
      if (lengte(naam) > MAX_PROGRAMMANAAM) naam = Array.from(naam).slice(0, MAX_PROGRAMMANAAM).join('').trim();
      if (!naam) continue;
      const vergelijk = naam.toLowerCase();
      if (gezien.has(vergelijk)) continue;
      gezien.add(vergelijk);
      programmas.push(naam);
    }
    return programmas;
  }

  function naarGegevens(staat, lijsten, opties) {
    if (!staat || typeof staat !== 'object' || !staat.profiel) return null;
    const p = staat.profiel;
    const bu = tekst(p.bu), rol = tekst(p.rol);
    if (!bu || !rol || lengte(bu) > 120 || lengte(rol) > 120) return null;
    const werkuren = getal(p.uren);
    if (!(werkuren >= 1 && werkuren <= 80)) return null;

    /* de pagina zet de nieuwste taak vooraan; de database krijgt ze in volgorde van invoeren */
    /* werkdagen per week: "per dag" is per werkdag, en de factor 21 gaat uit van vijf dagen. Ontbreekt het antwoord
       (oude opgeslagen staat), dan rekenen pagina en database met vijf. */
    const dagen = getal(p.dagen), werkdagen = dagen >= 1 && dagen <= 7 ? dagen : null;
    const factoren = factorenUit(lijsten);
    factoren['per dag'] = factoren['per dag'] * (werkdagen || 5) / 5;
    const bron = Array.isArray(staat.regels) ? staat.regels.slice().reverse() : [];
    const regels = [];
    let somMaand = 0;
    for (const r of bron) {
      if (regels.length >= MAX_REGELS) break;
      const regel = naarRegel(r);
      if (!regel) continue;
      regels.push(regel);
      somMaand += urenPerMaand(regel, factoren[regel.periode]);
    }

    const dekking = Math.min(1000, Math.round(somMaand / (werkuren * WEKEN_PER_MAAND) * 100));
    const naam = Array.from(tekst(p.naam)).slice(0, 120).join('');
    /* te lang: afkappen in plaats van de hele inzending te laten weigeren (tekens zoals Postgres ze telt) */
    let extra = tekst(staat.extra);
    if (lengte(extra) > MAX_EXTRA) extra = Array.from(extra).slice(0, MAX_EXTRA).join('').trim();

    return {
      bu, rol, werkuren_week: werkuren, werkdagen_week: werkdagen, naam,
      extra_werkzaamheid: extra || null,
      programmas: naarProgrammas(staat.programmas),
      /* de onderwerpen waar de respondent is geweest, in volgorde; een bezocht onderwerp zonder taak is overgeslagen */
      onderwerpen_bezocht: (Array.isArray(staat.bezocht) ? staat.bezocht : []).map(tekst).filter(x => x && lengte(x) <= 40).slice(0, 20),
      status: staat.bevestigd ? 'afgerond' : 'concept',
      bevestigd: !!staat.bevestigd,
      dekking_pct: dekking,
      test: !!(opties && opties.test),
      regels,
    };
  }

  /* ---------- instellingen ---------- */
  const cfg = window.WERKTIJD_CONFIG || {};
  const url = typeof cfg.supabaseUrl === 'string' ? cfg.supabaseUrl.trim().replace(/\/+$/, '') : '';
  const publiekeSleutel = typeof cfg.supabaseSleutel === 'string' ? cfg.supabaseSleutel.trim() : '';
  const actief = !!(url && publiekeSleutel);

  if (!actief) {
    window.Opslag = Object.freeze({ actief: false, plan() {}, nu() { return Promise.resolve(null); }, opStatus() {}, naarGegevens, meldAan() { return Promise.resolve('uit'); } });
    return;
  }

  /* ---------- identiteit, toegangscode en testmodus ---------- */
  function urlParameter(naam) {
    try { return new URLSearchParams(window.location.search).get(naam); } catch (e) { return null; }
  }
  function leesOpgeslagen() {
    try { const o = JSON.parse(window.localStorage.getItem(OPSLAG_SLEUTEL)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
  }
  function schrijfOpgeslagen(o) {
    try { window.localStorage.setItem(OPSLAG_SLEUTEL, JSON.stringify(o)); } catch (e) { /* dan alleen voor deze sessie */ }
  }
  function willekeurigHex(bytes) {
    const b = new Uint8Array(bytes);
    window.crypto.getRandomValues(b);
    return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  }
  function nieuweUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    const h = willekeurigHex(16).split('');
    h[12] = '4'; h[16] = '89ab'[parseInt(h[16], 16) & 3];
    const s = h.join('');
    return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
  }

  const ident = leesOpgeslagen();
  const k = urlParameter('k');
  if (k && k.trim()) ident.code = k.trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ident.id) || !/^[0-9a-f]{64}$/.test(ident.sleutel)) {
    ident.id = nieuweUuid();
    ident.sleutel = willekeurigHex(32);
  }
  schrijfOpgeslagen(ident);
  const toegangscode = tekst(ident.code) || tekst(cfg.toegangscode);

  const testParameter = urlParameter('test');
  try {
    if (testParameter === '1') window.sessionStorage.setItem(TEST_SLEUTEL, '1');
    if (testParameter === '0') window.sessionStorage.removeItem(TEST_SLEUTEL);
  } catch (e) { /* sessionStorage niet beschikbaar */ }
  let testmodus = testParameter === '1';
  try { testmodus = testmodus || window.sessionStorage.getItem(TEST_SLEUTEL) === '1'; } catch (e) { /* idem */ }

  /* ---------- versturen ---------- */
  const luisteraars = [];
  let wachtend = null;       /* gegevens die nog weg moeten */
  let timer = null;          /* geplande bewaaractie (vertraging) */
  let herhaalTimer = null;   /* opnieuw proberen na een netwerkfout */
  let poging = 0;
  let lopend = null;         /* Promise van het verzoek dat nu loopt */
  let geblokkeerd = null;    /* 'gesloten' of 'geen_toegang': niet meer proberen */
  let uitkomst = null;       /* uitkomst van het laatst afgeronde verzoek */
  let bewaardJson = null;    /* wat de database volgens het laatste gelukte verzoek bevat */

  function meld(status) {
    for (const fn of luisteraars.slice()) {
      try { fn(status); } catch (e) { console.error('Werktijd: fout in statusfunctie', e); }
    }
  }

  const koppen = () => ({ apikey: publiekeSleutel, Authorization: 'Bearer ' + publiekeSleutel, 'Content-Type': 'application/json' });

  /* de melding uit een foutantwoord van de database; leeg als er geen JSON in staat */
  async function foutmelding(antwoord) {
    try { const j = await antwoord.json(); return String((j && (j.message || j.msg || j.error)) || ''); } catch (e) { return ''; }
  }

  async function verzoek(gegevens, keepalive) {
    if (!toegangscode) return 'geen_toegang';
    let antwoord;
    try {
      antwoord = await fetch(url + '/rest/v1/rpc/bewaar_inzending', {
        method: 'POST',
        headers: koppen(),
        body: JSON.stringify({ p_id: ident.id, p_sleutel: ident.sleutel, p_code: toegangscode, p_gegevens: gegevens }),
        keepalive: !!keepalive,
      });
    } catch (e) {
      return 'offline';
    }
    if (antwoord.ok) return 'bewaard';
    const bericht = await foutmelding(antwoord);
    if (bericht.includes('geen_toegang')) return 'geen_toegang';
    if (bericht.includes('gesloten')) return 'gesloten';
    /* tijdelijke storing bij Supabase: behandelen als offline en opnieuw proberen */
    if (TIJDELIJK.includes(antwoord.status)) return 'offline';
    console.error('Werktijd: bewaren mislukt (HTTP ' + antwoord.status + '): ' + (bericht || 'onbekende fout'));
    return 'fout';
  }

  function planHerhaling() {
    clearTimeout(herhaalTimer);
    const wacht = WACHTTIJDEN[Math.min(poging, WACHTTIJDEN.length - 1)];
    poging += 1;
    herhaalTimer = setTimeout(() => { herhaalTimer = null; verstuur(false); }, wacht);
  }

  function verwerk(status, gegevens) {
    uitkomst = status;
    if (status === 'bewaard') {
      poging = 0;
      bewaardJson = JSON.stringify(gegevens);
    } else if (status === 'offline') {
      if (!wachtend) wachtend = gegevens;       /* een nieuwere stand gaat voor */
      planHerhaling();
    } else if (status === 'gesloten' || status === 'geen_toegang') {
      geblokkeerd = status;
      wachtend = null;
      clearTimeout(timer); timer = null;
      clearTimeout(herhaalTimer); herhaalTimer = null;
    }
    /* 'fout': niet opnieuw proberen; de volgende wijziging stuurt de nieuwe stand */
    meld(status);
  }

  /* één verzoek tegelijk, zodat een oudere stand nooit een nieuwere overschrijft */
  function verstuur(keepalive) {
    if (lopend) return lopend.then(() => verstuur(keepalive));
    if (geblokkeerd) return Promise.resolve(geblokkeerd);
    if (!wachtend) return Promise.resolve(uitkomst);
    const gegevens = wachtend;
    wachtend = null;
    clearTimeout(herhaalTimer); herhaalTimer = null;
    /* app.js plant ook bij typen in de nog niet toegevoegde zin; staat er niets nieuws in, dan niets versturen */
    if (JSON.stringify(gegevens) === bewaardJson) return Promise.resolve('bewaard');
    meld('bezig');
    lopend = verzoek(gegevens, keepalive).then(status => {
      lopend = null;
      verwerk(status, gegevens);
      return status;
    });
    return lopend;
  }

  function klaarzetten(staat) {
    const g = naarGegevens(staat, window.LIJSTEN, { test: testmodus });
    if (g) wachtend = g;
    return !!g;
  }

  function plan(staat) {
    if (geblokkeerd) { meld(geblokkeerd); return; }
    if (!klaarzetten(staat)) return;            /* profiel nog onvolledig: niets versturen */
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; verstuur(false); }, VERTRAGING);
  }

  function nu(staat) {
    if (geblokkeerd) { meld(geblokkeerd); return Promise.resolve(geblokkeerd); }
    clearTimeout(timer); timer = null;
    if (!klaarzetten(staat) && !wachtend) return Promise.resolve(null);
    return verstuur(false);
  }

  function opStatus(fn) {
    if (typeof fn === 'function') luisteraars.push(fn);
  }

  /* pagina verdwijnt of gaat naar de achtergrond: wat nog klaarstaat direct versturen */
  function spoed(paginaWeg) {
    if (geblokkeerd || !wachtend) return;
    clearTimeout(timer); timer = null;
    if (lopend && paginaWeg) {
      /* niet wachten op het lopende verzoek: de pagina is zo weg */
      const gegevens = wachtend;
      wachtend = null;
      verzoek(gegevens, true).then(status => verwerk(status, gegevens));
      return;
    }
    verstuur(true);
  }

  window.addEventListener('pagehide', () => spoed(true));
  if (window.document) {
    window.document.addEventListener('visibilitychange', () => {
      if (window.document.visibilityState === 'hidden') spoed(false);
    });
  }
  window.addEventListener('online', () => {
    if (geblokkeerd || !wachtend || timer || lopend) return;
    poging = 0;
    clearTimeout(herhaalTimer); herhaalTimer = null;
    verstuur(false);
  });

  /* ---------- aanmelden voor de uitkomsten ---------- */
  /* Los van het bewaren: geen id of sleutel van de inzending, geen statusmelding, niets in de wachtrij
     en niet vanzelf opnieuw proberen. In de testmodus gaat er niets weg: testadressen horen niet op
     de meldlijst. */
  async function meldAan(email) {
    if (testmodus) return 'uit';
    const adres = typeof email === 'string' ? email.trim() : '';
    if (!adres || lengte(adres) > MAX_EMAIL || !EMAIL_VORM.test(adres)) return 'ongeldig';
    if (!toegangscode) return 'geen_toegang';
    let antwoord;
    try {
      antwoord = await fetch(url + '/rest/v1/rpc/meld_aan', {
        method: 'POST',
        headers: koppen(),
        body: JSON.stringify({ p_code: toegangscode, p_email: adres }),
      });
    } catch (e) {
      return 'offline';
    }
    if (antwoord.ok) return 'ok';
    const bericht = await foutmelding(antwoord);
    if (bericht.includes('geen_toegang')) return 'geen_toegang';
    if (bericht.includes('ongeldig')) return 'ongeldig';
    if (TIJDELIJK.includes(antwoord.status)) return 'offline';
    console.error('Werktijd: aanmelden mislukt (HTTP ' + antwoord.status + '): ' + (bericht || 'onbekende fout'));
    return 'fout';
  }

  window.Opslag = Object.freeze({ actief: true, plan, nu, opStatus, naarGegevens, meldAan });
})();
