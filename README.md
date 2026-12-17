# Lanterna — progetto di database (classe 5G Informatica)

**Lanterna** è una piattaforma di streaming in stile Netflix con **1.905 film e 4 serie TV (103 episodi) completi in italiano**, gratis e legali: arrivano dai canali YouTube ufficiali di chi ne ha i diritti (Minerva Pictures, Eagle Pictures, Plaion Pictures, CG Entertainment, Videa, FilmIsNow, Yamato Video) e si guardano dentro l'app con il lettore ufficiale di YouTube.

Il progetto è nato come **Flusso** (tema B: piattaforma di streaming) ed è stato rinominato Lanterna quando il catalogo è passato ai film in italiano.

👉 **App online:** https://cecoi7.github.io/flusso-streaming/
👉 **Account di prova:** `marco.rossi@example.com` · password `lanterna` · PIN del profilo Marco `1234`

## Cosa c'è in questo repository
| Dove | Cosa |
|---|---|
| `index.html`, `css/`, `js/` | L'app PWA (HTML, CSS e JavaScript puro, senza librerie) |
| `docs/01-descrizione-tema.md` | Descrizione del tema ed elenco delle entità |
| `docs/02-entita-attributi.md` | **Entità e attributi** (tipo, chiave, obbligatorio/opzionale), relazioni e cardinalità, vincoli |
| `docs/er-diagram.svg` / `.png` | **Diagramma E/R** (13 entità), esportato da buildER |
| `docs/lanterna.erschema`, `docs/lanterna.ers` | Il progetto buildER del diagramma (Importa schema) e la versione testuale |
| `docs/schema.sql` | Schema logico MySQL: 17 tabelle con chiavi primarie, esterne e vincoli |
| `docs/Lanterna-progetto.pdf` | **Documento PDF** del progetto: E/R e come si legge, entità e attributi, relazioni e cardinalità, schema logico, codice SQL, schermate |
| `docs/Lanterna-video-social.mp4` | **Video tutorial** (4 min 23 s, orizzontale, stile social) muto con i sottotitoli, da doppiare: cosa fa l'app, come si usa, com'è fatto il diagramma E/R. Sottotitoli anche in `.srt` |
| `presentazione.html` | Presentazione per la classe (si apre nel browser, frecce per scorrere) |
| `docs/copione-video.md`, `docs/log-settimanali.md` | Copione del video con i tempi di ogni frase, e log del venerdì |
| `docs/domande-presentazione.md` | Ripasso: domande possibili sul modello e sull'app, con le risposte |

## Il modello
- **13 entità:** UTENTE, PROFILO (*debole*), PIANO, ABBONAMENTO, PAGAMENTO, CONTENUTO, FILM e SERIE (*deboli*, collegati a CONTENUTO dalle relazioni 1:1 È_UN_FILM ed È_UNA_SERIE), EPISODIO, GENERE, PERSONA, PLAYLIST, RIPRODUZIONE.
- **4 relazioni N:M:** CLASSIFICATO (contenuto–genere), PARTECIPA (persona–contenuto, con ruolo), CONTIENE (playlist–contenuto, con posizione), VALUTA (profilo–contenuto, con voto).
- Nello schema logico diventano **17 tabelle** (`docs/schema.sql`).

## L'app mostra i dati secondo le entità
| Pagina | Entità e relazioni che usa |
|---|---|
| Accesso, registrazione, **Account** | UTENTE, ABBONAMENTO, PIANO, PAGAMENTO |
| **Chi vuole guardare?** | PROFILO (entità debole); quanti profili si possono creare dipende da PIANO.profili_max |
| **Home**, **Film**, **Serie TV**, **Nuovi e popolari** | CONTENUTO, FILM, SERIE, GENERE (CLASSIFICATO), VALUTA per la Top 10 |
| **Dettaglio** di un titolo | CONTENUTO + FILM o SERIE, EPISODIO (COMPOSTA_DA), PERSONA (PARTECIPA), VALUTA |
| **Pagina di un attore** | PERSONA e tutti i suoi titoli (PARTECIPA) |
| **Lettore** | RIPRODUZIONE: salva i secondi guardati; "Continua a guardare" riparte da lì |
| **Esclusivi** | CONTENUTO.esclusivo: 20 classici dell'Internet Archive solo per Standard e Premium, senza pubblicità |
| **La mia lista** | PLAYLIST, CONTIENE |
| **Cerca** | ricerca per titolo, persona, genere, canale, episodio |
| **Database**, **SQL Lab**, **Statistiche**, **Schema E/R** | le 17 tabelle con i dati veri; un motore SQL scritto da zero (`js/sql.js`) con 15 query d'esempio; grafici calcolati con le query |

Le pagine del database si aprono dal menu del profilo (**Database e SQL**) o dal fondo della pagina.

## Da dove vengono i dati
- **Esclusivi** (`js/esclusivi.js`): 17 film e 3 serie di pubblico dominio della prima versione (Flusso), in streaming dall'Internet Archive con il lettore di Lanterna, senza pubblicità; solo per i piani Standard e Premium.
- **Film** (`js/youtube.js`) e **serie** (`js/serie.js`): generati dall'elenco dei video dei canali ufficiali. Solo video con audio in italiano e che il canale permette di mostrare in altri siti.
- **Persone** (`js/collega.js`): ricavate dai nomi di registi e attori scritti dai canali; ogni nome diventa una riga di PERSONA e ogni coppia persona–titolo una riga di PARTECIPA.
- **Utenti, profili, abbonamenti, pagamenti, voti e playlist d'esempio** (`js/data.js`): inventati.
- Quello che fa chi usa l'app (account nuovi, profili, voti, liste, riproduzioni) viene salvato nel **browser** (localStorage): resta dopo la chiusura, ma solo su quel dispositivo, perché l'app non ha un server.
- Niente siti pirata: la pubblicità che a volte parte dentro un film è quella di YouTube, che ripaga i canali.

## Tecnica
PWA installabile su telefono e computer (manifest + service worker), funziona anche offline tranne i video. Nessuna libreria esterna.
