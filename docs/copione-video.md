# Copione del video tutorial (3–5 minuti)

Registra lo schermo con **Win + Alt + R** (Xbox Game Bar) oppure con OBS. Parla con calma: le parti tra
[parentesi] sono cosa fare sullo schermo.

---

### 1. Introduzione — 20 s
[Schermata "Chi sta guardando?"]
> Ciao, sono ___ della 5G. Il mio progetto è **Flusso**, una piattaforma di streaming di film e serie
> TV classici che si guardano davvero, gratis e legalmente. Ho progettato il database con il modello E/R e poi ho costruito un'app PWA che mostra
> i dati organizzati secondo le mie entità.

### 2. Il diagramma E/R — 90 s
[Pagina **E/R**, ingrandisci il diagramma]
> Il database ha **13 entità**. Al centro c'è l'**UTENTE**, cioè l'account che paga. Un utente
> sottoscrive nel tempo uno o più **ABBONAMENTI**, ognuno legato a un **PIANO** (Base, Standard,
> Premium), e ogni abbonamento ha i suoi **PAGAMENTI** mensili.
>
> Dentro un account ci sono da 1 a 5 **PROFILI**. Il profilo è un'**entità debole**: si identifica
> con l'id dell'utente più il nome del profilo, perché due account diversi possono avere entrambi un
> profilo "Marco". Gli **EPISODI** invece hanno un codice proprio e sono collegati alla loro SERIE con la relazione COMPOSTA_DA.
>
> Il catalogo usa una **generalizzazione totale ed esclusiva**: ogni **CONTENUTO** è o un **FILM**,
> o una **SERIE**. Gli attributi comuni stanno nel padre, quelli specifici nelle figlie: per esempio
> il film ha la durata in minuti e il nome del suo file video. Il database non contiene i video, ma
> dove trovarli: l'identificativo sull'Internet Archive più il nome del file.
>
> Ci sono **quattro relazioni molti a molti**: CLASSIFICATO tra contenuto e genere; PARTECIPA tra
> persona e contenuto, con l'attributo ruolo; CONTIENE tra playlist e contenuto, con la posizione;
> e VALUTA tra profilo e contenuto, con il voto da 1 a 5.
>
> Infine la **RIPRODUZIONE** registra chi ha guardato cosa, quando, per quanti secondi e da quale
> dispositivo.

### 3. Come si usa l'app — 100 s
[Scegli il profilo **Marco**]
> Scelgo un profilo. Nella **home** trovo "Continua a guardare", che viene dalle riproduzioni non
> completate, le novità, i più votati — calcolati come media della relazione VALUTA — e i generi.

[Apri **Superman**]
> Nella pagina di **dettaglio** vedo i dati del contenuto e della sua sottoclasse, i generi, le
> persone con il loro ruolo e gli episodi divisi per stagione.

[Premi ▶ su un episodio, guarda qualche secondo, poi chiudi con ‹]
> Se avvio un episodio parte il **video vero**, in streaming dall'Internet Archive. Quando chiudo il
> player viene inserita una nuova riga nella tabella RIPRODUZIONE con i secondi che ho guardato, e
> il pulsante diventa "Riprendi". [Apri un film e tocca una delle **Scene**: il film parte da lì.]

[Clicca le stelle, poi "Aggiungi a playlist"]
> Posso votare e aggiungere il contenuto a una playlist.

[Pagina **Cerca**, scrivi "Keaton", poi usa un filtro]
> La **ricerca** trova per titolo, persona o episodio e si può filtrare per tipo, genere, anno ed età.

[Pagina **Account**]
> In **Account** ci sono i dati dell'utente, l'abbonamento attivo, lo storico e i pagamenti.

[Cambia profilo e scegli **Sofia** (bambino), torna in home]
> Un profilo bambino vede solo contenuti adatti, fino a 12+.

[Pagina **Database**, apri riproduzione]
> Nella pagina **Database** si vedono tutte le tabelle dello schema logico con chiavi primarie ed
> esterne: qui c'è la riproduzione che ho appena creato.

### 4. PWA e GitHub — 20 s
[Mostra il pulsante "Installa" / l'app installata sul telefono]
> L'app è una PWA: si installa su telefono e PC e funziona anche offline. Il codice, il diagramma e
> il README sono pubblicati su GitHub e l'app è online con GitHub Pages.

### 5. Chiusura — 10 s
> Questo era Flusso. Grazie per l'attenzione!
