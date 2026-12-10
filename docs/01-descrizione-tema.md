# Lanterna — Descrizione del tema

**Tema scelto:** B. Piattaforma di streaming
**Classe:** 5G · Informatica · prof. Buccino

## Che cosa è Lanterna

Lanterna è una piattaforma di streaming (tipo Netflix) che offre **film e serie TV in italiano**. Il catalogo è vero:
1.905 film e 4 serie TV (103 episodi) che le case di distribuzione pubblicano gratis sui loro **canali YouTube
ufficiali** (Minerva Pictures, Eagle Pictures, Plaion Pictures, CG Entertainment, Videa, FilmIsNow, Yamato Video).
Si guardano davvero, gratis e legalmente, dentro Lanterna con il lettore ufficiale di YouTube.
Il progetto è nato con il nome **Flusso** (con i film dell'Internet Archive) ed è stato rinominato Lanterna
quando il catalogo è passato ai film in italiano dei canali ufficiali.
Una persona si registra creando un **account (utente)**, sceglie un **piano di abbonamento** e paga
ogni mese. Dentro lo stesso account si possono creare più **profili** (per esempio uno per ogni
componente della famiglia, anche profili "bambino").

Ogni profilo può:

- sfogliare il catalogo dei **contenuti**, filtrandoli per **genere**;
- vedere chi ha partecipato a un contenuto (attori e registi → **persone**);
- **guardare** film ed episodi delle serie (ogni riproduzione viene registrata con i secondi guardati);
- creare **playlist** personali con i contenuti preferiti;
- **valutare** i contenuti con un voto da 1 a 5.

## Che cosa deve gestire il database

1. Gli **account** degli utenti e i loro **profili**.
2. I **piani** offerti (Base, Standard, Premium…) e gli **abbonamenti** sottoscritti nel tempo.
3. I **pagamenti** mensili di ogni abbonamento, con esito e metodo.
4. Il **catalogo**: ogni contenuto è un **film** o una **serie**, con l'indirizzo del suo video e la locandina.
5. Gli **episodi** di ogni serie, organizzati per stagione.
6. I **generi** e le **persone** (cast e registi) collegati ai contenuti.
7. Le **riproduzioni**: chi ha guardato cosa, quando, per quanto e da quale dispositivo.
8. Le **playlist** dei profili e il loro contenuto ordinato.
9. Le **valutazioni** dei profili sui contenuti.

## Entità candidate

| # | Entità | Descrizione breve |
|---|--------|-------------------|
| 1 | UTENTE | L'account registrato che paga l'abbonamento |
| 2 | PROFILO | Profilo personale dentro un account (entità **debole**) |
| 3 | PIANO | Tipo di abbonamento offerto (prezzo, qualità, schermi) |
| 4 | ABBONAMENTO | Sottoscrizione di un piano da parte di un utente in un periodo |
| 5 | PAGAMENTO | Singolo addebito relativo a un abbonamento |
| 6 | CONTENUTO | Elemento del catalogo (superclasse della **generalizzazione**) |
| 7 | FILM | Sottotipo di contenuto |
| 8 | SERIE | Sottotipo di contenuto, composta da episodi |
| 9 | EPISODIO | Episodio di una serie (stagione, numero, titolo, durata) |
| 10 | GENERE | Genere di un contenuto (Horror, Commedia, Fantascienza…) |
| 11 | PERSONA | Attore o regista |
| 12 | PLAYLIST | Raccolta ordinata di contenuti creata da un profilo |
| 13 | RIPRODUZIONE | Visione di un contenuto da parte di un profilo |

Requisiti richiesti e come sono soddisfatti:

- **Almeno 10 entità** → 13 entità.
- **Almeno 2 relazioni N:M** → 4: CLASSIFICATO (contenuto–genere), PARTECIPA (persona–contenuto),
  CONTIENE (playlist–contenuto), VALUTA (profilo–contenuto).
- **1 generalizzazione** → CONTENUTO ⟶ FILM / SERIE (totale ed esclusiva).
- **1 entità debole** → PROFILO (dipende da UTENTE: è identificato da utente + nome del profilo).
