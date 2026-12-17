# Copione del video tutorial (da leggere sopra il video)

Il video `docs/Lanterna-video-social.mp4` è muto e ha i sottotitoli: registra la tua voce leggendo le frasi qui sotto quando compaiono. I tempi sono minuto:secondo. Durante i cartelli (titolo, capitoli, chiusura) non c'è niente da leggere.

Durata totale: 4 minuti e 23 secondi. Gli stessi tempi, al decimo di secondo, sono nel file `docs/Lanterna-social-sottotitoli.srt` (si apre con il Blocco note).

**0:00 — Titolo** (niente da leggere)

- `0:03` Ciao, questo è Lanterna, il mio progetto di database per la 5G.
- `0:08` È una piattaforma di streaming con quasi 2.000 film e 4 serie TV in italiano, gratis e legali,
- `0:15` presi dai canali YouTube ufficiali delle case di distribuzione.
- `0:19` Ho progettato il database con il modello Entità/Relazioni e poi ho costruito un'app
- `0:25` installabile che usa quei dati.

**0:28 — Capitolo 1 · Il diagramma E/R** (niente da leggere)

- `0:31` Partiamo dal diagramma E/R, fatto con buildER.
- `0:35` Il database ha 13 entità.
- `0:37` Il cuore è CONTENUTO, cioè il catalogo.
- `0:40` È una generalizzazione totale ed esclusiva:
- `0:44` ogni contenuto è un FILM oppure una SERIE.
- `0:48` Gli attributi comuni stanno nel padre, come titolo, anno e canale;
- `0:53` quelli specifici nelle figlie, come la durata del film.
- `0:57` La serie è composta dai suoi EPISODI.
- `1:00` Il database non contiene i video, ma il loro codice, nell'attributo id_video.

- `1:07` Ci sono 4 relazioni molti a molti:
- `1:10` CLASSIFICATO, tra contenuto e genere;
- `1:13` PARTECIPA, tra persona e contenuto, con il ruolo;
- `1:17` CONTIENE, tra playlist e contenuto, con la posizione;
- `1:22` VALUTA, tra profilo e contenuto, con il voto da 1 a 5.
- `1:26` Poi c'è l'UTENTE, che sottoscrive gli ABBONAMENTI a un PIANO e li paga ogni mese.
- `1:32` Dentro l'account ci sono i PROFILI:
- `1:35` il profilo è l'entità debole, perché si identifica con l'utente più il nome del profilo.
- `1:42` Infine la RIPRODUZIONE registra chi ha guardato cosa, quando e fino a che punto.

**1:49 — Capitolo 2 · L'app** (niente da leggere)

- `1:51` Adesso l'app.
- `1:53` Dopo l'accesso scelgo il profilo.
- `1:56` Quanti profili si possono creare dipende dal piano:
- `2:00` 1 con il piano Gratis, fino a 5 con il Premium.

- `2:05` Nella home c'è il banner, poi «Continua a guardare», che viene dalla tabella RIPRODUZIONE,
- `2:11` la Top 10 e le righe per genere.
- `2:14` Con i piani Standard e Premium si sbloccano gli esclusivi:
- `2:19` i classici dell'Internet Archive, senza pubblicità.

- `2:23` Questa è la scheda di una serie:
- `2:26` le stagioni e gli episodi, cioè la relazione COMPOSTA_DA,
- `2:30` con il segno «visto» sugli episodi già guardati.

- `2:34` Premo un episodio e parte il video vero, dentro Lanterna.
- `2:39` Ogni 10 secondi l'app salva nella tabella RIPRODUZIONE il punto raggiunto,
- `2:44` così «Continua a guardare» riparte da lì.
- `2:48` Alla fine parte da solo l'episodio successivo.

- `2:52` Nella scheda di un film ci sono le scene, che fanno partire il film da quel punto,
- `2:58` e le persone con il loro ruolo.
- `3:01` Tocco un attore e vedo tutti i suoi film: è la relazione PARTECIPA.

- `3:06` La ricerca trova i titoli per nome, attore, regista, genere o canale, mentre scrivo.

- `3:15` Nell'account ci sono i dati dell'utente, il piano attivo,
- `3:20` lo storico degli abbonamenti e i pagamenti.

**3:23 — Capitolo 3 · Database e SQL** (niente da leggere)

- `3:26` Nella sezione Database si vedono le 17 tabelle dello schema logico,
- `3:31` con le chiavi primarie ed esterne e i dati veri dell'app.

- `3:36` Nel SQL Lab posso scrivere query vere.
- `3:39` Il motore l'ho scritto da zero in JavaScript:
- `3:43` legge la query, ne costruisce la struttura e la esegue sulle tabelle, con JOIN, GROUP BY,
- `3:50` HAVING e subquery.
- `3:52` Qui cerco tutti i film di un attore, e qui gli esclusivi senza pubblicità.

- `3:58` Nelle statistiche ogni numero e ogni grafico è il risultato di una query.

- `4:05` Lanterna è una PWA: si installa su telefono e computer.
- `4:10` Il codice, il diagramma E/R e i documenti sono su GitHub.
- `4:15` Grazie per l'attenzione!

**4:18 — Chiusura** (niente da leggere)

## Come registrare la voce

1. Fai partire il video sul computer e registra con il telefono, leggendo le frasi quando compaiono. Va bene anche a pezzi, un capitolo per volta.
2. Parla con calma: ogni frase resta sullo schermo abbastanza a lungo.
3. Manda i file audio a Claude: li monta lui sul video e sistema i tempi.
