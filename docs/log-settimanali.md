# Log settimanali

> Un log per ogni venerdì. Controlla che corrisponda a quello che hai fatto davvero e correggi dove serve.

**Venerdì 20/11**
Ho scelto il tema B (piattaforma di streaming) e l'ho chiamata Flusso. Ho scritto la descrizione di cosa deve gestire il database e ho individuato le entità candidate (utente, profilo, piano, abbonamento, pagamento, contenuto, film, serie, brano, episodio, genere, persona, playlist, riproduzione).

**Venerdì 27/11**
Ho definito gli attributi di ogni entità con tipo, chiave e obbligatorietà. PROFILO è l'entità debole (dipende da UTENTE) e CONTENUTO è una generalizzazione totale ed esclusiva. Ho tolto la musica (l'entità BRANO), quindi la generalizzazione è CONTENUTO → FILM / SERIE: 13 entità e 17 tabelle. Ho disegnato il diagramma E/R a orbite e scritto lo schema SQL. Ho costruito e pubblicato su GitHub Pages la prima versione dell'app PWA con i film di pubblico dominio dell'Internet Archive, poi l'ho rinominata **Lanterna** con un design in stile Netflix.

**Venerdì 4/12**
Ho cambiato il catalogo: ora sono 1.905 film completi in italiano presi dai canali YouTube ufficiali delle case di distribuzione (Minerva Pictures, Eagle Pictures, Plaion, CG Entertainment, Videa, FilmIsNow) e si guardano dentro l'app. Ho aggiornato il modello: in CONTENUTO l'attributo id_archivio è diventato canale, in FILM ed EPISODIO file_video è diventato id_video (il codice del video su YouTube) e in PIANO l'attributo pubblicita è diventato profili_max (quanti profili può avere l'account).

**Mercoledì 9/12**
Ho rimesso le serie TV (4 serie, 103 episodi doppiati in italiano), così la generalizzazione FILM / SERIE e la relazione COMPOSTA_DA si vedono nell'app. Ho creato PERSONA e PARTECIPA dai nomi di registi e attori (3.614 persone), con una pagina per ogni attore. Ho portato dentro l'app le pagine Database, SQL Lab, Statistiche e Schema E/R. Ho corretto la RIPRODUZIONE: ora salva i secondi guardati davvero e "Continua a guardare" riparte dal punto giusto. Ho aggiornato diagramma E/R, schema SQL, documenti e PDF.

**Giovedì 17/12**
Ho tolto la generalizzazione CONTENUTO → FILM / SERIE, così il diagramma usa solo entità, relazioni e attributi. FILM e SERIE sono diventate entità deboli, collegate a CONTENUTO con due relazioni 1:1 (È_UN_FILM ed È_UNA_SERIE) da cui prendono la chiave id_contenuto. Le tabelle dello schema logico non cambiano. Ho rifatto il diagramma in buildER e ho aggiornato documenti, PDF, presentazione e video.
