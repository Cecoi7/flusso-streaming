// Lanterna — dati del database.
// Ogni array corrisponde a una TABELLA dello schema logico (docs/schema.sql),
// cioè a un'entità o a una relazione N:M del diagramma E/R.
// Il CATALOGO è vero: film e serie TV completi in italiano, pubblicati gratis sui canali YouTube ufficiali
// di chi ne ha i diritti (Minerva Pictures, Eagle Pictures, Plaion, CG Entertainment, Videa, FilmIsNow, Yamato Video).
// Utenti, profili, abbonamenti, voti e riproduzioni invece sono inventati.

const DB = {};

DB.piano = [
  { id_piano: 1, nome: 'Base', profili_max: 2, prezzo_mensile: 5.99, qualita_max: 'HD', schermi_max: 2, download: false },
  { id_piano: 2, nome: 'Standard', profili_max: 4, prezzo_mensile: 9.99, qualita_max: 'HD', schermi_max: 2, download: true },
  { id_piano: 3, nome: 'Premium', profili_max: 5, prezzo_mensile: 15.99, qualita_max: '4K', schermi_max: 4, download: true },
  { id_piano: 4, nome: 'Gratis', profili_max: 1, prezzo_mensile: 0, qualita_max: 'SD', schermi_max: 1, download: false },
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

// CATALOGO: le tabelle partono vuote e si riempiono con i file generati
//   js/youtube.js -> CONTENUTO (tipo 'film') + FILM + CLASSIFICATO  (1905 film completi in italiano)
//   js/serie.js   -> CONTENUTO (tipo 'serie') + SERIE + EPISODIO + CLASSIFICATO  (4 serie, 103 episodi)
//   js/collega.js -> PERSONA + PARTECIPA (registi e attori di ogni titolo)
// CONTENUTO ha i dati comuni; "tipo" dice se è un film o una serie (FILM e SERIE sono collegate con È_UN_FILM ed È_UNA_SERIE).
// FILM ed EPISODIO hanno id_video: il codice del video sul canale YouTube ufficiale (youtube.com/watch?v=id_video).
DB.contenuto = [];
DB.film = [];
DB.serie = [];
DB.episodio = [];
DB.persona = [];
// ===== Relazioni N:M =====

DB.classificato = [];

DB.partecipa = [];

DB.playlist = [
  { id_playlist: 1, id_utente: 1, nome_profilo: 'Marco', nome: "Serata d'avventura", descrizione: 'Spade, futuro e grandi imprese', pubblica: true, data_creazione: '2025-04-02' },
  { id_playlist: 2, id_utente: 1, nome_profilo: 'Sofia', nome: 'I miei preferiti', descrizione: null, pubblica: false, data_creazione: '2025-05-19' },
  { id_playlist: 3, id_utente: 2, nome_profilo: 'Laura', nome: 'Commedie italiane', descrizione: 'Da Totò alle commedie anni Ottanta', pubblica: true, data_creazione: '2025-06-10' },
  { id_playlist: 4, id_utente: 3, nome_profilo: 'Ahmed', nome: 'Brividi', descrizione: 'Gialli, thriller e azione', pubblica: false, data_creazione: '2026-04-05' },
  { id_playlist: 5, id_utente: 2, nome_profilo: 'Laura', nome: 'Da vedere nel weekend', descrizione: null, pubblica: false, data_creazione: '2025-10-01' },
];

DB.contiene = [
  [1, 5070, 1, '2025-04-02'], [1, 5084, 2, '2025-04-02'], [1, 9002, 3, '2025-11-21'], [1, 5083, 4, '2025-04-03'],
  [2, 5104, 1, '2025-05-19'], [2, 5170, 2, '2025-05-19'], [2, 5430, 3, '2025-05-20'], [2, 9004, 4, '2025-06-01'],
  [3, 5017, 1, '2025-06-10'], [3, 5005, 2, '2025-06-10'], [3, 5009, 3, '2025-07-08'], [3, 5022, 4, '2025-07-08'],
  [4, 5001, 1, '2026-04-05'], [4, 5022, 2, '2026-04-05'], [4, 5016, 3, '2026-04-06'], [4, 5026, 4, '2026-04-06'],
  [5, 5004, 1, '2025-10-01'], [5, 5020, 2, '2025-10-01'], [5, 9003, 3, '2025-10-02'],
].map(([p, c, pos, d]) => ({ id_playlist: p, id_contenuto: c, posizione: pos, data_aggiunta: d }));

DB.valuta = [
  [1, 'Marco', 5070, 5, '2025-02-01'], [1, 'Marco', 9002, 4, '2025-04-10'], [1, 'Marco', 5084, 5, '2025-11-25'], [1, 'Marco', 5001, 3, '2024-03-02'],
  [1, 'Sofia', 5104, 5, '2025-05-20'], [1, 'Sofia', 5170, 5, '2025-05-21'], [1, 'Sofia', 9004, 4, '2025-06-02'],
  [1, 'Nonna Pina', 5004, 5, '2025-10-12'], [1, 'Nonna Pina', 5005, 4, '2025-07-30'],
  [2, 'Laura', 5017, 5, '2025-06-20'], [2, 'Laura', 5005, 4, '2025-06-11'], [2, 'Laura', 5009, 5, '2025-10-05'], [2, 'Laura', 5022, 4, '2025-08-14'],
  [2, 'Ospite', 9003, 3, '2025-12-26'],
  [3, 'Ahmed', 5001, 5, '2026-04-05'], [3, 'Ahmed', 5016, 4, '2026-05-02'], [3, 'Ahmed', 5026, 5, '2026-04-20'], [3, 'Ahmed', 5020, 4, '2026-06-01'],
  [3, 'Yasmin', 5430, 4, '2026-04-12'], [3, 'Yasmin', 5104, 5, '2026-04-13'],
].map(([u, p, c, v, d]) => ({ id_utente: u, nome_profilo: p, id_contenuto: c, voto: v, data: d }));

DB.riproduzione = [
  [1, 'Marco', 5070, null, '2025-02-01 21:10', 9000, true, 'tv'],
  [1, 'Marco', 9002, 1045, '2025-04-08 22:00', 1140, true, 'tv'],
  [1, 'Marco', 9002, 1046, '2025-04-09 21:30', 1140, true, 'tv'],
  [1, 'Marco', 5084, null, '2026-11-14 21:15', 400, false, 'tv'],
  [1, 'Marco', 9004, 1085, '2026-11-15 20:40', 300, false, 'pc'],
  [1, 'Sofia', 9004, 1085, '2026-11-12 17:00', 600, true, 'tablet'],
  [1, 'Sofia', 9004, 1086, '2026-11-13 17:05', 250, false, 'tablet'],
  [1, 'Sofia', 5104, null, '2025-05-20 16:00', 600, true, 'tv'],
  [1, 'Nonna Pina', 5004, null, '2026-11-10 13:00', 5520, true, 'tv'],
  [2, 'Laura', 9003, 1067, '2026-11-11 19:00', 1020, true, 'smartphone'],
  [2, 'Laura', 9003, 1068, '2026-11-16 19:10', 500, false, 'smartphone'],
  [2, 'Laura', 5017, null, '2026-11-16 15:00', 2000, false, 'pc'],
  [2, 'Laura', 5009, null, '2026-11-16 21:06', 2700, true, 'pc'],
  [2, 'Ospite', 5005, null, '2025-12-26 21:00', 5220, true, 'tv'],
  [3, 'Ahmed', 5001, null, '2026-11-15 22:30', 5760, true, 'tv'],
  [3, 'Ahmed', 5016, null, '2026-11-02 22:00', 3000, false, 'tv'],
  [3, 'Ahmed', 5022, null, '2026-11-03 21:40', 5580, true, 'smartphone'],
  [3, 'Yasmin', 5170, null, '2026-04-13 18:00', 1020, true, 'tablet'],
].map(([u, p, c, ep, d, s, comp, dev], i) => ({
  id_riproduzione: i + 1, id_utente: u, nome_profilo: p, id_contenuto: c,
  id_episodio: ep,
  data_ora_inizio: d, secondi_riprodotti: s, completata: comp, dispositivo: dev,
}));

// Metadati per la pagina "Database": chiavi e descrizione di ogni tabella
DB.meta = {
  utente: { tipo: 'Entità', pk: ['id_utente'], fk: [] },
  profilo: { tipo: 'Entità debole', pk: ['id_utente', 'nome_profilo'], fk: ['id_utente'] },
  piano: { tipo: 'Entità', pk: ['id_piano'], fk: [] },
  abbonamento: { tipo: 'Entità', pk: ['id_abbonamento'], fk: ['id_utente', 'id_piano'] },
  pagamento: { tipo: 'Entità', pk: ['id_pagamento'], fk: ['id_abbonamento'] },
  contenuto: { tipo: 'Entità', pk: ['id_contenuto'], fk: [] },
  film: { tipo: 'Entità debole (È_UN_FILM)', pk: ['id_contenuto'], fk: ['id_contenuto'] },
  serie: { tipo: 'Entità debole (È_UNA_SERIE)', pk: ['id_contenuto'], fk: ['id_contenuto'] },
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

