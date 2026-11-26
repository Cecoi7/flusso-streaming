# Log settimanali

> Da consegnare ogni venerdì. Adatta il testo a quello che hai fatto davvero.

**Venerdì 20/11**
Ho scelto il tema B (piattaforma di streaming) e l'ho chiamata Flusso. Ho scritto la descrizione di cosa deve gestire il database e ho individuato le entità candidate (utente, profilo, piano, abbonamento, pagamento, contenuto, film, serie, brano, episodio, genere, persona, playlist, riproduzione).

**Venerdì 27/11**
Ho definito gli attributi di ogni entità con tipo, chiave e obbligatorietà. Ho deciso che PROFILO è un'entità debole (dipende da UTENTE) e che CONTENUTO è una generalizzazione totale ed esclusiva di FILM, SERIE e BRANO. Ho disegnato la prima versione del diagramma E/R con le cardinalità.

**Venerdì 4/12**
Ho rivisto il diagramma E/R (aggiunto RIF_EPISODIO e gli attributi delle relazioni N:M) e l'ho tradotto nello schema logico SQL. Ho iniziato l'app PWA: dati di esempio, home, pagina di dettaglio e ricerca.

**Mercoledì 9/12** (prima versione online)
Ho completato playlist, attività, account, pagina Database e pagina E/R; ho rifatto la grafica in stile piattaforma di streaming con foto e ho caricato il diagramma su buildER. Ho aggiunto manifest e service worker e pubblicato l'app su GitHub Pages.

**Venerdì 11/12** (versione con video veri)
Ho tolto la musica: l'entità BRANO è sparita e la generalizzazione ora è CONTENUTO → FILM / SERIE (13 entità, 17 tabelle). Ho sostituito i titoli inventati con film e serie veri di pubblico dominio che si guardano gratis dall'Internet Archive: ho aggiunto gli attributi id_archivio (CONTENUTO) e file_video (FILM, EPISODIO) e il player ora riproduce il video vero e salva in RIPRODUZIONE i secondi guardati davvero. Ho aggiornato diagramma E/R, schema SQL, documenti e PDF.
