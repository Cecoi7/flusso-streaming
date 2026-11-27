# Lanterna — il cinema che è di tutti

**Lanterna** è un'app di streaming con **oltre 1300 titoli veri, gratuiti e legali**: film, cortometraggi e serie di pubblico dominio e Creative Commons che si guardano davvero, in streaming dall'[Internet Archive](https://archive.org).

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
| 🏠 **Home** | Banner con anteprima video e luce ambientale del colore del film, *Continua a guardare*, **Top 10 film**, *Nuovi arrivi*, **Per decennio**, **Prossimamente**, una riga per ogni genere, *Top 10 serie*, *Dal mondo* |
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
- **Video:** Internet Archive (raccolte *Feature Films*, *SciFi/Horror*, *Film Noir*, *Silent Films*, cartoni classici e film con licenza pubblico dominio / Creative Commons). Nessun sito pirata.
- **Cortometraggi:** comiche di Chaplin e Keaton (1914-1922), Betty Boop, Popeye, Superman dei Fleischer (1941-43) e altri cartoni classici.
- **Film italiani:** *Cabiria*, *L'Inferno* (1911), *Gli ultimi giorni di Pompei*, *Quo Vadis?*, *Assunta Spina*, *Rapsodia satanica*, *Il fuoco*, *Maciste*, i peplum e la fantascienza italiana degli anni '50-'60.
- **Locandine:** Wikimedia Commons e Internet Archive, compresse nel progetto (`img/`).
- **Pubblicità:** spot Coca-Cola, Kellogg's, Chevrolet, giocattoli… degli anni '50-'70, di pubblico dominio.

Il catalogo esteso (`js/catalogo.js`) è stato generato automaticamente leggendo i dati dell'Internet Archive: titolo, anno, trama, durata, lingua, sottotitoli, generi, popolarità.

## Tecnica
PWA in HTML, CSS e JavaScript puro (nessuna libreria): si installa come un'app e funziona anche offline (i video richiedono internet). Account, profili, liste, voti e cronologia sono salvati nel browser.

Progetto scolastico · classe 5G Informatica.

## Identità visiva
Nome **Lanterna** (dalla lanterna magica, l'antenata del proiettore). Marchio: una lampada ambra con il suo fascio di luce. Caratteri: Bricolage Grotesque per i titoli, Instrument Sans per il testo (Google Fonts, licenza OFL, inclusi nel progetto). Lo sfondo prende il colore del film mostrato nel banner.
