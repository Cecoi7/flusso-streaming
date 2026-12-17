// Lanterna — la parte "database" dell'app: Tabelle, SQL Lab, Statistiche e Diagramma E/R.
// Ogni pagina lavora sugli stessi dati che usa il catalogo (oggetto DB), più quelli creati da chi usa l'app
// (riproduzioni, voti, playlist, account registrati). Il motore SQL è in js/sql.js.

/* =========================== TABELLE (solo gli attributi dello schema logico) =========================== */
// Nelle righe dell'app ci sono anche campi di comodo (popolarità, testo del cast...): qui si mostrano solo
// le colonne di docs/schema.sql, così la pagina Database e il SQL Lab corrispondono al diagramma E/R.
const COLONNE = {
  utente: ['id_utente', 'email', 'password_hash', 'nome', 'cognome', 'data_nascita', 'paese', 'telefono', 'data_registrazione'],
  profilo: ['id_utente', 'nome_profilo', 'avatar', 'tipo', 'lingua', 'pin'],
  piano: ['id_piano', 'nome', 'prezzo_mensile', 'qualita_max', 'schermi_max', 'profili_max', 'download'],
  abbonamento: ['id_abbonamento', 'id_utente', 'id_piano', 'data_inizio', 'data_fine', 'stato', 'rinnovo_auto'],
  pagamento: ['id_pagamento', 'id_abbonamento', 'data_ora', 'importo', 'metodo', 'esito', 'codice_transazione'],
  contenuto: ['id_contenuto', 'tipo', 'titolo', 'anno_uscita', 'trama', 'classificazione_eta', 'lingua_originale', 'data_aggiunta', 'canale', 'copertina', 'esclusivo'],
  film: ['id_contenuto', 'durata_min', 'paese_produzione', 'id_video'],
  serie: ['id_contenuto', 'stato'],
  episodio: ['id_episodio', 'id_serie', 'n_stagione', 'n_episodio', 'titolo', 'durata_min', 'trama', 'id_video'],
  genere: ['id_genere', 'nome', 'ambito'],
  persona: ['id_persona', 'nome', 'cognome', 'data_nascita', 'nazionalita'],
  playlist: ['id_playlist', 'id_utente', 'nome_profilo', 'nome', 'descrizione', 'pubblica', 'data_creazione'],
  riproduzione: ['id_riproduzione', 'id_utente', 'nome_profilo', 'id_contenuto', 'id_episodio', 'data_ora_inizio', 'secondi_riprodotti', 'completata', 'dispositivo'],
  classificato: ['id_contenuto', 'id_genere'],
  partecipa: ['id_persona', 'id_contenuto', 'ruolo', 'personaggio'],
  contiene: ['id_playlist', 'id_contenuto', 'posizione', 'data_aggiunta'],
  valuta: ['id_utente', 'nome_profilo', 'id_contenuto', 'voto', 'data'],
};
// le righe di una tabella con le sole colonne dello schema (le tabelle del catalogo non cambiano: si calcolano una volta)
const _proiezione = {};
function righeDB(nome) {
  const fisse = !['riproduzione', 'playlist', 'valuta', 'contiene', 'utente', 'profilo', 'abbonamento', 'pagamento'].includes(nome);
  if (fisse && _proiezione[nome]) return _proiezione[nome];
  const cols = COLONNE[nome];
  const righe = tab(nome).map(r => Object.fromEntries(cols.map(k => [k, r[k] === undefined ? null : r[k]])));
  if (fisse) _proiezione[nome] = righe;
  return righe;
}
const TABELLE_SQL = Object.fromEntries(Object.keys(DB.meta).map(k => [k, () => righeDB(k)]));

/* =========================== DATABASE: ogni tabella così come sarebbe nel DB =========================== */
const datiNav = att => `<nav class="dati-nav" aria-label="Sezione database">${[
  ['db', 'Tabelle'], ['sql', 'SQL Lab'], ['statistiche', 'Statistiche'], ['er', 'Schema E/R'],
].map(([k, t]) => `<a href="#/${k}" class="${k === att ? 'on' : ''}">${t}</a>`).join('')}<a href="presentazione.html">Presentazione</a><a href="docs/Lanterna-progetto.pdf">Documento PDF</a></nav>`;

pagine.db = (nome) => {
  const tabelle = Object.keys(DB.meta);
  nome = tabelle.includes(nome) ? nome : 'contenuto';
  const righe = righeDB(nome), m = DB.meta[nome], col = COLONNE[nome];
  const val = v => v === null || v === undefined ? '<span class="null">NULL</span>' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : esc(String(v).length > 90 ? String(v).slice(0, 88) + '…' : v);
  return pagina(`${datiNav('db')}<h1>Database</h1>
    <p class="nota">Le 17 tabelle dello schema logico (13 entità + 4 relazioni N:M) con i dati veri dell'app. <b>PK</b> = chiave primaria · <b>FK</b> = chiave esterna. Si vedono le prime 200 righe: per filtrare usa il SQL Lab.</p>
    <div class="db-layout">
      <nav class="db-tabs">${tabelle.map(t => `<a href="#/db/${t}" class="${t === nome ? 'on' : ''}"><span>${t}</span><small>${tab(t).length.toLocaleString('it-IT')}</small></a>`).join('')}</nav>
      <section class="box db-box"><h2>${nome.toUpperCase()} <small class="muted">· ${m.tipo} · ${righe.length.toLocaleString('it-IT')} righe</small></h2>
      <div class="tab-scroll"><table class="tabella db"><thead><tr>${col.map(k => `<th>${k}${m.pk.includes(k) ? ' <span class="k pk">PK</span>' : ''}${m.fk.includes(k) ? ' <span class="k fk">FK</span>' : ''}</th>`).join('')}</tr></thead>
      <tbody>${righe.slice(0, 200).map(r => `<tr>${col.map(k => `<td>${val(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
    </div>`);
};

/* =========================== SQL LAB =========================== */
const ESEMPI_SQL = [
  { t: 'I film più recenti', c: 'SELECT · WHERE · ORDER BY · LIMIT', s: `SELECT titolo, anno_uscita, classificazione_eta, canale
FROM contenuto
WHERE tipo = 'film' AND anno_uscita IS NOT NULL
ORDER BY anno_uscita DESC
LIMIT 20;`, d: 'La query più semplice: filtra con WHERE, ordina con ORDER BY e tiene le prime 20 righe con LIMIT. Il campo <i>tipo</i> dice se il contenuto è un film o una serie.' },
  { t: 'Film con la loro durata', c: '1:1 È_UN_FILM · JOIN', s: `-- contenuto + film: stessa chiave id_contenuto
SELECT c.titolo, f.durata_min, c.anno_uscita
FROM contenuto c
JOIN film f ON f.id_contenuto = c.id_contenuto
ORDER BY f.durata_min DESC
LIMIT 20;`, d: 'La relazione 1:1 È_UN_FILM diventa la chiave id_contenuto della tabella film: per leggere un film si unisce la riga di contenuto con quella di film sulla stessa chiave.' },
  { t: 'Gli episodi di una serie', c: '1:N COMPOSTA_DA · JOIN', s: `SELECT e.n_stagione AS st, e.n_episodio AS ep, e.titolo, e.durata_min
FROM episodio e
JOIN contenuto c ON c.id_contenuto = e.id_serie
WHERE c.titolo = 'Queen of Swords'
ORDER BY e.n_stagione, e.n_episodio;`, d: 'EPISODIO sta dal lato N della relazione COMPOSTA_DA: per questo ha la chiave esterna <i>id_serie</i>. Prova a scrivere un\'altra serie, per esempio \'La leggenda di Hikari\'.' },
  { t: 'Quanti episodi ha ogni serie', c: 'Subquery scalare · attributo derivato', s: `SELECT c.titolo,
       (SELECT COUNT(*) FROM episodio e WHERE e.id_serie = c.id_contenuto) AS episodi,
       (SELECT MAX(n_stagione) FROM episodio e WHERE e.id_serie = c.id_contenuto) AS stagioni
FROM contenuto c
WHERE c.tipo = 'serie'
ORDER BY episodi DESC;`, d: 'Le stagioni sono un <b>attributo derivato</b> di SERIE: non si salvano, si calcolano con MAX(n_stagione) sugli episodi.' },
  { t: 'I film di un attore', c: 'N:M PARTECIPA · 3 tabelle', s: `SELECT pe.nome, pe.cognome, c.titolo, c.anno_uscita, pa.ruolo
FROM partecipa pa
JOIN persona pe  ON pe.id_persona  = pa.id_persona
JOIN contenuto c ON c.id_contenuto = pa.id_contenuto
WHERE pe.cognome = 'Kinski'
ORDER BY c.anno_uscita;`, d: 'PARTECIPA è una relazione molti a molti: diventa una tabella con le chiavi di PERSONA e CONTENUTO più i suoi attributi (ruolo, personaggio). Prova con un altro cognome: Merola, Totò, Chan…' },
  { t: 'Le persone con più titoli', c: 'GROUP BY · COUNT · LIMIT', s: `SELECT pe.nome, pe.cognome, COUNT(*) AS titoli
FROM partecipa pa
JOIN persona pe ON pe.id_persona = pa.id_persona
GROUP BY pe.id_persona, pe.nome, pe.cognome
ORDER BY titoli DESC
LIMIT 15;`, d: 'Si raggruppa per persona e si contano le righe di PARTECIPA: chi compare in più film del catalogo.' },
  { t: 'Generi con più titoli', c: 'GROUP BY · HAVING', s: `SELECT g.nome AS genere, COUNT(*) AS titoli
FROM classificato cl
JOIN genere g ON g.id_genere = cl.id_genere
GROUP BY g.nome
HAVING COUNT(*) >= 10
ORDER BY titoli DESC;`, d: 'GROUP BY crea un gruppo per genere, COUNT(*) conta le righe di ogni gruppo e HAVING filtra i gruppi (WHERE invece filtra le singole righe).' },
  { t: 'Gli esclusivi senza pubblicità', c: 'WHERE su BOOLEAN · LEFT JOIN', s: `-- i classici dell'Internet Archive: solo per i piani Standard e Premium
SELECT c.titolo, c.anno_uscita, c.tipo, f.durata_min
FROM contenuto c
LEFT JOIN film f ON f.id_contenuto = c.id_contenuto
WHERE c.esclusivo = TRUE
ORDER BY c.anno_uscita;`, d: 'L\'attributo <i>esclusivo</i> di CONTENUTO dice quali titoli si guardano solo con i piani Standard e Premium. Sono film e serie di pubblico dominio dell\'Internet Archive, che Lanterna riproduce con il suo lettore: senza pubblicità.' },
  { t: 'Titoli per canale YouTube', c: 'GROUP BY · SUM · CASE', s: `SELECT canale,
       COUNT(*) AS titoli,
       SUM(CASE WHEN tipo = 'serie' THEN 1 ELSE 0 END) AS serie
FROM contenuto
GROUP BY canale
ORDER BY titoli DESC;`, d: 'Ogni titolo viene dal canale YouTube ufficiale di chi ne ha i diritti (attributo <i>canale</i> di CONTENUTO). CASE WHEN dentro SUM conta solo le serie.' },
  { t: 'Dove si trova ogni video', c: 'CONCAT · È_UN_FILM', s: `-- il database non contiene i video, solo il loro codice su YouTube
SELECT c.titolo,
       CONCAT('https://www.youtube.com/watch?v=', f.id_video) AS indirizzo
FROM contenuto c
JOIN film f ON f.id_contenuto = c.id_contenuto
ORDER BY c.titolo
LIMIT 20;`, d: '<i>id_video</i> (in FILM ed EPISODIO) è il codice del video sul canale ufficiale. Il lettore dell\'app costruisce proprio questo indirizzo e lo apre dentro Lanterna.' },
  { t: 'Classifica per voto medio', c: 'AVG · ROUND · N:M', s: `SELECT c.titolo,
       ROUND(AVG(v.voto), 1) AS media,
       COUNT(*)              AS voti
FROM valuta v
JOIN contenuto c ON c.id_contenuto = v.id_contenuto
GROUP BY c.titolo
ORDER BY media DESC, voti DESC;`, d: 'I voti stanno nella relazione N:M VALUTA. AVG calcola la media del gruppo. Vota un titolo nell\'app e riesegui la query: il tuo voto compare qui.' },
  { t: 'Profili e il loro utente', c: 'Entità debole', s: `-- PROFILO è debole: la chiave è (id_utente, nome_profilo)
SELECT u.email, p.nome_profilo, p.tipo, p.lingua
FROM profilo p
JOIN utente u ON u.id_utente = p.id_utente
ORDER BY u.id_utente, p.nome_profilo;`, d: 'Nel profilo la chiave primaria è composta: id_utente (ereditata dall\'UTENTE tramite POSSIEDE) + nome_profilo. Per questo due utenti possono avere un profilo con lo stesso nome.' },
  { t: 'Quanti profili permette il piano', c: '4 tabelle · GROUP BY', s: `SELECT u.nome, u.cognome, pi.nome AS piano, pi.profili_max,
       COUNT(*) AS profili_usati
FROM profilo p
JOIN utente u       ON u.id_utente  = p.id_utente
JOIN abbonamento a  ON a.id_utente  = u.id_utente
JOIN piano pi       ON pi.id_piano  = a.id_piano
WHERE a.stato = 'attivo'
GROUP BY u.id_utente, u.nome, u.cognome, pi.nome, pi.profili_max;`, d: 'Il vincolo "profili usati ≤ profili_max" non si vede nel diagramma: lo controlla l\'app quando crei un profilo. Questa query mostra quanti posti restano a ogni account.' },
  { t: 'Titoli mai guardati', c: 'NOT EXISTS · subquery correlata', s: `SELECT c.titolo, c.tipo
FROM contenuto c
WHERE NOT EXISTS (
  SELECT * FROM riproduzione r
  WHERE r.id_contenuto = c.id_contenuto
)
ORDER BY c.tipo DESC, c.titolo
LIMIT 30;`, d: 'La subquery è <b>correlata</b>: per ogni contenuto cerca se esiste almeno una riproduzione. Guarda uno di questi titoli e riesegui: sparisce dalla lista.' },
  { t: 'Chi ha guardato cosa', c: '4 tabelle · LEFT JOIN', s: `SELECT r.nome_profilo AS profilo, c.titolo,
       e.n_stagione AS st, e.n_episodio AS ep,
       ROUND(r.secondi_riprodotti / 60) AS minuti, r.dispositivo
FROM riproduzione r
JOIN contenuto c      ON c.id_contenuto = r.id_contenuto
LEFT JOIN episodio e  ON e.id_episodio  = r.id_episodio
ORDER BY r.data_ora_inizio DESC;`, d: 'RIF_EPISODIO è (0,1): per i film l\'episodio non c\'è, quindi serve LEFT JOIN. Le riproduzioni che fai nell\'app compaiono qui in cima.' },
  { t: 'Incassi mese per mese', c: 'SUM · SUBSTR · GROUP BY alias', s: `SELECT SUBSTR(data_ora, 1, 7) AS mese,
       COUNT(*)                AS pagamenti,
       ROUND(SUM(importo), 2)  AS incasso
FROM pagamento
WHERE esito = 'ok'
GROUP BY mese
ORDER BY mese DESC;`, d: 'Si raggruppano i pagamenti riusciti per mese (i primi 7 caratteri della data). Il grafico degli incassi nella pagina Statistiche usa proprio questa query.' },
];
let sqlTesto = (() => { try { return sessionStorage.getItem('lanterna-sql') || ESEMPI_SQL[0].s; } catch (e) { return ESEMPI_SQL[0].s; } })();
let sqlEsempio = 0;

const KW_SQL = new Set([...FlussoSQL.KW, 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'UPPER', 'LOWER', 'LENGTH', 'COALESCE', 'IFNULL', 'ABS', 'YEAR', 'MONTH', 'SUBSTR', 'SUBSTRING', 'CONCAT', 'NOW']);
function evidenziaSQL(src, err) {
  // colori della sintassi; l'eventuale errore viene sottolineato nel punto esatto
  let out = '';
  const re = /(--[^\n]*)|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_À-ÿ][\wÀ-ÿ]*)|([\s\S])/g;
  let m;
  while ((m = re.exec(src))) {
    const [t, com, str, n, w] = m;
    const pos = m.index;
    let h = esc(t);
    if (com) h = `<span class="s-com">${h}</span>`;
    else if (str) h = `<span class="s-str">${h}</span>`;
    else if (n) h = `<span class="s-num">${h}</span>`;
    else if (w) h = KW_SQL.has(w.toUpperCase()) ? `<span class="s-kw">${h}</span>` : DB.meta[w.toLowerCase()] ? `<span class="s-tab">${h}</span>` : h;
    if (err !== undefined && err !== null && pos <= err && err < pos + t.length) h = `<mark>${h}</mark>`;
    out += h;
    if (!t.length) re.lastIndex++;
  }
  if (err !== undefined && err !== null && err >= src.length) out += '<mark class="fine">␣</mark>';
  return out + '\n';
}
pagine.sql = () => {
  const ex = ESEMPI_SQL[sqlEsempio] || { c: 'Query di un grafico', d: 'Questa query genera un grafico della pagina Statistiche: prova a modificarla ed eseguila di nuovo.' };
  return pagina(`${datiNav('sql')}
  <div class="sql-head"><div><h1>SQL Lab</h1>
    <p class="muted">Interroga il database di Lanterna con il <b>SQL vero</b>. Il motore è scritto da zero in JavaScript
    (<code>js/sql.js</code>): tokenizer, parser ed esecutore di JOIN, GROUP BY, HAVING, subquery. Lavora sui dati <b>vivi</b> dell'app: ${DB.contenuto.length.toLocaleString('it-IT')} titoli, ${DB.persona.length.toLocaleString('it-IT')} persone, ${DB.episodio.length} episodi.</p></div></div>
  <div class="sql-layout">
    <aside class="sql-esempi" aria-label="Query di esempio">
      <h3>Query di esempio</h3>
      ${ESEMPI_SQL.map((e, i) => `<button class="sql-es ${i === sqlEsempio ? 'on' : ''}" data-azione="sql-esempio" data-i="${i}"><b>${esc(e.t)}</b><small>${esc(e.c)}</small></button>`).join('')}
    </aside>
    <section class="sql-centro">
      <div class="sql-spiega" id="sql-spiega"><span class="kicker">${esc(ex.c)}</span><p>${ex.d}</p></div>
      <div class="editor">
        <pre class="evidenza" id="sql-evid" aria-hidden="true">${evidenziaSQL(sqlTesto)}</pre>
        <textarea id="sql-in" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Query SQL">${esc(sqlTesto)}</textarea>
      </div>
      <div class="sql-barra">
        <button class="btn rosso" data-azione="sql-esegui">▶ Esegui <kbd>Ctrl</kbd>+<kbd>Invio</kbd></button>
        <button class="btn grigio" data-azione="sql-copia">Copia</button>
        <button class="btn grigio" data-azione="sql-pulisci">Pulisci</button>
        <span class="sql-stato" id="sql-stato"></span>
      </div>
      <div id="sql-out" class="sql-out" aria-live="polite"></div>
    </section>
    <aside class="sql-schema" aria-label="Tabelle del database">
      <h3>Tabelle <small class="muted">tocca per inserire</small></h3>
      ${Object.entries(DB.meta).map(([t, m]) => `<details${t === 'contenuto' ? ' open' : ''}><summary><span data-azione="sql-inserisci" data-v="${t}">${t}</span><small>${tab(t).length.toLocaleString('it-IT')}</small></summary>
          <ul>${COLONNE[t].map(c => `<li data-azione="sql-inserisci" data-v="${c}">${c}${m.pk.includes(c) ? ' <span class="k pk">PK</span>' : ''}${m.fk.includes(c) ? ' <span class="k fk">FK</span>' : ''}</li>`).join('')}</ul></details>`).join('')}
    </aside>
  </div>`, 'pagina-sql');
};
function eseguiSQL() {
  const ta = $('#sql-in'); if (!ta) return;
  sqlTesto = ta.value;
  try { sessionStorage.setItem('lanterna-sql', sqlTesto); } catch (e) { /* ignora */ }
  const out = $('#sql-out'), st = $('#sql-stato');
  try {
    const r = FlussoSQL.query(sqlTesto, TABELLE_SQL);
    $('#sql-evid').innerHTML = evidenziaSQL(sqlTesto);
    st.innerHTML = `<b>${r.righe.length.toLocaleString('it-IT')}</b> ${r.righe.length === 1 ? 'riga' : 'righe'} · ${r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(1)} ms${r.righe.length > 300 ? ' · si vedono le prime 300' : ''}`;
    st.className = 'sql-stato ok';
    const val = v => v === null || v === undefined ? '<span class="null">NULL</span>' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? `<span class="s-num">${Number.isInteger(v) ? v : Math.round(v * 100) / 100}</span>` : esc(v);
    out.innerHTML = r.righe.length ? `<div class="tab-scroll sql-tab"><table class="tabella db"><thead><tr><th>#</th>${r.colonne.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${r.righe.slice(0, 300).map((rw, i) => `<tr style="--i:${Math.min(i, 20)}"><td class="muted">${i + 1}</td>${rw.map(v => `<td>${val(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : '<div class="vuoto">La query è corretta ma non restituisce righe.</div>';
  } catch (e) {
    const pos = e.pos ?? null;
    $('#sql-evid').innerHTML = evidenziaSQL(sqlTesto, pos);
    st.textContent = 'Errore'; st.className = 'sql-stato ko';
    const riga = pos !== null ? sqlTesto.slice(0, pos).split('\n').length : null;
    out.innerHTML = `<div class="sql-errore"><b>${esc(e.name === 'ErroreSQL' ? 'Errore nella query' : 'Errore')}${riga ? ` (riga ${riga})` : ''}</b><p>${esc(e.message)}</p></div>`;
  }
}

/* =========================== STATISTICHE (ogni grafico è una query) =========================== */
const STAT_SQL = {
  generi: { t: 'Titoli per genere', s: `SELECT g.nome AS genere, COUNT(*) AS titoli
FROM classificato cl
JOIN genere g ON g.id_genere = cl.id_genere
GROUP BY g.nome
ORDER BY titoli DESC;`, tipo: 'barre-o', unita: '' },
  canali: { t: 'Titoli per canale YouTube', s: `SELECT canale, COUNT(*) AS titoli
FROM contenuto
GROUP BY canale
ORDER BY titoli DESC;`, tipo: 'barre-o', unita: '' },
  dispositivi: { t: 'Riproduzioni per dispositivo', s: `SELECT dispositivo, COUNT(*) AS riproduzioni
FROM riproduzione
GROUP BY dispositivo
ORDER BY riproduzioni DESC;`, tipo: 'barre-v', unita: '' },
  incassi: { t: 'Incassi mensili (pagamenti riusciti)', s: `SELECT SUBSTR(data_ora, 1, 7) AS mese, ROUND(SUM(importo), 2) AS incasso
FROM pagamento
WHERE esito = 'ok'
GROUP BY mese
ORDER BY mese;`, tipo: 'linea', unita: '€' },
  voti: { t: 'I titoli più votati', s: `SELECT c.titolo, ROUND(AVG(v.voto), 1) AS media, COUNT(*) AS voti
FROM valuta v
JOIN contenuto c ON c.id_contenuto = v.id_contenuto
GROUP BY c.titolo
ORDER BY media DESC, voti DESC
LIMIT 8;`, tipo: 'barre-o', unita: '★', max: 5 },
};
const KPI_SQL = [
  ['Utenti', 'SELECT COUNT(*) FROM utente', ''],
  ['Profili', 'SELECT COUNT(*) FROM profilo', ''],
  ['Film', "SELECT COUNT(*) FROM contenuto WHERE tipo = 'film'", ''],
  ['Episodi di serie', 'SELECT COUNT(*) FROM episodio', ''],
  ['Persone', 'SELECT COUNT(*) FROM persona', ''],
  ['Incasso totale', "SELECT ROUND(SUM(importo), 2) FROM pagamento WHERE esito = 'ok'", '€'],
];
const fmtNum = (v, u) => u === '€' ? euro(v) : (Number.isInteger(v) ? v.toLocaleString('it-IT') : v.toLocaleString('it-IT', { maximumFractionDigits: 1 })) + (u && u !== '€' ? ' ' + u : '');
function grafico(id) {
  const g = STAT_SQL[id];
  let r; try { r = FlussoSQL.query(g.s, TABELLE_SQL); } catch (e) { return vuoto('Errore: ' + esc(e.message)); }
  const et = r.righe.map(x => x[0] ?? '—'), val = r.righe.map(x => +x[1] || 0);
  const max = g.max || Math.max(1, ...val);
  if (g.tipo === 'barre-o') {
    return `<div class="g-barre-o">${et.map((e, i) => `<div class="g-riga" data-tip="${esc(e)}: ${fmtNum(val[i], g.unita)}${r.colonne[2] ? ' · ' + r.righe[i][2] + ' ' + r.colonne[2] : ''}">
      <span class="g-et">${esc(e)}</span><span class="g-traccia"><i style="--v:${val[i] / max};--i:${i}"></i></span><b>${fmtNum(val[i], g.unita)}</b></div>`).join('')}</div>`;
  }
  if (g.tipo === 'barre-v') {
    return `<div class="g-barre-v">${et.map((e, i) => `<div class="g-col" data-tip="${esc(e)}: ${val[i]} riproduzioni"><b>${val[i]}</b><span class="g-traccia-v"><i style="--v:${val[i] / max};--i:${i}"></i></span><span class="g-et">${esc(e)}</span></div>`).join('')}</div>`;
  }
  // linea: incassi nel tempo
  const W = 1180, H = 300, px = 44, py = 18, n = val.length;
  const x = i => px + (W - px - 12) * (n > 1 ? i / (n - 1) : .5), y = v => H - 26 - (H - 26 - py) * (v / max);
  const pts = val.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const passi = 4, griglia = Array.from({ length: passi + 1 }, (_, k) => max * k / passi);
  const mesi = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  const etMese = s => `${mesi[+s.slice(5, 7) - 1]} ${s.slice(2, 4)}`;
  const ogni = Math.ceil(n / 12);
  return `<svg class="g-linea" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(g.t)}">
    ${griglia.map(v => `<line x1="${px}" x2="${W - 12}" y1="${y(v)}" y2="${y(v)}" class="g-grid"/><text x="${px - 8}" y="${y(v) + 4}" class="g-ax" text-anchor="end">${Math.round(v)}</text>`).join('')}
    <polygon class="g-area" points="${x(0)},${y(0)} ${pts} ${x(n - 1)},${y(0)}"/>
    <polyline class="g-tratto" points="${pts}" pathLength="1"/>
    ${et.map((m, i) => i % ogni === 0 ? `<text x="${x(i)}" y="${H - 6}" class="g-ax" text-anchor="middle">${etMese(m)}</text>` : '').join('')}
    ${val.map((v, i) => `<g class="g-punto" data-tip="${etMese(et[i])}: ${euro(v)}"><rect x="${x(i) - (W / n) / 2}" y="0" width="${W / n}" height="${H - 20}" fill="transparent"/><line x1="${x(i)}" x2="${x(i)}" y1="${py}" y2="${H - 26}" class="g-croce"/><circle cx="${x(i)}" cy="${y(v)}" r="4.5"/></g>`).join('')}
  </svg>`;
}
pagine.statistiche = () => {
  const kpi = KPI_SQL.map(([t, s, u]) => { let v = '—'; try { v = fmtNum(FlussoSQL.query(s, TABELLE_SQL).righe[0][0] ?? 0, u); } catch (e) { /* ignora */ } return `<div class="kpi" data-tip="${esc(s)}"><small>${t}</small><b>${v}</b></div>`; }).join('');
  const card = (id, cls = '') => `<section class="box g-card ${cls}"><div class="g-top"><h2>${STAT_SQL[id].t}</h2>
      <button class="g-q" data-azione="g-query" aria-expanded="false">Query</button></div>
      ${grafico(id)}
      <div class="g-sql" hidden><pre class="evidenza statica">${evidenziaSQL(STAT_SQL[id].s)}</pre>
      <button class="btn grigio piccolo-g" data-azione="sql-apri" data-id="${id}">Apri nel SQL Lab ›</button></div></section>`;
  return pagina(`${datiNav('statistiche')}<h1>Statistiche</h1>
    <p class="nota">Ogni numero e ogni grafico è il risultato di una <b>query SQL</b> eseguita dal motore di Lanterna sui dati vivi: tocca "Query" per vederla.</p>
    <div class="kpi-riga">${kpi}</div>
    <div class="g-griglia">${card('incassi', 'largo')}${card('generi')}${card('canali')}${card('voti')}${card('dispositivi')}</div>`);
};
// tooltip unico per i grafici
document.addEventListener('mouseover', ev => {
  const t = ev.target.closest && ev.target.closest('.pagina [data-tip]'); let tip = $('#g-tip');
  if (!t) { tip?.classList.remove('on'); return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'g-tip'; document.body.appendChild(tip); }
  tip.textContent = t.dataset.tip; tip.classList.add('on');
});
document.addEventListener('mousemove', ev => {
  const tip = $('#g-tip'); if (!tip || !tip.classList.contains('on')) return;
  tip.style.transform = `translate(${Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8)}px, ${ev.clientY - 40}px)`;
}, { passive: true });

/* =========================== DIAGRAMMA E/R =========================== */
pagine.er = () => pagina(`${datiNav('er')}<h1>Diagramma E/R</h1>
  <div class="stat">
    <div><b>13</b><small>entità</small></div><div><b>4</b><small>relazioni N:M</small></div>
    <div><b>15</b><small>relazioni in tutto</small></div><div><b>3</b><small>entità deboli (PROFILO, FILM, SERIE)</small></div>
  </div>
  <div class="er-guida">
    <div><span class="er-pallino a3"></span><b>A sinistra</b><small>abbonamenti: piano, abbonamento, pagamento</small></div>
    <div><span class="er-pallino a2"></span><b>Al centro</b><small>utente, profilo, riproduzione, episodio</small></div>
    <div><span class="er-pallino centro"></span><b>A destra</b><small>catalogo: contenuto, film, serie, generi, persone</small></div>
    <div><span class="er-pallino a1"></span><b>buildER</b><small>disegnato ed esportato con l'editor buildER</small></div>
  </div>
  <div class="er-vista" aria-label="Diagramma E/R: trascina per spostare, rotellina o pulsanti per lo zoom">
    <div class="er-tela"><img src="docs/er-diagram.svg" alt="Diagramma E/R di Lanterna fatto con buildER" draggable="false"></div>
    <div class="er-comandi">
      <button data-er="meno" aria-label="Riduci">−</button><span class="er-zoom-val">100%</span><button data-er="piu" aria-label="Ingrandisci">+</button>
      <button data-er="adatta" aria-label="Adatta allo schermo">⤢</button>
      <a href="docs/er-diagram.svg" target="_blank" rel="noopener" aria-label="Apri a schermo intero">↗</a>
    </div>
    <p class="er-suggerimento">Trascina per spostarti · rotellina o doppio clic per lo zoom</p>
  </div>
  <p class="nota">In buildER: <i>Importa schema .erschema</i> → <code>docs/lanterna.erschema</code> (è il progetto da cui è esportato questo diagramma).</p>
  <div class="acc-griglia">
  <section class="box"><h2>Entità</h2><ul class="lista-er">
    ${Object.entries(DB.meta).filter(([, m]) => !m.tipo.startsWith('Relazione')).map(([k, m]) => `<li><a href="#/db/${k}"><b>${k.toUpperCase()}</b></a> <small>${m.tipo} · PK (${m.pk.join(', ')})</small></li>`).join('')}
  </ul></section>
  <section class="box"><h2>Relazioni</h2><ul class="lista-er">
    <li><b>POSSIEDE</b> UTENTE (1,N) — PROFILO (1,1) <small>identificante · al massimo PIANO.profili_max profili</small></li>
    <li><b>SOTTOSCRIVE</b> UTENTE (0,N) — ABBONAMENTO (1,1)</li>
    <li><b>RIF_PIANO</b> PIANO (0,N) — ABBONAMENTO (1,1)</li>
    <li><b>SALDATO_DA</b> ABBONAMENTO (0,N) — PAGAMENTO (1,1)</li>
    <li><b>COMPOSTA_DA</b> SERIE (1,N) — EPISODIO (1,1)</li>
    <li><b>CREA</b> PROFILO (0,N) — PLAYLIST (1,1)</li>
    <li><b>EFFETTUA</b> PROFILO (0,N) — RIPRODUZIONE (1,1)</li>
    <li><b>RIPRODUCE</b> CONTENUTO (0,N) — RIPRODUZIONE (1,1)</li>
    <li><b>RIF_EPISODIO</b> EPISODIO (0,N) — RIPRODUZIONE (0,1)</li>
    <li class="nm"><b>CLASSIFICATO</b> CONTENUTO (1,N) — GENERE (0,N) <small>N:M</small></li>
    <li class="nm"><b>PARTECIPA</b> PERSONA (1,N) — CONTENUTO (0,N) <small>N:M · ruolo, personaggio</small></li>
    <li class="nm"><b>CONTIENE</b> PLAYLIST (0,N) — CONTENUTO (0,N) <small>N:M · posizione, data_aggiunta</small></li>
    <li class="nm"><b>VALUTA</b> PROFILO (0,N) — CONTENUTO (0,N) <small>N:M · voto, data</small></li>
    <li><b>È_UN_FILM</b> CONTENUTO (0,1) — FILM (1,1) <small>1:1 · identifica FILM</small></li>
    <li><b>È_UNA_SERIE</b> CONTENUTO (0,1) — SERIE (1,1) <small>1:1 · identifica SERIE</small></li>
  </ul></section></div>`);

function preparaSchema() {
  const v = $('.er-vista'); if (!v) return;
  const tela = v.querySelector('.er-tela'), img = tela.querySelector('img');
  let s = 1, x = 0, y = 0, base = 1;
  const applica = (anim) => {
    tela.style.transition = anim && !RIDOTTO ? 'transform .35s cubic-bezier(.2,.8,.2,1)' : 'none';
    tela.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    v.querySelector('.er-zoom-val').textContent = Math.round(s / base * 100) + '%';
  };
  const adatta = (anim) => {
    const W = img.naturalWidth || 3306, H = img.naturalHeight || 2953;
    base = s = Math.min(v.clientWidth / W, v.clientHeight / H);
    x = (v.clientWidth - W * s) / 2; y = (v.clientHeight - H * s) / 2; applica(anim);
  };
  const zoom = (f, cx = v.clientWidth / 2, cy = v.clientHeight / 2, anim = true) => {
    const ns = Math.min(base * 6, Math.max(base * .8, s * f));
    x = cx - (cx - x) * (ns / s); y = cy - (cy - y) * (ns / s); s = ns; applica(anim);
  };
  img.complete ? adatta(false) : img.addEventListener('load', () => adatta(false), { once: true });
  v.addEventListener('wheel', e => { e.preventDefault(); const r = v.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top, false); }, { passive: false });
  let drag = null;
  v.addEventListener('pointerdown', e => { if (e.target.closest('button, a')) return; drag = { px: e.clientX, py: e.clientY, x, y }; v.setPointerCapture(e.pointerId); v.classList.add('trascina'); });
  v.addEventListener('pointermove', e => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; applica(false); });
  const fine = () => { drag = null; v.classList.remove('trascina'); };
  v.addEventListener('pointerup', fine); v.addEventListener('pointercancel', fine);
  v.addEventListener('dblclick', e => { const r = v.getBoundingClientRect(); zoom(1.8, e.clientX - r.left, e.clientY - r.top); });
  v.querySelector('[data-er="piu"]').onclick = () => zoom(1.4);
  v.querySelector('[data-er="meno"]').onclick = () => zoom(1 / 1.4);
  v.querySelector('[data-er="adatta"]').onclick = () => adatta(true);
}

/* =========================== AZIONI E TASTIERA =========================== */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione]'); if (!b) return;
  const a = b.dataset.azione, d = b.dataset;
  if (a === 'sql-esempio') {
    sqlEsempio = +d.i; sqlTesto = ESEMPI_SQL[sqlEsempio].s;
    document.querySelectorAll('.sql-es').forEach((x, i) => x.classList.toggle('on', i === sqlEsempio));
    $('#sql-in').value = sqlTesto;
    $('#sql-spiega').innerHTML = `<span class="kicker">${esc(ESEMPI_SQL[sqlEsempio].c)}</span><p>${ESEMPI_SQL[sqlEsempio].d}</p>`;
    eseguiSQL();
  } else if (a === 'sql-esegui') eseguiSQL();
  else if (a === 'sql-pulisci') { const ta = $('#sql-in'); ta.value = ''; $('#sql-evid').innerHTML = '\n'; ta.focus(); }
  else if (a === 'sql-copia') navigator.clipboard?.writeText($('#sql-in').value).then(() => toast('Query copiata'), () => toast('Copia non disponibile'));
  else if (a === 'sql-inserisci') {
    ev.preventDefault();
    const ta = $('#sql-in'), s = ta.selectionStart, e2 = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + d.v + ta.value.slice(e2);
    ta.focus(); ta.selectionStart = ta.selectionEnd = s + d.v.length;
    $('#sql-evid').innerHTML = evidenziaSQL(ta.value);
  } else if (a === 'g-query') {
    const box = b.closest('.g-card').querySelector('.g-sql');
    box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden));
  } else if (a === 'sql-apri') {
    sqlTesto = STAT_SQL[d.id].s; sqlEsempio = -1;
    try { sessionStorage.setItem('lanterna-sql', sqlTesto); } catch (e) { /* ignora */ }
    location.hash = '#/sql';
  }
});
document.addEventListener('input', ev => { if (ev.target.id === 'sql-in') $('#sql-evid').innerHTML = evidenziaSQL(ev.target.value); });
// editor SQL: Ctrl+Invio esegue, Tab inserisce spazi, il testo colorato segue lo scroll
document.addEventListener('keydown', ev => {
  if (ev.target.id !== 'sql-in') return;
  if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); eseguiSQL(); }
  if (ev.key === 'Tab' && !ev.shiftKey) {
    ev.preventDefault(); const ta = ev.target, s = ta.selectionStart;
    ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2;
    $('#sql-evid').innerHTML = evidenziaSQL(ta.value);
  }
});
document.addEventListener('scroll', ev => {
  if (ev.target.id === 'sql-in') { const p = $('#sql-evid'); p.scrollTop = ev.target.scrollTop; p.scrollLeft = ev.target.scrollLeft; }
}, true);

// dopo ogni pagina: lo schema E/R diventa zoomabile, il SQL Lab esegue la query
function dopoDati(pag) {
  if (pag === 'er') preparaSchema();
  if (pag === 'sql') eseguiSQL();
}
// se l'app è stata aperta direttamente su una di queste pagine, la si ridisegna ora che esistono
if (['db', 'sql', 'statistiche', 'er'].includes(location.hash.replace(/^#\//, '').split('/')[0]) && typeof render === 'function') render();
