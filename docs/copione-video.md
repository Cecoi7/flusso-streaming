# Copione del video tutorial (da leggere sopra il video)

Il video `docs/Lanterna-video-sottotitoli.mp4` è muto e ha i sottotitoli: registra la tua voce leggendo le frasi qui sotto quando compaiono. I tempi sono minuto:secondo. Durante i cartelli dei capitoli e la chiusura puoi stare zitto o dire il titolo.

Durata totale: 4 minuti e 25 secondi. Lo stesso testo con i tempi precisi è nel file `docs/Lanterna-video-sottotitoli.srt` (si apre con il Blocco note).

**0:00 — Titolo** (nessuna frase)

- `0:04` Ciao, questo è Lanterna, il mio progetto di database per la 5G.
- `0:09` È una piattaforma di streaming con quasi 2.000 film e 4 serie TV in italiano, gratis e legali,
- `0:16` presi dai canali YouTube ufficiali delle case di distribuzione.
- `0:21` Ho progettato il database con il modello Entità/Relazioni e poi ho costruito un'app
- `0:27` installabile che usa quei dati.

**0:29 — Capitolo 1 · Il diagramma E/R** (nessuna frase)

- `0:32` Partiamo dal diagramma E/R.
- `0:35` Il database ha 13 entità.
- `0:37` Al centro c'è CONTENUTO, cioè il catalogo.
- `0:41` È una generalizzazione totale ed esclusiva:
- `0:45` ogni contenuto è un FILM oppure una SERIE.
- `0:48` Gli attributi comuni stanno nel padre, come titolo, anno e canale;
- `0:54` quelli specifici nelle figlie, come la durata del film.
- `0:59` La serie è composta dai suoi EPISODI.
- `1:02` Il database non contiene i video, ma il loro codice, nell'attributo id_video.

- `1:08` Ci sono 4 relazioni molti a molti:
- `1:11` CLASSIFICATO, tra contenuto e genere;
- `1:15` PARTECIPA, tra persona e contenuto, con il ruolo;
- `1:19` CONTIENE, tra playlist e contenuto, con la posizione;
- `1:23` VALUTA, tra profilo e contenuto, con il voto da 1 a 5.
- `1:27` Poi c'è l'UTENTE, che sottoscrive gli ABBONAMENTI a un PIANO e li paga ogni mese.
- `1:34` Dentro l'account ci sono i PROFILI:
- `1:37` il profilo è l'entità debole, perché si identifica con l'utente più il nome del profilo.
- `1:44` Infine la RIPRODUZIONE registra chi ha guardato cosa, quando e fino a che punto.

**1:50 — Capitolo 2 · L'app** (nessuna frase)

- `1:53` Adesso l'app.
- `1:54` Dopo l'accesso scelgo il profilo.
- `1:58` Quanti profili si possono creare dipende dal piano:
- `2:02` 1 con il piano Gratis, fino a 5 con il Premium.

- `2:06` Nella home c'è il banner, poi «Continua a guardare», che viene dalla tabella RIPRODUZIONE,
- `2:13` la Top 10 e le righe per genere.
- `2:16` Con i piani Standard e Premium si sbloccano gli esclusivi:
- `2:20` i classici dell'Internet Archive, senza pubblicità.

- `2:24` Questa è la scheda di una serie:
- `2:27` le stagioni e gli episodi, cioè la relazione COMPOSTA_DA,
- `2:31` con il segno «visto» sugli episodi già guardati.

- `2:35` Premo un episodio e parte il video vero, dentro Lanterna.
- `2:40` Ogni 10 secondi l'app salva nella tabella RIPRODUZIONE il punto raggiunto,
- `2:46` così «Continua a guardare» riparte da lì.
- `2:49` Alla fine parte da solo l'episodio successivo.

- `2:53` Nella scheda di un film ci sono le scene, che fanno partire il film da quel punto,
- `2:59` e le persone con il loro ruolo.
- `3:02` Tocco un attore e vedo tutti i suoi film: è la relazione PARTECIPA.

- `3:07` La ricerca trova i titoli per nome, attore, regista, genere o canale, mentre scrivo.

- `3:16` Nell'account ci sono i dati dell'utente, il piano attivo,
- `3:20` lo storico degli abbonamenti e i pagamenti.

**3:24 — Capitolo 3 · Database e SQL** (nessuna frase)

- `3:27` Nella sezione Database si vedono le 17 tabelle dello schema logico,
- `3:32` con le chiavi primarie ed esterne e i dati veri dell'app.

- `3:37` Nel SQL Lab posso scrivere query vere.
- `3:40` Il motore l'ho scritto da zero in JavaScript:
- `3:44` legge la query, ne costruisce la struttura e la esegue sulle tabelle, con JOIN, GROUP BY,
- `3:51` HAVING e subquery.
- `3:53` Qui cerco tutti i film di un attore, e qui gli esclusivi senza pubblicità.

- `3:59` Nelle statistiche ogni numero e ogni grafico è il risultato di una query.

- `4:05` Lanterna è una PWA: si installa su telefono e computer.
- `4:11` Il codice, il diagramma E/R e i documenti sono su GitHub.
- `4:16` Grazie per l'attenzione!

**4:19 — Chiusura** (nessuna frase)

## Come registrare la voce

1. Apri il video con l'app **Clipchamp** di Windows (è già installata) e trascinalo nella linea del tempo.
2. Premi **Registra** → **Registrazione audio**, oppure registra con il telefono e importa il file audio.
3. Leggi seguendo i sottotitoli, con calma: ogni frase resta sullo schermo abbastanza a lungo.
4. Esporta in 1080p o 720p e consegna il file su Classroom.
