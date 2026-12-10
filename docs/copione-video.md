# Copione del video tutorial (3–5 minuti)

Registra lo schermo con **Win + Alt + R** (Xbox Game Bar) oppure con OBS. Parla con calma: le parti tra
[parentesi] sono cosa fare sullo schermo. Account di prova: `marco.rossi@example.com`, password `lanterna`,
PIN del profilo Marco `1234`.

---

### 1. Introduzione (20 s)
[Pagina di accesso di Lanterna, con il muro di locandine dietro]
> Ciao, sono ___ della 5G. Il mio progetto si chiama **Lanterna**: è una piattaforma di streaming con
> 1.905 film e 4 serie TV in italiano, gratis e legali, presi dai canali YouTube ufficiali delle case di
> distribuzione. Ho progettato il database con il modello E/R e poi ho costruito un'app PWA che mostra
> i dati organizzati secondo le mie entità.

### 2. Il diagramma E/R (90 s)
[Menu del profilo → **Database e SQL** → scheda **Schema E/R**, ingrandisci il diagramma]
> Il database ha **13 entità**. Al centro c'è **CONTENUTO**, il catalogo. Usa una **generalizzazione
> totale ed esclusiva**: ogni contenuto è o un **FILM** o una **SERIE**. Gli attributi comuni stanno nel
> padre, per esempio titolo, anno e canale YouTube; quelli specifici nelle figlie: il film ha la durata
> e il codice del video. La serie ha i suoi **EPISODI**, collegati con la relazione COMPOSTA_DA.
> Il database non contiene i video, ma il loro codice su YouTube.
>
> Ci sono **quattro relazioni molti a molti**: CLASSIFICATO tra contenuto e genere; PARTECIPA tra
> persona e contenuto, con l'attributo ruolo, regista o attore; CONTIENE tra playlist e contenuto, con
> la posizione; e VALUTA tra profilo e contenuto, con il voto da 1 a 5.
>
> Poi c'è l'**UTENTE**, cioè l'account che paga. Sottoscrive nel tempo uno o più **ABBONAMENTI**, ognuno
> di un **PIANO**, e ogni abbonamento ha i suoi **PAGAMENTI** mensili. Dentro un account ci sono i
> **PROFILI**: il profilo è l'**entità debole**, perché si identifica con l'id dell'utente più il nome
> del profilo. Quanti profili si possono creare lo decide il piano, con l'attributo profili_max.
> Infine la **RIPRODUZIONE** registra chi ha guardato cosa, quando e da quale dispositivo.

### 3. Come si usa l'app (100 s)
[Accedi e scegli il profilo **Marco**]
> Faccio l'accesso e scelgo un profilo. Nella **home** c'è il banner con il film del momento, "Continua
> a guardare", che viene dalla tabella RIPRODUZIONE, la Top 10 e le righe per genere.

[Apri **Serie TV** → **Queen of Swords**]
> Nella pagina di **dettaglio** vedo i dati del contenuto e della sua sottoclasse: per una serie le
> stagioni e gli episodi; i generi e le persone con il loro ruolo.

[Premi su un episodio, guarda qualche secondo, premi "Episodio successivo", poi chiudi con ‹]
> Se avvio un episodio parte il **video vero**, con il lettore ufficiale di YouTube ma dentro Lanterna.
> Viene inserita una riga in RIPRODUZIONE, e l'episodio risulta "Visto".

[Tocca il nome di un attore, per esempio **Franco Nero** nella scheda di *Texas addio*]
> Ogni attore ha la sua pagina con tutti i suoi film: è la relazione PARTECIPA.

[Clicca le stelle, poi "La mia lista"]
> Posso votare, che è la relazione VALUTA, e aggiungere il titolo a una playlist, cioè CONTIENE.

[Pagina **Cerca**, scrivi "Totò"]
> La **ricerca** trova per titolo, attore, regista, genere o canale.

[Pagina **Account**]
> In **Account** ci sono i dati dell'utente, il piano attivo, lo storico degli abbonamenti e i pagamenti.
> Se cambio piano, cambia anche il numero di profili che posso creare.

[Cambia profilo e scegli **Sofia** (bambino)]
> Un profilo bambino vede solo i titoli adatti, con classificazione T o 7+.

### 4. Il database dentro l'app (40 s)
[Scheda **Tabelle**, poi **SQL Lab**: esegui "Gli episodi di una serie" e "I film di un attore"]
> Nella sezione Database si vedono le **17 tabelle** dello schema logico con i dati veri. Nel **SQL Lab**
> posso scrivere query SQL vere: il motore l'ho scritto in JavaScript e lavora sui dati dell'app.
> Le **Statistiche** sono grafici calcolati con le query.

### 5. Chiusura (15 s)
[Mostra l'icona "Installa" o l'app installata sul telefono]
> Lanterna è una PWA: si installa su telefono e computer. Il codice, il diagramma E/R e i documenti sono
> su GitHub. Grazie!
