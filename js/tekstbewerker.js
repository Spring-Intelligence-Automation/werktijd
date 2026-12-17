/* Bewerkstand voor de teksten van de beginpagina en de eindpagina. Wordt alleen geladen met ?teksten=1 en alleen lokaal.
   Klik op een tekst, pas hem aan, en bewaar alles in site/teksten.js. Zolang je niet opslaat staat je werk als concept in deze browser. */
(() => {
  const T = window.Tekst;
  if (!T || !T.bewerk) return;
  const werk = T.werk;
  let bron = { ...T.BRON }, handvat = null, scherm = 'welkom';

  document.documentElement.classList.add('teksten-bewerken');
  const balk = document.createElement('div');
  balk.className = 'tb-balk';
  balk.innerHTML = `
    <div class="tb-rij">
      <span class="tb-titel">Teksten aanpassen</span>
      <button type="button" data-scherm="welkom">Beginpagina</button>
      <button type="button" data-scherm="spiegel">Eindpagina</button>
      <button type="button" data-scherm="gegevens">Gegevens</button>
    </div>
    <div class="tb-rij">
      <span class="tb-status" id="tb-status"></span>
      <button type="button" id="tb-terug">Terugzetten</button>
      <button type="button" class="hoofd" id="tb-opslaan">Opslaan</button>
      <button type="button" id="tb-sluit">Sluiten</button>
    </div>
    <p class="tb-hulp">Klik op een tekst met een stippellijn om hem te wijzigen. Sterretjes om een woord geven dat woord kleur. Enter is klaar, Esc maakt je wijziging ongedaan.</p>`;
  document.body.append(balk);
  const $ = id => document.getElementById(id);

  const gewijzigd = () => Object.keys(werk).filter(k => werk[k] !== bron[k]);
  function status(melding) {
    const n = gewijzigd().length;
    $('tb-status').textContent = melding || (n ? n + (n === 1 ? ' wijziging' : ' wijzigingen') + ', nog niet opgeslagen' : 'Geen wijzigingen');
    $('tb-opslaan').disabled = !n; $('tb-terug').disabled = !n;
    document.querySelectorAll('[data-t]').forEach(el => el.classList.toggle('anders', werk[el.dataset.t] !== bron[el.dataset.t]));
    balk.querySelectorAll('[data-scherm]').forEach(b => b.classList.toggle('aan', b.dataset.scherm === scherm));
  }
  function concept() {
    try { if (gewijzigd().length) localStorage.setItem(T.CONCEPT, JSON.stringify(werk)); else localStorage.removeItem(T.CONCEPT); } catch { /* geen opslag: je werk blijft tot je de pagina sluit */ }
  }
  function toon(naam) { scherm = naam; if (window.Werktijd) window.Werktijd.bekijk(naam); status(); }

  /* elke tekst ter plekke aanpasbaar */
  document.querySelectorAll('[data-t]').forEach(el => {
    const k = el.dataset.t; let voor = '';
    try { el.contentEditable = 'plaintext-only'; } catch { el.contentEditable = 'true'; }
    el.spellcheck = true;
    el.addEventListener('focus', () => { voor = werk[k]; el.textContent = werk[k]; });
    el.addEventListener('input', () => { werk[k] = el.textContent.replace(/\s*\n\s*/g, ' '); concept(); status(); });
    el.addEventListener('blur', () => { werk[k] = werk[k].trim(); T.zet(el, werk[k]); concept(); status(); });
    el.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); werk[k] = voor; el.blur(); }
    });
    el.addEventListener('keyup', e => e.stopPropagation());
  });

  /* in de bewerkstand doen de knoppen van de enquête niets: een klik op een knop zet de cursor in zijn tekst */
  document.addEventListener('click', e => {
    if (balk.contains(e.target)) return;
    const knop = e.target.closest('button, a');
    if (!knop) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const tekst = knop.querySelector('[data-t]');
    if (tekst && document.activeElement !== tekst) { tekst.focus(); const r = document.createRange(); r.selectNodeContents(tekst); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  }, true);

  function bestand() {
    const regels = Object.keys(werk).map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(werk[k]) + ',\n').join('');
    return '// Teksten van de beginpagina (begin.*), de eindpagina (eind.*) en de pagina over gegevens (gegevens.*).\n'
      + '// Aanpassen kan in de pagina zelf: open index.html?teksten=1, klik op een tekst, pas hem aan en kies Opslaan.\n'
      + '// Sterretjes om een woord geven dat woord kleur, zoals *meeste tijd*. Een lege tekst verbergt dat onderdeel.\n'
      + 'window.TEKSTEN = {\n' + regels + '};\n';
  }
  /* laadt site/teksten.js opnieuw en kijkt of het gelijk is aan wat er net is opgeslagen */
  function staatErin() {
    return new Promise(klaar => {
      const verwacht = JSON.stringify(werk), s = document.createElement('script'); let af = false;
      const uit = goed => { if (af) return; af = true; s.remove(); klaar(goed); };
      s.src = 'teksten.js?controle=' + Date.now();
      s.onload = () => uit(JSON.stringify(window.TEKSTEN || {}) === verwacht); s.onerror = () => uit(false);
      setTimeout(() => uit(false), 2500); document.head.append(s);
    });
  }
  async function opslaan() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const inhoud = bestand();
    let melding;
    try {
      if (!window.showSaveFilePicker) throw new Error('geen bestandskiezer');
      if (!handvat) {
        status('Kies in het venster het bestand teksten.js in de map site (werktijd › site) en vervang het.');
        handvat = await window.showSaveFilePicker({ id: 'werktijd-teksten', suggestedName: 'teksten.js', types: [{ description: 'Teksten van de enquête', accept: { 'text/javascript': ['.js'] } }] });
      }
      const stroom = await handvat.createWritable(); await stroom.write(inhoud); await stroom.close();
      /* staat het ook echt in de map van de enquête? We laden teksten.js opnieuw en vergelijken. */
      if (!(await staatErin())) {
        handvat = null;
        status('Opgeslagen, maar niet in de map van de enquête. Kies Opslaan opnieuw en wijs het bestand teksten.js in de map site aan (werktijd › site).');
        return;
      }
      melding = 'Opgeslagen in de enquête.';
    } catch (e) {
      if (e && e.name === 'AbortError') { status(); return; }
      handvat = null;
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhoud], { type: 'text/javascript' })); a.download = 'teksten.js';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      melding = 'Gedownload als teksten.js. Zet het in de map site, over het oude bestand heen.';
    }
    bron = { ...werk }; concept(); status(melding);
  }

  balk.querySelectorAll('[data-scherm]').forEach(b => b.addEventListener('click', () => toon(b.dataset.scherm)));
  $('tb-opslaan').addEventListener('click', opslaan);
  $('tb-terug').addEventListener('click', () => {
    if (!confirm('Alle wijzigingen die je nog niet hebt opgeslagen terugzetten?')) return;
    for (const k of Object.keys(werk)) werk[k] = bron[k] !== undefined ? bron[k] : werk[k];
    T.pasToe(werk); concept(); status();
  });
  $('tb-sluit').addEventListener('click', () => {
    if (gewijzigd().length && !confirm('Je hebt wijzigingen die nog niet zijn opgeslagen. Ze blijven als concept in deze browser staan. Bewerkstand sluiten?')) return;
    const p = new URLSearchParams(location.search); p.delete('teksten'); const q = p.toString();
    location.href = location.pathname + (q ? '?' + q : '');
  });

  const start = () => toon('welkom');
  if (window.Werktijd) start(); else addEventListener('load', start);
})();
