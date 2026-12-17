/* Elfje: een toren van blokken die bij elke taak een blok hoger wordt, gestapeld door een elfje met een toverstaf.
   Elk blok heeft de kleur van het programma en is hoger naarmate de taak meer tijd kost. De toren groeit de lucht in,
   langs wolken, een luchtballon, een vliegtuig, de maan en verder. Alles is svg en css, zonder afhankelijkheden.
   Elfje.maak(doos) zet het toneel neer; Elfje.zet(blokken, opties) bouwt de toren zonder ceremonie;
   Elfje.erbij(blokken, opties) laat het elfje het laatste blok erbij stapelen. */
window.Elfje = (() => {
  const NS = 'http://www.w3.org/2000/svg';
  const B = 220, H = 250, GROND = 228, TX = 134, BREED = 46;
  const rustig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const svgEl = (naam, attrs = {}, ouder) => { const e = document.createElementNS(NS, naam); for (const k in attrs) e.setAttribute(k, attrs[k]); if (ouder) ouder.append(e); return e; };
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const donker = (hex, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  let svg, wereld, ver, torenG, elf, sterren, luchtAvond, luchtRuimte, vlag, effecten;
  let stand = { blokken: [], top: GROND, camera: 0 }, timers = [], lopend = [], bezig = false, opt = {};

  /* haltes onderweg omhoog (hoogte in de wereld) en hoe de pagina ze noemt */
  const HALTES = [[150, 'de wolken'], [215, 'de vogel'], [345, 'de luchtballon'], [455, 'het vliegtuig'], [590, 'de maan'], [700, 'de satelliet'], [835, 'de ufo'], [960, 'de planeet']];
  /* een halte is bereikt als hij naast het elfje in beeld is; te berekenen voor elke lijst blokken */
  const hoogteVan = blokken => { const m = maten(blokken); return m.length ? GROND - m[m.length - 1].y : 0; };
  const bereikt = blokken => { const h = hoogteVan(blokken); return HALTES.filter(x => h >= x[0] - 70).length; };
  function volgende(blokken) {
    const h = hoogteVan(blokken), i = bereikt(blokken), n = blokken.length, gem = n ? h / n : 27;
    const doel = i < HALTES.length ? HALTES[i] : [HALTES[HALTES.length - 1][0] + 160 * (i - HALTES.length + 1), 'nog meer sterren'];
    return { naam: doel[1], blokken: Math.max(1, Math.ceil((doel[0] - 70 - h) / gem)), index: i };
  }
  const halteNaam = i => (HALTES[i] || [0, 'de sterren'])[1];
  const isGoud = id => hash('goud' + id) % 11 === 0;

  /* ---------- het toneel ---------- */
  function maak(doos) {
    doos.textContent = '';
    svg = svgEl('svg', { viewBox: `0 0 ${B} ${H}`, class: 'elf-toneel', role: 'img', 'aria-label': 'Een elfje stapelt een toren die bij elke taak hoger wordt' }, doos);
    svg.innerHTML = `
      <defs>
        <linearGradient id="e-dag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset=".65" stop-color="#d7f1ff"/><stop offset="1" stop-color="#fdf6e3"/></linearGradient>
        <linearGradient id="e-avond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4db8"/><stop offset=".6" stop-color="#8a6fd6"/><stop offset="1" stop-color="#ffb199"/></linearGradient>
        <linearGradient id="e-ruimte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1030"/><stop offset="1" stop-color="#2a1f5c"/></linearGradient>
        <radialGradient id="e-straal" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#b8ffd9" stop-opacity=".85"/><stop offset="1" stop-color="#b8ffd9" stop-opacity="0"/></radialGradient>
        <linearGradient id="e-goud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0" stop-opacity="0"/><stop offset=".45" stop-color="#fff3b0" stop-opacity=".75"/><stop offset=".55" stop-color="#ffd166" stop-opacity=".75"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></linearGradient>
        <clipPath id="e-rand"><rect width="${B}" height="${H}" rx="22"/></clipPath>
      </defs>
      <g clip-path="url(#e-rand)">
        <rect width="${B}" height="${H}" fill="url(#e-dag)"/>
        <rect id="e-l-avond" width="${B}" height="${H}" fill="url(#e-avond)" opacity="0"/>
        <rect id="e-l-ruimte" width="${B}" height="${H}" fill="url(#e-ruimte)" opacity="0"/>
        <g id="e-sterren" opacity="0"></g>
        <g id="e-ver">
          <g class="e-zon"><circle cx="38" cy="46" r="15" fill="#ffe27a"/><g class="e-stralen" stroke="#ffd34d" stroke-width="2.4" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5; return `<line x1="${38 + Math.cos(a) * 19}" y1="${46 + Math.sin(a) * 19}" x2="${38 + Math.cos(a) * 24}" y2="${46 + Math.sin(a) * 24}"/>`; }).join('')}</g>
            <circle cx="33" cy="43" r="1.5" fill="#c98a1c"/><circle cx="43" cy="43" r="1.5" fill="#c98a1c"/><path d="M33 50q5 4 10 0" fill="none" stroke="#c98a1c" stroke-width="1.5" stroke-linecap="round"/></g>
          <path d="M-10 ${GROND - 6} Q40 ${GROND - 58} 96 ${GROND - 20} T230 ${GROND - 30} V${H} H-10Z" fill="#bfe6a8"/>
          <path d="M-10 ${GROND + 2} Q60 ${GROND - 34} 130 ${GROND - 6} T230 ${GROND - 12} V${H} H-10Z" fill="#a7dc8c"/>
        </g>
        <g id="e-wereld">
          <!-- de ruimte en de lucht, van hoog naar laag -->
          <g transform="translate(46 ${GROND - 960})" class="e-dobber"><circle r="13" fill="#f2a65a"/><ellipse rx="22" ry="5" fill="none" stroke="#ffe3b3" stroke-width="2.4" transform="rotate(-18)"/><circle cx="-4" cy="-4" r="3" fill="#e58c3c"/></g>
          <g transform="translate(60 ${GROND - 835})"><g class="e-ufo"><path d="M-7 0 L-15 60 H15 L7 0Z" fill="url(#e-straal)"/><g class="e-koe"><ellipse rx="6" ry="4" fill="#fff"/><circle cx="-2" cy="-1" r="1.6" fill="#333"/><circle cx="3" cy="1" r="1.2" fill="#333"/><circle cx="6.5" cy="-2.5" r="2.6" fill="#fff"/><circle cx="7.4" cy="-3" r=".6" fill="#333"/><path d="M-4 3.5v3M-1 4v3M2 4v3M4.5 3.5v3" stroke="#333" stroke-width="1" stroke-linecap="round"/></g>
            <ellipse rx="21" ry="6.5" fill="#9aa7c7"/><ellipse rx="21" ry="3" cy="-1.5" fill="#c9d3ee"/><path d="M-10 -3 Q0 -19 10 -3Z" fill="#b8f0ff" opacity=".9"/><circle cx="-3" cy="-7.5" r="1.5" fill="#1d2b4a"/><circle cx="3" cy="-7.5" r="1.5" fill="#1d2b4a"/>
            <circle class="e-knipper" cx="-13" cy="1.5" r="1.4" fill="#ffe27a"/><circle class="e-knipper k2" cx="0" cy="3.5" r="1.4" fill="#ff8fa3"/><circle class="e-knipper k3" cx="13" cy="1.5" r="1.4" fill="#8ff0c0"/></g></g>
          <g transform="translate(52 ${GROND - 700})"><g class="e-satelliet"><rect x="-5" y="-5" width="10" height="10" rx="2" fill="#d9deea"/><rect x="-21" y="-4" width="14" height="8" rx="1" fill="#4a7fe0"/><rect x="7" y="-4" width="14" height="8" rx="1" fill="#4a7fe0"/><path d="M-14 -4v8M14 -4v8" stroke="#9cc0ff" stroke-width="1"/><path d="M0 -5v-6" stroke="#d9deea" stroke-width="1.4"/><circle class="e-knipper" cy="-12" r="1.6" fill="#ff5d73"/></g></g>
          <g transform="translate(190 ${GROND - 590})" class="e-dobber"><path d="M0 -17a17 17 0 1 0 12 29a14 14 0 1 1 -12 -29z" fill="#fff3c4"/><path d="M-9 -1q2.5 2 5 0" fill="none" stroke="#c9a94a" stroke-width="1.4" stroke-linecap="round"/><path d="M-9 7q3 2.5 6 0" fill="none" stroke="#c9a94a" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M-6 -16 q-7 -12 6 -15 q-3 6 1 12z" fill="#7f8cf0"/><circle cx="1" cy="-31" r="2.4" fill="#fff"/><text class="e-zz" x="14" y="-16" font-size="8" font-weight="700" fill="#fff3c4">z</text><text class="e-zz z2" x="20" y="-24" font-size="6" font-weight="700" fill="#fff3c4">z</text></g>
          <g transform="translate(0 ${GROND - 455})"><g class="e-vliegtuig"><path d="M0 0h-58" stroke="#7b8794" stroke-width=".8"/><g transform="translate(-58 0)"><rect class="e-doek" x="-78" y="-8" width="78" height="16" rx="3" fill="#fff" stroke="#e85d75" stroke-width="1.4"/><text x="-39" y="3.6" text-anchor="middle" font-size="9.5" font-weight="700" fill="#e85d75">ga zo door!</text></g>
            <path d="M0 0 q8 -7 26 -5 q10 1 12 5 q-2 4 -12 5 q-18 2 -26 -5z" fill="#f4f6fa" stroke="#9aa5b1" stroke-width="1"/><path d="M12 -3l-7 -10h7l8 9z M12 3l-6 8h6l7 -7z" fill="#e85d75"/><path d="M2 -1l-5 -7h5l3 6z" fill="#e85d75"/><circle cx="27" cy="-1" r="2" fill="#8fd3ff"/><circle cx="21" cy="-1.5" r="1.6" fill="#8fd3ff"/><g class="e-propeller"><path d="M38 -6v12" stroke="#59636e" stroke-width="1.6" stroke-linecap="round"/></g></g></g>
          <g transform="translate(64 ${GROND - 345})" class="e-dobber"><path d="M0 -26 C-22 -26 -22 2 -5 12 H5 C22 2 22 -26 0 -26Z" fill="#ff8fa3"/><path d="M0 -26 C-9 -26 -9 2 -2 12 H2 C9 2 9 -26 0 -26Z" fill="#ffd166"/><path d="M-13 -20 C-18 -8 -12 6 -5 12 M13 -20 C18 -8 12 6 5 12" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7"/>
            <path d="M-5 12l1 8M5 12l-1 8" stroke="#8a6a4a" stroke-width="1"/><rect x="-5" y="20" width="10" height="7" rx="1.5" fill="#b07a45"/><circle cx="0" cy="18.5" r="2.3" fill="#ffd9b5"/><path class="e-zwaai" d="M2 19l4 -4" stroke="#ffd9b5" stroke-width="1.5" stroke-linecap="round"/></g>
          <g transform="translate(0 ${GROND - 215})"><g class="e-vogel"><path class="e-vleugel" d="M-8 -1 q4 -7 8 0 q4 -7 8 0" fill="none" stroke="#3b4a5a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="1" r="1.6" fill="#3b4a5a"/></g></g>
          <g class="e-wolk w1" transform="translate(34 ${GROND - 150})"><circle cx="-12" cy="2" r="9" fill="#fff"/><circle cx="0" cy="-4" r="12" fill="#fff"/><circle cx="13" cy="2" r="9" fill="#fff"/><rect x="-14" y="2" width="29" height="9" rx="4.5" fill="#fff"/></g>
          <g class="e-wolk w2" transform="translate(178 ${GROND - 198}) scale(.8)"><circle cx="-12" cy="2" r="9" fill="#fff"/><circle cx="0" cy="-4" r="12" fill="#fff"/><circle cx="13" cy="2" r="9" fill="#fff"/><rect x="-14" y="2" width="29" height="9" rx="4.5" fill="#fff"/></g>
          <g class="e-wolk w3" transform="translate(66 ${GROND - 268}) scale(1.1)"><circle cx="-12" cy="2" r="9" fill="#fff"/><circle cx="0" cy="-4" r="12" fill="#fff"/><circle cx="13" cy="2" r="9" fill="#fff"/><rect x="-14" y="2" width="29" height="9" rx="4.5" fill="#fff"/></g>
          <!-- de grond: gras, bloemen en het paddenstoelhuisje van het elfje -->
          <path d="M-10 ${GROND} Q110 ${GROND - 9} 230 ${GROND} V${H + 40} H-10Z" fill="#7cc65a"/>
          <path d="M-10 ${GROND + 6} Q110 ${GROND - 1} 230 ${GROND + 6} V${H + 40} H-10Z" fill="#69b548"/>
          <g transform="translate(36 ${GROND - 3})"><g class="e-rook"><circle cx="9" cy="-36" r="2.4" fill="#fff" opacity=".8"/><circle cx="11" cy="-42" r="3" fill="#fff" opacity=".6"/><circle cx="8" cy="-49" r="3.6" fill="#fff" opacity=".4"/></g>
            <rect x="6.5" y="-33" width="5" height="9" rx="1" fill="#b5651d"/><path d="M-11 0 V-14 Q-11 -17 -8 -17 H8 Q11 -17 11 -14 V0Z" fill="#fff4dd"/><path d="M-20 -16 Q-18 -37 0 -37 Q18 -37 20 -16 Q0 -22 -20 -16Z" fill="#e8505b"/>
            <circle cx="-9" cy="-25" r="3" fill="#fff"/><circle cx="2" cy="-31" r="2.6" fill="#fff"/><circle cx="11" cy="-23" r="2.4" fill="#fff"/><path d="M-3.5 0 V-8 Q-3.5 -11.5 0 -11.5 Q3.5 -11.5 3.5 -8 V0Z" fill="#8a5a2b"/><circle cx="1.6" cy="-5" r=".8" fill="#ffd166"/><rect class="e-raam" x="5.5" y="-13" width="4" height="4" rx="1" fill="#ffe27a"/></g>
          ${[[74, '#ff8fa3'], [190, '#ffd166'], [206, '#c9a0ff'], [14, '#ffd166']].map(([x, k], i) => `<g class="e-bloem b${i}" transform="translate(${x} ${GROND - 2})"><path d="M0 0v-9" stroke="#3f8f3a" stroke-width="1.4"/><circle cy="-11" r="3.2" fill="${k}"/><circle cy="-11" r="1.3" fill="#fff8d6"/></g>`).join('')}
          <g id="e-vlag"></g>
          <g id="e-toren"></g>
          <g id="e-effecten"></g>
          <g id="e-elf"></g>
        </g>
      </g>`;
    wereld = svg.querySelector('#e-wereld'); ver = svg.querySelector('#e-ver'); torenG = svg.querySelector('#e-toren'); elf = svg.querySelector('#e-elf');
    sterren = svg.querySelector('#e-sterren'); luchtAvond = svg.querySelector('#e-l-avond'); luchtRuimte = svg.querySelector('#e-l-ruimte'); vlag = svg.querySelector('#e-vlag'); effecten = svg.querySelector('#e-effecten');
    for (let i = 0; i < 54; i++) svgEl('circle', { cx: (i * 97 + 13 + (i % 5) * 31) % B, cy: (i * 61 + i * i * 7 + 9) % H, r: 0.5 + (i * 7 % 4) * 0.3, fill: i % 9 === 0 ? '#ffe9a8' : '#fff', class: 'e-ster s' + i % 4 }, sterren);
    elf.innerHTML = ELF;
    svg.addEventListener('click', () => { if (!bezig) grap(); });
    zet([], {});
  }

  /* het elfje zelf: voeten op (0,0), kijkt naar links; anderhalf keer vergroot in het toneel */
  const ELF = `
    <g class="e-lijf">
      <g class="e-vleugels"><ellipse class="e-vl a" cx="-10" cy="-27" rx="11" ry="5.6"/><ellipse class="e-vl b" cx="10" cy="-27" rx="11" ry="5.6"/><ellipse class="e-vl c" cx="-8" cy="-21" rx="7" ry="3.6"/><ellipse class="e-vl d" cx="8" cy="-21" rx="7" ry="3.6"/></g>
      <g class="e-been l"><path d="M-3.4 -12 L-4 -3.4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M-5.1 -10h3.2M-5.3 -7.5h3.2M-5.5 -5h3.2" stroke="#e8505b" stroke-width="1.25"/><path d="M-1.6 -3.4 q1.4 3.6 -2 3.6 h-3.2 q-3.6 0 -4 -3.4 q1.6 1.6 3.4 .8 l1.6 -1.4z" fill="#2f7d55"/><circle cx="-10.6" cy="-3.3" r="1.1" fill="#ffd166"/></g>
      <g class="e-been r"><path d="M3.4 -12 L4 -3.4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M1.9 -10h3.2M2.1 -7.5h3.2M2.3 -5h3.2" stroke="#e8505b" stroke-width="1.25"/><path d="M6.2 -3.4 q1.4 3.6 -2 3.6 h-3.2 q-3.6 0 -4 -3.4 q1.6 1.6 3.4 .8 l1.6 -1.4z" fill="#2f7d55"/><circle cx="-2.8" cy="-3.3" r="1.1" fill="#ffd166"/></g>
      <g class="e-arm r"><path d="M6.4 -24 L10.6 -17.6" stroke="#3fa56b" stroke-width="3.4" stroke-linecap="round"/><circle cx="11.2" cy="-16.6" r="2" fill="#ffd9b5"/></g>
      <path d="M-8.2 -12.6 Q-9.4 -26.4 0 -27.2 Q9.4 -26.4 8.2 -12.6 l-2.7 2.8 l-2.75 -2.8 l-2.75 2.8 l-2.75 -2.8 l-2.75 2.8z" fill="#3fa56b"/>
      <path d="M-5.6 -26 l2.8 3 l2.8 -3 l2.8 3 l2.8 -3" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>
      <rect x="-8.4" y="-18.4" width="16.8" height="2.7" fill="#6b4a2b"/><rect x="-2.1" y="-19.1" width="4.2" height="4.1" rx=".8" fill="none" stroke="#ffd166" stroke-width="1.3"/>
      <g class="e-arm l"><path d="M-6.4 -24 L-10.6 -17.6" stroke="#3fa56b" stroke-width="3.4" stroke-linecap="round"/><circle cx="-11.2" cy="-16.6" r="2" fill="#ffd9b5"/>
        <g class="e-staf"><path d="M-11.2 -16.6 L-17.5 -27" stroke="#8a5a2b" stroke-width="1.3" stroke-linecap="round"/><path d="M-17.9 -31.5l1.1 2.4l2.6 .3l-1.9 1.8l.5 2.6l-2.3 -1.3l-2.3 1.3l.5 -2.6l-1.9 -1.8l2.6 -.3z" fill="#ffd166" stroke="#f0a92b" stroke-width=".5"/></g></g>
      <g class="e-hoofd">
        <path d="M-6.6 -33.6 l-6.6 -4 l4.6 7z" fill="#ffd9b5"/><path d="M6.6 -33.6 l6.6 -4 l-4.6 7z" fill="#ffd9b5"/><path d="M-7.6 -34.2 l-3.4 -2.1 l2.4 3.6z M7.6 -34.2 l3.4 -2.1 l-2.4 3.6z" fill="#f4b58c"/>
        <circle class="e-gezicht" cx="0" cy="-33" r="7.6" fill="#ffd9b5"/>
        <path d="M-7.2 -35.4 q1.6 -4.2 6 -3.6 q-2.6 1.8 -2 4.4 q-2.4 -1.6 -4 -.8z" fill="#c8742b"/>
        <circle class="e-wang" cx="-4.6" cy="-30.4" r="1.8" fill="#ff8fa3" opacity=".75"/><circle class="e-wang" cx="4.6" cy="-30.4" r="1.8" fill="#ff8fa3" opacity=".75"/>
        <g class="e-ogen"><ellipse cx="-2.8" cy="-33.4" rx="1.15" ry="1.6" fill="#26263a"/><ellipse cx="2.8" cy="-33.4" rx="1.15" ry="1.6" fill="#26263a"/><circle cx="-2.4" cy="-34" r=".45" fill="#fff"/><circle cx="3.2" cy="-34" r=".45" fill="#fff"/></g>
        <g class="e-bril"><rect x="-6" y="-35.4" width="5.2" height="3.8" rx="1.3" fill="#1a1a26"/><rect x=".8" y="-35.4" width="5.2" height="3.8" rx="1.3" fill="#1a1a26"/><path d="M-.8 -34h1.6M-6 -34.4l-2 -.8M6 -34.4l2 -.8" stroke="#1a1a26" stroke-width="1" stroke-linecap="round"/><path d="M-5 -34.6l1.6 1.6M1.8 -34.6l1.6 1.6" stroke="#fff" stroke-width=".6" opacity=".7"/></g>
        <circle cx="0" cy="-31.2" r="1" fill="#f2a983"/>
        <path class="e-mond lach" d="M-2.6 -29.4 q2.6 2.6 5.2 0" fill="none" stroke="#a8433f" stroke-width="1.2" stroke-linecap="round"/>
        <ellipse class="e-mond o" cx="0" cy="-28.6" rx="1.5" ry="1.9" fill="#a8433f"/>
        <path class="e-mond grijns" d="M-3.2 -29.8 q3.2 4.4 6.4 0z" fill="#a8433f"/><path class="e-mond grijns" d="M-2.2 -29.6h4.4" stroke="#fff" stroke-width=".9"/>
        <path class="e-mond streep" d="M-2.4 -28.6 q1.2 -1 2.4 0 t2.4 0" fill="none" stroke="#a8433f" stroke-width="1.2" stroke-linecap="round"/>
        <g class="e-duizel"><g class="e-baan"><path d="M-9 -47l.8 1.8l1.8 .8l-1.8 .8l-.8 1.8l-.8 -1.8l-1.8 -.8l1.8 -.8z" fill="#ffd166"/><path d="M9 -45l.7 1.5l1.5 .7l-1.5 .7l-.7 1.5l-.7 -1.5l-1.5 -.7l1.5 -.7z" fill="#fff"/><circle cx="0" cy="-51" r="1.2" fill="#8fd3ff"/></g></g>
        <g class="e-knijp"><path d="M-4.2 -34.6l2.6 1.3l-2.6 1.3M4.2 -34.6l-2.6 1.3l2.6 1.3" fill="none" stroke="#26263a" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></g>
        <path class="e-tong" d="M-1.3 -28.2 h2.6 v2 q-1.3 1.6 -2.6 0z" fill="#ff7d9c"/>
        <g class="e-stoom"><path d="M-12.5 -40 q-2 -2 0 -4 q2 -2 0 -4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M12.5 -40 q2 -2 0 -4 q-2 -2 0 -4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></g>
        <g class="e-pufjes"><circle cx="-8.5" cy="-28.5" r="1.7" fill="#fff"/><circle cx="-8.5" cy="-28.5" r="1.7" fill="#fff"/><circle cx="-8.5" cy="-28.5" r="1.7" fill="#fff"/></g>
        <g class="e-zweet2"><path d="M5 -40.5 q1.6 2.4 0 3.3 q-1.6 -.9 0 -3.3z" fill="#8fd3ff"/><path d="M-6 -40 q1.4 2.2 0 3 q-1.4 -.8 0 -3z" fill="#8fd3ff"/><path d="M10.5 -31 q1.5 2.3 0 3.1 q-1.5 -.8 0 -3.1z" fill="#8fd3ff"/><path d="M-11 -37 q1.3 2 0 2.8 q-1.3 -.8 0 -2.8z" fill="#8fd3ff"/></g>
        <g class="e-zweet"><path d="M8.6 -37.4 q1.8 2.8 0 3.8 q-1.8 -1 0 -3.8z" fill="#8fd3ff"/><path d="M-9 -33 q1.4 2.2 0 3 q-1.4 -.8 0 -3z" fill="#8fd3ff"/></g>
        <g class="e-muts"><path d="M-7.9 -37.2 Q-3.6 -52.6 9.6 -50.8 Q4.4 -47.4 7.6 -38.4 Q0 -41.4 -7.9 -37.2Z" fill="#e8505b"/><path d="M-8.2 -36.6 Q0 -41.2 7.9 -37.8" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><g class="e-pompon"><circle cx="10.4" cy="-50.8" r="2.5" fill="#fff"/></g></g>
      </g>
    </g>`;

  /* ---------- blokken en toren ---------- */
  function maten(blokken) {
    let y = GROND; const uit = [];
    for (const b of blokken) {
      /* zwaarte van 0 (een klusje van een uur per maand) tot 1 (70 uur per maand of meer); klein is een dobbelsteen, groot een kolos */
      const z = Math.min(1, Math.sqrt(Math.max(0, b.uren) / 70)), h = Math.round(13 + z * 50), br = Math.round(30 + z * 46), r = hash(b.id);
      y -= h; uit.push({ ...b, z, h, w: br, y, dx: (r % 9) - 4, draai: ((r >> 4) % 7 - 3) * (0.7 - z * 0.45), goud: isGoud(b.id) });
    }
    return uit;
  }
  function tekenBlok(b) {
    const W = b.w || BREED, rx = Math.min(7, 3 + W / 16);
    const g = svgEl('g', { class: 'e-blok' }); g.style.transform = `translate(${TX + b.dx}px, ${b.y}px) rotate(${b.draai}deg)`;
    svgEl('rect', { x: -W / 2, y: 0, width: W, height: b.h, rx, fill: b.kleur }, g);
    svgEl('rect', { x: -W / 2, y: b.h - Math.max(3, b.h * 0.16), width: W, height: Math.max(3, b.h * 0.16), rx: 2.5, fill: donker(b.kleur, 0.78) }, g);
    svgEl('rect', { x: -W / 2 + 3, y: 2.2, width: W - 6, height: Math.max(2, b.h * 0.09), rx: 1.5, fill: '#fff', opacity: 0.32 }, g);
    const maat = Math.round(7 + (b.z || 0.3) * 13);
    const t = svgEl('text', { x: 0, y: b.h / 2 + maat * 0.34, 'text-anchor': 'middle', 'font-size': maat, 'font-weight': 700, fill: '#fff', opacity: 0.95 }, g); t.textContent = b.h >= 12 ? b.letters || '' : '';
    if (b.goud) {
      g.classList.add('goud');
      svgEl('rect', { x: -W / 2, y: 0, width: W, height: b.h, rx, fill: 'url(#e-goud)', class: 'e-glim' }, g);
      svgEl('rect', { x: -W / 2 + 0.8, y: 0.8, width: W - 1.6, height: b.h - 1.6, rx: Math.max(2, rx - 0.6), fill: 'none', stroke: '#ffd166', 'stroke-width': 1.8 }, g);
      svgEl('path', { d: 'M0 -3.4l1 2.4l2.4 1l-2.4 1l-1 2.4l-1 -2.4l-2.4 -1l2.4 -1z', fill: '#fff6c9', class: 'e-fonkel', transform: `translate(${W / 2 - 7} ${Math.min(7, b.h / 2)})` }, g);
    }
    return g;
  }
  function camera(top, direct) {
    const c = Math.max(0, GROND - top - 104);
    stand.camera = c;
    for (const [el, f] of [[wereld, 1], [ver, 0.3]]) { el.style.transition = direct || rustig() ? 'none' : 'transform 1s cubic-bezier(.3,.9,.3,1)'; el.style.transform = `translateY(${c * f}px)`; }
    const tussen = (a, b) => Math.max(0, Math.min(1, (c - a) / (b - a)));
    luchtAvond.style.opacity = tussen(170, 420); luchtRuimte.style.opacity = tussen(470, 700); sterren.style.opacity = tussen(430, 640);
  }
  const zetElf = (x, y) => { elf.style.transform = `translate(${x}px, ${y}px) scale(1.5)`; elf.dataset.x = x; elf.dataset.y = y; };
  const pose = p => { elf.setAttribute('class', 'e-elf ' + p + (opt.drempel ? ' cool' : '')); };
  function tekenVlag(m) {
    vlag.textContent = '';
    if (m.length < 10) return;
    const b = m[9]; const g = svgEl('g', { class: 'e-vlaggetje' }, vlag); g.style.transform = `translate(${TX + b.dx + (b.w || BREED) / 2 - 2}px, ${b.y + 4}px)`;
    g.innerHTML = '<path d="M0 6V-24" stroke="#8a5a2b" stroke-width="1.6" stroke-linecap="round"/><path class="e-wapper" d="M0 -24 q8 -3 15 1 q-7 3 -15 8z" fill="#ffd166" stroke="#f0a92b" stroke-width=".6"/><text x="6.4" y="-14.6" text-anchor="middle" font-size="6.5" font-weight="700" fill="#8a5a2b">10</text>';
  }
  function stop() { timers.forEach(clearTimeout); timers = []; lopend.forEach(a => { try { a.cancel(); } catch { /* al klaar */ } }); lopend = []; effecten.textContent = ''; bezig = false; }

  /* de toren zoals hij is, zonder ceremonie */
  function zet(blokken, opties) {
    if (!svg) return;
    stop(); opt = opties || {};
    const m = maten(blokken); stand.blokken = m; stand.top = m.length ? m[m.length - 1].y : GROND;
    torenG.textContent = ''; for (const b of m) torenG.append(tekenBlok(b));
    tekenVlag(m); camera(stand.top, true);
    zetElf(m.length ? TX + m[m.length - 1].dx : TX - 34, stand.top); pose(m.length ? 'zit' : 'staat');
  }

  /* ---------- hulpjes voor de voorstelling ---------- */
  const na = (ms, fn) => timers.push(setTimeout(fn, ms));
  function beweeg(el, stappen, duur, easing) {
    const a = el.animate(stappen.map(s => ({ transform: s.t, offset: s.o, easing: s.e })), { duration: duur, easing: easing || 'ease-in-out', fill: 'forwards' });
    lopend.push(a); return a;
  }
  const elfT = (x, y, extra) => `translate(${x}px, ${y}px) scale(1.5)${extra || ''}`;
  function vonken(x, y, kleur, aantal = 9) {
    for (let i = 0; i < aantal; i++) {
      const hoek = Math.PI * 2 * i / aantal + Math.random(), ver2 = 10 + Math.random() * 14;
      const s = svgEl('path', { d: 'M0 -3l.9 2.1l2.1 .9l-2.1 .9l-.9 2.1l-.9 -2.1l-2.1 -.9l2.1 -.9z', fill: i % 2 ? kleur : '#ffd166' }, effecten);
      const a = s.animate([{ transform: `translate(${x}px, ${y}px) scale(.2)`, opacity: 1 }, { transform: `translate(${x + Math.cos(hoek) * ver2}px, ${y + Math.sin(hoek) * ver2}px) scale(1.2) rotate(120deg)`, opacity: 0 }], { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      a.onfinish = () => s.remove(); lopend.push(a);
    }
  }
  function pluim(x, y, breed = BREED, kracht = 0.3) {
    const n = 3 + Math.round(kracht * 4);
    for (const kant of [-1, 1]) for (let i = 0; i < n; i++) {
      const c = svgEl('circle', { r: 3 + i * (1 + kracht), fill: '#fff', opacity: 0.85 }, effecten);
      const a = c.animate([{ transform: `translate(${x + kant * breed * 0.36}px, ${y}px) scale(.4)`, opacity: 0.85 }, { transform: `translate(${x + kant * (breed * 0.5 + 12 + i * (8 + kracht * 8))}px, ${y - 5 - i * (5 + kracht * 5)}px) scale(${1.3 + kracht})`, opacity: 0 }], { duration: 520 + i * 130 + kracht * 300, easing: 'ease-out', fill: 'forwards' });
      a.onfinish = () => c.remove(); lopend.push(a);
    }
  }
  /* soms tovert het elfje eerst iets heel anders */
  const MISSERS = [
    '<ellipse cx="0" cy="2" rx="9" ry="6.5" fill="#ffd166"/><circle cx="6" cy="-5" r="5" fill="#ffd166"/><path d="M10 -5l5 1.5l-5 1.5z" fill="#f08a3c"/><circle cx="7.4" cy="-6.2" r=".9" fill="#26263a"/><path d="M-6 1q4 3 8 0" fill="none" stroke="#f0a92b" stroke-width="1.2"/>',
    '<rect x="-7" y="-2" width="14" height="13" rx="2" fill="#c98a5a"/><path d="M-4 -2 C-4 -14 4 -14 4 -2Z" fill="#5fbf6a"/><path d="M-2 -8l-3 -2M2 -8l3 -2M0 -11v-3M-1 -5l-3 0M1 -5l3 0" stroke="#fff" stroke-width=".9" stroke-linecap="round"/><circle cx="0" cy="-14.5" r="1.6" fill="#ff8fa3"/>',
    '<path d="M-5 -10h7v13q0 3 3 3h4q3 0 3 3v2h-13q-4 0 -4 -4z" fill="#8f9cf5"/><path d="M-5 -6h7M-5 -2h7" stroke="#fff" stroke-width="2"/><path d="M5 9.5l3 -3" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
    '<path d="M-10 6h20l-2 5h-16z" fill="#f4d9a8"/><path d="M-9 6 Q-9 -4 0 -4 Q9 -4 9 6Z" fill="#ff8fa3"/><path d="M-9 2q3 3 6 0t6 0t6 0" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M0 -4v-5" stroke="#ffd166" stroke-width="1.4"/><circle cx="0" cy="-10.5" r="1.6" fill="#f08a3c"/>',
    '<path d="M-9 0 q9 -9 18 0 q-9 9 -18 0z" fill="#7fc8f8"/><path d="M9 0l6 -5v10z" fill="#7fc8f8"/><circle cx="-4" cy="-1" r="1.1" fill="#26263a"/><path d="M-1 -3q2 3 0 6" fill="none" stroke="#4aa3df" stroke-width="1"/>',
    '<path d="M-9 4 q-2 -12 9 -13 q3 0 4 2 q-9 1 -9 11 q5 3 12 -2 q-2 9 -11 8 q-4 -1 -5 -6z" fill="#ffd84d"/><path d="M4 -9l1.6 -2.4" stroke="#8a6a2b" stroke-width="1.4" stroke-linecap="round"/>',
    '<path d="M-6 -11h8v14h7q3 0 3 3v4h-18z" fill="#c0392b"/><path d="M-6 6h18" stroke="#8e2a20" stroke-width="1.4"/><path d="M-6 -7h8" stroke="#fff" stroke-width="1.6"/>',
    '<path d="M-11 6h22l-3 5h-16z" fill="#8a5a2b"/><path d="M-9 6l2 -12l4 6l3 -9l3 9l4 -6l2 12z" fill="#ffd166"/><circle cx="-7" cy="-7" r="1.4" fill="#ff8fa3"/><circle cx="0" cy="-10" r="1.4" fill="#8fd3ff"/><circle cx="7" cy="-7" r="1.4" fill="#8ff0c0"/>',
  ];

  /* ---------- de voorstelling: het laatste blok komt erbij ---------- */
  function erbij(blokken, opties) {
    if (!svg) return;
    if (rustig() || !blokken.length) return zet(blokken, opties);
    const oud = blokken.slice(0, -1);
    zet(oud, { ...opties, drempel: opt.drempel });          /* begin vanuit de vorige stand */
    const nieuweOpt = opties || {};
    bezig = true;
    const m = maten(blokken), nieuw = m[m.length - 1], c = stand.camera, n = blokken.length;
    const z = nieuweOpt.gewicht != null ? nieuweOpt.gewicht : nieuw.z;            /* 0 = veertje, 1 = loodzwaar */
    const licht = z < 0.2, zwaar = z >= 0.45, loodzwaar = z >= 0.72;
    const gewicht = zwaar ? (loodzwaar ? ' zwaar loodzwaar' : ' zwaar') : '';
    const vorigeTop = stand.blokken.length ? stand.blokken[stand.blokken.length - 1] : null;
    const ex = vorigeTop ? TX + vorigeTop.dx : TX - 34, ey = stand.top;
    /* het blok verschijnt links van de toren, ver genoeg weg om er zonder botsen langs te kunnen */
    const torenHalf = Math.max(BREED / 2, ...stand.blokken.slice(-6).map(q => q.w / 2 + Math.abs(q.dx)));
    const px = Math.max(nieuw.w / 2 + 5, TX - torenHalf - nieuw.w / 2 - 9), py = Math.max(8, 62 - nieuw.h * 0.45) - c;
    const DRAAD = 15, val = 70 - z * 26, vangY = py + val, sleep = svgEl('g', { class: 'e-sleep' });
    const dobbel = nieuweOpt.vast != null ? nieuweOpt.vast : Math.random();
    const misser = n > 1 && (nieuweOpt.misser != null ? nieuweOpt.misser : dobbel < 0.24);
    const einde = nieuweOpt.einde || (nieuw.goud || licht ? 'salto' : loodzwaar ? 'duizelig' : ['wankel', 'wankel', 'salto', 'duizelig'][Math.floor(Math.random() * 4)]);
    if ((nieuweOpt.ster != null ? nieuweOpt.ster : Math.random() < 0.16) || nieuw.goud) na(500 + Math.random() * 1500, () => {
      const ster = svgEl('g', {}, effecten); ster.innerHTML = '<path d="M0 0L34 -11" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/><path d="M0 -4l1.2 2.8l2.8 1.2l-2.8 1.2l-1.2 2.8l-1.2 -2.8l-2.8 -1.2l2.8 -1.2z" fill="#fff6c9"/>';
      const a = ster.animate([{ transform: `translate(${B + 20}px, ${14 - c}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(-40px, ${92 - c}px)`, opacity: 0 }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
      a.onfinish = () => ster.remove(); lopend.push(a);
    });
    let t = 0;

    /* 1. het elfje staat op en zwaait met de staf */
    pose('tovert'); beweeg(elf, [{ t: elfT(ex, ey) }, { t: elfT(ex, ey - 7), o: 0.5 }, { t: elfT(ex, ey) }], 380);
    na(t += 260, () => vonken(px, py + nieuw.h / 2, nieuw.kleur, 9 + Math.round(z * 10)));

    /* 1b. soms komt er eerst iets heel anders tevoorschijn */
    let ding = null;
    if (misser) {
      na(t + 40, () => {
        ding = svgEl('g', { class: 'e-misser' }, effecten); ding.innerHTML = MISSERS[Math.floor(Math.random() * MISSERS.length)];
        beweeg(ding, [{ t: `translate(${px}px, ${py + 12}px) scale(0) rotate(-40deg)` }, { t: `translate(${px}px, ${py + 12}px) scale(1.35) rotate(8deg)`, o: 0.6 }, { t: `translate(${px}px, ${py + 12}px) scale(1.2) rotate(0deg)` }], 360);
      });
      na(t + 430, () => pose('verbaasd'));
      na(t + 1050, () => { pose('tovert'); vonken(px, py + 12, '#ffffff', 10); if (ding) ding.remove(); });
      t += 1150;
    }

    /* 2. het blok verschijnt. Een groot blok komt met een dreun in beeld en valt als een baksteen. */
    const blok = tekenBlok({ ...nieuw, y: 0, dx: 0, draai: 0 });
    na(t += 60, () => {
      effecten.append(blok);
      beweeg(blok, [{ t: `translate(${px}px, ${py}px) scale(0)` }, { t: `translate(${px}px, ${py}px) scale(${1.14 + z * 0.12})`, o: 0.6 }, { t: `translate(${px}px, ${py}px) scale(1)` }], 300 + z * 160);
      if (zwaar) svg.classList.add('e-beef'), na(450, () => svg.classList.remove('e-beef'));
    });
    na(t += 520 + z * 260, () => {
      pose('schrikt');
      beweeg(blok, [{ t: `translate(${px}px, ${py}px) rotate(0deg)` }, { t: `translate(${px}px, ${vangY}px) rotate(${-14 + z * 8}deg)` }], 520 - z * 150, 'cubic-bezier(.55,0,.9,.45)');
      beweeg(elf, [{ t: elfT(ex, ey) }, { t: elfT(ex, ey - 12 - z * 8), o: 0.4 }, { t: elfT(ex, ey - 9) }], 200);
    });

    /* 3. het elfje duikt erachteraan en vangt het blok aan een toverdraad. Hoe zwaarder, hoe verder het wordt meegesleurd. */
    na(t += 200, () => {
      pose('duikt');
      beweeg(elf, [{ t: elfT(ex, ey - 9) }, { t: elfT((ex + px) / 2 + 12, ey - 36, ' rotate(-32deg)'), o: 0.35 }, { t: elfT(px, vangY - DRAAD, ' rotate(-12deg)') }], 330 - z * 110, 'cubic-bezier(.4,0,.7,1)');
    });
    const zak = 10 + z * 40;                                  /* hoe ver ze samen doorzakken bij het vangen */
    na(t += 330 - z * 110, () => {
      pose((licht ? 'makkie' : 'tilt') + gewicht); vonken(px, vangY, nieuw.kleur, 7);
      blok.getAnimations().forEach(a => a.cancel()); blok.style.transform = `translate(0px, ${DRAAD}px)`;
      const slinger = svgEl('g', { class: 'e-slinger' + (zwaar ? ' traag' : '') }, sleep); svgEl('path', { d: `M0 -4 V${DRAAD}`, class: 'e-draad' }, slinger); slinger.append(blok); effecten.append(sleep);
      const schok = vorm => [{ t: vorm(px, vangY - DRAAD) }, { t: vorm(px, vangY - DRAAD + zak), o: 0.4, e: 'ease-out' }, { t: vorm(px, vangY - DRAAD + zak * 0.55), o: 0.7 }, { t: vorm(px, vangY - DRAAD + zak * 0.72) }];
      beweeg(elf, schok((x, y) => elfT(x, y)), 320 + z * 420); beweeg(sleep, schok((x, y) => `translate(${x}px, ${y}px)`), 320 + z * 420);
    });

    /* 4. omhoog. Een licht blok gaat in één zwaai; een zwaar blok gaat in horten: een ruk omhoog, weer terugzakken, even hangen, en opnieuw. */
    const doelX = TX + nieuw.dx, bovenY = nieuw.y - 12, y0 = vangY - DRAAD + zak * 0.72, y1 = bovenY - DRAAD, links = px + 3;
    const reis = Math.round(licht ? 620 : 950 + z * 3300);
    const punten = [[px, y0, 0, 1]];
    if (licht) punten.push([links, (y0 + y1) / 2, -4, 1], [(links + doelX) / 2, y1 - 14, 4, 1], [doelX, y1, 0, 1]);
    else {
      const horten = 2 + Math.round(z * 5), stijg = y0 - (y1 - 12), midden = Math.ceil(horten / 2);
      for (let k = 1; k <= horten; k++) {
        const top = y0 - stijg * k / horten, uitglijder = zwaar && k === midden;
        punten.push([links + (k % 2 ? 3 : -3), top - 3, (k % 2 ? -1 : 1) * (5 + z * 9), 1]);                       /* ruk omhoog */
        if (k < horten) punten.push([links + (k % 2 ? -2 : 2), top + (5 + z * 20) * (uitglijder ? 2.4 : 1), (k % 2 ? 1 : -1) * (4 + z * 8), uitglijder ? 0.7 : 1.5 + z * 1.6]);   /* terugzakken; bij de uitglijder snel en ver */
        if (k < horten && zwaar) punten.push([links, top + (4 + z * 14) * (uitglijder ? 2.2 : 1), 0, 1.2 + z]);     /* even hangen en puffen */
      }
      punten.push([(links + doelX) / 2 + 4, y1 - 15, -5, 1.2], [doelX, y1 - 7, 3, 1], [doelX, y1, 0, 0.8 + z]);
    }
    /* de vierde waarde is hoe lang het stuk naar dat punt duurt; daaruit volgen de tijdstippen */
    const totaal = punten.slice(1).reduce((som, q) => som + q[3], 0); let loop = 0;
    const tijd = punten.map((q, i) => (i ? (loop += q[3]) / totaal : 0));
    na(t += 340 + z * 420, () => {
      camera(nieuw.y, false);                               /* de camera gaat alvast mee omhoog, zodat de hele klim in beeld blijft */
      beweeg(elf, punten.map(([x, y, r], i) => ({ t: elfT(x, y, ` rotate(${r}deg)`), o: tijd[i] })), reis, 'linear');
      beweeg(sleep, punten.map(([x, y], i) => ({ t: `translate(${x}px, ${y}px)`, o: tijd[i] })), reis, 'linear');
      /* bij een zwaar blok spatten er onderweg zweetdruppels van het elfje af */
      if (zwaar) for (let k = 1; k <= Math.round(reis / 420); k++) na(k * 420, () => {
        const r = elf.getBoundingClientRect(), v = svg.getBoundingClientRect(), sx = (r.left + r.width / 2 - v.left) * B / v.width, sy = (r.top + r.height * 0.3 - v.top) * H / v.height - stand.camera;
        for (const kant of [-1, 1]) { const d = svgEl('path', { d: 'M0 -3 q2.2 3.4 0 4.6 q-2.2 -1.2 0 -4.6z', fill: '#8fd3ff' }, effecten);
          const a = d.animate([{ transform: `translate(${sx + kant * 9}px, ${sy}px)`, opacity: 1 }, { transform: `translate(${sx + kant * (22 + Math.random() * 12)}px, ${sy + 26 + Math.random() * 16}px)`, opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.3,0,.8,.6)', fill: 'forwards' }); a.onfinish = () => d.remove(); lopend.push(a); }
      });
    });

    /* 5. loslaten: het blok ploft op de toren. Een zwaar blok laat alles schudden. */
    na(t += reis + 60, () => {
      sleep.remove(); torenG.append(blok);
      const plet = 0.1 + z * 0.22;
      beweeg(blok, [{ t: `translate(${doelX}px, ${bovenY}px) rotate(0deg) scale(1,1)` }, { t: `translate(${doelX}px, ${nieuw.y + 2}px) rotate(${nieuw.draai}deg) scale(${1 + plet},${1 - plet * 1.5})`, o: 0.45 }, { t: `translate(${doelX}px, ${nieuw.y - 2}px) rotate(${nieuw.draai}deg) scale(${1 - plet * 0.4},${1 + plet * 0.5})`, o: 0.72 }, { t: `translate(${doelX}px, ${nieuw.y}px) rotate(${nieuw.draai}deg) scale(1,1)` }], 440 + z * 200, 'ease-out');
      [...torenG.children].slice(0, -1).reverse().forEach((bl, i) => { const a = bl.animate([{ scale: '1 1' }, { scale: `${1 + plet * 0.6} ${1 - plet}` }, { scale: `${1 - plet * 0.2} ${1 + plet * 0.3}` }, { scale: '1 1' }], { duration: 340 + z * 200, delay: 90 + i * 30, easing: 'ease-out' }); lopend.push(a); });
      pluim(doelX, nieuw.y + nieuw.h - 2, nieuw.w, z);
      if (zwaar) svg.classList.add('e-beef'), na(520, () => svg.classList.remove('e-beef'));
      if (window.Feest && Feest.bons) Feest.bons();
      stand.blokken = m; stand.top = nieuw.y; opt = nieuweOpt; tekenVlag(m); camera(nieuw.y, false);
      if (m.length === 10) vonken(TX + m[9].dx + m[9].w / 2 + 6, m[9].y - 14, '#ffd166', 14);
    });

    /* 6. het elfje landt bovenop. Licht: een salto. Zwaar: het ploft neer en is helemaal op. */
    na(t += 100, () => {
      if (einde === 'salto') {
        pose('juicht');
        beweeg(elf, [{ t: elfT(doelX, bovenY - DRAAD) }, { t: elfT(doelX, bovenY - DRAAD - 30, ' rotate(-180deg)'), o: 0.4 }, { t: elfT(doelX, nieuw.y - 6, ' rotate(-360deg)'), o: 0.82 }, { t: elfT(doelX, nieuw.y, ' rotate(-360deg)') }], 760, 'cubic-bezier(.3,.5,.4,1)');
      } else if (einde === 'duizelig') {
        pose('schrikt');
        beweeg(elf, [{ t: elfT(doelX, bovenY - DRAAD) }, { t: elfT(doelX, nieuw.y + 2), o: 0.2, e: 'ease-in' }, { t: elfT(doelX, nieuw.y - 5), o: 0.34 }, { t: elfT(doelX, nieuw.y), o: 0.46 }, { t: elfT(doelX - 2, nieuw.y, ' rotate(-6deg)'), o: 0.64 }, { t: elfT(doelX + 2, nieuw.y, ' rotate(6deg)'), o: 0.82 }, { t: elfT(doelX, nieuw.y) }], 760);
        na(200, () => { pose('duizelig'); pluim(doelX, nieuw.y - 2); });
      } else {
        pose('wankelt');
        beweeg(elf, [{ t: elfT(doelX, bovenY - DRAAD) }, { t: elfT(doelX, nieuw.y), o: 0.26 }, { t: elfT(doelX - 4, nieuw.y, ' rotate(-19deg)'), o: 0.44 }, { t: elfT(doelX + 4, nieuw.y, ' rotate(17deg)'), o: 0.62 }, { t: elfT(doelX - 2, nieuw.y, ' rotate(-9deg)'), o: 0.8 }, { t: elfT(doelX, nieuw.y) }], 760);
      }
    });
    t += einde === 'duizelig' ? 1250 : 800;
    /* na een zwaar blok eerst uithijgen: tong uit de mond, pufwolkjes, het zweet van het voorhoofd */
    if (zwaar) { na(t, () => { lopend.forEach(a => { if (a.effect && a.effect.target === elf) a.cancel(); }); zetElf(doelX, nieuw.y); pose('uitgeput' + gewicht); }); t += 1100 + z * 1500; }
    na(t, () => {
      pose('juicht'); vonken(doelX, nieuw.y - 64, nieuw.goud ? '#ffd166' : nieuw.kleur, nieuw.goud ? 18 : 10);
      beweeg(elf, [{ t: elfT(doelX, nieuw.y) }, { t: elfT(doelX, nieuw.y - (zwaar ? 8 : 17)), o: 0.45 }, { t: elfT(doelX, nieuw.y) }], 460, 'cubic-bezier(.3,.6,.4,1)');
    });
    na(t += 900, () => zet(blokken, nieuweOpt));
  }

  /* klik op het toneel: het elfje maakt een salto */
  function grap() {
    if (rustig() || !svg) return;
    const x = +elf.dataset.x, y = +elf.dataset.y; bezig = true; pose('juicht'); vonken(x, y - 50, '#ffd166', 10);
    beweeg(elf, [{ t: elfT(x, y) }, { t: elfT(x, y - 22, ' rotate(-360deg)'), o: 0.5 }, { t: elfT(x, y, ' rotate(-360deg)') }], 640, 'cubic-bezier(.3,.6,.4,1)');
    na(700, () => { lopend.forEach(a => { try { a.cancel(); } catch { /* al klaar */ } }); lopend = []; zetElf(x, y); pose(stand.blokken.length ? 'zit' : 'staat'); bezig = false; });
  }

  /* het elfje stelt een vraag (de pagina toont het tekstwolkje); rust zet het terug */
  function vraag(aan) { if (!svg || bezig) return; pose(aan ? 'vraagt' : stand.blokken.length ? 'zit' : 'staat'); }

  return { maak, zet, erbij, volgende, bereikt, halteNaam, isGoud, vraag, bezig: () => bezig };
})();
