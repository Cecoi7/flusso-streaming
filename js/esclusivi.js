// Lanterna — ESCLUSIVI dei piani Standard e Premium: i classici della prima versione (Flusso).
// Film e serie di pubblico dominio (più i cortometraggi Creative Commons della Blender Foundation) che si guardano
// in streaming gratuito dall'Internet Archive (archive.org) con il lettore di Lanterna: SENZA PUBBLICITÀ.
// Per i piani Gratis e Base sono visibili ma bloccati (con l'invito a passare a Standard).
// id_video = percorso del file su archive.org ("oggetto/file"); le persone hanno id da 8001 in su.
(() => {
const ESC_CONTENUTI = [
  { id_contenuto: 1, tipo: 'film', titolo: 'La notte dei morti viventi', anno_uscita: 1968, trama: "Una notte i morti tornano in vita e assediano una casa di campagna in Pennsylvania, dove un gruppo di sconosciuti cerca di resistere fino all'alba.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2025-10-31', id_archivio: 'Night.Of.The.Living.Dead_1080p', copertina: 'img/locandine/1.jpg', esclusivo: true },
  { id_contenuto: 2, tipo: 'film', titolo: 'Nosferatu il vampiro', anno_uscita: 1922, trama: "Un agente immobiliare parte per la Transilvania per vendere una casa al misterioso conte Orlok, senza sapere di aver aperto la porta a un vampiro.", classificazione_eta: '12+', lingua_originale: 'de', data_aggiunta: '2025-10-30', id_archivio: 'Nosferatu_most_complete_version_93_mins.', copertina: 'img/locandine/2.jpg', esclusivo: true },
  { id_contenuto: 3, tipo: 'film', titolo: 'Come vinsi la guerra', anno_uscita: 1926, trama: "Durante la guerra civile americana un macchinista insegue da solo la sua locomotiva, rubata dalle spie nemiche, tra gag e acrobazie leggendarie di Buster Keaton.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-03-12', id_archivio: 'The_General_Buster_Keaton', copertina: 'img/locandine/3.jpg', esclusivo: true },
  { id_contenuto: 4, tipo: 'film', titolo: 'Metropolis', anno_uscita: 1927, trama: "In una città del futuro divisa tra i ricchi in superficie e gli operai nel sottosuolo, il figlio del padrone si innamora di Maria e scopre il vero prezzo del progresso.", classificazione_eta: '7+', lingua_originale: 'de', data_aggiunta: '2025-01-15', id_archivio: 'metropolis-1927-english-titles', copertina: 'img/locandine/4.jpg', esclusivo: true },
  { id_contenuto: 5, tipo: 'film', titolo: 'La signora del venerdì', anno_uscita: 1940, trama: "Un direttore di giornale fa di tutto per impedire che la sua ex moglie, la migliore giornalista della città, lasci il lavoro proprio nel giorno dello scoop dell'anno.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2024-06-02', id_archivio: 'HisGirlFriday', copertina: 'img/locandine/5.jpg', esclusivo: true },
  { id_contenuto: 6, tipo: 'film', titolo: 'La piccola bottega degli orrori', anno_uscita: 1960, trama: "Il timido commesso di un fioraio coltiva una strana pianta che cresce solo nutrendosi di sangue umano. E diventa sempre più affamata.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-11-20', id_archivio: 'The_Little_Shop_of_Horrors.mpeg', copertina: 'img/locandine/6.jpg', esclusivo: true },
  { id_contenuto: 7, tipo: 'film', titolo: "Detour - Deviazione per l'inferno", anno_uscita: 1945, trama: "Un pianista in viaggio in autostop verso Los Angeles si ritrova coinvolto in una morte accidentale e in un ricatto da cui non riesce più a uscire.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2024-05-30', id_archivio: 'Detour', copertina: 'img/locandine/7.jpg', esclusivo: true },
  { id_contenuto: 8, tipo: 'film', titolo: "Il fantasma dell'Opera", anno_uscita: 1925, trama: "Nei sotterranei dell'Opera di Parigi vive un genio mascherato che si innamora di una giovane cantante e terrorizza il teatro per farla diventare una stella.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2024-03-11', id_archivio: 'ThePhantomoftheOpera', copertina: 'img/locandine/8.jpg', esclusivo: true },
  { id_contenuto: 9, tipo: 'film', titolo: 'Viaggio nella Luna', anno_uscita: 1902, trama: "Un gruppo di astronomi viene sparato sulla Luna con un cannone gigante: il primo film di fantascienza della storia, con effetti speciali fatti a mano da Georges Méliès.", classificazione_eta: 'T', lingua_originale: 'fr', data_aggiunta: '2024-09-10', id_archivio: 'ATripToTheMoonGeorgeMelies', copertina: 'img/locandine/9.jpg', esclusivo: true },
  { id_contenuto: 10, tipo: 'film', titolo: 'La palla n° 13', anno_uscita: 1924, trama: "Un proiezionista che sogna di diventare detective si addormenta durante il film ed entra letteralmente nello schermo.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-04-18', id_archivio: 'sherlock-jr.-1924', copertina: 'img/locandine/10.jpg', esclusivo: true },
  { id_contenuto: 11, tipo: 'film', titolo: 'Carnival of Souls', anno_uscita: 1962, trama: "Dopo un incidente d'auto una giovane organista si trasferisce in una nuova città, ma una figura pallida continua a seguirla ovunque.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2025-02-01', id_archivio: 'CarnivalofSouls', copertina: 'img/locandine/11.jpg', esclusivo: true },
  { id_contenuto: 12, tipo: 'film', titolo: "La febbre dell'oro", anno_uscita: 1925, trama: "Charlot parte per l'Alaska in cerca d'oro e affronta neve, fame, un orso e una capanna in bilico su un precipizio.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-01-05', id_archivio: 'the-gold-rush-film-1925', copertina: 'img/locandine/12.jpg', esclusivo: true },
  { id_contenuto: 13, tipo: 'film', titolo: 'Big Buck Bunny', anno_uscita: 2008, trama: "Un grosso coniglio gentile si vendica, con molta fantasia, di tre roditori dispettosi. Cortometraggio animato della Blender Foundation.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2025-09-01', id_archivio: 'BigBuckBunny1280x720Stereo', copertina: 'img/locandine/13.jpg', esclusivo: true },
  { id_contenuto: 14, tipo: 'film', titolo: 'Sintel', anno_uscita: 2010, trama: "Una ragazza attraversa terre pericolose per ritrovare il piccolo drago che aveva salvato e cresciuto.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-07-07', id_archivio: 'Sintel', copertina: 'img/locandine/14.jpg', esclusivo: true },
  { id_contenuto: 15, tipo: 'film', titolo: 'Tears of Steel', anno_uscita: 2012, trama: "Ad Amsterdam, nel futuro, un gruppo di scienziati prova a salvare il mondo dai robot rivivendo un vecchio litigio d'amore.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-11-25', id_archivio: 'Tears-of-Steel', copertina: 'img/locandine/15.jpg', esclusivo: true },
  { id_contenuto: 16, tipo: 'film', titolo: 'I viaggi di Gulliver', anno_uscita: 1939, trama: "Il naufrago Gulliver si risveglia a Lilliput, un regno di persone minuscole sull'orlo di una guerra per colpa di una canzone di nozze.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-12-20', id_archivio: 'GulliversTravels720p_652', copertina: 'img/locandine/16.jpg', esclusivo: true },
  { id_contenuto: 17, tipo: 'film', titolo: 'Braccio di Ferro e Sindbad il marinaio', anno_uscita: 1936, trama: "Braccio di Ferro, Olivia e Poldo sbarcano sull'isola del prepotente Sindbad, che sfida il marinaio a una serie di prove impossibili.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2025-05-19', id_archivio: 'popeye-the-sailor-meets-sindbad-the-sailor-1936', copertina: 'img/locandine/17.jpg', esclusivo: true },

  { id_contenuto: 18, tipo: 'serie', titolo: 'Superman', anno_uscita: 1941, trama: "Le prime avventure animate dell'Uomo d'acciaio: Clark Kent e Lois Lane contro scienziati pazzi, robot giganti e catastrofi naturali. I celebri cartoni dei fratelli Fleischer.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-03-10', id_archivio: 'superman-the-complete-collection-fleischerfamous-studios', copertina: 'img/locandine/18.jpg', esclusivo: true },
  { id_contenuto: 19, tipo: 'serie', titolo: 'Flash Gordon', anno_uscita: 1936, trama: "Il pianeta Mongo sta per scontrarsi con la Terra: Flash Gordon, Dale Arden e il dottor Zarkov partono per fermare il crudele imperatore Ming. Serial in 13 capitoli.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-04-02', id_archivio: 'flash-gordon-1936_202408', copertina: 'img/locandine/19.jpg', esclusivo: true },
  { id_contenuto: 20, tipo: 'serie', titolo: 'I tre marmittoni', anno_uscita: 1936, trama: "Moe, Larry e i loro compari combinano disastri ovunque vadano: in tribunale, a un matrimonio e perfino in un palazzo d'Oriente.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-12-26', id_archivio: '3stooges', copertina: 'img/locandine/20.jpg', esclusivo: true },
];
const ESC_FILM = [
  { id_contenuto: 1, durata_min: 96, paese_produzione: 'US', file_video: 'NightOfTheLivingDead_iPod.mp4' },
  { id_contenuto: 2, durata_min: 93, paese_produzione: 'DE', file_video: 'Nosferatu_1922_Symphony_of_Horror_512kb.mp4' },
  { id_contenuto: 3, durata_min: 79, paese_produzione: 'US', file_video: 'The_General.mp4' },
  { id_contenuto: 4, durata_min: 149, paese_produzione: 'DE', file_video: 'Metropolis-1927-EnglishTitles.ia.mp4' },
  { id_contenuto: 5, durata_min: 88, paese_produzione: 'US', file_video: 'MoviePowderPresentsHisGirlFriday.mp4' },
  { id_contenuto: 6, durata_min: 73, paese_produzione: 'US', file_video: 'The_Little_Shop_of_Horrors.mp4' },
  { id_contenuto: 7, durata_min: 68, paese_produzione: 'US', file_video: 'Detour.mp4' },
  { id_contenuto: 8, durata_min: 106, paese_produzione: 'US', file_video: 'Phantom_of_the_Opera_512kb.mp4' },
  { id_contenuto: 9, durata_min: 13, paese_produzione: 'FR', file_video: 'A Trip to the Moon-George Méliès.mp4' },
  { id_contenuto: 10, durata_min: 45, paese_produzione: 'US', file_video: 'Sherlock Jr.1924.mp4' },
  { id_contenuto: 11, durata_min: 83, paese_produzione: 'US', file_video: 'CarnivalOfSouls.mp4' },
  { id_contenuto: 12, durata_min: 87, paese_produzione: 'US', file_video: 'The-Gold-Rush-1925.mp4' },
  { id_contenuto: 13, durata_min: 10, paese_produzione: 'NL', file_video: 'big_buck_bunny_720_stereo.mp4' },
  { id_contenuto: 14, durata_min: 15, paese_produzione: 'NL', file_video: 'sintel-2048-stereo_512kb.mp4' },
  { id_contenuto: 15, durata_min: 12, paese_produzione: 'NL', file_video: 'tears_of_steel_1080p.mp4' },
  { id_contenuto: 16, durata_min: 76, paese_produzione: 'US', file_video: 'GulliversTravels.mp4' },
  { id_contenuto: 17, durata_min: 17, paese_produzione: 'US', file_video: 'Popeye the Sailor Meets Sindbad the Sailor (1936).mp4' },
];
const ESC_SERIE = [
  { id_contenuto: 18, stato: 'conclusa' },
  { id_contenuto: 19, stato: 'conclusa' },
  { id_contenuto: 20, stato: 'conclusa' },
];
const ESC_EPISODI = (() => {
  const S = 'Superman E', FG = 'S1Ep';
  const dati = {
    18: [
      [1, 1, 'Lo scienziato pazzo', 10, S + '01 - The Mad Scientist (1941).mp4'],
      [1, 2, 'I mostri meccanici', 10, S + '02 - The Mechanical Monsters (1941).mp4'],
      [1, 3, 'Il treno da un miliardo', 9, S + '03 - Billion Dollar Limited (1942).mp4'],
      [1, 4, 'Il gigante artico', 9, S + '04 - The Arctic Giant (1942).mp4'],
      [1, 5, 'I proiettili umani', 8, S + '05 - The Bulleteers (1942).mp4'],
      [1, 6, 'Il telescopio magnetico', 8, S + '06 - The Magnetic Telescope (1942).mp4'],
      [1, 7, 'Terremoto elettrico', 9, S + '07 - Electric Earthquake (1942).mp4'],
      [1, 8, 'Il vulcano', 8, S + '08 - Volcano (1942).mp4'],
      [1, 9, 'Terrore al luna park', 8, S + '09 - Terror on the Midway (1942).mp4'],
      [2, 1, 'Resa dei conti', 8, S + '11 - Showdown (1942).mp4'],
      [2, 2, 'Distruzione S.p.A.', 8, S + '13 - Destruction Inc. (1943).mp4'],
      [2, 3, 'La mummia colpisce', 8, S + '14 - The Mummy Strikes (1943).mp4'],
      [2, 4, 'Il mondo sotterraneo', 8, S + '16 - The Underground World (1943).mp4'],
    ],
    19: [
      [1, 1, 'Il pianeta del pericolo', 19, FG + '1 - The Planet of Peril.mp4'],
      [1, 2, 'Il tunnel del terrore', 19, FG + '2 - The Tunnel of Terror.mp4'],
      [1, 3, 'Catturati dagli uomini squalo', 20, FG + '3 - Captured by Shark Men.mp4'],
      [1, 4, 'Lotta con il mostro marino', 17, FG + '4 - Battling the Sea Beast.mp4'],
      [1, 5, 'Il raggio distruttore', 17, FG + '5 - The Destroying Ray.mp4'],
      [1, 6, 'Tortura di fuoco', 17, FG + '6 - Flaming Torture.mp4'],
      [1, 7, 'Rovina imminente', 17, FG + '7 - Shattering Doom.mp4'],
      [1, 8, 'Il torneo della morte', 16, FG + '8 - Tournament of Death.mp4'],
      [1, 9, 'Contro il drago di fuoco', 18, FG + '9 - Fighting the Fire Dragon.mp4'],
      [1, 10, 'Il pericolo invisibile', 18, FG + '10 - The Unseen Peril.mp4'],
      [1, 11, 'Negli artigli del Tigron', 17, FG + '11 - In the Claws of the Tigron.mp4'],
      [1, 12, 'Prigionieri nella torre', 17, FG + '12 - Trapped in the Turret.mp4'],
      [1, 13, 'Ritorno sulla Terra', 19, FG + '13 - Rocketing to Earth.mp4'],
    ],
    20: [
      [1, 1, 'Disordine in tribunale', 17, '3stooges_NewDisorder2.mp4'],
      [1, 2, 'Sposo senza sposa', 17, '3stooges_NewGroom.mp4'],
      [1, 3, 'Una canzone per sei pantaloni', 17, '3stooges_NewApants2.mp4'],
      [1, 4, 'Malizia a palazzo', 16, '3stooges_NewMalice1.mp4'],
    ],
  };
  const trame = {
    '18-1-1': "Un inventore minaccia Metropolis con un raggio distruttivo e Lois Lane finisce nei guai: è il primo intervento di Superman.",
    '19-1-1': 'Un pianeta sconosciuto punta dritto verso la Terra. Flash Gordon, Dale e il dottor Zarkov partono a bordo di un razzo.',
    '20-1-1': 'I tre sono testimoni in un processo per omicidio e trasformano l\'aula di tribunale in un disastro.',
  };
  const out = [];
  for (const [id, righe] of Object.entries(dati)) {
    for (const [s, e, t, d, f] of righe) out.push({
      id_episodio: out.length + 1, id_serie: +id, n_stagione: s, n_episodio: e, titolo: t,
      durata_min: d, trama: trame[`${id}-${s}-${e}`] || null, file_video: f,
    });
  }
  return out;
})();
const ESC_PERSONE = [
  { id_persona: 1, nome: 'George A.', cognome: 'Romero', data_nascita: '1940-02-04', nazionalita: 'US' },
  { id_persona: 2, nome: 'Duane', cognome: 'Jones', data_nascita: null, nazionalita: 'US' },
  { id_persona: 3, nome: 'F. W.', cognome: 'Murnau', data_nascita: '1888-12-28', nazionalita: 'DE' },
  { id_persona: 4, nome: 'Max', cognome: 'Schreck', data_nascita: '1879-09-06', nazionalita: 'DE' },
  { id_persona: 5, nome: 'Buster', cognome: 'Keaton', data_nascita: '1895-10-04', nazionalita: 'US' },
  { id_persona: 6, nome: 'Fritz', cognome: 'Lang', data_nascita: '1890-12-05', nazionalita: 'AT' },
  { id_persona: 7, nome: 'Brigitte', cognome: 'Helm', data_nascita: '1906-03-17', nazionalita: 'DE' },
  { id_persona: 8, nome: 'Howard', cognome: 'Hawks', data_nascita: '1896-05-30', nazionalita: 'US' },
  { id_persona: 9, nome: 'Cary', cognome: 'Grant', data_nascita: '1904-01-18', nazionalita: 'GB' },
  { id_persona: 10, nome: 'Rosalind', cognome: 'Russell', data_nascita: '1907-06-04', nazionalita: 'US' },
  { id_persona: 11, nome: 'Roger', cognome: 'Corman', data_nascita: '1926-04-05', nazionalita: 'US' },
  { id_persona: 12, nome: 'Jack', cognome: 'Nicholson', data_nascita: '1937-04-22', nazionalita: 'US' },
  { id_persona: 13, nome: 'Edgar G.', cognome: 'Ulmer', data_nascita: '1904-09-17', nazionalita: 'AT' },
  { id_persona: 14, nome: 'Tom', cognome: 'Neal', data_nascita: null, nazionalita: 'US' },
  { id_persona: 15, nome: 'Lon', cognome: 'Chaney', data_nascita: '1883-04-01', nazionalita: 'US' },
  { id_persona: 16, nome: 'Georges', cognome: 'Méliès', data_nascita: '1861-12-08', nazionalita: 'FR' },
  { id_persona: 17, nome: 'Herk', cognome: 'Harvey', data_nascita: null, nazionalita: 'US' },
  { id_persona: 18, nome: 'Candace', cognome: 'Hilligoss', data_nascita: null, nazionalita: 'US' },
  { id_persona: 19, nome: 'Charlie', cognome: 'Chaplin', data_nascita: '1889-04-16', nazionalita: 'GB' },
  { id_persona: 20, nome: 'Sacha', cognome: 'Goedegebure', data_nascita: null, nazionalita: 'NL' },
  { id_persona: 21, nome: 'Colin', cognome: 'Levy', data_nascita: null, nazionalita: 'US' },
  { id_persona: 22, nome: 'Ian', cognome: 'Hubert', data_nascita: null, nazionalita: 'US' },
  { id_persona: 23, nome: 'Dave', cognome: 'Fleischer', data_nascita: '1894-07-14', nazionalita: 'US' },
  { id_persona: 24, nome: 'Buster', cognome: 'Crabbe', data_nascita: '1908-02-07', nazionalita: 'US' },
  { id_persona: 25, nome: 'Jean', cognome: 'Rogers', data_nascita: null, nazionalita: 'US' },
  { id_persona: 26, nome: 'Moe', cognome: 'Howard', data_nascita: '1897-06-19', nazionalita: 'US' },
  { id_persona: 27, nome: 'Larry', cognome: 'Fine', data_nascita: '1902-10-05', nazionalita: 'US' },
  { id_persona: 28, nome: 'Judith', cognome: "O'Dea", data_nascita: null, nazionalita: 'US' },
  { id_persona: 29, nome: 'Mary', cognome: 'Philbin', data_nascita: null, nazionalita: 'US' },
];
const ESC_CLASSIFICATO = [
  [1, 6], [1, 4], [2, 6], [2, 9], [3, 2], [3, 8], [3, 9], [4, 3], [4, 1], [4, 9], [5, 2], [6, 2], [6, 6],
  [7, 4], [7, 1], [8, 6], [8, 9], [9, 3], [9, 7], [9, 9], [10, 2], [10, 9], [11, 6], [11, 4], [12, 2], [12, 8], [12, 9],
  [13, 5], [13, 2], [14, 5], [14, 7], [14, 8], [15, 3], [16, 5], [16, 7], [16, 8], [17, 5], [17, 8],
  [18, 5], [18, 3], [18, 8], [19, 3], [19, 8], [20, 2],
].map(([c, g]) => ({ id_contenuto: c, id_genere: g }));
const ESC_PARTECIPA = [
  [1, 1, 'regista', null], [2, 1, 'attore', 'Ben'], [28, 1, 'attore', 'Barbra'],
  [3, 2, 'regista', null], [4, 2, 'attore', 'Conte Orlok'],
  [5, 3, 'regista', null], [5, 3, 'attore', 'Johnnie Gray'],
  [6, 4, 'regista', null], [7, 4, 'attore', 'Maria'],
  [8, 5, 'regista', null], [9, 5, 'attore', 'Walter Burns'], [10, 5, 'attore', 'Hildy Johnson'],
  [11, 6, 'regista', null], [12, 6, 'attore', 'Wilbur Force'],
  [13, 7, 'regista', null], [14, 7, 'attore', 'Al Roberts'],
  [15, 8, 'attore', 'Il Fantasma'], [29, 8, 'attore', 'Christine Daaé'],
  [16, 9, 'regista', null], [16, 9, 'attore', 'Prof. Barbenfouillis'],
  [5, 10, 'regista', null], [5, 10, 'attore', 'Il proiezionista'],
  [17, 11, 'regista', null], [18, 11, 'attore', 'Mary Henry'],
  [19, 12, 'regista', null], [19, 12, 'attore', 'Il cercatore solitario'],
  [20, 13, 'regista', null], [21, 14, 'regista', null], [22, 15, 'regista', null],
  [23, 16, 'regista', null], [23, 17, 'regista', null], [23, 18, 'regista', null],
  [24, 19, 'attore', 'Flash Gordon'], [25, 19, 'attore', 'Dale Arden'],
  [26, 20, 'attore', 'Moe'], [27, 20, 'attore', 'Larry'],
].map(([p, c, r, pers]) => ({ id_persona: p, id_contenuto: c, ruolo: r, personaggio: pers }));
  ESC_CONTENUTI.forEach(c => DB.contenuto.push({ ...c, audio: c.lingua_originale, canale: 'Internet Archive' }));
  ESC_FILM.forEach(f => { const c = ESC_CONTENUTI.find(x => x.id_contenuto === f.id_contenuto); DB.film.push({ ...f, id_video: c.id_archivio + '/' + f.file_video }); });
  ESC_SERIE.forEach(s => DB.serie.push(s));
  ESC_EPISODI.forEach(e => { const c = ESC_CONTENUTI.find(x => x.id_contenuto === e.id_serie); DB.episodio.push({ ...e, id_video: c.id_archivio + '/' + e.file_video }); });
  ESC_PERSONE.forEach(p => DB.persona.push({ ...p, id_persona: p.id_persona + 8000 }));
  ESC_CLASSIFICATO.forEach(r => DB.classificato.push(r));
  ESC_PARTECIPA.forEach(r => DB.partecipa.push({ ...r, id_persona: r.id_persona + 8000 }));
})();
// indirizzo del video sull'Internet Archive (streaming gratuito, supporta l'avanzamento con le richieste Range)
DB.urlVideo = (idArchivio, file) => 'https://archive.org/download/' + encodeURIComponent(idArchivio) + '/' + file.split('/').map(encodeURIComponent).join('/');
