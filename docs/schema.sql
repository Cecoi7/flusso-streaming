-- Lanterna — schema logico (MySQL 8)
-- Traduzione del diagramma E/R. FILM e SERIE sono collegate a CONTENUTO dalle relazioni 1:1
-- È_UN_FILM ed È_UNA_SERIE: la loro chiave id_contenuto è insieme chiave primaria ed esterna.

CREATE TABLE utente (
  id_utente          INT AUTO_INCREMENT PRIMARY KEY,
  email              VARCHAR(100) NOT NULL UNIQUE,
  password_hash      CHAR(60)     NOT NULL,
  nome               VARCHAR(50)  NOT NULL,
  cognome            VARCHAR(50)  NOT NULL,
  data_nascita       DATE         NOT NULL,
  paese              CHAR(2)      NOT NULL,
  telefono           VARCHAR(20)  NULL,
  data_registrazione DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Entità debole: chiave = chiave del proprietario + chiave parziale
CREATE TABLE profilo (
  id_utente    INT          NOT NULL,
  nome_profilo VARCHAR(30)  NOT NULL,
  avatar       VARCHAR(30)  NULL,
  tipo         ENUM('standard','bambino') NOT NULL DEFAULT 'standard',
  lingua       CHAR(2)      NOT NULL DEFAULT 'it',
  pin          CHAR(4)      NULL,
  PRIMARY KEY (id_utente, nome_profilo),
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente) ON DELETE CASCADE
);

CREATE TABLE piano (
  id_piano       INT PRIMARY KEY,
  nome           VARCHAR(30)  NOT NULL UNIQUE,
  prezzo_mensile DECIMAL(5,2) NOT NULL,
  qualita_max    ENUM('SD','HD','4K') NOT NULL,
  schermi_max    TINYINT      NOT NULL,
  download       BOOLEAN      NOT NULL,
  profili_max    TINYINT      NOT NULL CHECK (profili_max BETWEEN 1 AND 5)  -- profili permessi all'account
);

CREATE TABLE abbonamento (
  id_abbonamento INT AUTO_INCREMENT PRIMARY KEY,
  id_utente      INT  NOT NULL,
  id_piano       INT  NOT NULL,
  data_inizio    DATE NOT NULL,
  data_fine      DATE NULL,
  stato          ENUM('attivo','sospeso','cancellato','scaduto') NOT NULL,
  rinnovo_auto   BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (id_utente) REFERENCES utente(id_utente),
  FOREIGN KEY (id_piano)  REFERENCES piano(id_piano)
);

CREATE TABLE pagamento (
  id_pagamento       INT AUTO_INCREMENT PRIMARY KEY,
  id_abbonamento     INT          NOT NULL,
  data_ora           DATETIME     NOT NULL,
  importo            DECIMAL(6,2) NOT NULL,
  metodo             ENUM('carta','paypal','giftcard') NOT NULL,
  esito              ENUM('ok','rifiutato','rimborsato') NOT NULL,
  codice_transazione VARCHAR(40)  NULL UNIQUE,
  FOREIGN KEY (id_abbonamento) REFERENCES abbonamento(id_abbonamento)
);

-- Catalogo: i dati comuni a film e serie
CREATE TABLE contenuto (
  id_contenuto        INT AUTO_INCREMENT PRIMARY KEY,
  tipo                ENUM('film','serie') NOT NULL, -- dice se il contenuto è un film o una serie
  titolo              VARCHAR(120) NOT NULL,
  anno_uscita         YEAR         NULL,
  trama               TEXT         NULL,
  classificazione_eta ENUM('T','7+','12+','14+','18+') NOT NULL,
  lingua_originale    CHAR(2)      NOT NULL,
  data_aggiunta       DATE         NOT NULL,
  canale              VARCHAR(60)  NOT NULL, -- canale YouTube ufficiale che pubblica il titolo
  copertina           VARCHAR(255) NULL,     -- URL dell'immagine (anteprima di YouTube o locandina)
  esclusivo           BOOLEAN      NOT NULL DEFAULT FALSE -- TRUE: solo piani Standard e Premium, senza pubblicità
);

CREATE TABLE film (
  id_contenuto     INT PRIMARY KEY,
  durata_min       SMALLINT NOT NULL,
  paese_produzione CHAR(2)  NULL,
  id_video         VARCHAR(200) NOT NULL UNIQUE, -- codice YouTube (youtube.com/watch?v=...) o percorso su archive.org
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto) ON DELETE CASCADE
);

CREATE TABLE serie (
  id_contenuto INT PRIMARY KEY,
  stato        ENUM('in corso','conclusa') NOT NULL,
  -- num_stagioni è derivato: SELECT MAX(n_stagione) FROM episodio WHERE ...
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto) ON DELETE CASCADE
);

-- COMPOSTA_DA (1:N): la chiave della serie finisce in episodio
CREATE TABLE episodio (
  id_episodio INT AUTO_INCREMENT PRIMARY KEY,
  id_serie    INT      NOT NULL,
  n_stagione  TINYINT  NOT NULL,
  n_episodio  TINYINT  NOT NULL,
  titolo      VARCHAR(120) NOT NULL,
  durata_min  SMALLINT NOT NULL,
  trama       TEXT     NULL,
  id_video    VARCHAR(200) NOT NULL UNIQUE, -- codice YouTube o percorso su archive.org
  UNIQUE (id_serie, n_stagione, n_episodio),
  FOREIGN KEY (id_serie) REFERENCES serie(id_contenuto) ON DELETE CASCADE
);

CREATE TABLE genere (
  id_genere INT PRIMARY KEY,
  nome      VARCHAR(40) NOT NULL UNIQUE,
  ambito    ENUM('video','musica') NOT NULL
);

CREATE TABLE persona (
  id_persona   INT AUTO_INCREMENT PRIMARY KEY,
  nome         VARCHAR(60) NOT NULL,
  cognome      VARCHAR(60) NULL,
  data_nascita DATE        NULL,
  nazionalita  CHAR(2)     NULL
);

CREATE TABLE playlist (
  id_playlist    INT AUTO_INCREMENT PRIMARY KEY,
  id_utente      INT         NOT NULL,
  nome_profilo   VARCHAR(30) NOT NULL,
  nome           VARCHAR(60) NOT NULL,
  descrizione    VARCHAR(255) NULL,
  pubblica       BOOLEAN     NOT NULL DEFAULT FALSE,
  data_creazione DATE        NOT NULL,
  FOREIGN KEY (id_utente, nome_profilo) REFERENCES profilo(id_utente, nome_profilo) ON DELETE CASCADE
);

CREATE TABLE riproduzione (
  id_riproduzione    INT AUTO_INCREMENT PRIMARY KEY,
  id_utente          INT         NOT NULL,
  nome_profilo       VARCHAR(30) NOT NULL,
  id_contenuto       INT         NOT NULL,
  id_episodio        INT         NULL,  -- RIF_EPISODIO (0,1): solo per le serie
  data_ora_inizio    DATETIME    NOT NULL,
  secondi_riprodotti INT         NOT NULL DEFAULT 0,
  completata         BOOLEAN     NOT NULL DEFAULT FALSE,
  dispositivo        ENUM('tv','smartphone','pc','tablet') NOT NULL,
  FOREIGN KEY (id_utente, nome_profilo) REFERENCES profilo(id_utente, nome_profilo),
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto),
  FOREIGN KEY (id_episodio) REFERENCES episodio(id_episodio)
);

-- ===== Relazioni N:M =====

CREATE TABLE classificato (              -- CONTENUTO N:M GENERE
  id_contenuto INT NOT NULL,
  id_genere    INT NOT NULL,
  PRIMARY KEY (id_contenuto, id_genere),
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto) ON DELETE CASCADE,
  FOREIGN KEY (id_genere)    REFERENCES genere(id_genere)
);

CREATE TABLE partecipa (                 -- PERSONA N:M CONTENUTO
  id_persona   INT NOT NULL,
  id_contenuto INT NOT NULL,
  ruolo        ENUM('attore','regista','artista','compositore') NOT NULL,
  personaggio  VARCHAR(80) NULL,
  PRIMARY KEY (id_persona, id_contenuto, ruolo),
  FOREIGN KEY (id_persona)   REFERENCES persona(id_persona),
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto) ON DELETE CASCADE
);

CREATE TABLE contiene (                  -- PLAYLIST N:M CONTENUTO
  id_playlist   INT NOT NULL,
  id_contenuto  INT NOT NULL,
  posizione     SMALLINT NOT NULL,
  data_aggiunta DATE NOT NULL,
  PRIMARY KEY (id_playlist, id_contenuto),
  UNIQUE (id_playlist, posizione),
  FOREIGN KEY (id_playlist)  REFERENCES playlist(id_playlist) ON DELETE CASCADE,
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto)
);

CREATE TABLE valuta (                    -- PROFILO N:M CONTENUTO
  id_utente    INT         NOT NULL,
  nome_profilo VARCHAR(30) NOT NULL,
  id_contenuto INT         NOT NULL,
  voto         TINYINT     NOT NULL CHECK (voto BETWEEN 1 AND 5),
  data         DATE        NOT NULL,
  PRIMARY KEY (id_utente, nome_profilo, id_contenuto),
  FOREIGN KEY (id_utente, nome_profilo) REFERENCES profilo(id_utente, nome_profilo) ON DELETE CASCADE,
  FOREIGN KEY (id_contenuto) REFERENCES contenuto(id_contenuto)
);

-- Esempi di query
-- 1) Catalogo dei film western
-- SELECT c.titolo, f.durata_min FROM contenuto c JOIN film f USING(id_contenuto)
--   JOIN classificato cl USING(id_contenuto) JOIN genere g USING(id_genere)
--   WHERE g.nome = 'Western';
-- 2) Media voti per contenuto
-- SELECT c.titolo, ROUND(AVG(v.voto),1) media, COUNT(*) n FROM contenuto c
--   JOIN valuta v USING(id_contenuto) GROUP BY c.id_contenuto ORDER BY media DESC;
-- 3) "Continua a guardare" di un profilo
-- SELECT c.titolo, r.secondi_riprodotti FROM riproduzione r JOIN contenuto c USING(id_contenuto)
--   WHERE r.id_utente = 1 AND r.nome_profilo = 'Marco' AND r.completata = FALSE
--   ORDER BY r.data_ora_inizio DESC;
