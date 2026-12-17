/*
  Instellingen van de werktijd-enquête. Laad dit bestand vóór js/opslag.js.

  supabaseUrl      De project-URL uit Supabase (Project Settings > API), bijvoorbeeld
                   'https://abcdefghijklmnop.supabase.co'.
  supabaseSleutel  De publieke sleutel van hetzelfde project: de "anon public"-sleutel of de
                   "publishable"-sleutel (sb_publishable_...). Die mag hier staan en mag in de
                   openbare repo: hij is geen geheim en kan alleen de functie bewaar_inzending
                   aanroepen. Zet hier NOOIT de service_role- of secret-sleutel; daarmee kan iedereen
                   alle antwoorden lezen en wissen.
  toegangscode     Laat leeg. De code hoort in de link (…/werktijd/?k=<code>). Alleen als je de
                   code bewust openbaar wilt maken, kun je hem hier invullen; hij geldt dan voor
                   iedereen die de pagina zonder ?k= opent.
  sluitdatum       Alleen ter informatie voor de pagina (JJJJ-MM-DD). De database beslist zelf
                   op basis van de instelling sluitdatum in Supabase.

  Zijn supabaseUrl en supabaseSleutel leeg, dan bewaart de pagina alleen in de browser.
*/
window.WERKTIJD_CONFIG = {
  supabaseUrl: 'https://ptgksxkwsinldrnndafk.supabase.co',
  supabaseSleutel: 'sb_publishable_Dz55WPSfk_auM2p7Y_A-mw__IJCahu-',
  toegangscode: '',
  sluitdatum: ''
};
