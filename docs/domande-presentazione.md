# Ripasso per la presentazione e il mini-E/R

Domande che il prof può fare, con una risposta breve da dire a voce.

## Il modello
**Quante entità ci sono e quali?**
13: UTENTE, PROFILO, PIANO, ABBONAMENTO, PAGAMENTO, CONTENUTO, FILM, SERIE, EPISODIO, GENERE, PERSONA, PLAYLIST, RIPRODUZIONE.

**Quali sono le entità deboli e perché?**
PROFILO: non ha una chiave sua, si identifica con id_utente (preso da UTENTE con la relazione identificante POSSIEDE) più nome_profilo. Così due account diversi possono avere entrambi un profilo "Marco".
FILM e SERIE: non hanno una chiave propria, si riconoscono dal CONTENUTO a cui sono collegati (relazioni 1:1 È_UN_FILM ed È_UNA_SERIE).

**Come hai collegato film e serie al catalogo?**
Senza generalizzazione: il diagramma usa solo entità, relazioni e attributi. In CONTENUTO ci sono i dati comuni (titolo, anno, canale, esclusivo). I dati che ha solo un film (durata_min, id_video) stanno in FILM, quelli di una serie (stato) in SERIE. Due relazioni 1:1, È_UN_FILM ed È_UNA_SERIE, le collegano a CONTENUTO. Un contenuto è collegato a un film oppure a una serie, mai a tutti e due: è un vincolo scritto a parte.

**Come hai tradotto È_UN_FILM ed È_UNA_SERIE nello schema logico?**
Le tabelle film e serie hanno come chiave id_contenuto, che è insieme chiave primaria e chiave esterna verso contenuto. Non ho messo tutto in contenuto perché film e serie hanno attributi diversi, e così le relazioni (CLASSIFICATO, PARTECIPA, CONTIENE, VALUTA, RIPRODUCE) restano collegate a una tabella sola.

**Quali sono le relazioni N:M e che attributi hanno?**
- CLASSIFICATO: contenuto–genere, senza attributi.
- PARTECIPA: persona–contenuto, con ruolo (regista o attore) e personaggio.
- CONTIENE: playlist–contenuto, con posizione e data_aggiunta.
- VALUTA: profilo–contenuto, con voto (1–5) e data.
Nello schema logico ognuna diventa una tabella con le chiavi delle due entità.

**Perché EPISODIO non è un'entità debole?**
Perché ha già un codice suo, id_episodio, che basta a riconoscerlo. La serie si trova con COMPOSTA_DA. Ho messo anche il vincolo UNIQUE (id_serie, n_stagione, n_episodio).

**Che cardinalità ha RIF_EPISODIO e perché?**
RIPRODUZIONE (0,1): una riproduzione ha un episodio solo se il contenuto è una serie; per i film non c'è. Per questo nelle query serve il LEFT JOIN.

**Quante tabelle ha lo schema logico?**
17: le 13 entità più le 4 relazioni N:M. Le relazioni 1:N diventano chiavi esterne nella tabella dal lato N.

**C'è un attributo derivato?**
num_stagioni di SERIE: non si salva, si calcola con MAX(n_stagione) sugli episodi.

**Quali vincoli non si vedono nel diagramma?**
Un solo abbonamento attivo per utente; profili al massimo PIANO.profili_max; i profili bambino vedono solo T e 7+; gli esclusivi solo con Standard o Premium; il voto va da 1 a 5.

## L'app
**Da dove vengono i film? È legale?**
Dai canali YouTube ufficiali di chi ha i diritti (Minerva Pictures, Eagle Pictures, Plaion, CG Entertainment, Videa, FilmIsNow, Yamato Video), solo video che il canale permette di mostrare in altri siti. Gli esclusivi sono film di pubblico dominio dell'Internet Archive.

**Il database contiene i video?**
No, solo dove trovarli: id_video è il codice del video su YouTube (o il percorso su archive.org per gli esclusivi).

**Come fa "Continua a guardare" a ricordare il punto?**
Quando apri un titolo l'app inserisce una riga in RIPRODUZIONE e ogni 10 secondi aggiorna secondi_riprodotti con il punto che il lettore le comunica. Il pulsante Riprendi riparte da lì.

**Dove vengono salvati i dati?**
Nel browser (localStorage): l'app non ha un server. Restano dopo la chiusura, ma solo su quel dispositivo.

**Cos'è il SQL Lab?**
Un motore SQL che ho scritto in JavaScript (js/sql.js): legge la query, ne costruisce la struttura e la esegue sulle tabelle dell'app. Supporta JOIN, LEFT JOIN, GROUP BY, HAVING, ORDER BY, LIMIT, subquery e CASE.

**Cos'è una PWA?**
Un sito che si installa come un'app: ha un manifest (nome, icone, colori) e un service worker che salva i file per farlo funzionare anche offline.

## Mini-E/R: come affrontarlo
1. Leggi il testo e sottolinea i nomi (entità) e i verbi (relazioni).
2. Per ogni entità scrivi la chiave e 3–4 attributi, segnando gli opzionali (0,1).
3. Per ogni relazione scrivi le due cardinalità (min,max) chiedendoti "un X quanti Y può avere, almeno e al massimo?".
4. Cerca se c'è un'entità senza chiave propria: è un'entità debole, con il doppio rettangolo.
5. Le N:M con dati propri (voto, quantità, data) hanno attributi sulla relazione.
