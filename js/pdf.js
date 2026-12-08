/* Pdf: het persoonlijke overzicht van de eindpagina als A4. Tekent met jsPDF (site/vendor), dat pas wordt geladen
   als iemand op de knop klikt. maak(jsPDF, gegevens) geeft het document terug; de pagina bewaart het als bestand. */
window.WerktijdPdf = (() => {
  const INKT = '#16201a', GRIJS = '#6b756d', LICHT = '#9aa39b', LIJN = '#e3e8de', GROEN = '#7ca73f', GROEN_D = '#557a22', VLAK = '#f4f7ef', WIT = '#ffffff';
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  /* het ingebouwde lettertype kent alleen Windows-1252; andere tekens (emoji en dergelijke) laten we weg */
  const EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  const schoon = t => Array.from(String(t == null ? '' : t)).filter(c => { const n = c.codePointAt(0); return (n >= 32 && n <= 126) || (n >= 160 && n <= 255) || EXTRA.includes(c); }).join('').replace(/\s+/g, ' ').trim();
  const nl = (n, d = 1) => Number(n).toLocaleString('nl-NL', { maximumFractionDigits: d });
  const PROFIEL = {
    Lezen: ['De Lezer', 'lezen en beoordelen'], Zoeken: ['De Speurder', 'zoeken'], Schrijven: ['De Schrijver', 'schrijven'],
    Aanmaken: ['De Starter', 'aanmaken'], Bewerken: ['De Bijschaver', 'bewerken'], Verwerken: ['De Afhandelaar', 'verwerken'],
    Ontwerpen: ['De Ontwerper', 'ontwerpen'], Kopiëren: ['De Overzetter', 'gegevens overnemen'], Versturen: ['De Verzender', 'versturen'],
    Overleggen: ['De Verbinder', 'overleggen'], Uploaden: ['De Aanleveraar', 'uploaden'], Downloaden: ['De Ophaler', 'downloaden'],
    Verwijderen: ['De Opruimer', 'opruimen'], Archiveren: ['De Archivaris', 'archiveren'],
  };

  /* gegevens: { titel, datum, bu, rol, naam, werkuren, urenWeek, urenMaand, dekkingPct, dank,
       programmas: [{naam, uren, kleur, letters}], activiteiten: [{naam, uren}],
       taken: [{titel, programma, activiteit, onderwerp, invoer, urenMaand, kleur, letters}] }  (taken van groot naar klein) */
  function maak(jsPDF, g) {
    const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const B = 210, H = 297, M = 17, BINNEN = B - 2 * M;
    const vul = h => doc.setFillColor(...rgb(h)), lijn = h => doc.setDrawColor(...rgb(h));
    const zet = (maat, vet) => { doc.setFont('helvetica', vet ? 'bold' : 'normal'); doc.setFontSize(maat); };
    const breedte = (t, maat, vet) => { zet(maat, vet); return doc.getTextWidth(schoon(t)); };
    const tekst = (t, x, y, o = {}) => { zet(o.maat || 10, o.vet); doc.setTextColor(...rgb(o.kleur || INKT)); doc.text(schoon(t), x, y, { align: o.uit || 'left', charSpace: o.spatie || 0 }); };
    const kort = (t, maat, vet, max) => { t = schoon(t); if (breedte(t, maat, vet) <= max) return t; while (t.length > 1 && breedte(t + '…', maat, vet) > max) t = t.slice(0, -1); return t.trimEnd() + '…'; };
    const doorzicht = a => { try { doc.setGState(new doc.GState({ opacity: a })); } catch { /* oudere versie: dan zonder doorzicht */ } };
    const tegel = (x, y, maat, kleur, letters) => { vul(kleur || LICHT); doc.roundedRect(x, y, maat, maat, maat * 0.28, maat * 0.28, 'F'); tekst(letters || '', x + maat / 2, y + maat * 0.66, { maat: maat * 1.25, vet: true, kleur: WIT, uit: 'center' }); };

    /* zachte kleurvlakken zoals op de pagina */
    function achtergrond(eerste) {
      /* geen vervaging in pdf: tien ringen over elkaar geven een zachte rand */
      const vlak = (x, y, r, h, a) => { vul(h); doorzicht(a / 4.5); for (let i = 0; i < 10; i++) doc.circle(x, y, r * (1 - i * 0.075), 'F'); };
      vlak(8, eerste ? 6 : -22, 62, '#cfeaa0', 0.5); vlak(B - 6, eerste ? 24 : -4, 54, '#dccdfc', 0.5);
      if (eerste) { vlak(B + 14, 104, 44, '#a9e3d4', 0.45); vlak(B - 22, H + 16, 60, '#ffd9b0', 0.5); vlak(-18, H - 30, 40, '#cfeaa0', 0.3); }
      doorzicht(1);
      vul(GROEN); doc.circle(M + 1.6, 15.4, 1.6, 'F');
      tekst('Spring', M + 5.4, 16.6, { maat: 11, vet: true });
      tekst('· werktijd', M + 5.4 + breedte('Spring', 11, true) + 1.4, 16.6, { maat: 11, kleur: GRIJS });
      tekst(g.datum, B - M, 16.6, { maat: 9, kleur: GRIJS, uit: 'right' });
    }
    let y = 0;
    const nieuwe = () => { doc.addPage(); achtergrond(false); y = 34; };
    /* onderaan elke pagina blijft een strook vrij; op de laatste pagina staat daar het dankwoord */
    const ONDER = H - 34;
    const ruimte = h => { if (y + h > ONDER) nieuwe(); };
    const kopje = t => { ruimte(16); tekst(t.toUpperCase(), M, y, { maat: 8, vet: true, kleur: GROEN_D, spatie: 0.25 }); y += 6.5; };
    const kaart = (x, yy, b, h) => { vul(WIT); lijn(LIJN); doc.setLineWidth(0.25); doc.roundedRect(x, yy, b, h, 4, 4, 'FD'); };

    /* ---------- kop ---------- */
    achtergrond(true);
    tekst('JOUW OVERZICHT', M, 37, { maat: 8.5, vet: true, kleur: GROEN_D, spatie: 0.3 });
    tekst(g.titel || 'Jouw werk in software', M, 49.5, { maat: 27, vet: true });
    tekst([g.naam, g.bu, g.rol].filter(Boolean).join('  ·  '), M, 57.5, { maat: 10.5, kleur: GRIJS });

    /* ---------- vier kerncijfers ---------- */
    const cijfers = [[nl(g.urenWeek, g.urenWeek < 10 ? 1 : 0), 'uur per week'], [String(g.taken.length), g.taken.length === 1 ? 'taak' : 'taken'], [String(g.programmas.length), g.programmas.length === 1 ? 'programma' : "programma's"], [Math.round(g.dekkingPct) + '%', 'van je werkweek']];
    kaart(M, 65, BINNEN, 25);
    cijfers.forEach(([getal, label], i) => {
      const x = M + BINNEN / 4 * i + 8;
      tekst(getal, x, 77.5, { maat: 21, vet: true });
      tekst(label, x, 84, { maat: 8.5, kleur: GRIJS });
      if (i) { lijn(LIJN); doc.setLineWidth(0.25); doc.line(M + BINNEN / 4 * i, 70, M + BINNEN / 4 * i, 85); }
    });

    /* ---------- ring per programma met legenda ---------- */
    y = 101; kopje('Waar je tijd naartoe gaat');
    const cx = M + 27, cy = y + 27, R2 = 26, R1 = 17.5, totaal = g.urenMaand || 1;
    const sector = (a0, a1, hex) => {
      const p = [], stap = Math.max(2, Math.ceil((a1 - a0) / (Math.PI / 90)));
      for (let i = 0; i <= stap; i++) { const a = a0 + (a1 - a0) * i / stap; p.push([cx + R2 * Math.sin(a), cy - R2 * Math.cos(a)]); }
      for (let i = stap; i >= 0; i--) { const a = a0 + (a1 - a0) * i / stap; p.push([cx + R1 * Math.sin(a), cy - R1 * Math.cos(a)]); }
      vul(hex); doc.lines(p.slice(1).map((q, i) => [q[0] - p[i][0], q[1] - p[i][1]]), p[0][0], p[0][1], [1, 1], 'F', true);
    };
    let hoek = 0; const spleet = g.programmas.length > 1 ? 0.035 : 0;
    for (const p of g.programmas) { const deel = p.uren / totaal * Math.PI * 2; if (deel > spleet * 1.5) sector(hoek + spleet / 2, hoek + deel - spleet / 2, p.kleur || LICHT); hoek += deel; }
    tekst(nl(g.urenMaand, 0), cx, cy + 2.2, { maat: 20, vet: true, uit: 'center' });
    tekst('uur per maand', cx, cy + 7.2, { maat: 7.5, kleur: GRIJS, uit: 'center' });
    /* legenda: de grootste zeven, de rest samen */
    const lx = M + 64, lb = B - M - lx, top = g.programmas.slice(0, 7), rest = g.programmas.slice(7);
    const regels = top.concat(rest.length ? [{ naam: 'Overige programma’s', uren: rest.reduce((t, p) => t + p.uren, 0), kleur: LICHT, letters: '' }] : []);
    let ly = cy - (regels.length * 7.4) / 2 + 1.5;
    for (const p of regels) {
      tegel(lx, ly - 4.1, 5.4, p.kleur, p.letters);
      tekst(kort(p.naam, 10, true, lb - 44), lx + 8.4, ly, { maat: 10, vet: true });
      tekst(nl(p.uren, 0) + ' uur', B - M - 15, ly, { maat: 10, uit: 'right' });
      tekst(Math.round(p.uren / totaal * 100) + '%', B - M, ly, { maat: 9.5, kleur: GRIJS, uit: 'right' });
      ly += 7.4;
    }
    y = Math.max(cy + R2, ly) + 9;

    /* ---------- profiel ---------- */
    const grootste = g.activiteiten[0];
    if (grootste && PROFIEL[grootste.naam]) {
      const [naam, werk] = PROFIEL[grootste.naam];
      ruimte(26);
      vul(VLAK); doc.roundedRect(M, y, BINNEN, 21, 4, 4, 'F');
      tekst('JOUW PROFIEL IN SOFTWARE', M + 7, y + 7, { maat: 7.5, vet: true, kleur: GROEN_D, spatie: 0.25 });
      tekst(naam, M + 7, y + 15.3, { maat: 16, vet: true });
      const nx = M + 7 + breedte(naam, 16, true) + 6;
      tekst(kort('Het grootste deel van je tijd in software gaat naar ' + werk + ': ' + nl(grootste.uren, 0) + ' uur per maand.', 9.5, false, B - M - nx - 6), nx, y + 15.1, { maat: 9.5, kleur: GRIJS });
      y += 30;
    }

    /* ---------- wat je doet ---------- */
    kopje('Wat je doet');
    const acts = g.activiteiten.slice(0, 6), meer = g.activiteiten.slice(6);
    if (meer.length) acts.push({ naam: 'Overig', uren: meer.reduce((t, a) => t + a.uren, 0) });
    const hoogste = Math.max(...acts.map(a => a.uren), 0.01), bx = M + 32, bb = BINNEN - 32 - 22;
    for (const a of acts) {
      ruimte(8);
      tekst(a.naam, M, y + 0.3, { maat: 10, vet: true });
      vul(LIJN); doc.roundedRect(bx, y - 3, bb, 3.6, 1.8, 1.8, 'F');
      vul(GROEN); doc.roundedRect(bx, y - 3, Math.max(3.6, bb * a.uren / hoogste), 3.6, 1.8, 1.8, 'F');
      tekst(nl(a.uren, 0) + ' uur', B - M, y + 0.3, { maat: 9.5, kleur: GRIJS, uit: 'right' });
      y += 7.2;
    }
    y += 7;

    /* ---------- alle taken ---------- */
    kopje('Je taken, van groot naar klein');
    for (const t of g.taken) {
      ruimte(13);
      kaart(M, y - 4.6, BINNEN, 11.4);
      tegel(M + 3, y - 2.2, 6.6, t.kleur, t.letters);
      tekst(kort(t.titel, 10, true, BINNEN - 46), M + 12.6, y + 0.4, { maat: 10, vet: true });
      tekst(kort([t.activiteit + ' in ' + t.programma, t.onderwerp, t.invoer].filter(Boolean).join('  ·  '), 8, false, BINNEN - 46), M + 12.6, y + 4.6, { maat: 8, kleur: GRIJS });
      tekst(nl(t.urenMaand) + ' u', B - M - 11.5, y + 2.4, { maat: 11, vet: true, uit: 'right' });
      tekst('/mnd', B - M - 3.4, y + 2.4, { maat: 7.5, kleur: GRIJS, uit: 'right' });
      y += 13;
    }

    /* ---------- voet op elke pagina ---------- */
    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i); lijn(LIJN); doc.setLineWidth(0.25); doc.line(M, H - 14.5, B - M, H - 14.5);
      tekst('Spring · Key Initiative AI · jouw eigen overzicht', M, H - 9.6, { maat: 8, kleur: LICHT });
      tekst(n > 1 ? 'pagina ' + i + ' van ' + n : '', B - M, H - 9.6, { maat: 8, kleur: LICHT, uit: 'right' });
    }
    /* ---------- dankwoord in de vrije strook van de laatste pagina ---------- */
    if (g.dank) {
      zet(9, false); doc.setTextColor(...rgb(GRIJS));
      doc.text(doc.splitTextToSize(schoon(g.dank), BINNEN).slice(0, 3), M, H - 28.5, { lineHeightFactor: 1.4 });
    }
    return doc;
  }
  return { maak, schoon };
})();
