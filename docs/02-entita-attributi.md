# Lanterna — Entità e attributi

Legenda: **PK** = chiave primaria · **PK parz.** = chiave parziale (entità debole) · **FK** = chiave esterna
(solo nello schema logico) · **Obbl.** = obbligatorio (1,1) · **Opz.** = opzionale (0,1) · **Derivato** = calcolabile da altri dati.

---

## 1. UTENTE
L'account registrato sulla piattaforma (la persona che paga).

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_utente | INT (auto) | **PK** | Obbl. | |
| email | VARCHAR(100) | UNIQUE | Obbl. | usata per il login |
| password_hash | CHAR(60) | | Obbl. | mai salvata in chiaro |
| nome | VARCHAR(50) | | Obbl. | |
| cognome | VARCHAR(50) | | Obbl. | |
| data_nascita | DATE | | Obbl. | serve per verificare la maggiore età |
| paese | CHAR(2) | | Obbl. | codice ISO (IT, FR…) |
| telefono | VARCHAR(20) | | Opz. | |
| data_registrazione | DATETIME | | Obbl. | |

## 2. PROFILO — *entità debole*
Profilo personale dentro un account. Non esiste senza il suo UTENTE: è identificato da
**id_utente + nome_profilo** (due utenti diversi possono avere entrambi un profilo "Marco").

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| nome_profilo | VARCHAR(30) | **PK parz.** | Obbl. | unico solo all'interno dell'utente |
| avatar | VARCHAR(30) | | Opz. | emoji o immagine |
| tipo | ENUM('standard','bambino') | | Obbl. | i profili bambino vedono solo contenuti T e 7+ |
| lingua | CHAR(2) | | Obbl. | lingua dell'interfaccia |
| pin | CHAR(4) | | Opz. | blocco del profilo |

## 3. PIANO
Tipo di abbonamento offerto.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_piano | INT | **PK** | Obbl. | |
| nome | VARCHAR(30) | UNIQUE | Obbl. | Base, Standard, Premium… |
| prezzo_mensile | DECIMAL(5,2) | | Obbl. | in euro |
| qualita_max | ENUM('SD','HD','4K') | | Obbl. | |
| schermi_max | TINYINT | | Obbl. | visioni contemporanee |
| download | BOOLEAN | | Obbl. | permette il download offline |
| profili_max | TINYINT | | Obbl. | quanti profili può avere l'account (Gratis 1, Base 2, Standard 4, Premium 5) |

## 4. ABBONAMENTO
Sottoscrizione di un piano da parte di un utente in un certo periodo. Un utente nel tempo può avere
più abbonamenti (es. passa da Base a Premium), ma uno solo attivo.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_abbonamento | INT (auto) | **PK** | Obbl. | |
| data_inizio | DATE | | Obbl. | |
| data_fine | DATE | | Opz. | vuota finché l'abbonamento è attivo |
| stato | ENUM('attivo','sospeso','cancellato','scaduto') | | Obbl. | |
| rinnovo_auto | BOOLEAN | | Obbl. | |

## 5. PAGAMENTO
Singolo addebito relativo a un abbonamento.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_pagamento | INT (auto) | **PK** | Obbl. | |
| data_ora | DATETIME | | Obbl. | |
| importo | DECIMAL(6,2) | | Obbl. | |
| metodo | ENUM('carta','paypal','giftcard') | | Obbl. | |
| esito | ENUM('ok','rifiutato','rimborsato') | | Obbl. | |
| codice_transazione | VARCHAR(40) | UNIQUE | Opz. | assente se il pagamento è rifiutato |

## 6. CONTENUTO — *superclasse della generalizzazione*
Qualsiasi elemento del catalogo. Generalizzazione **totale ed esclusiva** (t, e): ogni contenuto è
esattamente un FILM o una SERIE.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_contenuto | INT (auto) | **PK** | Obbl. | |
| titolo | VARCHAR(120) | | Obbl. | |
| anno_uscita | YEAR | | Opz. | per alcuni film il canale non indica l'anno |
| trama | TEXT | | Opz. | |
| classificazione_eta | ENUM('T','7+','12+','14+','18+') | | Obbl. | |
| lingua_originale | CHAR(2) | | Obbl. | |
| data_aggiunta | DATE | | Obbl. | quando è entrato nel catalogo |
| canale | VARCHAR(60) | | Obbl. | da dove arriva il video: il canale YouTube ufficiale (es. Film&Clips in Italiano) o "Internet Archive" per gli esclusivi |
| copertina | VARCHAR(255) | | Opz. | indirizzo dell'immagine del titolo (anteprima di YouTube o locandina) |
| esclusivo | BOOLEAN | | Obbl. | TRUE = si guarda solo con i piani Standard e Premium, senza pubblicità (i classici dell'Internet Archive) |

### 7. FILM (sottotipo di CONTENUTO)
| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| durata_min | SMALLINT | | Obbl. | |
| paese_produzione | CHAR(2) | | Opz. | |
| id_video | VARCHAR(200) | UNIQUE | Obbl. | codice del video su YouTube (youtube.com/watch?v={id_video}); per gli esclusivi il percorso del file su archive.org |

### 8. SERIE (sottotipo di CONTENUTO)
| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| stato | ENUM('in corso','conclusa') | | Obbl. | |
| num_stagioni | TINYINT | | **Derivato** | = MAX(n_stagione) degli episodi |

## 9. EPISODIO
Episodio di una serie. Ha un codice proprio (`id_episodio`); la coppia (n_stagione, n_episodio) è
unica **all'interno della stessa serie**.

> Perché non è un'entità debole? SERIE è una figlia della generalizzazione e non ha un identificatore
> proprio (lo eredita da CONTENUTO): l'editor buildER non permette di "importare" un identificatore da
> un'entità figlia, quindi EPISODIO ha un identificatore interno.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_episodio | INT (auto) | **PK** | Obbl. | |
| n_stagione | TINYINT | | Obbl. | UNIQUE insieme a serie e n_episodio |
| n_episodio | TINYINT | | Obbl. | |
| titolo | VARCHAR(120) | | Obbl. | |
| durata_min | SMALLINT | | Obbl. | |
| trama | TEXT | | Opz. | |
| id_video | VARCHAR(200) | UNIQUE | Obbl. | codice del video dell'episodio su YouTube (o percorso su archive.org) |

## 10. GENERE
| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_genere | INT | **PK** | Obbl. | |
| nome | VARCHAR(40) | UNIQUE | Obbl. | |
| ambito | ENUM('narrativa','tecnica') | | Obbl. | "Horror" è un genere narrativo, "Animazione" e "Cinema muto" sono tecnici |

## 11. PERSONA
Attori e registi (persone reali dei titoli del catalogo). I nomi arrivano dai titoli di testa scritti dai canali: ogni persona compare una volta sola anche se lavora in più film.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_persona | INT (auto) | **PK** | Obbl. | |
| nome | VARCHAR(60) | | Obbl. | oppure nome d'arte |
| cognome | VARCHAR(60) | | Opz. | assente per i nomi d'arte |
| data_nascita | DATE | | Opz. | |
| nazionalita | CHAR(2) | | Opz. | |

## 12. PLAYLIST
| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_playlist | INT (auto) | **PK** | Obbl. | |
| nome | VARCHAR(60) | | Obbl. | |
| descrizione | VARCHAR(255) | | Opz. | |
| pubblica | BOOLEAN | | Obbl. | visibile agli altri profili |
| data_creazione | DATE | | Obbl. | |

## 13. RIPRODUZIONE
Ogni volta che un profilo guarda un film o un episodio. L'app la inserisce quando si apre il lettore; i dati di esempio hanno anche i secondi guardati e se la visione è completata.

| Attributo | Tipo | Chiave | Obbl./Opz. | Note |
|---|---|---|---|---|
| id_riproduzione | INT (auto) | **PK** | Obbl. | |
| data_ora_inizio | DATETIME | | Obbl. | |
| secondi_riprodotti | INT | | Obbl. | permette il "riprendi da dove eri rimasto" |
| completata | BOOLEAN | | Obbl. | |
| dispositivo | ENUM('tv','smartphone','pc','tablet') | | Obbl. | |

---

# Relazioni e cardinalità

| Relazione | Entità coinvolte | Cardinalità | Tipo | Attributi | Significato |
|---|---|---|---|---|---|
| POSSIEDE | UTENTE (1,N) — PROFILO (1,1) | 1:N | **identificante** | — | un utente ha almeno 1 profilo (al massimo PIANO.profili_max, vincolo esterno); il profilo appartiene a un solo utente |
| SOTTOSCRIVE | UTENTE (0,N) — ABBONAMENTO (1,1) | 1:N | | — | storico degli abbonamenti dell'utente |
| RIF_PIANO | PIANO (0,N) — ABBONAMENTO (1,1) | 1:N | | — | ogni abbonamento è di un piano |
| SALDATO_DA | ABBONAMENTO (0,N) — PAGAMENTO (1,1) | 1:N | | — | i pagamenti mensili |
| COMPOSTA_DA | SERIE (1,N) — EPISODIO (1,1) | 1:N | | — | episodi della serie |
| CLASSIFICATO | CONTENUTO (1,N) — GENERE (0,N) | **N:M** | | — | un contenuto ha uno o più generi |
| PARTECIPA | PERSONA (1,N) — CONTENUTO (0,N) | **N:M** | | ruolo, personaggio (opz.) | cast e regia |
| CONTIENE | PLAYLIST (0,N) — CONTENUTO (0,N) | **N:M** | | posizione, data_aggiunta | contenuti in playlist, in ordine |
| VALUTA | PROFILO (0,N) — CONTENUTO (0,N) | **N:M** | | voto (1–5), data | recensioni a stelle |
| CREA | PROFILO (0,N) — PLAYLIST (1,1) | 1:N | | — | il profilo proprietario |
| EFFETTUA | PROFILO (0,N) — RIPRODUZIONE (1,1) | 1:N | | — | chi ha riprodotto |
| RIPRODUCE | CONTENUTO (0,N) — RIPRODUZIONE (1,1) | 1:N | | — | cosa è stato riprodotto |
| RIF_EPISODIO | EPISODIO (0,N) — RIPRODUZIONE (0,1) | 1:N | | — | solo se il contenuto è una serie |

## Generalizzazione

CONTENUTO ⟶ { FILM, SERIE } — **totale** (non esistono contenuti "generici") ed
**esclusiva** (un contenuto non può essere sia film sia serie).

**Ristrutturazione scelta** (per lo schema logico): *accorpamento delle figlie nel padre è scartato*
perché FILM e SERIE hanno attributi diversi; si mantengono **due tabelle figlie collegate
al padre** con la stessa chiave (`id_contenuto` è PK e FK). Così le relazioni CLASSIFICATO,
PARTECIPA, CONTIENE, VALUTA e RIPRODUCE restano collegate a un'unica tabella CONTENUTO.

## Vincoli che il diagramma non esprime

1. Un utente ha **al massimo un abbonamento con stato = 'attivo'**.
2. RIF_EPISODIO è presente **solo se** il contenuto riprodotto è una SERIE, e l'episodio deve
   appartenere a quella serie.
3. Un profilo con tipo = 'bambino' può riprodurre solo contenuti con classificazione T o 7+ (e non horror o thriller).
4. In CONTIENE la coppia (playlist, posizione) è unica.
5. VALUTA.voto è compreso tra 1 e 5.
6. Un utente ha al massimo tanti profili quanti ne permette il piano del suo abbonamento attivo (PIANO.profili_max).
7. Le riproduzioni contemporanee di un utente non superano PIANO.schermi_max.
8. Un contenuto con esclusivo = TRUE si può riprodurre solo se l'abbonamento attivo è di un piano Standard o Premium.
