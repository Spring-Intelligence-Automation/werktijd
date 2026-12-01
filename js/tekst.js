/* Tekst: zet de teksten uit teksten.js in de pagina (elementen met data-t).
   Met ?teksten=1 in de link start de bewerkstand; dat werkt alleen lokaal, niet op de gepubliceerde pagina. */
window.Tekst = (() => {
  const BRON = window.TEKSTEN || {};
  const CONCEPT = 'werktijd-teksten-concept';
  const lokaal = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  let bewerk = false;
  try { bewerk = lokaal && new URLSearchParams(location.search).has('teksten'); } catch { /* geen link te lezen: gewoon tonen */ }

  /* *woord* wordt een woord in kleur; verder is alles platte tekst */
  function opmaak(el, tekst) {
    el.textContent = '';
    for (const deel of String(tekst).split(/(\*[^*]+\*)/)) {
      if (/^\*[^*]+\*$/.test(deel)) { const s = document.createElement('span'); s.className = 'kleurtekst'; s.textContent = deel.slice(1, -1); el.append(s); }
      else if (deel) el.append(deel);
    }
  }
  /* voorbeelden op de beginpagina krijgen de tegel van het programma dat in de tekst staat */
  function tegel(doos, tekst) {
    if (!window.Beeld || !window.LIJSTEN) return;
    doos.querySelectorAll(':scope > .tegel').forEach(t => t.remove());
    const raak = window.LIJSTEN.systemen
      .filter(s => new RegExp('(^|[^a-zà-ÿ0-9])' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-zà-ÿ0-9])', 'i').test(tekst))
      .sort((a, b) => b.length - a.length)[0];
    if (raak) doos.prepend(window.Beeld.tegel(raak, 22));
  }
  function zet(el, tekst) {
    opmaak(el, tekst);
    const doos = el.closest('[data-t-doos]') || el;
    /* een lege tekst verbergt het onderdeel; in de bewerkstand blijft het zichtbaar zodat je het weer kunt vullen */
    if (!el.closest('button')) doos.hidden = !bewerk && !String(tekst).trim();
    if (doos.hasAttribute('data-tegel')) tegel(doos, String(tekst));
    if (el.dataset.t === 'begin.titel' && String(tekst).trim()) document.title = String(tekst).replace(/\*/g, '');
  }
  function pasToe(teksten) {
    document.querySelectorAll('[data-t]').forEach(el => { const t = teksten[el.dataset.t]; if (typeof t === 'string') zet(el, t); });
  }

  const werk = { ...BRON };
  if (bewerk) { try { Object.assign(werk, JSON.parse(localStorage.getItem(CONCEPT)) || {}); } catch { /* geen concept */ } }
  pasToe(werk);
  if (bewerk) { const s = document.createElement('script'); s.src = 'js/tekstbewerker.js'; document.body.append(s); }
  return { BRON, CONCEPT, bewerk, werk, zet, pasToe };
})();
