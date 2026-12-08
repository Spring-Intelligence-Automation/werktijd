// De onderwerpen waar iedereen langs loopt bij het invullen van de taken, in deze volgorde.
// Dit bestand mag je met de hand aanpassen. Per onderwerp:
//   naam        de naam op de knop bovenin
//   vraag       de vraag die boven de zin staat
//   sys         de programma's die bij dit onderwerp horen (namen zoals in lijsten.js)
//   ander       de tekst van de keuze "ander programma" in de lijst (mag ontbreken)
//   voorbeelden taken die al zijn ingevuld op de tijd na. De respondent klikt er een aan en vult alleen de tijd in.
//               naam = de tekst op de knop; act = de activiteit, sys = het programma, sub = het onderwerp in de zin
//               (alle drie zoals ze in lijsten.js staan; zonder sys kiest de respondent zelf een programma van dit onderwerp);
//               zin = toelichting die we alvast invullen (mag ontbreken); eenheid: 'keer' = hoe vaak en hoe lang per keer.
//   vervolg     de taak die er logisch op volgt (notulen na een overleg, een notitie na het bellen). Wie een taak toevoegt met een
//               activiteit uit "bij" krijgt de vraag; bij ja staat de vervolgtaak klaar en kiest de respondent het programma (uit sys) en de tijd.
//               sub = het onderwerp in de zin (vrije tekst), zin = de toelichting, waarin {taak} de naam van de eerste taak wordt.
// AI (Claude, ChatGPT, Copilot) is geen onderwerp en geen programma: de pagina vraagt bij elke taak of er AI bij wordt gebruikt.
// Het laatste onderwerp heeft vrij: true. Daar staan geen voorbeelden maar de overige programma's, en mag alles worden ingevuld.
window.ONDERWERPEN = [
  { id: 'mail', naam: 'Mail', vraag: 'Welke taken komen steeds terug in je mail?', sys: ['Outlook'], ander: 'Ander mailprogramma, namelijk …', voorbeelden: [
    { naam: 'Mail lezen en sorteren', act: 'Lezen', sys: 'Outlook', sub: 'Inkomende mail' },
    { naam: 'Mail schrijven en beantwoorden', act: 'Schrijven', sys: 'Outlook', sub: 'Uitgaande mail' },
    { naam: 'Afspraken plannen', act: 'Aanmaken', sys: 'Outlook', sub: 'Agenda en afspraken' },
    { naam: 'Mail of bijlage terugzoeken', act: 'Zoeken', sys: 'Outlook', sub: 'Bijlagen' },
    { naam: 'Mail opbergen in het dossier', act: 'Archiveren', sys: 'Outlook', sub: 'Mappen en archief' },
  ] },
  { id: 'meetings', naam: 'Meetings', vraag: 'Welke overleggen en vergaderingen komen steeds terug?', sys: ['Teams', 'Zonder software'], voorbeelden: [
    { naam: 'Overleg met collega’s in Teams', act: 'Overleggen', sys: 'Teams', sub: 'Collegaoverleg' },
    { naam: 'Vergadering met een klant in Teams', act: 'Overleggen', sys: 'Teams', sub: 'Klantvergadering' },
    { naam: 'Overleg op kantoor', act: 'Overleggen', sys: 'Zonder software', sub: 'Overleg op kantoor' },
    { naam: 'Afspraak bij een klant', act: 'Overleggen', sys: 'Zonder software', sub: 'Afspraak met klant' },
  ], vervolg: { bij: ['Overleggen'], vraag: 'Maak je van dit overleg ook notulen of een verslag?', naam: 'Notulen of verslag maken', act: 'Schrijven', sub: 'Notulen of verslag', zin: 'Notulen of verslag van {taak}',
    sys: ['Word', 'Outlook', 'Teams', 'Zonder software'] } },
  { id: 'bellen', naam: 'Bellen', vraag: 'Hoeveel tijd gaat er naar bellen?', sys: ['Zonder software', 'Teams'], voorbeelden: [
    { naam: 'Bellen met klanten', act: 'Overleggen', sys: 'Zonder software', sub: 'Telefoongesprek', zin: 'Bellen met klanten', eenheid: 'keer' },
    { naam: 'Bellen met collega’s', act: 'Overleggen', sys: 'Zonder software', sub: 'Telefoongesprek', zin: 'Bellen met collega’s', eenheid: 'keer' },
    { naam: 'Bellen met huurders of leveranciers', act: 'Overleggen', sys: 'Zonder software', sub: 'Telefoongesprek', zin: 'Bellen met huurders of leveranciers', eenheid: 'keer' },
  ], vervolg: { bij: ['Overleggen'], vraag: 'Leg je na het bellen iets vast, zoals een notitie of een mail?', naam: 'Gesprek vastleggen na het bellen', act: 'Schrijven', sub: 'Gespreksnotitie', zin: 'Vastleggen na {taak}', eenheid: 'keer',
    sys: ['Dynamics', 'Outlook', 'Word', 'Excel', 'Zonder software'] } },
  { id: 'dynamics', naam: 'Dynamics', vraag: 'Wat doe je steeds weer in Dynamics?', sys: ['Dynamics'], voorbeelden: [
    { naam: 'Leads invoeren', act: 'Aanmaken', sys: 'Dynamics', sub: 'Lead' },
    { naam: 'Opportunity bijwerken', act: 'Bewerken', sys: 'Dynamics', sub: 'Opportunity' },
    { naam: 'Relatie opzoeken', act: 'Zoeken', sys: 'Dynamics', sub: 'Relatie' },
    { naam: 'Facturen verwerken', act: 'Verwerken', sys: 'Dynamics', sub: 'Factuur' },
    { naam: 'Expenses verwerken', act: 'Verwerken', sys: 'Dynamics', sub: 'Expense' },
  ] },
  { id: 'excel', naam: 'Excel', vraag: 'Waarvoor open je steeds weer Excel?', sys: ['Excel'], voorbeelden: [
    { naam: 'Rentroll bijwerken', act: 'Bewerken', sys: 'Excel', sub: 'Rentroll' },
    { naam: 'Waarderingsmodel invullen', act: 'Bewerken', sys: 'Excel', sub: 'Waarderingsmodel' },
    { naam: 'Export uit Dynamics bewerken', act: 'Bewerken', sys: 'Excel', sub: 'Data-export bewerken (bijv. uit Dynamics)' },
    { naam: 'Budget of forecast bijwerken', act: 'Bewerken', sys: 'Excel', sub: 'Budget en forecast' },
    { naam: 'Aanbodlijst bijhouden', act: 'Bewerken', sys: 'Excel', sub: 'Aanbodlijst' },
  ] },
  { id: 'overig', naam: 'Overig', vraag: 'Welke terugkerende taken hebben we nog niet gehad?', vrij: true },
];
