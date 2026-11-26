# 🎬 Flusso — piattaforma di streaming

Progetto individuale di **Informatica · classe 5G** — *Progettare un database* (prof. Buccino).
**Tema B: Piattaforma di streaming** (film e serie TV che si guardano davvero).

👉 **App online:** `https://TUO-UTENTE.github.io/flusso-streaming/` *(sostituisci TUO-UTENTE)*

Flusso è una PWA (Progressive Web App) installabile su telefono e PC. Mostra i dati di un database
progettato con il modello **Entità/Relazioni**: utenti, profili, abbonamenti, pagamenti, catalogo
(film / serie, con i video veri), episodi, generi, persone, playlist, riproduzioni e valutazioni.

![Diagramma E/R](docs/er-diagram.png)

## Requisiti del progetto

| Richiesto | In Flusso |
|---|---|
| Almeno 10 entità | **13** entità |
| Almeno 2 relazioni N:M | **4**: CLASSIFICATO, PARTECIPA, CONTIENE, VALUTA |
| 1 generalizzazione | CONTENUTO → FILM / SERIE (totale, esclusiva) |
| 1 entità debole | **PROFILO** (dipende da UTENTE: chiave = utente + nome_profilo) |
| App PWA con almeno 3 pagine | 10 pagine: Profili, Home, Dettaglio, Ricerca, Playlist, Attività, Account, Persona, Database, E/R |

## Pagine dell'app

| Pagina | Cosa mostra | Entità/relazioni usate |
|---|---|---|
| **Chi sta guardando?** | scelta del profilo | UTENTE, PROFILO (debole), POSSIEDE |
| **Home** (elenco) | catalogo, "continua a guardare", novità, più votati, generi | CONTENUTO, RIPRODUZIONE, VALUTA, GENERE |
| **Dettaglio** | scheda del contenuto, episodi, cast, voto, aggiungi a playlist | FILM/SERIE, EPISODIO, PARTECIPA, CLASSIFICATO, VALUTA, CONTIENE |
| **Cerca** | ricerca per titolo/persona/episodio + filtri tipo, genere, anno, età | CONTENUTO, PERSONA, GENERE |
| **Playlist** | playlist del profilo e pubbliche, riordino e rimozione | PLAYLIST, CONTIENE, CREA |
| **Cronologia** | storico delle riproduzioni con dispositivo | RIPRODUZIONE, EFFETTUA, RIPRODUCE |
| **Account** | dati utente, profili, abbonamento, storico, pagamenti, piani | UTENTE, ABBONAMENTO, PIANO, PAGAMENTO |
| **Database** | tutte le tabelle con chiavi PK/FK | tutte |
| **E/R** | il diagramma e l'elenco delle relazioni con cardinalità | — |

Cosa si può fare:
- premere ▶ su un film o un episodio: parte il **video vero** e alla chiusura viene **inserita una riga nella tabella
  RIPRODUZIONE** con i secondi guardati (visibile in *Cronologia*, *Database* e *SQL Lab*);
- dare un voto da 1 a 5 stelle (relazione **VALUTA**);
- creare playlist e aggiungere/spostare/rimuovere contenuti (relazione **CONTIENE**);
- i profili **bambino** vedono solo contenuti con classificazione T, 7+ e 12+.

Le modifiche vengono salvate nel browser (localStorage); i dati di partenza sono in `js/data.js`.

## Diagramma E/R in buildER

Lo schema è disposto **a orbite**: CONTENUTO al centro, le relazioni dirette sul primo anello, le entità collegate sul
secondo, utenti/abbonamenti/pagamenti sugli anelli esterni. Nessun nodo o etichetta si sovrappone.

- **[buildER](https://signortynam.github.io/buildER/)**: *Importa/Esporta → Importa schema (.erschema)* e scegli
  `docs/flusso-orbite.erschema` (posizioni già pronte; buildER lo segnala come "Diagramma valido").
  *Non premere* **Organizza** se vuoi tenere la disposizione a orbite: quel tasto rimette il layout automatico di buildER.
- Versione testuale (ERS) senza posizioni: `docs/flusso.ers` (pannello **Code**).
- Nell'app la pagina **E/R** mostra lo stesso schema con zoom (rotellina, pulsanti, doppio clic) e trascinamento.

## ❓ Guide animate "Guarda come si fa"

Il pulsante **?** in alto (o *Come funziona* in fondo alla pagina) apre 6 guide animate: scegliere il profilo,
guardare un titolo, dare un voto, aggiungere a una playlist, cercare, provare una query nel SQL Lab. In ogni guida un
cursore finto si muove su un'interfaccia in miniatura (stessi colori, copertine e dati dell'app), un alone pulsante
evidenzia il pulsante giusto, un'onda simula il clic e compare il risultato; ogni passo ha la sua didascalia e la
scena si ripete in loop (8–10 secondi). La guida del SQL Lab esegue davvero la query con il motore `js/sql.js`.
Le guide partono da sole al primo accesso (si possono saltare) e si aprono su quella adatta alla pagina in cui sei.
Sono fatte in HTML/CSS/JS (`js/guide.js`), senza video. Con **riduci movimento** ogni guida diventa una sequenza di
fotogrammi statici con didascalia. `?noguide` nell'indirizzo ne disattiva l'apertura automatica.

## ⌨️ SQL Lab — un motore SQL scritto da zero

`js/sql.js` è un piccolo database engine in JavaScript, senza librerie: **tokenizer → parser → esecutore**.
Nella pagina **SQL Lab** si scrivono query vere che vengono eseguite sulle 17 tabelle dell'app, compresi i dati
creati usando Flusso (riproduzioni, voti, playlist): guardi un episodio, riesegui la query e la riga nuova c'è.

Supporta `SELECT [DISTINCT]`, `FROM` con alias, `JOIN` / `LEFT JOIN` / prodotto cartesiano, `WHERE`,
`GROUP BY` (anche su alias), `HAVING`, `ORDER BY` (anche per alias o posizione), `LIMIT … OFFSET`,
`COUNT/SUM/AVG/MIN/MAX` (anche `COUNT(DISTINCT …)`), subquery `IN`, `EXISTS` e scalari (anche correlate),
`CASE WHEN`, `LIKE`, `BETWEEN`, `IS NULL`, `||` e le funzioni `ROUND, UPPER, LOWER, LENGTH, COALESCE, IFNULL,
ABS, YEAR, MONTH, SUBSTR, CONCAT, NOW`. Gestisce i `NULL` come in SQL (logica a tre valori) e segnala gli errori
in italiano (tabella inesistente, colonna ambigua, aggregazione nel WHERE…) sottolineando il punto esatto.
È in sola lettura: `INSERT/UPDATE/DELETE` vengono rifiutati.

14 query d'esempio spiegate (anche come si costruisce l'indirizzo di ogni video): generalizzazione, N:M, entità debole, GROUP BY + HAVING, LEFT JOIN, NOT EXISTS,
subquery scalari, CASE…

## 📊 Statistiche

Numeri chiave e grafici animati (incassi mensili, minuti per genere, titoli più votati, dispositivi).
**Ogni grafico è una query**: il pulsante "Query" la mostra e "Apri nel SQL Lab" la esegue e la rende modificabile.

## 🔐 Account, login e profili (come in una vera app di streaming)

All'apertura Flusso chiede di **accedere** con email e password.

- **Account di prova:** `marco.rossi@example.com`, `laura.verdi@example.com`, `ahmed.benali@example.com` · password `flusso` · il profilo di Marco è bloccato con il PIN `1234`.
- **Registrati:** 4 passi con barra di avanzamento: email e password (con indicatore di sicurezza), scelta del piano, pagamento **simulato** (si sceglie solo il metodo: nessun dato della carta, nessun addebito), profili della famiglia.
- La password non è mai salvata in chiaro: si salva l'impronta **SHA-256** nella colonna `password_hash`.
- L'account creato diventa una riga vera in **UTENTE**, **PROFILO**, **ABBONAMENTO** e **PAGAMENTO**: si vede in *Database* e si interroga in *SQL Lab*.
- **Chi vuole guardare Flusso?** mostra solo i profili del tuo account. Con *Gestisci profili* scegli l'**immagine** di ogni profilo (16 avatar o una tua foto, ritagliata a 160×160) ed elimini quelli creati da te. *Aggiungi profilo* crea un profilo, anche Bambini o con PIN.
- **Account:** puoi cambiare piano (chiude l'abbonamento attuale e ne apre uno nuovo, con il suo pagamento) e uscire. *Ricordami* tiene l'accesso anche dopo aver chiuso il browser.
- Tutto è salvato nel browser (localStorage): è una simulazione didattica senza server.
- **#/benvenuto** è la pagina di presentazione del servizio, con il muro di locandine che scorre e le domande frequenti.
## 🎞️ Video veri: streaming gratuito dall'Internet Archive

Il catalogo è **vero**: 17 film e 3 serie (30 episodi) di **pubblico dominio**, più i cortometraggi della Blender
Foundation con licenza **Creative Commons BY**. I video si guardano davvero, gratis e legalmente, in streaming
dall'[Internet Archive](https://archive.org) (archivio digitale senza scopo di lucro, nessun account né chiave richiesti).

- Il database non contiene i video ma **dove trovarli**: CONTENUTO.id_archivio (l'oggetto su archive.org) +
  FILM.file_video / EPISODIO.file_video → https://archive.org/download/{id_archivio}/{file_video}.
- Toccando ▶ si apre il **player** (comandi del browser: pausa, avanzamento, volume, schermo intero). Chiudendolo viene
  inserita una riga in **RIPRODUZIONE** con i **secondi guardati davvero**; "Continua a guardare" e il pulsante
  *Riprendi* ripartono da lì. Alla fine di un episodio si passa al **successivo**.
- **Scene**: nella scheda di un film ci sono 6 fotogrammi veri (le miniature che l'Internet Archive genera dai video,
  lette con la sua API pubblica /metadata): toccandone uno il film parte da quel punto. Gli episodi mostrano un
  fotogramma del proprio video.
- Su computer, nel banner e nell'anteprima al passaggio del mouse parte il **video vero senza audio** (pulsante 🔇/🔊).
- **Locandine** vere da Wikimedia Commons, scaricate e compresse nel progetto (`img/locandine`, ~45 KB l'una): compaiono subito e funzionano anche offline; se una manca resta una copertina generata
  (js/arte.js). Le persone (registi e attori reali) sono mostrate con le iniziali.
- Se il video non si carica (rete lenta) il player lo dice e offre *Riprova* o il link alla pagina su archive.org.
- Utenti, profili, abbonamenti, voti e riproduzioni di partenza sono inventati. I ritratti dei profili vengono da
  randomuser.me e DiceBear; se non caricano resta l'emoji del profilo.

## Animazioni

Intro all'apertura (una volta per sessione, clic per saltarla) · skeleton durante il caricamento · banner con dissolvenza
e lento zoom · caroselli con frecce e indicatore di pagina · card che si espande in un'anteprima con pulsanti al passaggio
del mouse · transizioni tra le pagine (View Transitions API) con la card che si ingrandisce nella locandina della scheda ·
comparsa degli elementi durante lo scroll · barra in alto che si riempie scorrendo.
In più (`js/effetti.js`): barra rossa di avanzamento della pagina · parallasse del banner · pallini del banner che si
riempiono · numeri della Top 10 che salgono · riflesso di luce sulle card · inclinazione 3D di locandine, generi e
numeri chiave · onda al clic sui pulsanti · esplosione di stelle quando voti o aggiungi a una playlist · numeri che
contano · **🎲 Sorprendimi** (slot machine di locandine che sceglie un titolo a caso; tasto **S**) · tasto **/** per cercare.
Si animano solo `transform` e `opacity`; con **riduci movimento** attivo nel sistema le animazioni sono disattivate.

## Struttura del repository

```
index.html              pagina principale dell'app
manifest.webmanifest    manifest PWA (nome, icone, colori)
sw.js                   service worker (funziona offline)
css/style.css           grafica
js/data.js              i dati: un array per ogni tabella del database
js/arte.js              copertine generate (SVG) per ogni titolo
js/sql.js               motore SQL (tokenizer, parser, esecutore)
js/effetti.js           effetti extra: parallasse, 3D, particelle, Sorprendimi, ingressi in sequenza
js/guide.js             guide animate "Guarda come si fa"
presentazione.html      presentazione del progetto con voce e sottotitoli
js/app.js               pagine, ricerca, player, playlist, animazioni
icons/                  icone dell'app
docs/
  01-descrizione-tema.md    descrizione del tema ed entità candidate
  02-entita-attributi.md    entità, attributi (tipo, chiave, obbligatorio/opzionale), relazioni
  er-diagram.svg / .png     diagramma E/R
  flusso-orbite.erschema    diagramma E/R a orbite da importare in buildER
  flusso.ers                diagramma E/R in testo ERS (pannello Code di buildER)
  schema.sql                schema logico in SQL (MySQL)
  Flusso-progetto.pdf       documento finale
  copione-video.md          traccia del video tutorial
  screenshot/               schermate dell'app
```

## Come pubblicarla su GitHub Pages

1. Crea un repository pubblico chiamato `flusso-streaming` su github.com.
2. *Add file → Upload files* e trascina **tutto il contenuto** della cartella (non la cartella stessa).
3. *Settings → Pages → Branch: `main`, cartella `/ (root)` → Save*.
4. Dopo 1-2 minuti l'app è su `https://TUO-UTENTE.github.io/flusso-streaming/`.
5. Su telefono: apri il link in Chrome → menu ⋮ → *Installa app* (su iPhone: Safari → Condividi → *Aggiungi alla schermata Home*).

## Provarla sul PC

Il service worker funziona solo via http, quindi non basta aprire `index.html` con doppio clic. Dalla cartella del progetto:

```bash
python -m http.server 8000
```

poi apri `http://localhost:8000`.

---
Film e serie: pubblico dominio o Creative Commons (Blender Foundation), video dall'Internet Archive, locandine da Wikimedia Commons. Utenti, profili e dati di utilizzo sono **inventati**. Progetto scolastico.
