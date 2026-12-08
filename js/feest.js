/* Feest: de beloning tijdens het invullen. Geluid (uit tot je het aanzet), trillen op een telefoon, zwevende uren,
   mijlpaalbanners. Geen afhankelijkheden. Wie minder beweging wil (systeeminstelling) krijgt de rustige versie. */
window.Feest = (() => {
  const rustig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* ---------- geluid: kleine tonen, gemaakt in de browser ---------- */
  const SLEUTEL = 'werktijd-geluid';
  let aan = false, ctx = null;
  try { aan = localStorage.getItem(SLEUTEL) === 'aan'; } catch { /* geen opslag: geluid blijft uit */ }
  function audio() {
    if (!aan) return null;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
  }
  function toon(freq, begin, duur, vorm, volume) {
    const c = audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + begin;
    o.type = vorm || 'sine'; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume || 0.06, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + duur + 0.03);
  }
  const noot = n => 440 * Math.pow(2, n / 12);
  const tik = () => toon(noot(15), 0, 0.045, 'sine', 0.03);
  /* elke taak klinkt een stapje hoger dan de vorige, tot een octaaf */
  const plop = n => { const b = Math.min(n, 12) - 5; toon(noot(b), 0, 0.13, 'triangle', 0.07); toon(noot(b + 7), 0.075, 0.2, 'triangle', 0.07); };
  const fanfare = groot => (groot ? [0, 4, 7, 12, 16, 19] : [0, 4, 7, 12]).forEach((n, i) => toon(noot(n - 9), i * 0.08, groot ? 0.42 : 0.3, 'triangle', 0.075));
  const bons = () => { toon(noot(-17), 0, 0.14, 'sine', 0.1); toon(noot(-10), 0.02, 0.08, 'triangle', 0.04); };
  const geluidAan = () => aan;
  function zetGeluid(v) { aan = !!v; try { localStorage.setItem(SLEUTEL, aan ? 'aan' : 'uit'); } catch { /* onthouden lukt niet, werken doet het wel */ } if (aan) plop(4); }
  const tril = patroon => { try { if (navigator.vibrate) navigator.vibrate(patroon); } catch { /* niet elk apparaat trilt */ } };

  /* ---------- een getal dat van de knop naar de ring vliegt ---------- */
  function vlieg(van, naar, tekst, kleur, klaar) {
    if (rustig() || !van || !naar) { if (klaar) klaar(); return; }
    const a = van.getBoundingClientRect(), b = naar.getBoundingClientRect();
    const e = document.createElement('div'); e.className = 'vlieg'; e.textContent = tekst; e.style.setProperty('--k', kleur || '#7ca73f');
    e.style.left = (a.left + a.width / 2) + 'px'; e.style.top = (a.top + a.height / 2) + 'px';
    document.body.append(e);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    e.animate([
      { transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 },
      { transform: 'translate(-50%,-150%) scale(1.15)', opacity: 1, offset: 0.22 },
      { transform: `translate(calc(-50% + ${dx * 0.55}px), calc(-50% + ${dy * 0.55 - 46}px)) scale(1.1)`, opacity: 1, offset: 0.62 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.45)`, opacity: 0 },
    ], { duration: 900, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => { e.remove(); if (klaar) klaar(); };
  }
  function puls(el, klasse) { if (!el) return; el.classList.remove(klasse); void el.offsetWidth; el.classList.add(klasse); setTimeout(() => el.classList.remove(klasse), 1200); }

  /* ---------- mijlpaalbanner: één tegelijk, de rest wacht ---------- */
  const rij = []; let bezig = false;
  function banner(m) { rij.push(m); if (!bezig) volgende(); }
  function volgende() {
    const m = rij.shift(); if (!m) { bezig = false; return; }
    bezig = true;
    let b = document.getElementById('feest-banner');
    if (!b) { b = document.createElement('div'); b.id = 'feest-banner'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); document.body.append(b); }
    b.textContent = '';
    const med = document.createElement('span'); med.className = 'medaille behaald groot'; med.textContent = m.kort;
    const tekst = document.createElement('div'); const t = document.createElement('b'); t.textContent = m.naam; const s = document.createElement('span'); s.textContent = m.tekst; tekst.append(t, s);
    b.append(med, tekst); b.className = 'toon' + (m.groot ? ' groot' : '');
    fanfare(m.groot); tril(m.groot ? [12, 50, 12, 50, 24] : [10, 40, 14]);
    puls(document.querySelector('.decor'), 'feest');
    setTimeout(() => { b.className = ''; setTimeout(volgende, 320); }, m.groot ? 3400 : 2400);
  }

  return { rustig, tik, plop, bons, fanfare, geluidAan, zetGeluid, tril, vlieg, puls, banner };
})();
