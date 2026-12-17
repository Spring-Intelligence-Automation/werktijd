// De onderwerpen waar iedereen langs loopt bij het invullen van de taken, in deze volgorde.
// Dit bestand mag je met de hand aanpassen. Per onderwerp:
//   naam        de naam op de knop bovenin
//   vraag       de vraag die boven de zin staat
//   sys         de programma's die bij dit onderwerp horen (namen zoals in lijsten.js)
//   ander       de tekst van de keuze "ander programma" in de lijst (mag ontbreken)
//   voorbeelden taken die al zijn ingevuld op de tijd na. De respondent klikt er een aan en vult alleen de tijd in.
//               Eén voorbeeld is één taak: de naam noemt één onderwerp en hetzelfde werkwoord als de activiteit, zodat de knop
//               hetzelfde zegt als de zin die eruit komt (dus niet "lezen en sorteren" of "huurders of leveranciers").
//               De voorbeelden van één onderwerp volgen samen één indeling (bij Meetings: met wie x hoe; bij Bellen: met wie),
//               zodat er geen gat of overlap tussen de knoppen zit.
//               Wat op de knop staat moet als categorie in de uitkomsten komen (activiteit + programma + onderwerp), niet alleen in
//               de toelichting: die is vrije tekst en telt niet mee bij het optellen.
//               naam = de tekst op de knop; act = de activiteit, sys = het programma, sub = het onderwerp in de zin
//               (alle drie zoals ze in lijsten.js staan; zonder sys kiest de respondent zelf een programma van dit onderwerp);
//               zin = toelichting die we alvast invullen (mag ontbreken); de tijd vraagt de zin standaard als hoe vaak en hoe lang per keer; eenheid: 'uur' = het totaal in uren.
//               typ in plaats van sub: het onderwerp begint met deze tekst en de respondent typt zelf de rest ("Telefoongesprek met" + wie).
//   vervolg     de taak die logisch bij het onderwerp hoort (notulen bij een overleg, een notitie bij het bellen). Hij staat als
//               laatste knop in de rij met voorbeelden. Er komt geen aparte vraag na het toevoegen van een taak.
//               sub = het onderwerp in de zin (vrije tekst); de respondent kiest zelf het programma (uit sys) en de tijd.
// AI (Claude, ChatGPT, Copilot) is geen onderwerp en geen programma: de pagina vraagt bij elke taak of er AI bij wordt gebruikt.
// Het laatste onderwerp heeft vrij: true. Daar staan geen voorbeelden maar de overige programma's, en mag alles worden ingevuld.
window.ONDERWERPEN = [
  { id: 'mail', naam: 'Mail', vraag: 'Welke taken komen steeds terug in je mail?', sys: ['Outlook'], ander: 'Ander mailprogramma, namelijk …', voorbeelden: [
    { naam: 'Mail lezen', act: 'Lezen', sys: 'Outlook', sub: 'Inkomende mail' },
    { naam: 'Mail schrijven', act: 'Schrijven', sys: 'Outlook', sub: 'Uitgaande mail' },
    { naam: 'Mail terugzoeken', act: 'Zoeken', sys: 'Outlook', sub: 'Eerdere mail' },
    { naam: 'Mail archiveren', act: 'Archiveren', sys: 'Outlook', sub: 'Mappen en archief' },
    { naam: 'Afspraak aanmaken in de agenda', act: 'Aanmaken', sys: 'Outlook', sub: 'Agenda en afspraken' },
  ] },
  { id: 'meetings', naam: 'Meetings', vraag: 'Welke overleggen en vergaderingen komen steeds terug?', sys: ['Teams', 'Zonder software'], voorbeelden: [
    { naam: 'Overleg met collega’s via Teams', act: 'Overleggen', sys: 'Teams', sub: 'Collegaoverleg' },
    { naam: 'Overleg met klanten via Teams', act: 'Overleggen', sys: 'Teams', sub: 'Klantvergadering' },
    { naam: 'Overleg met collega’s in persoon', act: 'Overleggen', sys: 'Zonder software', sub: 'Overleg met collega’s' },
    { naam: 'Overleg met klanten in persoon', act: 'Overleggen', sys: 'Zonder software', sub: 'Afspraak met klant' },
    { naam: 'Overleg met iemand anders', act: 'Overleggen', typ: 'Overleg met' },
  ], vervolg: { naam: 'Notulen of verslag schrijven', act: 'Schrijven', sub: 'Notulen of verslag',
    sys: ['Word', 'Outlook', 'Teams', 'Zonder software'] } },
  { id: 'bellen', naam: 'Bellen', vraag: 'Hoeveel tijd gaat er naar bellen?', sys: ['Zonder software', 'Teams'], voorbeelden: [
    { naam: 'Bellen met collega’s', act: 'Overleggen', sys: 'Zonder software', sub: 'Telefoongesprek met collega’s' },
    { naam: 'Bellen met klanten', act: 'Overleggen', sys: 'Zonder software', sub: 'Telefoongesprek met klanten' },
    { naam: 'Bellen met iemand anders', act: 'Overleggen', sys: 'Zonder software', typ: 'Telefoongesprek met' },
  ], vervolg: { naam: 'Gespreksnotitie schrijven', act: 'Schrijven', sub: 'Gespreksnotitie',
    sys: ['Dynamics', 'Outlook', 'Word', 'Excel', 'Zonder software'] } },
  { id: 'dynamics', naam: 'Dynamics', vraag: 'Wat doe je steeds weer in Dynamics?', sys: ['Dynamics'], voorbeelden: [
    { naam: 'Lead aanmaken', act: 'Aanmaken', sys: 'Dynamics', sub: 'Lead' },
    { naam: 'Opportunity bewerken', act: 'Bewerken', sys: 'Dynamics', sub: 'Opportunity' },
    { naam: 'Relatie zoeken', act: 'Zoeken', sys: 'Dynamics', sub: 'Relatie' },
    { naam: 'Factuur verwerken', act: 'Verwerken', sys: 'Dynamics', sub: 'Factuur' },
    { naam: 'Expense verwerken', act: 'Verwerken', sys: 'Dynamics', sub: 'Expense' },
  ] },
  { id: 'excel', naam: 'Excel', vraag: 'Waarvoor open je steeds weer Excel?', sys: ['Excel'], voorbeelden: [
    { naam: 'Rentroll bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Rentroll' },
    { naam: 'Waarderingsmodel bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Waarderingsmodel' },
    { naam: 'Data-export bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Data-export bewerken (bijv. uit Dynamics)' },
    { naam: 'Huurprijsberekening bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Huurprijsberekening' },
    { naam: 'Aanbodlijst bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Aanbodlijst' },
  ] },
  { id: 'word', naam: 'Word', vraag: 'Welke documenten maak of lees je steeds weer in Word?', sys: ['Word'], ander: 'Ander tekstprogramma, namelijk …', voorbeelden: [
    { naam: 'Voorstel schrijven', act: 'Schrijven', sys: 'Word', sub: 'Voorstel' },
    { naam: 'Huurovereenkomst schrijven', act: 'Schrijven', sys: 'Word', sub: 'Huurovereenkomst' },
    { naam: 'Huurovereenkomst lezen', act: 'Lezen', sys: 'Word', sub: 'Huurovereenkomst' },
    { naam: 'Taxatierapport schrijven', act: 'Schrijven', sys: 'Word', sub: 'Taxatierapport' },
    { naam: 'Brief aan klant schrijven', act: 'Schrijven', sys: 'Word', sub: 'Brief aan klant' },
  ] },
  { id: 'powerpoint', naam: 'PowerPoint', vraag: 'Welke presentaties maak je steeds weer in PowerPoint?', sys: ['Powerpoint'], ander: 'Ander presentatieprogramma, namelijk …', voorbeelden: [
    { naam: 'Pitch opdrachtgever maken', act: 'Aanmaken', sys: 'Powerpoint', sub: 'Pitch opdrachtgever' },
    { naam: 'Objectpresentatie maken', act: 'Aanmaken', sys: 'Powerpoint', sub: 'Objectpresentatie' },
    { naam: 'Acquisitiepresentatie maken', act: 'Aanmaken', sys: 'Powerpoint', sub: 'Acquisitiepresentatie' },
    { naam: 'Marktupdate maken', act: 'Aanmaken', sys: 'Powerpoint', sub: 'Marktupdate' },
    { naam: 'Kwartaalrapportage klant maken', act: 'Aanmaken', sys: 'Powerpoint', sub: 'Kwartaalrapportage klant' },
  ] },
  { id: 'open', naam: 'Open invulling', vraag: 'Welke terugkerende taken hebben we nog niet gehad?', vrij: true },
];
