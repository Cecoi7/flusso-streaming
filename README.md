# Lanterna — il cinema che è di tutti

**Lanterna** è un'app di streaming con **1.905 film completi in italiano, gratuiti e legali**, presi dai canali YouTube ufficiali di chi ne ha i diritti: Minerva Pictures (Film&Clips), Eagle Pictures (Film&More), Plaion Pictures (Moviedome IT), CG Entertainment, Videa e FilmIsNow. Si guardano dentro Lanterna con il lettore ufficiale di YouTube.

👉 **Apri l'app:** **https://cecoi7.github.io/flusso-streaming/**

> La parte "da scuola" del progetto (diagramma E/R, schema SQL, documenti, SQL Lab) è nel repository separato
> **[Cecoi7/flusso-database](https://github.com/Cecoi7/flusso-database)** · online: https://cecoi7.github.io/flusso-database/

## Come si usa
- All'apertura Lanterna chiede di **accedere**. Account di prova: `marco.rossi@example.com` · password `lanterna` (il profilo di Marco ha il PIN `1234`). Oppure **Registrati** in 4 passi.
- **Chi vuole guardare Lanterna?** Scegli il profilo. In *Gestisci profili* cambi l'**immagine** (16 avatar o una tua foto), aggiungi profili (anche Bambini, con PIN) o li elimini. L'immagine si cambia anche dal menu del profilo in alto a destra.
- **🔍 Ricerca** nella barra in alto: i risultati si aggiornano mentre scrivi (titoli, registi, generi, lingue).

## Le funzioni
| | |
|---|---|
| 🏠 **Home** | Banner con anteprima video, *Continua a guardare*, **Top 10 film**, *Nuovi arrivi*, **Per decennio**, **Prossimamente**, una riga per ogni genere, *Top 10 serie*, *Dal mondo* |
| 🎬 **Film / 📺 Serie TV** | Tutto il catalogo con filtri per **lingua**, **genere** e ordine (più visti, più recenti, A-Z) |
| 🔥 **Nuovi e popolari** | Prossimamente (con 🔔 *Ricordamelo* e giorni mancanti), Top 10 film, Top 10 serie, Nuovi arrivi |
| 🧸 **Bambini** | Solo titoli per tutti e 7+, senza horror, thriller o guerra; i profili Bambini vedono solo questi |
| ➕ **La mia lista** | Le tue liste di titoli, riordinabili |
| 🎞️ **I miei film** | La tua raccolta personale: file video dal tuo dispositivo o link diretti a file .mp4/.webm, solo nel tuo browser |
| 🔎 **Dove guardarlo** | Se un film non è su Lanterna, la ricerca ti porta a JustWatch per vedere dove si guarda legalmente |
| ▶ **Player** | Video vero, riprende da dove eri rimasto, episodio successivo, **💬 Audio e sottotitoli** (sottotitoli veri dall'Internet Archive, in varie lingue) |
| 🌐 **Lingua** | Ogni profilo sceglie la lingua di Lanterna (Italiano, English, Français, Español, Deutsch): menu, pulsanti, righe, generi e player cambiano davvero |
| 💳 **Piani** | **Gratis con pubblicità**, Base con pubblicità, Standard, Premium. Con i piani con pubblicità, prima del film partono **spot veri** (pubblicità televisive d'epoca di pubblico dominio) con il conto alla rovescia |

## Da dove vengono i film
- **Video:** solo canali YouTube ufficiali delle case di distribuzione, che permettono di incorporare i loro film in altri siti. Lanterna usa il lettore ufficiale di YouTube (youtube-nocookie.com).
- **Lingua:** solo film con l'audio in italiano (anche film stranieri doppiati).
- **Niente siti pirata** e niente film di RaiPlay: RaiPlay non permette di mostrare i suoi film fuori dal proprio sito.
- Il catalogo (`js/youtube.js`) è generato automaticamente dall'elenco dei video dei canali: titolo, durata, visualizzazioni, descrizione.

## Tecnica
PWA in HTML, CSS e JavaScript puro (nessuna libreria): si installa come un'app e funziona anche offline (i video richiedono internet). Account, profili, liste, voti e cronologia sono salvati nel browser.

Progetto scolastico · classe 5G Informatica.

## Stile
Nero e rosso come le grandi app di streaming. Nome **Lanterna**, dalla lanterna magica, l'antenata del proiettore. Animazioni proprie: intro con la lampada che si accende, alone di luce che segue il mouse nelle pagine di accesso, bordo di luce che gira intorno al piano scelto, riflesso sulla card dell'abbonamento.
