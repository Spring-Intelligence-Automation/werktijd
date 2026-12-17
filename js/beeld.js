/* Beeld: kleur en tegel per programma, iconen per activiteit, de ring, vonken en confetti. Geen afhankelijkheden. */
window.Beeld = (() => {
  const PROGRAMMA = {
    Word: ['#2b7cd3', 'W'], Powerpoint: ['#d35230', 'P'], Dynamics: ['#2f4bd8', 'D'], PowerBi: ['#d99a00', 'Bi'],
    Excel: ['#1f9d61', 'X'], Outlook: ['#0a84d6', 'O'], Teams: ['#6264d6', 'T'], SharePoint: ['#038387', 'S'],
    OneDrive: ['#28a8ea', 'OD'], Planner: ['#2e7d4f', 'Pl'], Forms: ['#0e8a7d', 'F'], 'Power Automate': ['#2d7ff9', 'PA'],
    Visio: ['#3f59b5', 'V'], Egnyte: ['#00a99d', 'Eg'], 'Lokale schijf': ['#5b6b7a', 'Ls'],
    Claude: ['#d97757', 'Cl'], ChatGPT: ['#10a37f', 'GP'], Copilot: ['#7b61ff', 'Co'], 'Zonder software': ['#7a8580', 'Zs'],
  };
  const EIGEN = ['#e0567a', '#f08a3c', '#9b5de5', '#00a6a6', '#c84bb2', '#5c7cfa', '#d1495b', '#3a86a8'];
  const REST = '#9aa39b';
  const FEEST = ['#7ca73f', '#2f4bd8', '#f08a3c', '#e0567a', '#28a8ea', '#9b5de5', '#f2c811', '#1f9d61'];

  const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const kleur = naam => naam === 'Niet uitgesplitst' ? REST : (PROGRAMMA[naam] || [EIGEN[hash(naam) % EIGEN.length]])[0];
  const letters = naam => (PROGRAMMA[naam] || [null, String(naam).replace(/[^A-Za-z0-9]/g, '').slice(0, 2) || '?'])[1];

  function tegel(naam, maat = 22) {
    const t = document.createElement('span');
    t.className = 'tegel'; t.textContent = letters(naam); t.setAttribute('aria-hidden', 'true');
    t.style.cssText = `--k:${kleur(naam)};width:${maat}px;height:${maat}px;font-size:${Math.max(9, Math.round(maat * 0.44))}px;border-radius:${Math.round(maat * 0.3)}px`;
    return t;
  }

  const PAD = {
    Lezen: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    Schrijven: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    Uploaden: '<path d="M12 16V4.5M7.5 9L12 4.5 16.5 9"/><path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3"/>',
    Downloaden: '<path d="M12 4.5V16M7.5 11.5L12 16l4.5-4.5"/><path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3"/>',
    Verwijderen: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>',
    Archiveren: '<rect x="3.5" y="4.5" width="17" height="4.5" rx="1.5"/><path d="M5.5 9v9a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>',
    Zoeken: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    Aanmaken: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>',
    Bewerken: '<path d="M11 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19h11a1.5 1.5 0 0 0 1.5-1.5V13"/><path d="M17.5 4.5l2 2L12 14l-2.8.8.8-2.8 7.5-7.5z"/>',
    Kopiëren: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>',
    Versturen: '<path d="M20.5 3.5L10 14M20.5 3.5l-6.5 17-4-6.5-6.5-4 17-6.5z"/>',
    Verwerken: '<path d="M4 13.5l2.2-7a1.5 1.5 0 0 1 1.4-1h8.8a1.5 1.5 0 0 1 1.4 1l2.2 7v4a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-4z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
    Ontwerpen: '<path d="M4.5 19.5v-14l14 14h-14z"/><path d="M8.5 16.5v-4l4 4h-4z"/>',
    Overleggen: '<path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h9A1.5 1.5 0 0 1 16 6.5v5a1.5 1.5 0 0 1-1.5 1.5H9l-3.5 3v-3A1.5 1.5 0 0 1 4 11.5v-5z"/><path d="M18.5 10H19a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 19 17v2.5L16 17h-4"/>',
  };
  function icoon(act, maat = 18) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'act-ico'); s.setAttribute('aria-hidden', 'true');
    s.style.width = s.style.height = maat + 'px';
    s.innerHTML = PAD[act] || '';
    return s;
  }

  /* Ring in segmenten. delen: [{naam, uren}], noemer: uren die een volle ring voorstellen. */
  const R = 52, OMTREK = 2 * Math.PI * R;
  function ring(svg, delen, noemer) {
    const som = delen.reduce((t, d) => t + d.uren, 0), vol = Math.max(noemer || 0, som) || 1;
    const bestaand = new Map([...svg.querySelectorAll('circle.deel')].map(c => [c.dataset.naam, c]));
    let start = 0;
    for (const d of delen) {
      const lengte = d.uren / vol * OMTREK, spleet = lengte > 6 ? 2 : 0;
      let c = bestaand.get(d.naam);
      if (!c) {
        c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('class', 'deel'); c.dataset.naam = d.naam;
        c.setAttribute('cx', 60); c.setAttribute('cy', 60); c.setAttribute('r', R);
        c.style.strokeDasharray = `0 ${OMTREK}`; c.style.strokeDashoffset = -start;
        svg.append(c); void c.getBoundingClientRect();
      }
      bestaand.delete(d.naam);
      c.style.stroke = kleur(d.naam);
      c.style.strokeDasharray = `${Math.max(0, lengte - spleet)} ${OMTREK}`;
      c.style.strokeDashoffset = -start;
      start += lengte;
    }
    for (const c of bestaand.values()) { c.style.strokeDasharray = `0 ${OMTREK}`; setTimeout(() => c.remove(), 700); }
  }

  const rustig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* Kleine uitbarsting vanuit een element, in de kleur van het programma. */
  function vonk(el, k) {
    if (rustig() || !el) return;
    const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 14; i++) {
      const p = document.createElement('i'); p.className = 'vonk';
      const hoek = Math.PI * 2 * i / 14 + Math.random() * 0.5, ver = 46 + Math.random() * 54, maat = 5 + Math.random() * 6;
      p.style.cssText = `left:${cx}px;top:${cy}px;width:${maat}px;height:${maat}px;background:${i % 3 ? k : FEEST[i % FEEST.length]}`;
      document.body.append(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(hoek) * ver}px),calc(-50% + ${Math.sin(hoek) * ver}px)) scale(.2)`, opacity: 0 }],
        { duration: 620 + Math.random() * 260, easing: 'cubic-bezier(.2,.7,.2,1)' }).onfinish = () => p.remove();
    }
  }

  /* Confetti over het hele scherm, één keer. */
  function confetti(kleuren = FEEST) {
    if (rustig()) return;
    const c = document.createElement('canvas'); c.className = 'confetti';
    const dpr = Math.min(devicePixelRatio || 1, 2), b = innerWidth, h = innerHeight;
    c.width = b * dpr; c.height = h * dpr; document.body.append(c);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const stuks = Array.from({ length: 150 }, (_, i) => ({
      x: b / 2 + (Math.random() - .5) * b * .5, y: h * .34 + (Math.random() - .5) * 60,
      vx: (Math.random() - .5) * 15, vy: -Math.random() * 15 - 3, draai: Math.random() * 6, dd: (Math.random() - .5) * .4,
      bw: 6 + Math.random() * 7, bh: 3 + Math.random() * 5, k: kleuren[i % kleuren.length], rond: i % 5 === 0,
    }));
    const begin = performance.now();
    (function stap(nu) {
      const t = (nu - begin) / 1000; g.clearRect(0, 0, b, h);
      for (const s of stuks) {
        s.vy += 0.36; s.vx *= 0.992; s.x += s.vx; s.y += s.vy; s.draai += s.dd;
        g.save(); g.globalAlpha = Math.max(0, 1 - t / 3.2); g.translate(s.x, s.y); g.rotate(s.draai); g.fillStyle = s.k;
        if (s.rond) { g.beginPath(); g.arc(0, 0, s.bh, 0, 7); g.fill(); } else g.fillRect(-s.bw / 2, -s.bh / 2, s.bw, s.bh * (0.5 + Math.abs(Math.cos(s.draai))));
        g.restore();
      }
      if (t < 3.2) requestAnimationFrame(stap); else c.remove();
    })(begin);
  }

  /* Voorblad: programma's zweven rond een ring met de verhouding tussen een paar taken. */
  function held(doos) {
    doos.textContent = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 120 120'); svg.setAttribute('class', 'held-ring');
    svg.innerHTML = `<circle class="baan" cx="60" cy="60" r="${R}"/>`;
    doos.append(svg);
    const delen = [['Outlook', 34], ['Dynamics', 26], ['Excel', 20], ['Word', 14], ['Teams', 9]].map(([naam, uren]) => ({ naam, uren }));
    setTimeout(() => ring(svg, delen, 0), 250);
    const midden = document.createElement('div'); midden.className = 'held-midden';
    midden.innerHTML = '<b>jouw</b><span>taken</span>'; doos.append(midden);
    const plekken = [['Outlook', 9, 14, 40], ['Dynamics', 80, 2, 44], ['Excel', 91, 38, 36], ['Word', 3, 62, 36], ['Teams', 22, 82, 30], ['Powerpoint', 74, 84, 28], ['SharePoint', 28, 0, 26]];
    plekken.forEach(([naam, x, y, maat], i) => {
      if (!maat) return;
      const t = tegel(naam, maat); t.classList.add('zweef');
      t.style.left = x + '%'; t.style.top = y + '%'; t.style.animationDelay = (-i * 0.9) + 's'; t.style.animationDuration = (5 + i % 3) + 's';
      doos.append(t);
    });
    [['Leads invoeren', 66, 24], ['Expenses verwerken', 1, 40], ['Contracten nalezen', 64, 66]].forEach(([tekst, x, y], i) => {
      const p = document.createElement('span'); p.className = 'held-taak zweef'; p.textContent = tekst;
      p.style.left = x + '%'; p.style.top = y + '%'; p.style.animationDelay = (-i * 1.4 - .5) + 's'; p.style.animationDuration = (6 + i) + 's';
      doos.append(p);
    });
  }

  return { kleur, letters, tegel, icoon, ring, vonk, confetti, held, FEEST };
})();
