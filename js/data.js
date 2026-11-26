// Flusso — dati del database.
// Ogni array corrisponde a una TABELLA dello schema logico (docs/schema.sql),
// cioè a un'entità o a una relazione N:M del diagramma E/R.
// Il CATALOGO è vero: film e serie di pubblico dominio (o con licenza Creative Commons) che si guardano
// davvero in streaming gratuito dall'Internet Archive (archive.org). Le locandine vengono da Wikimedia Commons.
// Utenti, profili, abbonamenti, voti e riproduzioni invece sono inventati.

const DB = {};

DB.piano = [
  { id_piano: 1, nome: 'Base con pubblicità', prezzo_mensile: 5.99, qualita_max: 'HD', schermi_max: 2, download: false, pubblicita: true },
  { id_piano: 2, nome: 'Standard', prezzo_mensile: 9.99, qualita_max: 'HD', schermi_max: 2, download: true, pubblicita: false },
  { id_piano: 3, nome: 'Premium', prezzo_mensile: 15.99, qualita_max: '4K', schermi_max: 4, download: true, pubblicita: false },
];

DB.utente = [
  { id_utente: 1, email: 'marco.rossi@example.com', password_hash: '$2b$10$Xk2…(hash)', nome: 'Marco', cognome: 'Rossi', data_nascita: '1979-05-14', paese: 'IT', telefono: '+39 333 1234567', data_registrazione: '2024-01-10 18:22' },
  { id_utente: 2, email: 'laura.verdi@example.com', password_hash: '$2b$10$Pq9…(hash)', nome: 'Laura', cognome: 'Verdi', data_nascita: '2001-11-02', paese: 'IT', telefono: null, data_registrazione: '2025-06-01 09:05' },
  { id_utente: 3, email: 'ahmed.benali@example.com', password_hash: '$2b$10$Lm4…(hash)', nome: 'Ahmed', cognome: 'Benali', data_nascita: '1995-03-27', paese: 'FR', telefono: '+33 6 12345678', data_registrazione: '2025-09-15 21:40' },
];

// Entità debole: chiave = (id_utente, nome_profilo)
DB.profilo = [
  { id_utente: 1, nome_profilo: 'Marco', avatar: '😎', tipo: 'standard', lingua: 'it', pin: '1234' },
  { id_utente: 1, nome_profilo: 'Sofia', avatar: '🦄', tipo: 'bambino', lingua: 'it', pin: null },
  { id_utente: 1, nome_profilo: 'Nonna Pina', avatar: '👵', tipo: 'standard', lingua: 'it', pin: null },
  { id_utente: 2, nome_profilo: 'Laura', avatar: '🎧', tipo: 'standard', lingua: 'it', pin: null },
  { id_utente: 2, nome_profilo: 'Ospite', avatar: '🙂', tipo: 'standard', lingua: 'en', pin: null },
  { id_utente: 3, nome_profilo: 'Ahmed', avatar: '🚀', tipo: 'standard', lingua: 'fr', pin: null },
  { id_utente: 3, nome_profilo: 'Yasmin', avatar: '🌸', tipo: 'bambino', lingua: 'fr', pin: null },
];

DB.abbonamento = [
  { id_abbonamento: 1, id_utente: 1, id_piano: 1, data_inizio: '2024-01-10', data_fine: '2025-03-09', stato: 'scaduto', rinnovo_auto: false },
  { id_abbonamento: 2, id_utente: 1, id_piano: 3, data_inizio: '2025-03-10', data_fine: null, stato: 'attivo', rinnovo_auto: true },
  { id_abbonamento: 3, id_utente: 2, id_piano: 2, data_inizio: '2025-06-01', data_fine: null, stato: 'attivo', rinnovo_auto: true },
  { id_abbonamento: 4, id_utente: 3, id_piano: 1, data_inizio: '2025-09-15', data_fine: '2026-02-14', stato: 'cancellato', rinnovo_auto: false },
  { id_abbonamento: 5, id_utente: 3, id_piano: 2, data_inizio: '2026-04-01', data_fine: null, stato: 'attivo', rinnovo_auto: true },
];

// PAGAMENTO: un addebito al mese per ogni abbonamento (generati in modo deterministico)
DB.pagamento = (() => {
  const out = [];
  let id = 1;
  const oggi = new Date('2026-11-17');
  const metodi = { 1: 'carta', 2: 'paypal', 3: 'carta' };
  for (const a of DB.abbonamento) {
    const piano = DB.piano.find(p => p.id_piano === a.id_piano);
    const fine = a.data_fine ? new Date(a.data_fine) : oggi;
    const d = new Date(a.data_inizio);
    let n = 0;
    while (d <= fine) {
      const rifiutato = (a.id_abbonamento === 3 && n === 4);
      const data = d.toISOString().slice(0, 10) + ' 03:00';
      out.push({
        id_pagamento: id, id_abbonamento: a.id_abbonamento, data_ora: data,
        importo: piano.prezzo_mensile, metodo: (a.id_abbonamento === 4 ? 'giftcard' : metodi[a.id_utente]),
        esito: rifiutato ? 'rifiutato' : 'ok',
        codice_transazione: rifiutato ? null : 'TX' + String(100000 + id * 7919).slice(-6) + a.id_abbonamento,
      });
      if (rifiutato) { // nuovo tentativo il giorno dopo
        id++;
        const d2 = new Date(d); d2.setDate(d2.getDate() + 1);
        out.push({ id_pagamento: id, id_abbonamento: a.id_abbonamento, data_ora: d2.toISOString().slice(0, 10) + ' 03:00', importo: piano.prezzo_mensile, metodo: 'carta', esito: 'ok', codice_transazione: 'TX' + String(100000 + id * 7919).slice(-6) + a.id_abbonamento });
      }
      id++; n++;
      d.setMonth(d.getMonth() + 1);
    }
  }
  return out;
})();

DB.genere = [
  { id_genere: 1, nome: 'Drammatico', ambito: 'narrativa' },
  { id_genere: 2, nome: 'Commedia', ambito: 'narrativa' },
  { id_genere: 3, nome: 'Fantascienza', ambito: 'narrativa' },
  { id_genere: 4, nome: 'Thriller', ambito: 'narrativa' },
  { id_genere: 5, nome: 'Animazione', ambito: 'tecnica' },
  { id_genere: 6, nome: 'Horror', ambito: 'narrativa' },
  { id_genere: 7, nome: 'Fantasy', ambito: 'narrativa' },
  { id_genere: 8, nome: 'Avventura', ambito: 'narrativa' },
  { id_genere: 9, nome: 'Cinema muto', ambito: 'tecnica' },
];

// Superclasse della generalizzazione. "tipo" è il discriminatore (film | serie).
// id_archivio = identificativo dell'oggetto su archive.org (da lì arriva il video);
// copertina = locandina (Wikimedia Commons / Wikipedia).
const W = 'https://thumb.wikimedia.org/wikipedia/', WC = W + 'commons/thumb/';
DB.contenuto = [
  { id_contenuto: 1, tipo: 'film', titolo: 'La notte dei morti viventi', anno_uscita: 1968, trama: "Una notte i morti tornano in vita e assediano una casa di campagna in Pennsylvania, dove un gruppo di sconosciuti cerca di resistere fino all'alba.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2025-10-31', id_archivio: 'Night.Of.The.Living.Dead_1080p', copertina: 'https://upload.wikimedia.org/wikipedia/en/9/91/Night_of_the_Living_Dead_%281968%29_poster.jpg' },
  { id_contenuto: 2, tipo: 'film', titolo: 'Nosferatu il vampiro', anno_uscita: 1922, trama: "Un agente immobiliare parte per la Transilvania per vendere una casa al misterioso conte Orlok, senza sapere di aver aperto la porta a un vampiro.", classificazione_eta: '12+', lingua_originale: 'de', data_aggiunta: '2025-10-30', id_archivio: 'Nosferatu_most_complete_version_93_mins.', copertina: W + 'en/thumb/9/90/Nosferatu_poster_%28Albin_Grau%2C_1922%29_1.jpg/500px-Nosferatu_poster_%28Albin_Grau%2C_1922%29_1.jpg' },
  { id_contenuto: 3, tipo: 'film', titolo: 'Come vinsi la guerra', anno_uscita: 1926, trama: "Durante la guerra civile americana un macchinista insegue da solo la sua locomotiva, rubata dalle spie nemiche, tra gag e acrobazie leggendarie di Buster Keaton.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-03-12', id_archivio: 'The_General_Buster_Keaton', copertina: WC + '0/0c/The_General_%281926%29_-_Movie_Poster_2.png/500px-The_General_%281926%29_-_Movie_Poster_2.png' },
  { id_contenuto: 4, tipo: 'film', titolo: 'Metropolis', anno_uscita: 1927, trama: "In una città del futuro divisa tra i ricchi in superficie e gli operai nel sottosuolo, il figlio del padrone si innamora di Maria e scopre il vero prezzo del progresso.", classificazione_eta: '7+', lingua_originale: 'de', data_aggiunta: '2025-01-15', id_archivio: 'metropolis-lang', copertina: W + 'en/thumb/9/97/Metropolis_%28German_three-sheet_poster%29.jpg/500px-Metropolis_%28German_three-sheet_poster%29.jpg' },
  { id_contenuto: 5, tipo: 'film', titolo: 'La signora del venerdì', anno_uscita: 1940, trama: "Un direttore di giornale fa di tutto per impedire che la sua ex moglie, la migliore giornalista della città, lasci il lavoro proprio nel giorno dello scoop dell'anno.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2024-06-02', id_archivio: 'HisGirlFriday', copertina: WC + '2/21/His_Girl_Friday_%281940_poster%29_crop.jpg/500px-His_Girl_Friday_%281940_poster%29_crop.jpg' },
  { id_contenuto: 6, tipo: 'film', titolo: 'La piccola bottega degli orrori', anno_uscita: 1960, trama: "Il timido commesso di un fioraio coltiva una strana pianta che cresce solo nutrendosi di sangue umano. E diventa sempre più affamata.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-11-20', id_archivio: 'The_Little_Shop_of_Horrors.mpeg', copertina: WC + '1/1c/The_Little_Shop_of_Horrors_%281960%29_-_Half-Sheet_poster.webp/500px-The_Little_Shop_of_Horrors_%281960%29_-_Half-Sheet_poster.webp' },
  { id_contenuto: 7, tipo: 'film', titolo: "Detour - Deviazione per l'inferno", anno_uscita: 1945, trama: "Un pianista in viaggio in autostop verso Los Angeles si ritrova coinvolto in una morte accidentale e in un ricatto da cui non riesce più a uscire.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2024-05-30', id_archivio: 'Detour', copertina: WC + '4/47/Detour_%28poster%29.jpg/500px-Detour_%28poster%29.jpg' },
  { id_contenuto: 8, tipo: 'film', titolo: "Il fantasma dell'Opera", anno_uscita: 1925, trama: "Nei sotterranei dell'Opera di Parigi vive un genio mascherato che si innamora di una giovane cantante e terrorizza il teatro per farla diventare una stella.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2024-03-11', id_archivio: 'ThePhantomoftheOpera', copertina: WC + '5/53/Phantom_of_the_opera_1925_poster.jpg/500px-Phantom_of_the_opera_1925_poster.jpg' },
  { id_contenuto: 9, tipo: 'film', titolo: 'Viaggio nella Luna', anno_uscita: 1902, trama: "Un gruppo di astronomi viene sparato sulla Luna con un cannone gigante: il primo film di fantascienza della storia, con effetti speciali fatti a mano da Georges Méliès.", classificazione_eta: 'T', lingua_originale: 'fr', data_aggiunta: '2024-09-10', id_archivio: 'ATripToTheMoonGeorgeMelies', copertina: WC + '2/2b/Voyage_dans_la_lune_title_card.png/500px-Voyage_dans_la_lune_title_card.png' },
  { id_contenuto: 10, tipo: 'film', titolo: 'La palla n° 13', anno_uscita: 1924, trama: "Un proiezionista che sogna di diventare detective si addormenta durante il film ed entra letteralmente nello schermo.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-04-18', id_archivio: 'sherlock-jr.-1924', copertina: WC + 'c/c1/Sherlock_jr_poster.jpg/500px-Sherlock_jr_poster.jpg' },
  { id_contenuto: 11, tipo: 'film', titolo: 'Carnival of Souls', anno_uscita: 1962, trama: "Dopo un incidente d'auto una giovane organista si trasferisce in una nuova città, ma una figura pallida continua a seguirla ovunque.", classificazione_eta: '14+', lingua_originale: 'en', data_aggiunta: '2025-02-01', id_archivio: 'CarnivalofSouls', copertina: WC + 'b/bd/Carnival_of_Souls_%281962_pressbook_cover%29.jpg/500px-Carnival_of_Souls_%281962_pressbook_cover%29.jpg' },
  { id_contenuto: 12, tipo: 'film', titolo: "La febbre dell'oro", anno_uscita: 1925, trama: "Charlot parte per l'Alaska in cerca d'oro e affronta neve, fame, un orso e una capanna in bilico su un precipizio.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-01-05', id_archivio: 'the-gold-rush-film-1925', copertina: WC + '4/4d/Gold_rush_poster.jpg/500px-Gold_rush_poster.jpg' },
  { id_contenuto: 13, tipo: 'film', titolo: 'Big Buck Bunny', anno_uscita: 2008, trama: "Un grosso coniglio gentile si vendica, con molta fantasia, di tre roditori dispettosi. Cortometraggio animato della Blender Foundation.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2025-09-01', id_archivio: 'BigBuckBunny1280x720Stereo', copertina: WC + 'c/c5/Big_buck_bunny_poster_big.jpg/500px-Big_buck_bunny_poster_big.jpg' },
  { id_contenuto: 14, tipo: 'film', titolo: 'Sintel', anno_uscita: 2010, trama: "Una ragazza attraversa terre pericolose per ritrovare il piccolo drago che aveva salvato e cresciuto.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-07-07', id_archivio: 'Sintel', copertina: WC + '8/8f/Sintel_poster.jpg/500px-Sintel_poster.jpg' },
  { id_contenuto: 15, tipo: 'film', titolo: 'Tears of Steel', anno_uscita: 2012, trama: "Ad Amsterdam, nel futuro, un gruppo di scienziati prova a salvare il mondo dai robot rivivendo un vecchio litigio d'amore.", classificazione_eta: '12+', lingua_originale: 'en', data_aggiunta: '2025-11-25', id_archivio: 'Tears-of-Steel', copertina: WC + '7/70/Tos-poster.png/500px-Tos-poster.png' },
  { id_contenuto: 16, tipo: 'film', titolo: 'I viaggi di Gulliver', anno_uscita: 1939, trama: "Il naufrago Gulliver si risveglia a Lilliput, un regno di persone minuscole sull'orlo di una guerra per colpa di una canzone di nozze.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2024-12-20', id_archivio: 'GulliversTravels720p_652', copertina: WC + '7/7c/Gullivers_travel_poster_3.jpg/500px-Gullivers_travel_poster_3.jpg' },
  { id_contenuto: 17, tipo: 'film', titolo: 'Braccio di Ferro e Sindbad il marinaio', anno_uscita: 1936, trama: "Braccio di Ferro, Olivia e Poldo sbarcano sull'isola del prepotente Sindbad, che sfida il marinaio a una serie di prove impossibili.", classificazione_eta: 'T', lingua_originale: 'en', data_aggiunta: '2025-05-19', id_archivio: 'popeye-the-sailor-meets-sindbad-the-sailor-1936', copertina: WC + '4/45/Popeye_Meets_Sinbad.PNG/500px-Popeye_Meets_Sinbad.PNG' },

  { id_contenuto: 18, tipo: 'serie', titolo: 'Superman', anno_uscita: 1941, trama: "Le prime avventure animate dell'Uomo d'acciaio: Clark Kent e Lois Lane contro scienziati pazzi, robot giganti e catastrofi naturali. I celebri cartoni dei fratelli Fleischer.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-03-10', id_archivio: 'superman-the-complete-collection-fleischerfamous-studios', copertina: WC + '1/12/Supermanshorttitle.PNG/500px-Supermanshorttitle.PNG' },
  { id_contenuto: 19, tipo: 'serie', titolo: 'Flash Gordon', anno_uscita: 1936, trama: "Il pianeta Mongo sta per scontrarsi con la Terra: Flash Gordon, Dale Arden e il dottor Zarkov partono per fermare il crudele imperatore Ming. Serial in 13 capitoli.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-04-02', id_archivio: 'flash-gordon-1936_202408', copertina: WC + '1/14/Flash_Gordon_%28serial%29.jpg/500px-Flash_Gordon_%28serial%29.jpg' },
  { id_contenuto: 20, tipo: 'serie', titolo: 'I tre marmittoni', anno_uscita: 1936, trama: "Moe, Larry e i loro compari combinano disastri ovunque vadano: in tribunale, a un matrimonio e perfino in un palazzo d'Oriente.", classificazione_eta: '7+', lingua_originale: 'en', data_aggiunta: '2025-12-26', id_archivio: '3stooges', copertina: WC + 'a/a2/Three_Stooges_1937.jpg/500px-Three_Stooges_1937.jpg' },
];

// Sottotipi (stessa chiave del padre). file_video = nome del file dentro l'oggetto archive.org
DB.film = [
  { id_contenuto: 1, durata_min: 96, paese_produzione: 'US', file_video: 'NightOfTheLivingDead_iPod.mp4' },
  { id_contenuto: 2, durata_min: 93, paese_produzione: 'DE', file_video: 'Nosferatu_1922_Symphony_of_Horror_512kb.mp4' },
  { id_contenuto: 3, durata_min: 79, paese_produzione: 'US', file_video: 'The_General.mp4' },
  { id_contenuto: 4, durata_min: 150, paese_produzione: 'DE', file_video: 'Metropolis (1927) GBR Eureka Bluray.mp4' },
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

DB.serie = [
  { id_contenuto: 18, stato: 'conclusa' },
  { id_contenuto: 19, stato: 'conclusa' },
  { id_contenuto: 20, stato: 'conclusa' },
];

// EPISODIO: chiave id_episodio; id_serie è la FK verso SERIE (relazione COMPOSTA_DA)
// [stagione, episodio, titolo italiano, durata in minuti, file sull'Internet Archive]
DB.episodio = (() => {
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

// Persone reali (registi e interpreti dei titoli del catalogo)
DB.persona = [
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

// ===== Relazioni N:M =====

DB.classificato = [
  [1, 6], [1, 4], [2, 6], [2, 9], [3, 2], [3, 8], [3, 9], [4, 3], [4, 1], [4, 9], [5, 2], [6, 2], [6, 6],
  [7, 4], [7, 1], [8, 6], [8, 9], [9, 3], [9, 7], [9, 9], [10, 2], [10, 9], [11, 6], [11, 4], [12, 2], [12, 8], [12, 9],
  [13, 5], [13, 2], [14, 5], [14, 7], [14, 8], [15, 3], [16, 5], [16, 7], [16, 8], [17, 5], [17, 8],
  [18, 5], [18, 3], [18, 8], [19, 3], [19, 8], [20, 2],
].map(([c, g]) => ({ id_contenuto: c, id_genere: g }));

DB.partecipa = [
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

DB.playlist = [
  { id_playlist: 1, id_utente: 1, nome_profilo: 'Marco', nome: 'Serata sci-fi', descrizione: 'Razzi, robot e pianeti lontani', pubblica: true, data_creazione: '2025-04-02' },
  { id_playlist: 2, id_utente: 1, nome_profilo: 'Sofia', nome: 'Cartoni preferiti', descrizione: null, pubblica: false, data_creazione: '2025-05-19' },
  { id_playlist: 3, id_utente: 2, nome_profilo: 'Laura', nome: 'I grandi del muto', descrizione: 'Keaton, Chaplin e i maestri del cinema muto', pubblica: true, data_creazione: '2025-06-10' },
  { id_playlist: 4, id_utente: 3, nome_profilo: 'Ahmed', nome: 'Brividi', descrizione: 'Horror in bianco e nero', pubblica: false, data_creazione: '2026-04-05' },
  { id_playlist: 5, id_utente: 2, nome_profilo: 'Laura', nome: 'Da vedere nel weekend', descrizione: null, pubblica: false, data_creazione: '2025-10-01' },
];

DB.contiene = [
  [1, 4, 1, '2025-04-02'], [1, 15, 2, '2025-04-02'], [1, 19, 3, '2025-11-21'], [1, 9, 4, '2025-04-03'],
  [2, 13, 1, '2025-05-19'], [2, 17, 2, '2025-05-19'], [2, 16, 3, '2025-05-20'], [2, 18, 4, '2025-06-01'],
  [3, 3, 1, '2025-06-10'], [3, 12, 2, '2025-06-10'], [3, 10, 3, '2025-07-08'], [3, 2, 4, '2025-07-08'],
  [4, 1, 1, '2026-04-05'], [4, 2, 2, '2026-04-05'], [4, 11, 3, '2026-04-06'], [4, 8, 4, '2026-04-06'],
  [5, 5, 1, '2025-10-01'], [5, 7, 2, '2025-10-01'], [5, 20, 3, '2025-10-02'],
].map(([p, c, pos, d]) => ({ id_playlist: p, id_contenuto: c, posizione: pos, data_aggiunta: d }));

DB.valuta = [
  [1, 'Marco', 4, 5, '2025-02-01'], [1, 'Marco', 19, 4, '2025-04-10'], [1, 'Marco', 15, 5, '2025-11-25'], [1, 'Marco', 1, 3, '2024-03-02'],
  [1, 'Sofia', 13, 5, '2025-05-20'], [1, 'Sofia', 17, 5, '2025-05-21'], [1, 'Sofia', 18, 4, '2025-06-02'],
  [1, 'Nonna Pina', 5, 5, '2025-10-12'], [1, 'Nonna Pina', 12, 4, '2025-07-30'],
  [2, 'Laura', 3, 5, '2025-06-20'], [2, 'Laura', 12, 4, '2025-06-11'], [2, 'Laura', 10, 5, '2025-10-05'], [2, 'Laura', 2, 4, '2025-08-14'],
  [2, 'Ospite', 20, 3, '2025-12-26'],
  [3, 'Ahmed', 1, 5, '2026-04-05'], [3, 'Ahmed', 11, 4, '2026-05-02'], [3, 'Ahmed', 8, 5, '2026-04-20'], [3, 'Ahmed', 7, 4, '2026-06-01'],
  [3, 'Yasmin', 16, 4, '2026-04-12'], [3, 'Yasmin', 13, 5, '2026-04-13'],
].map(([u, p, c, v, d]) => ({ id_utente: u, nome_profilo: p, id_contenuto: c, voto: v, data: d }));

DB.riproduzione = [
  [1, 'Marco', 4, null, '2025-02-01 21:10', 9000, true, 'tv'],
  [1, 'Marco', 19, [19, 1, 1], '2025-04-08 22:00', 1140, true, 'tv'],
  [1, 'Marco', 19, [19, 1, 2], '2025-04-09 21:30', 1140, true, 'tv'],
  [1, 'Marco', 15, null, '2026-11-14 21:15', 400, false, 'tv'],
  [1, 'Marco', 18, [18, 1, 1], '2026-11-15 20:40', 300, false, 'pc'],
  [1, 'Sofia', 18, [18, 1, 1], '2026-11-12 17:00', 600, true, 'tablet'],
  [1, 'Sofia', 18, [18, 1, 2], '2026-11-13 17:05', 250, false, 'tablet'],
  [1, 'Sofia', 13, null, '2025-05-20 16:00', 600, true, 'tv'],
  [1, 'Nonna Pina', 5, null, '2026-11-10 13:00', 5520, true, 'tv'],
  [2, 'Laura', 20, [20, 1, 1], '2026-11-11 19:00', 1020, true, 'smartphone'],
  [2, 'Laura', 20, [20, 1, 2], '2026-11-16 19:10', 500, false, 'smartphone'],
  [2, 'Laura', 3, null, '2026-11-16 15:00', 2000, false, 'pc'],
  [2, 'Laura', 10, null, '2026-11-16 21:06', 2700, true, 'pc'],
  [2, 'Ospite', 12, null, '2025-12-26 21:00', 5220, true, 'tv'],
  [3, 'Ahmed', 1, null, '2026-11-15 22:30', 5760, true, 'tv'],
  [3, 'Ahmed', 11, null, '2026-11-02 22:00', 3000, false, 'tv'],
  [3, 'Ahmed', 2, null, '2026-11-03 21:40', 5580, true, 'smartphone'],
  [3, 'Yasmin', 17, null, '2026-04-13 18:00', 1020, true, 'tablet'],
].map(([u, p, c, ep, d, s, comp, dev], i) => ({
  id_riproduzione: i + 1, id_utente: u, nome_profilo: p, id_contenuto: c,
  id_episodio: ep ? DB.episodio.find(e => e.id_serie === ep[0] && e.n_stagione === ep[1] && e.n_episodio === ep[2]).id_episodio : null,
  data_ora_inizio: d, secondi_riprodotti: s, completata: comp, dispositivo: dev,
}));

// Metadati per la pagina "Database": chiavi e descrizione di ogni tabella
DB.meta = {
  utente: { tipo: 'Entità', pk: ['id_utente'], fk: [] },
  profilo: { tipo: 'Entità debole', pk: ['id_utente', 'nome_profilo'], fk: ['id_utente'] },
  piano: { tipo: 'Entità', pk: ['id_piano'], fk: [] },
  abbonamento: { tipo: 'Entità', pk: ['id_abbonamento'], fk: ['id_utente', 'id_piano'] },
  pagamento: { tipo: 'Entità', pk: ['id_pagamento'], fk: ['id_abbonamento'] },
  contenuto: { tipo: 'Entità (superclasse)', pk: ['id_contenuto'], fk: [] },
  film: { tipo: 'Sottotipo di CONTENUTO', pk: ['id_contenuto'], fk: ['id_contenuto'] },
  serie: { tipo: 'Sottotipo di CONTENUTO', pk: ['id_contenuto'], fk: ['id_contenuto'] },
  episodio: { tipo: 'Entità', pk: ['id_episodio'], fk: ['id_serie'] },
  genere: { tipo: 'Entità', pk: ['id_genere'], fk: [] },
  persona: { tipo: 'Entità', pk: ['id_persona'], fk: [] },
  playlist: { tipo: 'Entità', pk: ['id_playlist'], fk: ['id_utente', 'nome_profilo'] },
  riproduzione: { tipo: 'Entità', pk: ['id_riproduzione'], fk: ['id_utente', 'nome_profilo', 'id_contenuto', 'id_episodio'] },
  classificato: { tipo: 'Relazione N:M', pk: ['id_contenuto', 'id_genere'], fk: ['id_contenuto', 'id_genere'] },
  partecipa: { tipo: 'Relazione N:M', pk: ['id_persona', 'id_contenuto', 'ruolo'], fk: ['id_persona', 'id_contenuto'] },
  contiene: { tipo: 'Relazione N:M', pk: ['id_playlist', 'id_contenuto'], fk: ['id_playlist', 'id_contenuto'] },
  valuta: { tipo: 'Relazione N:M', pk: ['id_utente', 'nome_profilo', 'id_contenuto'], fk: ['id_utente', 'nome_profilo', 'id_contenuto'] },
};

// Indirizzo del video sull'Internet Archive (streaming gratuito, supporta l'avanzamento con le richieste Range)
DB.urlVideo = (idArchivio, file) => 'https://archive.org/download/' + encodeURIComponent(idArchivio) + '/' + file.split('/').map(encodeURIComponent).join('/');
