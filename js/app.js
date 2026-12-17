// Lanterna — app PWA (JavaScript puro, nessuna libreria).
// I dati arrivano da js/data.js (oggetto DB): ogni array è una tabella del database.
// Le modifiche fatte dall'utente (riproduzioni, voti, playlist) sono salvate nel browser.

/* =========================== STATO LOCALE =========================== */
const KEY = 'flusso-stato-v3'; // nome della chiave rimasto dalla prima versione (Flusso), così chi usava l'app non perde i dati
const stato = (() => {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  return s || { profilo: null, riproduzione: [], valuta: [], playlist: [], contiene: [], rimossi: [] };
})();
function salva() { try { localStorage.setItem(KEY, JSON.stringify(stato)); } catch (e) { /* storage non disponibile */ } }

// Account creati con la registrazione (js/accesso.js): sono salvati nel browser e aggiunti alle tabelle del DB,
// così compaiono anche in "Database", in SQL Lab e nelle statistiche, come righe vere.
for (const k of ['utenti', 'profili', 'abbonamenti', 'pagamenti']) stato[k] = stato[k] || [];
stato.immagini = stato.immagini || {};      // immagine scelta per ogni profilo: { "id_utente|nome": percorso o foto }
stato.chiusi = stato.chiusi || {};         // abbonamenti chiusi cambiando piano: { id_abbonamento: data_fine }
if (!('sessione' in stato)) stato.sessione = null; // id_utente di chi ha fatto l'accesso (null = nessuno)
// senza "Ricordami" l'accesso dura solo finché il browser resta aperto
try { if (stato.sessione && stato.ricorda === false && !sessionStorage.getItem('flusso-attiva')) { stato.sessione = null; stato.profilo = null; } } catch (e) { /* niente */ }
DB.utente.push(...stato.utenti); DB.profilo.push(...stato.profili);
DB.abbonamento.push(...stato.abbonamenti); DB.pagamento.push(...stato.pagamenti);
DB.abbonamento.forEach(a => { if (stato.chiusi[a.id_abbonamento]) { a.stato = 'cancellato'; a.data_fine = stato.chiusi[a.id_abbonamento]; a.rinnovo_auto = false; } });
// lingua scelta per ogni profilo (pagina Lingua): sovrascrive l'attributo "lingua" di PROFILO
stato.lingue = stato.lingue || {};
DB.profilo.forEach(p => { const l = stato.lingue[p.id_utente + '|' + p.nome_profilo]; if (l) p.lingua = l; });
if (stato.sessione && !DB.utente.some(u => u.id_utente === stato.sessione)) stato.sessione = null;
if (stato.profilo && stato.profilo.id_utente !== stato.sessione) stato.profilo = null;

// Unisce i dati di esempio con quelli creati dall'utente
function tab(nome) {
  const base = DB[nome] || [];
  if (nome === 'riproduzione') return base.concat(stato.riproduzione);
  if (nome === 'playlist') return base.concat(stato.playlist);
  if (nome === 'valuta') {
    const loc = stato.valuta;
    return base.filter(v => !loc.some(l => l.id_utente === v.id_utente && l.nome_profilo === v.nome_profilo && l.id_contenuto === v.id_contenuto)).concat(loc);
  }
  if (nome === 'contiene') {
    return base.filter(r => !stato.rimossi.some(x => x.id_playlist === r.id_playlist && x.id_contenuto === r.id_contenuto))
      .concat(stato.contiene);
  }
  return base;
}

/* =========================== QUERY (come JOIN) =========================== */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _cont = new Map();
const cont = id => { const k = +id; let c = _cont.get(k); if (!c) { c = DB.contenuto.find(x => x.id_contenuto === k); if (c) _cont.set(k, c); } return c; };
const _sotto = new Map();
const sotto = c => { let x = _sotto.get(c.id_contenuto); if (!x) { x = DB[c.tipo].find(y => y.id_contenuto === c.id_contenuto); if (x) _sotto.set(c.id_contenuto, x); } return x; };
// generi di ogni titolo: indice costruito una volta sola
let _generiDi = null;
const generiDi = c => {
  if (!_generiDi || _generiDi.n !== DB.classificato.length) {
    _generiDi = new Map(); _generiDi.n = DB.classificato.length;
    const gen = new Map(DB.genere.map(g => [g.id_genere, g]));
    for (const r of DB.classificato) { const l = _generiDi.get(r.id_contenuto) || []; l.push(gen.get(r.id_genere)); _generiDi.set(r.id_contenuto, l); }
  }
  return _generiDi.get(c.id_contenuto) || [];
};
const castDi = c => DB.partecipa.filter(r => r.id_contenuto === c.id_contenuto).map(r => ({ ...r, p: DB.persona.find(p => p.id_persona === r.id_persona) }));
const episodiDi = id => DB.episodio.filter(e => e.id_serie === +id);
const episodio = id => id ? DB.episodio.find(e => e.id_episodio === +id) : null;
const nomePersona = p => p.cognome ? `${p.nome} ${p.cognome}` : p.nome;
const iniziali = p => nomePersona(p).split(' ').map(x => x[0]).join('').slice(0, 2);
const profiloCorr = () => stato.profilo && DB.profilo.find(p => p.id_utente === stato.profilo.id_utente && p.nome_profilo === stato.profilo.nome_profilo);
const stessoProfilo = (r, p = profiloCorr()) => p && r.id_utente === p.id_utente && r.nome_profilo === p.nome_profilo;
// Bambini: solo titoli per tutti o 7+ e mai horror, thriller, guerra o romantici
const ETA_BAMBINO = ['T', '7+'];
const GENERI_NO_BAMBINI = new Set([6, 4, 11, 13]);
const _perBambini = new Map();
const perBambini = c => {
  if (!_perBambini.has(c.id_contenuto)) _perBambini.set(c.id_contenuto, ETA_BAMBINO.includes(c.classificazione_eta) && !generiDi(c).some(g => GENERI_NO_BAMBINI.has(g.id_genere)));
  return _perBambini.get(c.id_contenuto);
};
// Catalogo: solo film in italiano dai canali YouTube ufficiali (i vecchi film dell'Internet Archive sono stati tolti)
const inCatalogo = c => !!c.youtube || !!c.esclusivo;
// ESCLUSIVI (classici dell'Internet Archive, senza pubblicità): si guardano solo con i piani Standard e Premium
const PIANI_ESCLUSIVI = [2, 3];
const puoEsclusivi = () => { const p = profiloCorr(); const pi = p && pianoAttivo(p.id_utente); return !!pi && PIANI_ESCLUSIVI.includes(pi.id_piano); };
const bloccato = c => !!c.esclusivo && !puoEsclusivi();
const visibile = c => { if (!inCatalogo(c)) return false; const p = profiloCorr(); return !p || p.tipo !== 'bambino' || perBambini(c); };
// "Prossimamente": titoli con data di aggiunta futura → si vedono nella pagina Nuovi e popolari ma non si possono ancora guardare
const OGGI = (() => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })();
const prossimamente = c => c.data_aggiunta > OGGI;
const nuovo = c => !prossimamente(c) && (Date.parse(OGGI) - Date.parse(c.data_aggiunta)) / 864e5 <= 30;
// video che YouTube non lascia vedere fuori dal suo sito: si nascondono dal catalogo
const YT_BLOCCATI_NOTI = ['H0fWuHCc9wA', '8dgEhY5n_9w', 'DhHw_V79EY8'];
const ytBloccato = c => !!c.youtube && (YT_BLOCCATI_NOTI.includes(c.youtube) || (stato.ytBloccati || []).includes(c.youtube));
const catalogo = () => DB.contenuto.filter(c => visibile(c) && !prossimamente(c) && !ytBloccato(c));
const inArrivo = () => DB.contenuto.filter(c => visibile(c) && prossimamente(c)).sort((a, b) => a.data_aggiunta.localeCompare(b.data_aggiunta));
const fmtGiorno = d => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
// Lingue: audio originale e sottotitoli (dal catalogo dell'Internet Archive)
const LINGUE = { it: 'Italiano', en: 'Inglese', fr: 'Francese', de: 'Tedesco', es: 'Spagnolo', ru: 'Russo', ja: 'Giapponese', sv: 'Svedese', da: 'Danese', pt: 'Portoghese', hi: 'Hindi', fi: 'Finlandese', nl: 'Olandese', zh: 'Cinese', pl: 'Polacco', cs: 'Ceco', muto: 'Muto (didascalie)' };
const nomeLingua = l => LINGUE[l] || (l || '').toUpperCase();
// popolarità (scaricamenti sull'Internet Archive) per le Top 10
const popolarita = c => c.popolarita || 0;

// medie dei voti calcolate una volta per pagina (con 1000 titoli evita di rileggere tutti i voti per ogni card)
let _medie = null;
function media(c) {
  if (!_medie) {
    _medie = new Map();
    for (const v of tab('valuta')) { const x = _medie.get(v.id_contenuto) || { s: 0, n: 0 }; x.s += v.voto; x.n++; _medie.set(v.id_contenuto, x); }
  }
  const x = _medie.get(c.id_contenuto);
  return x ? { m: x.s / x.n, n: x.n } : null;
}
function durataSec(c, ep) {
  if (ep) return ep.durata_min * 60;
  const s = sotto(c);
  if (c.tipo === 'film') return s.durata_min * 60;
  return episodiDi(c.id_contenuto).reduce((a, e) => a + e.durata_min * 60, 0);
}
function fmtDurata(sec) {
  sec = Math.round(sec);
  if (sec < 3600) return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  return `${Math.floor(sec / 3600)} h ${Math.floor((sec % 3600) / 60)} min`;
}
const nStagioni = c => Math.max(...episodiDi(c.id_contenuto).map(e => e.n_stagione));
function infoBreve(c) {
  const s = sotto(c);
  if (c.tipo === 'film') return `${c.anno_uscita ? c.anno_uscita + ' · ' : ''}${Math.floor(s.durata_min / 60)} h ${s.durata_min % 60} min`;
  const st = nStagioni(c); return `${c.anno_uscita ? c.anno_uscita + ' · ' : ''}${st} ${st > 1 ? 'stagioni' : 'stagione'}`;
}
const TIPO = { film: { label: 'Film', icon: '🎬' }, serie: { label: 'Serie TV', icon: '📺' } };
const fmtData = d => d ? new Date(d.replace(' ', 'T')).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const euro = n => n.toFixed(2).replace('.', ',') + ' €';

/* =========================== IMMAGINI =========================== */
// 1) Copertina generata (js/arte.js): c'è sempre, anche offline → mai un riquadro vuoto.
// 2) Foto reale solo come sfondo dei banner: caricamento lazy, compare in dissolvenza quando è pronta;
//    se non carica si prova picsum, poi si rimuove e resta la copertina generata.
const hue = id => (id * 47) % 360;
const SENZA_FOTO = new URLSearchParams(location.search).get('foto') === '0'; // ?foto=0: solo copertine generate
const arte = (c, forma = 'larga', extra = '', alt = '') =>
  `<img class="arte" src="${ARTE.svg(c, forma, extra)}" alt="${esc(alt)}" loading="lazy" decoding="async" draggable="false">`;
function foto(src, fb, alt = '', cls = '') {
  if (SENZA_FOTO) return '';
  // "no-lazy" (sfondo del banner): si carica subito e con priorità alta
  const carica = cls.includes('no-lazy') ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<img class="foto ${cls}" src="${src}" data-fb="${fb}" alt="${esc(alt)}" ${carica} decoding="async" onload="this.classList.add('ok')" onerror="imgErr(this)">`;
}
// Locandina vera (attributo "copertina", da Wikimedia Commons) sopra la copertina generata di riserva
// Locandina vera? (le 20 di partenza e quelle scaricate da Wikimedia Commons in img/poster)
const haPoster = c => /img\/(locandine|poster)\//.test(c.copertina || '');
// Vetrina: se manca la locandina, sopra l'immagine del film si scrive il titolo come su un manifesto
const vetrina = c => c.copertina && !haPoster(c) ? `<span class="vetrina-tit" aria-hidden="true"><i></i><b>${esc(c.titolo)}</b><small>${[c.anno_uscita || '', c.regista ? esc(c.regista) : ''].filter(Boolean).join(' · ')}</small></span>` : '';
const locandina = (c, cls = '') => c.copertina ? foto(c.copertina, c.youtube ? `https://i.ytimg.com/vi/${c.youtube}/mqdefault.jpg` : '', '', 'su-arte ' + (c.youtube ? 'yt-img ' : '') + cls) : '';
const grandeYt = c => c.youtube ? foto(`https://i.ytimg.com/vi/${c.youtube}/maxresdefault.jpg`, c.copertina, '', 'su-arte no-lazy banner-nitido') : '';
// Sfondo dei banner: locandina sfocata + (su computer) il video vero che parte in silenzio
const sfondoBanner = (c) => `${arte(c, 'sfondo', 'b')}${c.youtube ? grandeYt(c) : locandina(c, 'no-lazy sfocata')}`;
// Primo file video di un contenuto: il film, oppure il primo episodio della serie
function videoDi(c, ep) {
  if (!c.id_archivio) return null;
  if (c.tipo === 'film') return DB.urlVideo(c.id_archivio, sotto(c).file_video);
  const e = ep || episodiDi(c.id_contenuto)[0];
  return e ? DB.urlVideo(c.id_archivio, e.file_video) : null;
}
const paginaArchivio = c => `https://archive.org/details/${encodeURIComponent(c.id_archivio)}`;
window.imgErr = img => {
  if (img.dataset.fb) { img.src = img.dataset.fb; img.dataset.fb = ''; return; }
  // Wikimedia a volte rifiuta troppe richieste insieme: si riprova una volta dopo un attimo
  if (!img.dataset.riprova) {
    img.dataset.riprova = '1'; const s = img.src;
    setTimeout(() => { if (img.isConnected) img.src = s + (s.includes('?') ? '&' : '?') + 'r=1'; }, 1200 + Math.random() * 1800);
    return;
  }
  img.remove();
};
const sfondo = c => `style="--h:${hue(c.id_contenuto)};--h2:${(hue(c.id_contenuto) + 50) % 360}"`;
// Le persone sono reali: niente volti inventati, solo le iniziali su un colore
const fotoPersona = p => `<span class="avatar-p" style="--h:${p.id_persona * 37 % 360}"><span>${esc(iniziali(p))}</span></span>`;

// Foto del profilo: volto (pravatar) per gli adulti, avatar disegnato (DiceBear) per i bambini.
// Sotto resta l'emoji del profilo: se la foto non carica si vede quella.
// Ritratto scelto in base al nome (così "Marco" ha un volto maschile e "Nonna Pina" uno anziano)
// I profili d'esempio hanno l'immagine già salvata nel progetto (img/profili): niente attese da siti esterni.
const PROFILI_LOCALI = { 'Marco': 'marco.jpg', 'Laura': 'laura.jpg', 'Ahmed': 'ahmed.jpg', 'Nonna Pina': 'nonna-pina.svg', 'Sofia': 'sofia.svg', 'Yasmin': 'yasmin.svg', 'Ospite': 'ospite.svg' };
function fotoProfilo(p) {
  const seme = [...(p.id_utente + p.nome_profilo)].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7);
  const loc = p.id_utente <= 3 && PROFILI_LOCALI[p.nome_profilo]; // solo gli account d'esempio
  // immagine scelta dall'utente (galleria o foto caricata) → "emoji" = nessuna immagine, solo l'emoji
  const scelta = stato.immagini && stato.immagini[p.id_utente + '|' + p.nome_profilo];
  if (scelta === 'emoji') return '';
  // i profili creati dall'utente senza immagine prendono un avatar disegnato da DiceBear
  const src = scelta ? scelta : loc ? 'img/profili/' + loc
    : p.tipo === 'bambino'
    ? `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(p.nome_profilo)}&mouth=variant23,variant24,variant26&backgroundColor=transparent`
    : `https://api.dicebear.com/9.x/notionists/svg?seed=${seme}&backgroundColor=transparent`;
  return foto(src, '', p.nome_profilo, 'su-arte');
}
const avatarProfilo = (p, colore, cls = '') => `<span class="avatar ${cls} c${colore % 5}"><span class="av-emoji">${p.avatar || '👤'}</span>${fotoProfilo(p)}</span>`;

/* =========================== COMPONENTI =========================== */
// Card verticale con la locandina vera (2:3), come nelle app di streaming
function card(c, opz = {}) {
  const med = media(c);
  return `<a class="card" href="#/c/${c.id_contenuto}" data-card="${c.id_contenuto}" aria-label="${esc(c.titolo)}">
    <div class="thumb" ${sfondo(c)}>
      ${c.copertina ? '' : arte(c, 'poster', '', c.titolo)}
      ${locandina(c)}
      ${c.copertina ? `<span class="card-tit-riserva" aria-hidden="true">${esc(c.titolo)}</span>` : ''}
      ${vetrina(c)}
      <span class="riflesso" aria-hidden="true"></span>
      ${bollinoTop(c)}
      ${c.esclusivo ? `<span class="bollino-esc${bloccato(c) ? ' chiuso' : ''}" title="Esclusivo Standard e Premium, senza pubblicità">${bloccato(c) ? '🔒 ' : ''}ESCLUSIVO</span>` : ''}
      ${prossimamente(c) ? `<span class="badge-pross">${fmtGiorno(c.data_aggiunta)}</span>` : nuovo(c) ? '<span class="badge-nuovo">Nuovo</span>' : ''}
      ${opz.perc != null ? `<span class="barra"><i style="width:${opz.perc}%"></i></span>` : ''}
      <span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span>
    </div>
    <div class="card-info">
      <b>${esc(opz.sotto || c.titolo)}</b>
      <small>${esc(opz.dett || infoBreve(c))}${med && !opz.dett ? ` · ★ ${med.m.toFixed(1)}` : ''}</small>
    </div>
  </a>`;
}
function poster(c, n) {
  return `<a class="top10" href="#/c/${c.id_contenuto}" aria-label="${n}. ${esc(c.titolo)}" style="--n:${n}">
    <span class="top-n">${n}</span>
    <span class="poster" data-card="${c.id_contenuto}" ${sfondo(c)}>${c.copertina ? '' : arte(c, 'poster', '', c.titolo)}${locandina(c)}${vetrina(c)}</span>
  </a>`;
}
const riga = (titolo, html, cls = '', link = '') => html ? `<section class="riga ${cls}">
  <div class="riga-h"><h2>${titolo}</h2>${link}<span class="pagine-riga" aria-hidden="true"></span></div>
  <div class="carosello inizio">
    <button class="freccia sx" data-azione="scorri" data-d="-1" aria-label="Scorri indietro" tabindex="-1">‹</button>
    <div class="scroller">${html}</div>
    <button class="freccia dx" data-azione="scorri" data-d="1" aria-label="Scorri avanti" tabindex="-1">›</button>
  </div></section>` : '';
const stelle = (m) => `<span class="stelle" aria-label="${m.toFixed(1)} su 5">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= Math.round(m) ? 'on' : ''}">★</span>`).join('')}</span>`;
// Stato vuoto: icona animata + messaggio (se il messaggio inizia con un'emoji, quella diventa l'icona)
const vuoto = (msg) => {
  const m = msg.match(/^(\p{Extended_Pictographic}️?)\s*/u);
  return `<div class="vuoto" role="status"><span class="vuoto-ic" aria-hidden="true">${m ? m[1] : '🎞️'}</span><span>${m ? msg.slice(m[0].length) : msg}</span></div>`;
};
// Stato di errore: se una pagina non si riesce a costruire non resta mai lo schermo bianco
const errorePagina = (e) => pagina(`<div class="errore-pagina" role="alert">
  <span class="vuoto-ic" aria-hidden="true">⚠️</span>
  <h1>Qualcosa non ha funzionato</h1>
  <p class="muted">La pagina non si è caricata correttamente (${esc(e && e.message || 'errore sconosciuto')}). I tuoi dati sono al sicuro.</p>
  <div class="hero-btn"><button class="btn bianco" onclick="render()">↻ Riprova</button><a class="btn grigio" href="#/">Torna alla Home</a></div></div>`);
const pagina = (html, cls = '') => `<div class="pagina ${cls}">${html}</div>`;
// Griglia "a blocchi": con centinaia di titoli se ne mostrano 48 e i successivi arrivano mentre scorri (scroll infinito)
const BLOCCO = 48, _code = new Map(); let _codaId = 0;
function grigliaProgressiva(lista, opz = {}) {
  const id = ++_codaId;
  if (lista.length > BLOCCO) _code.set(id, { lista, da: BLOCCO, opz });
  return `<div class="griglia">${lista.slice(0, BLOCCO).map(c => card(c, opz)).join('')}</div>${lista.length > BLOCCO ? `<div class="altri" data-coda="${id}" aria-hidden="true"><span class="spinner"></span></div>` : ''}`;
}
function caricaBlocco(el) {
  const q = _code.get(+el.dataset.coda);
  if (!q) { osservaAltri?.unobserve(el); el.remove(); return; }
  const g = el.previousElementSibling, nuovi = q.lista.slice(q.da, q.da + BLOCCO);
  q.da += BLOCCO;
  g.insertAdjacentHTML('beforeend', nuovi.map(c => card(c, q.opz)).join(''));
  if (!RIDOTTO) [...g.children].slice(-nuovi.length).forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 12) * 25, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
  if (q.da >= q.lista.length) { _code.delete(+el.dataset.coda); osservaAltri?.unobserve(el); el.remove(); }
}
const osservaAltri = 'IntersectionObserver' in window ? new IntersectionObserver(voci => voci.forEach(v => { if (v.isIntersecting) caricaBlocco(v.target); }), { rootMargin: '900px 0px' }) : null;
// riserva: controllo anche durante lo scroll (alcuni browser non avvisano se la pagina è in secondo piano)
function controllaAltri() { document.querySelectorAll('.altri').forEach(el => { if (el.getBoundingClientRect().top < innerHeight + 900) caricaBlocco(el); }); }
window.addEventListener('scroll', () => { clearTimeout(controllaAltri.t); controllaAltri.t = setTimeout(controllaAltri, 120); }, { passive: true });
function attivaAltri() {
  setTimeout(controllaAltri, 200);
  document.querySelectorAll('.altri').forEach(el => { if (osservaAltri) osservaAltri.observe(el); else { const q = _code.get(+el.dataset.coda); if (q) { el.previousElementSibling.insertAdjacentHTML('beforeend', q.lista.slice(q.da).map(c => card(c, q.opz)).join('')); } el.remove(); } });
}

/* =========================== PAGINE =========================== */
const pagine = {};

// --- Scelta profilo ("Chi sta guardando?") ---
// Si vedono solo i profili dell'account con cui si è fatto l'accesso. "Gestisci profili" permette di eliminare
// quelli creati da te; i profili con PIN chiedono il codice prima di entrare.
let gestisciProfili = false;
pagine.chi = () => {
  const u = DB.utente.find(x => x.id_utente === stato.sessione);
  const profili = DB.profilo.filter(p => p.id_utente === u.id_utente);
  const creati = new Set(stato.profili.filter(p => p.id_utente === u.id_utente).map(p => p.nome_profilo));
  const tile = profili.map((p, i) => `
    <div class="profilo-cella" style="--i:${i}">
      <button class="profilo-btn" data-azione="${gestisciProfili ? 'modifica-profilo' : 'scegli-profilo'}" data-u="${p.id_utente}" data-p="${esc(p.nome_profilo)}">
        ${avatarProfilo(p, u.id_utente + i)}${gestisciProfili ? '<span class="matita" aria-hidden="true">✎</span>' : ''}
        <span class="pn">${esc(p.nome_profilo)}${p.pin ? ' <span class="lucchetto" title="Protetto da PIN">🔒</span>' : ''}</span>
        ${p.tipo === 'bambino' ? '<span class="badge">Bambini</span>' : ''}
      </button>
      ${gestisciProfili && creati.has(p.nome_profilo) ? `<button class="elimina-prof" data-azione="elimina-profilo" data-p="${esc(p.nome_profilo)}" aria-label="Elimina il profilo ${esc(p.nome_profilo)}">✕</button>` : ''}
    </div>`).join('');
  const nuovo = profili.length < 5 ? `<div class="profilo-cella" style="--i:${profili.length}"><a class="profilo-btn" href="#/nuovo-profilo"><span class="avatar aggiungi">＋</span><span class="pn">${T('aggiungi_p')}</span></a></div>` : '';
  return `<div class="chi"><h1>${gestisciProfili ? T('gestisci_p') : T('chi')}</h1>
    <div class="profili grandi">${tile}${nuovo}</div>
    <div class="chi-azioni">
      <button class="btn contorno" data-azione="gestisci-profili">${gestisciProfili ? T('fatto') : T('gestisci_p')}</button>
      <button class="btn testo" data-azione="esci">${T('esci')}</button>
    </div>
    ${gestisciProfili ? '<p class="muted">Clicca su un profilo per cambiarne l\'immagine. Con ✕ elimini i profili che hai creato tu.</p>' : ''}
    <p class="muted chi-piano">${esc(u.nome)} ${esc(u.cognome)} · ${esc(pianoAttivo(u.id_utente)?.nome || 'nessun piano attivo')}</p></div>`;
};

// --- Home / catalogo ---
const HERO = [4, 13, 3, 2];
let heroIdx = 0, heroTimer = null, filtroTipo = 'tutti', filtroLingua = '', filtroGenere = '', filtroOrdine = 'pop';
// indice genere → titoli (calcolato una volta per lista: con centinaia di film evita migliaia di ricerche)
function generiIndice(lista) {
  const ids = new Set(lista.map(c => c.id_contenuto)), out = {};
  for (const r of DB.classificato) if (ids.has(r.id_contenuto)) (out[r.id_genere] = out[r.id_genere] || []).push(cont(r.id_contenuto));
  return out;
}
const topDieci = tipo => catalogo().filter(c => c.tipo === tipo).sort((a, b) => popolarita(b) - popolarita(a)).slice(0, 10);
// posizione di un titolo nella Top 10 film (0 se non c'è): serve per il bollino rosso "TOP 10"
let _top10 = null, _top10Chiave = '';
const posTop10 = c => { const k = (profiloCorr()?.nome_profilo || '') + catalogo().length; if (!_top10 || _top10Chiave !== k) { _top10 = new Map(topDieci('film').map((x, i) => [x.id_contenuto, i + 1])); _top10Chiave = k; } return _top10.get(c.id_contenuto) || 0; };
const bollinoTop = c => posTop10(c) ? '<span class="bollino-top" aria-label="Top 10"><small>TOP</small>10</span>' : '';
// video di sfondo del banner: parte da un punto "interessante" (circa il 20% del film)
const inizioAnteprima = c => c.tipo === 'film' ? Math.round(sotto(c).durata_min * 60 * 0.2) : 60;
const videoSfondo = c => {
  // film di YouTube: segnaposto, il lettore ufficiale (muto) arriva dopo qualche secondo
  // film di YouTube: niente video nell'anteprima (il lettore di YouTube può mostrare pubblicità), solo l'immagine che si muove piano
  if (c.youtube) return '';
  const u = videoDi(c); return u ? `<video class="hero-video" muted playsinline preload="none" data-src="${u}#t=${inizioAnteprima(c)}" aria-hidden="true"></video>` : '';
};
// comandi al lettore YouTube (mute, unMute) senza librerie: postMessage dell'API ufficiale
const ytComando = (f, func) => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*'); } catch (e) { /* niente */ } };
function heroHtml(c) {
  const med = media(c), gen = generiDi(c).map(g => g.nome).join(' · ');
  return `<div class="hero-bg" ${sfondo(c)}>${sfondoBanner(c)}${videoSfondo(c)}</div>
    <button class="hero-audio" data-azione="audio" aria-label="Attiva l'audio dell'anteprima" hidden>🔇</button>
    ${haPoster(c) ? `<div class="hero-locandina">${locandina(c, 'no-lazy')}</div>` : '<div class="hero-locandina" hidden></div>'}
    <div class="hero-txt">
      <span class="kicker"><svg class="marchio" aria-hidden="true"><use href="#marchio"/></svg> ${TIPO[c.tipo].label.toUpperCase()}</span>
      <h1>${esc(c.titolo)}</h1>
      ${posTop10(c) ? `<div class="hero-top10"><span class="bollino-top grande"><small>TOP</small>10</span><b>N. ${posTop10(c)} in Italia oggi</b></div>` : ''}
      <div class="hero-meta">${med ? `<span class="match">${Math.round(med.m * 20)}% di gradimento</span>` : ''}${c.anno_uscita ? `<span class="hero-anno">${c.anno_uscita}</span>` : ''}<span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span><span>${esc(infoBreve(c).split(' · ').slice(1).join(' · '))}</span></div>
      <p>${esc(c.trama)}</p>
      ${c.attori ? `<p class="hero-cast"><span>Con:</span> ${esc(c.attori)}</p>` : ''}
      <div class="hero-gen">${esc(gen)}</div>
      <div class="hero-btn">
        <button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ ${T('riproduci')}</button>
        <a class="btn grigio" href="#/c/${c.id_contenuto}">ⓘ ${T('altre_info')}</a>
      </div>
    </div>
    <div class="hero-dots">${heroLista().map((h, i) => `<button class="${i === heroIdx ? 'on' : ''}" data-azione="hero" data-i="${i}" aria-label="Titolo ${i + 1}"></button>`).join('')}</div>`;
}
const heroLista = () => { const l = catalogo().sort((a, b) => popolarita(b) - popolarita(a)); return l.slice(0, 5).length ? l.slice(0, 5) : DB.contenuto.slice(0, 1); };

pagine.home = () => {
  const p = profiloCorr();
  const mieRip = tab('riproduzione').filter(r => stessoProfilo(r, p)).sort((a, b) => b.data_ora_inizio.localeCompare(a.data_ora_inizio));
  const continua = [];
  for (const r of mieRip) if (!r.completata && cont(r.id_contenuto) && visibile(cont(r.id_contenuto)) && !continua.some(x => x.id_contenuto === r.id_contenuto)) continua.push(r);
  const cat = catalogo();
  const top = cat.map(c => ({ c, m: media(c) })).filter(x => x.m).sort((a, b) => b.m.m - a.m.m || b.m.n - a.m.n).slice(0, 10).map(x => x.c);
  const topFilm = topDieci('film'), topSerie = topDieci('serie');
  const novita = [...cat].sort((a, b) => b.data_aggiunta.localeCompare(a.data_aggiunta)).slice(0, 16);
  const esclusivi = cat.filter(c => c.esclusivo);
  const generiDiCat = generiIndice(cat);
  const generiVisibili = DB.genere.filter(g => (generiDiCat[g.id_genere] || []).length);
  const hero = heroLista()[heroIdx % heroLista().length];
  const perPop = l => [...l].sort((a, b) => popolarita(b) - popolarita(a));
  const perGenere = [5, 15, 2, 6, 4, 3, 10, 8, 9, 12, 13, 11, 1, 7, 14].map(id => DB.genere.find(g => g.id_genere === id)).filter(Boolean)
    .map(g => ({ g, lista: perPop(generiDiCat[g.id_genere] || []) })).filter(x => x.lista.length >= 4);
  const dalMondo = perPop(cat.filter(c => c.tipo === 'film' && !c.youtube && !['en', 'muto'].includes(c.lingua_originale)));
  const italianiYt = perPop(cat.filter(c => c.youtube));
  const arrivo = inArrivo();

  if (filtroTipo !== 'tutti') {
    // pagina Film / Serie TV con i filtri per lingua e genere, come nelle app di streaming
    let lista = cat.filter(c => c.tipo === filtroTipo);
    // la lingua è quella che si sente (audio): un film americano doppiato in italiano è "in italiano"
    const linguaAudio = c => c.audio || c.lingua_originale;
    const lingue = [...new Set(lista.map(linguaAudio))].sort((a, b) => lista.filter(c => linguaAudio(c) === b).length - lista.filter(c => linguaAudio(c) === a).length);
    if (filtroLingua && !lingue.includes(filtroLingua)) filtroLingua = '';
    if (filtroLingua) lista = lista.filter(c => linguaAudio(c) === filtroLingua);
    if (filtroGenere) lista = lista.filter(c => (generiDiCat[filtroGenere] || []).includes(c));
    lista = filtroOrdine === 'anno' ? [...lista].sort((a, b) => b.anno_uscita - a.anno_uscita) : filtroOrdine === 'az' ? [...lista].sort((a, b) => a.titolo.localeCompare(b.titolo)) : perPop(lista);
    return `<div class="sotto-header"><div class="tit-filtri"><h1>${T(filtroTipo)}</h1>
        <select class="sel" data-azione="filtro-genere" aria-label="Genere"><option value="">${T('generi')}</option>${generiVisibili.map(g => `<option value="${g.id_genere}" ${+filtroGenere === g.id_genere ? 'selected' : ''}>${esc(nomeGenere(g))}</option>`).join('')}</select>
        <select class="sel" data-azione="filtro-ordine" aria-label="Ordina"><option value="pop" ${filtroOrdine === 'pop' ? 'selected' : ''}>${T('piu_visti')}</option><option value="anno" ${filtroOrdine === 'anno' ? 'selected' : ''}>${T('piu_recenti')}</option><option value="az" ${filtroOrdine === 'az' ? 'selected' : ''}>${T('az')}</option></select></div>
      ${filtri()}
      <div class="chips lingue" role="group" aria-label="Lingua">${['', ...lingue].map(l => `<button class="chip ${filtroLingua === l ? 'on' : ''}" data-azione="filtro-lingua" data-l="${l}">${l ? nomeLingua(l) : T('tutte_lingue')}</button>`).join('')}</div></div>
      ${pagina(`<p class="muted conta">${T('titoli', lista.length)}</p>${lista.length ? grigliaProgressiva(lista) : vuoto('Nessun titolo con questi filtri.')}`)}`;
  }
  return `
  <section class="hero" id="hero">${heroHtml(hero)}</section>
  <div class="righe">
    ${filtri()}
    ${continua.length ? riga(T('continua', esc(p.nome_profilo)), continua.map(r => {
      const c = cont(r.id_contenuto); const ep = episodio(r.id_episodio);
      const perc = Math.min(100, r.secondi_riprodotti / durataSec(c, ep) * 100);
      return card(c, { perc, dett: ep ? `S${ep.n_stagione}:E${ep.n_episodio} «${ep.titolo}»` : `Riprendi da ${fmtDurata(r.secondi_riprodotti)}` })
        .replace('<a class="card', `<a data-azione="play" data-id="${c.id_contenuto}" ${ep ? `data-s="${ep.n_stagione}" data-e="${ep.n_episodio}"` : ''} data-da="${r.secondi_riprodotti}" class="card`);
    }).join('') + consigliati(continua, top).map(c => card(c, { dett: T('consigliato') })).join('')) : ''}
    ${typeof mieiFilm === 'function' && mieiFilm().length ? riga(T('miei'), mieiFilm().map(cardMio).join(''), '', `<a class="vedi" href="#/miei">${T('vedi_tutto')}</a>`) : ''}
    ${riga(T('top_film'), topFilm.map((c, i) => poster(c, i + 1)).join(''), 'riga-top', `<a class="vedi" href="#/novita/top-film">${T('nuovi_popolari')}</a>`)}
    ${riga(T('nuovi'), novita.map(c => card(c)).join(''))}
    ${esclusivi.length ? riga(puoEsclusivi() ? 'Esclusivi del tuo piano · senza pubblicità' : 'Esclusivi Standard e Premium · senza pubblicità', esclusivi.map(c => card(c)).join(''), 'riga-esc', puoEsclusivi() ? '' : '<a class="vedi" href="#/account">Passa a Standard</a>') : ''}
    ${italianiYt.length ? riga(T('ita_yt'), italianiYt.slice(0, 30).map(c => card(c)).join(''), '', `<a class="vedi" href="#/italiani">${T('vedi_tutti', italianiYt.length)}</a>`) : ''}
    <section class="riga riga-decenni"><div class="riga-h"><h2>${T('per_decennio')}</h2><span class="muted small">${T('decennio_sotto')}</span></div>${strisciaDecenni(cat)}</section>
    ${arrivo.length ? riga(T('prossimamente'), arrivo.map(c => card(c, { dett: T('dal', fmtGiorno(c.data_aggiunta)) })).join(''), 'riga-pross', `<a class="vedi" href="#/novita/arrivo">${T('ricordamelo_l')}</a>`) : ''}
    ${perGenere.slice(0, 3).map(x => riga(esc(nomeGenere(x.g)), x.lista.slice(0, 24).map(c => card(c)).join(''), '', `<a class="vedi" href="#/genere/${x.g.id_genere}">${T('vedi_tutti', x.lista.length)}</a>`)).join('')}
    ${topSerie.length >= 3 ? riga(T('top_serie'), topSerie.map((c, i) => poster(c, i + 1)).join(''), 'riga-top') : ''}
    ${top.length >= 3 ? riga(T('amati'), top.map(c => card(c)).join('')) : ''}
    ${dalMondo.length >= 4 ? riga(T('mondo'), dalMondo.slice(0, 24).map(c => card(c, { dett: `${nomeLingua(c.lingua_originale)}${c.anno_uscita ? ' · ' + c.anno_uscita : ''}` })).join(''), '', `<a class="vedi" data-azione="filtro-tipo" data-t="film" href="#/">${T('scegli_lingua')}</a>`) : ''}
    ${perGenere.slice(3).map(x => riga(esc(nomeGenere(x.g)), x.lista.slice(0, 24).map(c => card(c)).join(''), '', `<a class="vedi" href="#/genere/${x.g.id_genere}">${T('vedi_tutti', x.lista.length)}</a>`)).join('')}
    ${riga(T('serie'), cat.filter(c => c.tipo === 'serie').map(c => card(c)).join(''), '', `<a class="vedi" data-azione="filtro-tipo" data-t="serie" href="#/">${T('vedi_tutto')}</a>`)}
    <section class="riga"><div class="riga-h"><h2>${T('sfoglia')}</h2></div>
      <div class="generi">${generiVisibili.map(g => {
        const lg = perPop(generiDiCat[g.id_genere]);
        const primo = lg[0];
        const n = lg.length;
        return `<a class="genere-tile" href="#/genere/${g.id_genere}" ${sfondo(primo)}>${arte(primo, 'sfondo', 'g')}${locandina(primo)}<span>${esc(nomeGenere(g))}<small>${T('titoli', n)}</small></span></a>`;
      }).join('')}</div>
    </section>
  </div>`;
};
// Riempie la riga "Continua a guardare" fino a 6 titoli con contenuti mai visti dal profilo
function consigliati(continua, top) {
  const visti = new Set(tab('riproduzione').filter(r => stessoProfilo(r)).map(r => r.id_contenuto));
  return top.concat(catalogo()).filter((c, i, a) => a.indexOf(c) === i && !visti.has(c.id_contenuto)).slice(0, Math.max(0, 6 - continua.length));
}
const ciSonoSerie = () => DB.contenuto.some(c => c.tipo === 'serie' && inCatalogo(c));
const filtri = () => `<div class="chips" role="tablist">${['tutti', 'film', ...(ciSonoSerie() ? ['serie'] : [])].map(t => `<button class="chip ${filtroTipo === t ? 'on' : ''}" data-azione="filtro-tipo" data-t="${t}">${t === 'tutti' ? T('tutto') : T(t)}</button>`).join('')}<button class="chip sorpresa" data-azione="sorpresa" title="Scegli un titolo a caso">${T('sorprendimi')}</button></div>`;

// --- Per decennio: una striscia di pellicola, un fotogramma per ogni decennio ---
function decenni(lista = catalogo()) {
  const m = new Map();
  for (const c of lista) { if (!c.anno_uscita) continue; const d = Math.floor(c.anno_uscita / 10) * 10; if (!m.has(d)) m.set(d, []); m.get(d).push(c); }
  return [...m.entries()].filter(([, l]) => l.length >= 4).sort((a, b) => a[0] - b[0])
    .map(([d, l]) => ({ d, lista: l.sort((a, b) => popolarita(b) - popolarita(a)) }));
}
const nomeDecennio = d => linguaUI() === 'it' ? (d >= 2000 ? `Anni ${d}` : d < 1910 ? 'Primo Novecento' : `Anni '${String(d).slice(2)}`) : `${d}s`;
const strisciaDecenni = lista => `<div class="decenni"><div class="decenni-nastro">${decenni(lista).map(({ d, lista: l }) => {
  const c = l.find(x => x.copertina) || l[0];
  return `<a class="fotogramma" href="#/decennio/${d}">${c.copertina ? `<img src="${c.copertina}" alt="" loading="lazy" decoding="async">` : ''}<b>${nomeDecennio(d)}</b><small>${T('titoli', l.length)}</small></a>`;
}).join('')}</div></div>`;
pagine.decennio = (d) => {
  const voce = decenni().find(x => x.d === +d);
  if (!voce) return pagina(vuoto('Nessun titolo per questo decennio.'));
  return `<div class="sotto-header"><a class="indietro" href="#/">‹ ${T('home')}</a><span class="kicker">${d} – ${+d + 9}</span><h1>${esc(nomeDecennio(+d))}</h1>
    <p class="muted">${T('titoli', voce.lista.length)}</p></div>
    ${pagina(grigliaProgressiva(voce.lista))}`;
};

// --- Film italiani completi dai canali ufficiali su YouTube ---
pagine.italiani = () => {
  const lista = catalogo().filter(c => c.youtube).sort((a, b) => popolarita(b) - popolarita(a));
  return `<div class="sotto-header"><a class="indietro" href="#/">‹ ${T('home')}</a><h1>${T('ita_yt')}</h1>
    <p class="muted">${T('titoli', lista.length)} · film completi con l'audio in italiano, dai canali YouTube ufficiali di Minerva Pictures: si guardano qui su Lanterna</p></div>
    ${pagina(lista.length ? grigliaProgressiva(lista) : vuoto('Nessun film disponibile per questo profilo.'))}`;
};

// --- Elenco per genere ---
pagine.genere = (id) => {
  const g = DB.genere.find(x => x.id_genere === +id);
  if (!g) return pagina(vuoto('Genere non trovato.'));
  const lista = (generiIndice(catalogo())[g.id_genere] || []).sort((a, b) => popolarita(b) - popolarita(a));
  return `<div class="sotto-header"><a class="indietro" href="#/">‹ ${T('home')}</a><h1>${esc(nomeGenere(g))}</h1>
    <p class="muted">${T('titoli', lista.length)}</p></div>
    ${pagina(lista.length ? grigliaProgressiva(lista) : vuoto('Nessun contenuto disponibile per questo profilo.'))}`;
};

// --- Dettaglio contenuto ---
let stagioneSel = 1;
pagine.c = (id) => {
  const c = cont(id);
  if (!c) return pagina(vuoto('Contenuto non trovato.'));
  if (!visibile(c)) return pagina(vuoto(`🔒 "${esc(c.titolo)}" è ${c.classificazione_eta}: non disponibile per i profili bambini.`));
  const s = sotto(c), p = profiloCorr(), med = media(c);
  const mio = tab('valuta').find(v => stessoProfilo(v, p) && v.id_contenuto === c.id_contenuto);
  const gen = generiDi(c), cast = castDi(c);
  const mie = tab('playlist').filter(pl => stessoProfilo(pl, p));
  const ruoli = { attore: T('persone'), regista: T('regia') };
  const perRuolo = r => cast.filter(x => x.ruolo === r).map(x => `<a href="#/p/${x.id_persona}">${esc(nomePersona(x.p))}</a>`).join(', ');
  let scheda = [];
  if (c.tipo === 'film') scheda = [[T('durata'), `${s.durata_min} min`], [T('paese'), s.paese_produzione || '—']];
  if (c.tipo === 'serie') scheda = [['Stagioni', `${nStagioni(c)}`], [T('episodi'), episodiDi(c.id_contenuto).length]];
  const audio = c.audio || c.lingua_originale;
  scheda.push([T('lingua_audio_k'), nomeLingua(audio) + (audio !== c.lingua_originale ? ` (orig. ${nomeLingua(c.lingua_originale)})` : '')], [T('sottotitoli_k'), (c.sottotitoli || []).map(([l]) => nomeLingua(l)).join(', ') || '—'], [T('nel_catalogo'), fmtData(c.data_aggiunta)]);

  let episodi = '';
  if (c.tipo === 'serie') {
    const eps = episodiDi(c.id_contenuto), nStag = nStagioni(c);
    if (stagioneSel > nStag) stagioneSel = 1;
    const visti = tab('riproduzione').filter(r => stessoProfilo(r, p) && r.id_episodio);
    episodi = `<section class="blocco"><div class="riga-h"><h2>${T('episodi')}</h2>
      ${nStag > 1 ? `<select class="sel" data-azione="stagione" aria-label="Stagione">${Array.from({ length: nStag }, (_, i) => `<option value="${i + 1}" ${stagioneSel === i + 1 ? 'selected' : ''}>Stagione ${i + 1}</option>`).join('')}</select>` : '<span class="muted">Stagione 1</span>'}</div>
      <ol class="episodi">${eps.filter(e => e.n_stagione === stagioneSel).map(e => {
        const v = visti.filter(r => r.id_episodio === e.id_episodio).pop();
        const perc = v ? (v.completata ? 100 : Math.min(100, v.secondi_riprodotti / (e.durata_min * 60) * 100)) : 0;
        return `<li><button class="ep" data-azione="play" data-id="${c.id_contenuto}" data-s="${e.n_stagione}" data-e="${e.n_episodio}" ${v && !v.completata ? `data-da="${v.secondi_riprodotti}"` : ''}>
          <span class="ep-n">${e.n_episodio}</span>
          <span class="ep-img" ${sfondo(c)}>${arte(c, 'sfondo', 'e' + e.id_episodio)}${e.id_video ? `<img class="foto ok yt-img" src="https://i.ytimg.com/vi/${esc(e.id_video)}/mqdefault.jpg" alt="" loading="lazy" decoding="async">` : `<img class="foto" data-fotogramma="${esc(e.file_video)}" data-n="2" alt="" loading="lazy" decoding="async" onload="this.classList.add('ok')" onerror="this.remove()">`}<span class="ep-play">▶</span>${perc ? `<span class="barra"><i style="width:${perc}%"></i></span>` : ''}</span>
          <span class="ep-t"><span class="ep-top"><b>${esc(e.titolo)}</b><small>${e.durata_min} min</small></span>
          <small>${esc(e.trama || `Episodio ${e.n_episodio} della stagione ${e.n_stagione} di ${c.titolo}.`)}${v ? (v.completata ? ' · ✓ Visto' : ' · In corso') : ''}</small></span>
        </button></li>`;
      }).join('')}</ol></section>`;
  }
  const simili = catalogo().filter(x => x.id_contenuto !== c.id_contenuto && generiDi(x).some(g => gen.some(gg => gg.id_genere === g.id_genere)));

  return `
  <section class="det-hero">
    <div class="hero-bg" ${sfondo(c)}>${sfondoBanner(c)}${videoSfondo(c)}</div>
    <button class="hero-audio" data-azione="audio" aria-label="Attiva l'audio dell'anteprima" hidden>🔇</button>
    <div class="det-poster" style="view-transition-name: poster-${c.id_contenuto}">${arte(c, 'poster', '', c.titolo)}${locandina(c, 'no-lazy')}${vetrina(c)}</div>
    <div class="det-hero-txt">
      <a class="indietro" href="#/">‹ Indietro</a>
      <span class="kicker"><svg class="marchio" aria-hidden="true"><use href="#marchio"/></svg> ${TIPO[c.tipo].label.toUpperCase()}</span>
      <h1>${esc(c.titolo)}</h1>
      <div class="hero-meta">${med ? `<span class="match">${Math.round(med.m * 20)}% di gradimento</span>` : ''}${c.anno_uscita ? `<span class="hero-anno">${c.anno_uscita}</span>` : ''}<span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span><span>${esc(infoBreve(c).split(' · ').slice(1).join(' · '))}</span></div>
      <div class="hero-btn">
        ${(() => { // se il profilo ha lasciato a metà questo titolo, il pulsante riprende da lì
          if (prossimamente(c)) { const on = (stato.ricorda_titoli || []).includes(c.id_contenuto); return `<span class="conto">${T('in_arrivo', fmtGiorno(c.data_aggiunta))}</span><button class="btn bianco btn-ricorda-det ${on ? 'on' : ''}" data-azione="ricordamelo" data-id="${c.id_contenuto}"><i>🔔</i> <span>${on ? T('ti_avviseremo') : T('ricordamelo')}</span></button>`; }
          const r = tab('riproduzione').filter(x => stessoProfilo(x, p) && x.id_contenuto === c.id_contenuto).sort((a, b) => b.data_ora_inizio.localeCompare(a.data_ora_inizio))[0];
          const ep = r && episodio(r.id_episodio);
          if (r && !r.completata) return `<button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${ep ? `data-s="${ep.n_stagione}" data-e="${ep.n_episodio}"` : ''} data-da="${r.secondi_riprodotti}">▶ ${T('riprendi')}${ep ? ` S${ep.n_stagione}:E${ep.n_episodio}` : ''} ${T('da')} ${fmtDurata(r.secondi_riprodotti)}</button>`;
          return `<button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ ${T('riproduci')}${c.tipo === 'serie' ? ' S1:E1' : ''}</button>`;
        })()}
        <label class="btn grigio sel-pl">${T('la_mia_lista_btn')}
          <select data-azione="aggiungi-pl" data-id="${c.id_contenuto}" aria-label="Aggiungi a playlist">
            <option value="">${T('scegli')}</option>${mie.map(pl => `<option value="${pl.id_playlist}">${esc(pl.nome)}</option>`).join('')}<option value="nuova">${T('nuova_pl')}</option>
          </select></label>
        <span class="voto" title="★">${[1, 2, 3, 4, 5].map(i => `<button data-azione="vota" data-id="${c.id_contenuto}" data-v="${i}" class="${mio && i <= mio.voto ? 'on' : ''}" aria-label="Voto ${i} su 5">★</button>`).join('')}</span>
      </div>
    </div>
  </section>
  ${pagina(`
  <div class="det-corpo">
    <div>
      <p class="trama">${esc(c.trama || '')}</p>
      <div class="scheda">${scheda.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
      ${c.youtube ? `<p class="fonte">▶ ${c.tipo === 'serie' ? 'Serie completa' : 'Film completo'} gratuito dal canale YouTube ufficiale <b>${esc(c.canale || 'Minerva Pictures')}</b>, si guarda qui su Lanterna.</p>`
        : `<p class="fonte">${c.esclusivo ? `<b>Esclusivo dei piani Standard e Premium, senza pubblicità</b>${bloccato(c) ? ' · <a href="#/account">cambia piano per guardarlo</a>' : ''} · ` : ''}Internet Archive · <a href="${paginaArchivio(c)}" target="_blank" rel="noopener">archive.org ↗</a> · ${c.anno_uscita >= 2005 ? 'Creative Commons' : 'pubblico dominio'}</p>`}
    </div>
    <div class="det-lato">
      ${['regista', 'attore'].filter(r => cast.some(x => x.ruolo === r)).map(r => `<p><span class="muted">${ruoli[r]}:</span> ${perRuolo(r)}</p>`).join('')}
      <p><span class="muted">${T('generi_k')}:</span> ${gen.map(g => `<a href="#/genere/${g.id_genere}">${esc(nomeGenere(g))}</a>`).join(', ')}</p>
      ${c.canale ? `<p><span class="muted">Canale:</span> ${esc(c.canale)}</p>` : ''}
      ${med ? `<p><span class="muted">Valutazione:</span> ${stelle(med.m)} <b>${med.m.toFixed(1)}</b> <small class="muted">(${med.n} voti)</small></p>` : ''}
    </div>
  </div>
  ${episodi}
  ${c.tipo === 'film' && s.id_video ? `<section class="blocco"><h2>${T('scene')}</h2>
    <div class="galleria scene-yt">${[1, 2, 3].map(i => { const t = Math.round(s.durata_min * 60 * i / 4); return `<button class="scena" data-azione="play" data-id="${c.id_contenuto}" data-da="${t}" aria-label="Guarda da ${fmtDurata(t)}">
      <img class="foto ok" src="https://i.ytimg.com/vi/${esc(s.id_video)}/hq${i}.jpg" alt="" loading="lazy" decoding="async"><span class="scena-t">${fmtDurata(t)}</span></button>`; }).join('')}</div></section>` : ''}
  ${c.tipo === 'film' && !s.id_video ? `<section class="blocco"><h2>${T('scene')}</h2>
    <div class="galleria" data-scene="${esc(s.file_video)}" data-id="${c.id_contenuto}">${[0, 1, 2, 3, 4, 5].map(i => `<button class="scena skel" data-azione="play" data-id="${c.id_contenuto}" data-da="${Math.round(s.durata_min * 60 * (i + 0.5) / 6)}" aria-label="Guarda da ${fmtDurata(s.durata_min * 60 * (i + 0.5) / 6)}">
      <span class="scena-t">${fmtDurata(s.durata_min * 60 * (i + 0.5) / 6)}</span></button>`).join('')}</div></section>` : ''}
  ${cast.length ? `<section class="blocco"><h2>${T('persone')}</h2>
    <div class="cast">${cast.map(r => `<a class="persona" href="#/p/${r.id_persona}">${fotoPersona(r.p)}
      <span><b>${esc(nomePersona(r.p))}</b><small>${ruoli[r.ruolo]}${r.personaggio ? ' · ' + esc(r.personaggio) : ''}</small></span></a>`).join('')}</div></section>` : ''}
  ${simili.length ? `<section class="blocco"><h2>${T('simili')}</h2><div class="griglia riempi">${simili.slice(0, 6).map(x => card(x)).join('')}</div></section>` : ''}
  `)}`;
};

// --- Persona ---
pagine.p = (id) => {
  const p = DB.persona.find(x => x.id_persona === +id);
  if (!p) return pagina(vuoto('Persona non trovata.'));
  const part = DB.partecipa.filter(r => r.id_persona === p.id_persona);
  const lista = [...new Set(part.map(r => r.id_contenuto))].map(cont).filter(visibile);
  const ruoli = [...new Set(part.map(r => r.ruolo))].join(' · ');
  return pagina(`<a class="indietro" href="javascript:history.back()">‹ Indietro</a>
    <div class="persona-head">${fotoPersona(p)}
    <div><span class="kicker">${esc(ruoli.toUpperCase())}</span><h1>${esc(nomePersona(p))}</h1><p class="muted">${p.data_nascita ? 'Nato/a il ' + fmtData(p.data_nascita) : ''}${p.nazionalita ? ' · ' + p.nazionalita : ''} · ${lista.length} titoli su Lanterna</p></div></div>
    <div class="griglia">${lista.map(c => card(c)).join('')}</div>`);
};

// --- Ricerca ---
const cerca = { q: '', tipo: '', genere: '', anno: '', eta: '' };
pagine.cerca = () => pagina(`
  <div class="ricerca">
    <div class="cerca-box"><span>🔍</span><input id="q" type="search" placeholder="Titoli, registi, attori, generi…" value="${esc(cerca.q)}" autocomplete="off" aria-label="Cerca"></div>
    <div class="filtri">
      <select class="sel" data-f="tipo" aria-label="Tipo"><option value="">Tutti i tipi</option>${Object.entries(TIPO).map(([k, v]) => `<option value="${k}" ${cerca.tipo === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
      <select class="sel" data-f="genere" aria-label="Genere"><option value="">Tutti i generi</option>${DB.genere.map(g => `<option value="${g.id_genere}" ${cerca.genere == g.id_genere ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}</select>
      <select class="sel" data-f="anno" aria-label="Anno"><option value="">Qualsiasi anno</option>${[...new Set(DB.contenuto.map(c => c.anno_uscita).filter(Boolean))].sort((a, b) => b - a).map(a => `<option ${cerca.anno == a ? 'selected' : ''}>${a}</option>`).join('')}</select>
      <select class="sel" data-f="eta" aria-label="Età"><option value="">Qualsiasi età</option>${['T', '7+', '12+', '14+', '18+'].map(e => `<option ${cerca.eta === e ? 'selected' : ''}>${e}</option>`).join('')}</select>
    </div>
  </div>
  <div id="risultati">${risultati()}</div>`);

function risultati() {
  const q = cerca.q.trim().toLowerCase();
  const filtrati = catalogo().filter(c => {
    if (cerca.tipo && c.tipo !== cerca.tipo) return false;
    if (cerca.genere && !generiDi(c).some(g => g.id_genere === +cerca.genere)) return false;
    if (cerca.anno && c.anno_uscita !== +cerca.anno) return false;
    if (cerca.eta && c.classificazione_eta !== cerca.eta) return false;
    return true;
  });
  // con una ricerca i risultati sono ordinati per pertinenza (prima i titoli che iniziano con quello che scrivi)
  const lista = q ? cercaTitoli(q, filtrati) : [...filtrati].sort((a, b) => popolarita(b) - popolarita(a));
  // "Esplora titoli correlati a": i generi e i titoli più vicini ai primi risultati
  const correlati = q && lista.length ? [...new Map(lista.slice(0, 8).flatMap(c => generiDi(c)).map(g => [g.id_genere, g])).values()].slice(0, 5) : [];
  const persone = q ? DB.persona.filter(p => nomePersona(p).toLowerCase().includes(q)) : [];
  return `${persone.length ? `<h2 class="h2">Persone</h2><div class="cast">${persone.map(p => `<a class="persona" href="#/p/${p.id_persona}">${fotoPersona(p)}<span><b>${esc(nomePersona(p))}</b><small>${[...new Set(DB.partecipa.filter(r => r.id_persona === p.id_persona).map(r => r.ruolo))].join(', ')}</small></span></a>`).join('')}</div>` : ''}
    ${q.length >= 2 ? `<div class="dove-guardarlo"><span>🎬 ${T('dove_tit', esc(cerca.q.trim()))}</span>
      <a class="btn bianco" href="https://www.justwatch.com/it/cerca?q=${encodeURIComponent(cerca.q.trim())}" target="_blank" rel="noopener">${T('dove_btn')} ↗</a>
      <small class="muted">${T('dove_nota')}</small></div>` : ''}
    ${correlati.length ? `<div class="correlati"><span class="muted">${T('sg_correlati')}</span>${correlati.map(g => `<a href="#/genere/${g.id_genere}">${esc(nomeGenere(g))}</a>`).join('<i>|</i>')}${lista.slice(0, 3).map(c => `<i>|</i><a href="#/c/${c.id_contenuto}">${esc(c.titolo)}</a>`).join('')}</div>` : ''}
    <h2 class="h2">${q || cerca.tipo || cerca.genere || cerca.anno || cerca.eta ? T('risultati') : T('esplora')} <span class="muted">(${lista.length})</span></h2>
    ${lista.length ? grigliaProgressiva(lista) : vuoto(T('nessun_ris'))}`;
}

// --- Playlist ---
function collage(pl) {
  const righe = tab('contiene').filter(r => r.id_playlist === pl.id_playlist).sort((a, b) => a.posizione - b.posizione).slice(0, 4).map(r => cont(r.id_contenuto));
  if (!righe.length) return `<div class="collage vuota" style="--h:${pl.id_playlist * 61 % 360}"><span>🎶</span></div>`;
  while (righe.length < 4) righe.push(righe[righe.length % Math.max(1, righe.length)]);
  return `<div class="collage">${righe.map((c, i) => `<span ${sfondo(c)}>${arte(c, 'quadrata')}${locandina(c)}</span>`).join('')}</div>`;
}
pagine.playlist = (id) => {
  const p = profiloCorr();
  if (id) {
    const pl = tab('playlist').find(x => x.id_playlist === +id);
    if (!pl) return pagina(vuoto('Playlist non trovata.'));
    const mia = stessoProfilo(pl, p);
    if (!mia && !pl.pubblica) return pagina(vuoto('🔒 Questa playlist è privata.'));
    const righe = tab('contiene').filter(r => r.id_playlist === pl.id_playlist).sort((a, b) => a.posizione - b.posizione);
    const tot = righe.reduce((a, r) => a + durataSec(cont(r.id_contenuto)), 0);
    return pagina(`<a class="indietro" href="#/playlist">‹ Playlist</a>
      <div class="pl-head">${collage(pl)}
      <div><span class="kicker">${pl.pubblica ? 'PLAYLIST PUBBLICA' : 'PLAYLIST PRIVATA'} · DI ${esc(pl.nome_profilo.toUpperCase())}</span><h1>${esc(pl.nome)}</h1>
      ${pl.descrizione ? `<p class="muted">${esc(pl.descrizione)}</p>` : ''}<p class="muted small">${righe.length} titoli · ${fmtDurata(tot)} · creata il ${fmtData(pl.data_creazione)}</p>
      <div class="hero-btn">${righe.length ? `<button class="btn bianco" data-azione="play" data-id="${righe[0].id_contenuto}" ${cont(righe[0].id_contenuto).tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ Riproduci</button>` : ''}
      ${mia && pl.id_playlist >= 1000 ? `<button class="btn grigio" data-azione="elimina-pl" data-id="${pl.id_playlist}">Elimina</button>` : ''}</div></div></div>
      
      <ol class="lista">${righe.map((r, i) => {
        const c = cont(r.id_contenuto);
        return `<li><span class="pos">${r.posizione}</span><a href="#/c/${c.id_contenuto}" class="lista-item"><span class="mini" ${sfondo(c)}>${arte(c, 'larga')}${locandina(c)}</span><span><b>${esc(c.titolo)}</b><small>${TIPO[c.tipo].label} · ${esc(infoBreve(c))} · aggiunto il ${fmtData(r.data_aggiunta)}</small></span></a>
        ${mia ? `<span class="pl-az"><button data-azione="sposta" data-pl="${pl.id_playlist}" data-c="${c.id_contenuto}" data-d="-1" ${i === 0 ? 'disabled' : ''} aria-label="Sposta su">↑</button><button data-azione="sposta" data-pl="${pl.id_playlist}" data-c="${c.id_contenuto}" data-d="1" ${i === righe.length - 1 ? 'disabled' : ''} aria-label="Sposta giù">↓</button><button data-azione="rimuovi" data-pl="${pl.id_playlist}" data-c="${c.id_contenuto}" aria-label="Rimuovi">✕</button></span>` : ''}</li>`;
      }).join('') || vuoto('Playlist vuota: aggiungi titoli dalla pagina di un contenuto.')}</ol>`);
  }
  const tutte = tab('playlist');
  const mie = tutte.filter(pl => stessoProfilo(pl, p));
  const altre = tutte.filter(pl => !stessoProfilo(pl, p) && pl.pubblica);
  const tile = pl => { const n = tab('contiene').filter(r => r.id_playlist === pl.id_playlist).length; return `<a class="pl-tile" href="#/playlist/${pl.id_playlist}">${collage(pl)}<b>${esc(pl.nome)}</b><small>${n} titoli · ${pl.pubblica ? 'pubblica' : 'privata'} · ${esc(pl.nome_profilo)}</small></a>`; };
  return pagina(`<div class="riga-h"><h1>Le mie playlist</h1><button class="btn bianco" data-azione="nuova-pl">＋ Nuova playlist</button></div>
    <p class="nota">Ogni PLAYLIST è creata da un PROFILO (relazione 1:N <b>CREA</b>).</p>
    <div class="pl-griglia">${mie.map(tile).join('')}${altre.map(tile).join('').replace(/class="pl-tile"/g, 'class="pl-tile altrui"')}<button class="pl-tile nuova" data-azione="nuova-pl"><span class="collage vuota"><span>＋</span></span><b>Crea playlist</b><small>Raccogli i tuoi titoli preferiti</small></button></div>
    ${altre.length ? `<p class="muted small">Le playlist con il bordo sono <b>pubbliche</b> e appartengono ad altri profili.</p>` : ''}`);
};

// --- Cronologia riproduzioni ---
pagine.cronologia = () => {
  const p = profiloCorr();
  const rip = tab('riproduzione').filter(r => stessoProfilo(r, p)).sort((a, b) => b.data_ora_inizio.localeCompare(a.data_ora_inizio));
  const tot = rip.reduce((a, r) => a + r.secondi_riprodotti, 0);
  const dev = { tv: '📺 TV', smartphone: '📱 Smartphone', pc: '💻 PC', tablet: '📲 Tablet' };
  return pagina(`<h1>Attività di ${esc(p.nome_profilo)}</h1>
    <p class="nota">Ogni riga è un'istanza dell'entità <b>RIPRODUZIONE</b> (relazioni EFFETTUA, RIPRODUCE e RIF_EPISODIO).</p>
    <div class="stat">
      <div><b>${rip.length}</b><small>riproduzioni</small></div>
      <div><b>${fmtDurata(tot)}</b><small>tempo totale</small></div>
      <div><b>${rip.filter(r => r.completata).length}</b><small>completate</small></div>
      <div><b>${(Object.entries(dev).map(([k, v]) => [v, rip.filter(r => r.dispositivo === k).length]).sort((a, b) => b[1] - a[1])[0] || ['—'])[0]}</b><small>dispositivo preferito</small></div>
    </div>
    <ul class="lista">${rip.map(r => {
      const c = cont(r.id_contenuto), ep = episodio(r.id_episodio);
      const perc = Math.min(100, r.secondi_riprodotti / durataSec(c, ep) * 100);
      return `<li><a href="#/c/${c.id_contenuto}" class="lista-item"><span class="mini" ${sfondo(c)}>${arte(c, 'larga')}${locandina(c)}<span class="barra"><i style="width:${perc}%"></i></span></span><span><b>${esc(c.titolo)}${ep ? ` · S${ep.n_stagione}:E${ep.n_episodio} «${esc(ep.titolo)}»` : ''}</b>
        <small>${fmtData(r.data_ora_inizio)} alle ${r.data_ora_inizio.slice(11, 16)} · ${dev[r.dispositivo]} · ${fmtDurata(r.secondi_riprodotti)} ${r.completata ? '· ✓ completata' : '· interrotta'}</small></span></a></li>`;
    }).join('') || vuoto('Nessuna riproduzione: premi ▶ su un titolo!')}</ul>`);
};

// --- Account: utente, profili, abbonamenti, pagamenti, piani ---
function pianoAttivo(idU) {
  const a = DB.abbonamento.find(x => x.id_utente === idU && x.stato === 'attivo');
  return a ? DB.piano.find(p => p.id_piano === a.id_piano) : null;
}
pagine.account = () => {
  const p = profiloCorr(); const u = DB.utente.find(x => x.id_utente === p.id_utente);
  const abb = DB.abbonamento.filter(a => a.id_utente === u.id_utente).sort((a, b) => b.data_inizio.localeCompare(a.data_inizio));
  const att = abb.find(a => a.stato === 'attivo');
  const pag = DB.pagamento.filter(x => abb.some(a => a.id_abbonamento === x.id_abbonamento)).sort((a, b) => b.data_ora.localeCompare(a.data_ora));
  const piano = id => DB.piano.find(x => x.id_piano === id);
  const totale = pag.filter(x => x.esito === 'ok').reduce((s, x) => s + x.importo, 0);
  const profili = DB.profilo.filter(x => x.id_utente === u.id_utente);
  const pa = att && piano(att.id_piano);
  const prossimo = att ? (() => { const d = new Date(); d.setMonth(d.getMonth() + 1, Math.min(28, +att.data_inizio.slice(8, 10))); return fmtData(d.toISOString().slice(0, 10)); })() : '';
  const riga = (etichetta, valore, azione = '') => `<div class="acc-riga"><span class="acc-et">${etichetta}</span><span class="acc-val">${valore}</span>${azione}</div>`;
  return `<div class="acc">
  <header class="acc-intesta">
    ${avatarProfilo(p, u.id_utente + profili.indexOf(profili.find(x => stessoProfilo(x, p))), 'acc-av')}
    <div><h1>Account</h1><p class="muted">${esc(u.nome)} ${esc(u.cognome)} · ${esc(u.email)} · su Lanterna dal ${fmtData(u.data_registrazione)}</p></div>
  </header>

  <section class="acc-sez">
    <h2>Abbonamento</h2>
    ${pa ? `<div class="acc-piano">
      <div><span class="acc-pill">Piano attuale</span><b>${esc(pa.nome)}</b>
      <p>${pa.prezzo_mensile ? `${euro(pa.prezzo_mensile)} al mese` : 'Gratis'} · qualità ${pa.qualita_max} · ${pa.schermi_max} ${pa.schermi_max === 1 ? 'schermo' : 'schermi'} · ${pa.profili_max} ${pa.profili_max === 1 ? 'profilo' : 'profili'}</p>
      <small>${pa.prezzo_mensile ? `Prossimo rinnovo: ${prossimo}` : 'Nessun pagamento previsto'} · attivo dal ${fmtData(att.data_inizio)}</small></div>
      <button class="btn bianco" data-azione="vai-piani">Cambia piano</button>
    </div>` : '<div class="acc-piano vuoto"><b>Nessun abbonamento attivo</b><p>Scegli un piano qui sotto per ricominciare a guardare.</p></div>'}
    <div class="acc-piani" id="acc-piani">
      ${[...DB.piano].sort((a, b) => a.prezzo_mensile - b.prezzo_mensile).map(pi => {
        const mio = att && att.id_piano === pi.id_piano;
        return `<div class="acc-pianino ${mio ? 'mio' : ''}">
          <b>${esc(pi.nome)}</b><span class="acc-prezzo">${pi.prezzo_mensile ? `${euro(pi.prezzo_mensile)}<small>/mese</small>` : 'Gratis'}</span>
          <small>${pi.qualita_max} · ${pi.schermi_max} ${pi.schermi_max === 1 ? 'schermo' : 'schermi'} · ${pi.profili_max} ${pi.profili_max === 1 ? 'profilo' : 'profili'}${pi.download ? ' · download' : ''}</small>
          ${mio ? '<span class="acc-tuo">Il tuo piano</span>' : `<button class="btn grigio piccolo-g" data-azione="cambia-piano" data-piano="${pi.id_piano}">Scegli</button>`}
        </div>`; }).join('')}
    </div>
    <p class="muted small">Il nuovo piano parte da oggi. Pagamento simulato: nessun addebito reale. I film arrivano da YouTube: la pubblicità che a volte parte dentro un film la mette YouTube, con qualsiasi piano.</p>
  </section>

  <section class="acc-sez">
    <h2>Profili <span class="muted">${profili.length} di 5</span></h2>
    <div class="acc-profili">
      ${profili.map((x, i) => `<a class="acc-prof ${stessoProfilo(x, p) ? 'on' : ''}" style="--i:${i}" href="#/modifica-profilo/${encodeURIComponent(x.nome_profilo)}">
        ${avatarProfilo(x, u.id_utente + i)}
        <span><b>${esc(x.nome_profilo)}</b><small>${x.tipo === 'bambino' ? 'Bambini' : 'Adulto'}${x.pin ? ' · con PIN' : ''}${stessoProfilo(x, p) ? ' · in uso' : ''}</small></span>
        <span class="acc-freccia" aria-hidden="true">›</span></a>`).join('')}
      ${profili.length < 5 ? '<a class="acc-prof nuovo" href="#/nuovo-profilo"><span class="avatar aggiungi">＋</span><span><b>Aggiungi profilo</b><small>Fino a 5 per account</small></span></a>' : ''}
    </div>
  </section>

  <section class="acc-sez">
    <h2>Dati dell'account</h2>
    <div class="acc-lista">
      ${riga('Email', esc(u.email))}
      ${riga('Password', '••••••••')}
      ${riga('Nome', `${esc(u.nome)} ${esc(u.cognome)}`)}
      ${riga('Data di nascita', fmtData(u.data_nascita))}
      ${riga('Paese', esc(PAESI_NOMI[u.paese] || u.paese))}
      ${riga('Telefono', esc(u.telefono || 'Non indicato'))}
    </div>
  </section>

  <section class="acc-sez">
    <h2>Pagamenti <span class="muted">${pag.length} · totale ${euro(totale)}</span></h2>
    ${pag.length ? `<div class="acc-lista">${pag.map((x, i) => `<div class="acc-riga ${i >= 6 ? 'extra' : ''}" style="--i:${Math.min(i, 8)}"><span class="acc-et">${fmtData(x.data_ora)}</span><span class="acc-val">${euro(x.importo)} · ${esc(x.metodo)}</span><span class="stato ${x.esito}">${x.esito === 'ok' ? 'pagato' : x.esito}</span></div>`).join('')}</div>
    ${pag.length > 6 ? `<button class="btn grigio piccolo-g" data-azione="tutti-pag">Mostra tutti i ${pag.length} pagamenti</button>` : ''}` : '<p class="muted">Nessun pagamento: stai usando il piano gratuito.</p>'}
  </section>

  <section class="acc-sez">
    <h2>Storico abbonamenti</h2>
    <div class="acc-lista">${abb.map(a => `<div class="acc-riga"><span class="acc-et">${fmtData(a.data_inizio)} – ${a.data_fine ? fmtData(a.data_fine) : 'oggi'}</span><span class="acc-val">${esc(piano(a.id_piano).nome)}</span><span class="stato ${a.stato}">${a.stato}</span></div>`).join('')}</div>
  </section>

  <button class="btn grigio acc-esci" data-azione="esci">Esci da Lanterna</button>
</div>`;
};
const PAESI_NOMI = { IT: 'Italia', FR: 'Francia', ES: 'Spagna', DE: 'Germania', CH: 'Svizzera', GB: 'Regno Unito', US: 'Stati Uniti' };

// (Le pagine Database, SQL Lab, Statistiche e Diagramma E/R sono nel repository separato "flusso-database".)

// --- Nuovi e popolari: prossimamente (con promemoria e conto alla rovescia), Top 10 film e serie, nuovi arrivi ---
let schedaNovita = 'arrivo';
const miniPoster = c => `<span class="mini-pos" ${sfondo(c)}>${c.copertina ? `<img src="${c.copertina}" alt="" loading="lazy" decoding="async">` : arte(c, 'poster')}</span>`;
pagine.novita = (sch) => {
  if (sch) schedaNovita = sch;
  const ricordati = stato.ricorda_titoli || [];
  const tabs = [['arrivo', '🍿 ' + T('prossimamente')], ['top-film', '🔟 ' + T('top_film')], ['top-serie', '🔟 ' + T('top_serie')], ['nuovi', '🔥 ' + T('nuovi')]];
  let corpo = '';
  if (schedaNovita === 'arrivo') {
    const lista = inArrivo();
    corpo = lista.map((c, i) => {
      const d = new Date(c.data_aggiunta + 'T12:00'), giorni = Math.ceil((d - Date.parse(OGGI + 'T12:00')) / 864e5);
      const on = ricordati.includes(c.id_contenuto);
      return `<article class="arrivo" style="--i:${Math.min(i, 8)}">
        <div class="arrivo-data"><small>${d.toLocaleDateString(linguaUI(), { month: 'short' })}</small><b>${d.getDate()}</b></div>
        <div class="arrivo-card"><a class="arrivo-img" href="#/c/${c.id_contenuto}" ${sfondo(c)}>${c.copertina ? `<img src="${c.copertina}" alt="" loading="lazy">` : arte(c, 'poster')}</a>
          <div class="arrivo-txt"><span class="conto">${T('disponibile_tra', giorni)}</span><h3>${esc(c.titolo)}</h3>
            <small class="muted">${c.anno_uscita ? c.anno_uscita + ' · ' : ''}${generiDi(c).map(nomeGenere).join(' · ')} · ${nomeLingua(c.lingua_originale)}</small>
            <p>${esc(c.trama)}</p>
            <div class="arrivo-az"><button class="btn-ricorda ${on ? 'on' : ''}" data-azione="ricordamelo" data-id="${c.id_contenuto}"><i>🔔</i><span>${on ? T('ti_avviseremo') : T('ricordamelo')}</span></button>
              <a class="btn grigio piccolo-g" href="#/c/${c.id_contenuto}">ⓘ ${T('altre_info')}</a></div></div></div></article>`;
    }).join('') || vuoto('🍿 —');
  } else if (schedaNovita === 'nuovi') {
    corpo = `<div class="griglia">${[...catalogo()].sort((a, b) => b.data_aggiunta.localeCompare(a.data_aggiunta)).slice(0, 40).map(c => card(c)).join('')}</div>`;
  } else {
    const lista = topDieci(schedaNovita === 'top-film' ? 'film' : 'serie');
    corpo = `<div class="top-lista">${lista.map((c, i) => `<a class="top-voce" href="#/c/${c.id_contenuto}" style="--i:${i}"><span class="num">${i + 1}</span>${miniPoster(c)}
      <span><b>${esc(c.titolo)}</b><small>${c.anno_uscita ? c.anno_uscita + ' · ' : ''}${generiDi(c).slice(0, 2).map(nomeGenere).join(' · ')}<br>👁 ${popolarita(c).toLocaleString(linguaUI())}</small></span></a>`).join('')}</div>`;
  }
  return pagina(`<h1>${T('novita')}</h1>
    <div class="np-tabs" role="tablist">${tabs.map(([k, l]) => `<a class="np-tab ${schedaNovita === k ? 'on' : ''}" href="#/novita/${k}" role="tab">${l}</a>`).join('')}</div>${corpo}`);
};

// --- Bambini: solo titoli adatti, divisi per tipo ---
pagine.bambini = () => {
  const lista = DB.contenuto.filter(c => inCatalogo(c) && !prossimamente(c) && perBambini(c));
  const ind = generiIndice(lista);
  const perPop = l => [...(l || [])].sort((a, b) => popolarita(b) - popolarita(a));
  const bolle = [[8, 20, 120], [70, 60, 80], [40, -30, 160], [88, 10, 60]].map(([x, y, s], i) => `<i class="bolla" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;animation-delay:${-i * 2}s"></i>`).join('');
  return `<div class="bambini-testa">${bolle}<h1>${T('bambini_tit')}</h1><p>${T('bambini_sotto')}</p></div>
    <div class="righe">
      ${riga(T('cartoni'), perPop(ind[5]).map(c => card(c)).join(''))}
      ${riga(T('comiche'), perPop(ind[2]).slice(0, 30).map(c => card(c)).join(''))}
      ${riga(T('avventure'), perPop(ind[8]).slice(0, 30).map(c => card(c)).join(''))}
      ${riga(nomeGenere({ id_genere: 10, nome: 'Western' }), perPop(ind[10]).slice(0, 30).map(c => card(c)).join(''))}
      ${riga(nomeGenere({ id_genere: 3, nome: 'Fantascienza' }), perPop(ind[3]).slice(0, 30).map(c => card(c)).join(''))}
    </div>
    ${pagina(`<h2>${T('tutti_bambini')} <span class="muted">(${lista.length})</span></h2>${grigliaProgressiva(perPop(lista))}`)}`;
};

// --- Lingua del profilo (cambia davvero l'interfaccia) ---
const BANDIERE = { it: '🇮🇹', en: '🇬🇧', fr: '🇫🇷', es: '🇪🇸', de: '🇩🇪' };
pagine.lingua = () => {
  const p = profiloCorr(), att = linguaUI();
  const conSub = catalogo().filter(c => (c.sottotitoli || []).length).length;
  return pagina(`<h1>${T('lingua_tit')}</h1><p class="muted">${T('lingua_sotto', esc(p.nome_profilo))}</p>
    <div class="lingue-griglia">${Object.entries(LINGUE_UI).map(([k, n], i) => `<button class="lingua-btn ${att === k ? 'on' : ''}" data-azione="imposta-lingua" data-l="${k}" style="--i:${i}"><span>${BANDIERE[k]}</span>${n}${att === k ? ' ✓' : ''}</button>`).join('')}</div>
    <section class="box"><h2>${T('lingua_audio')}</h2><p>${T('lingua_audio_sotto')}</p>
      <p class="muted">💬 ${conSub} ${T('titoli', '').trim()} · ${T('sottotitoli')}</p>
      <div class="chips">${[...new Set(catalogo().map(c => c.lingua_originale))].map(l => `<a class="chip" href="#/" data-azione="filtro-tipo" data-t="film" data-lingua="${l}">${nomeLingua(l)}</a>`).join('')}</div></section>`);
};

/* =========================== PLAYER (crea una RIPRODUZIONE) =========================== */
let player = null;
function apriPlayer(id, s, e, da = 0) {
  const c = cont(id); if (!c) return;
  if (!visibile(c)) return toast('Titolo non adatto a questo profilo');
  if (prossimamente(c)) return toast(T('in_arrivo', fmtGiorno(c.data_aggiunta)));
  let ep = null;
  if (c.tipo === 'serie') ep = DB.episodio.find(x => x.id_serie === c.id_contenuto && x.n_stagione === +(s || 1) && x.n_episodio === +(e || 1));
  if (bloccato(c)) { toast('Esclusivo dei piani Standard e Premium: cambia piano nella pagina Account'); location.hash = '#/account'; return; }
  if (c.youtube) return apriYoutube(c, ep, da);
  const url = videoDi(c, ep);
  if (!url) return toast('Video non disponibile');
  document.querySelectorAll('.hero-video').forEach(v => v.pause()); // ferma le anteprime di sfondo
  const prossimo = ep && (DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione && x.n_episodio === ep.n_episodio + 1)
    || DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione + 1 && x.n_episodio === 1));
  player = { c, ep, prossimo, inizio: new Date(), da: +da || 0, max: 0 };
  const el = document.createElement('div');
  el.className = 'player vero'; el.id = 'player';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Riproduzione di ' + c.titolo);
  const nSpot = typeof spotPerPiano === 'function' ? spotPerPiano(profiloCorr().id_utente) : 0;
  const subs = c.sottotitoli || [];
  el.innerHTML = `<video id="pl-video" playsinline ${nSpot ? '' : 'controls'} autoplay preload="auto"></video>
    <div class="pl-top">
      <button class="pl-indietro" data-azione="pl-chiudi" aria-label="${T('chiudi_player')}">‹</button>
      <div class="pl-titolo"><b>${esc(c.titolo)}</b><small>${ep ? `S${ep.n_stagione}:E${ep.n_episodio} «${esc(ep.titolo)}»` : esc(infoBreve(c))}</small></div>
      <button class="pl-cc" data-azione="pl-lingue" aria-haspopup="true" title="${T('audio_sub')}">💬 <span>${T('audio_sub')}</span></button>
    </div>
    <div class="pl-lingue" id="pl-lingue" hidden>
      <div><h3>${T('audio')}</h3><button class="on" disabled>✓ ${nomeLingua(c.lingua_originale)} <small>(${T('originale')})</small></button></div>
      <div><h3>${T('sottotitoli')}</h3><button class="on" data-azione="pl-sub" data-l="">✓ ${T('disattivati')}</button>
        ${subs.map(([l]) => `<button data-azione="pl-sub" data-l="${l}">${nomeLingua(l)}</button>`).join('') || `<small class="muted">${T('nessun_sub')}</small>`}</div>
    </div>
    <div class="pl-stato" id="pl-stato" role="status"><span class="spinner" aria-hidden="true"></span><span>${T('caricamento_video')}</span></div>
    ${nSpot ? `<div class="pl-pub" id="pl-pub" role="status"><span class="pub-tag">${T('pubblicita')} <b class="pub-n"></b></span><span class="pub-marca"></span>
      <span class="pub-dx"><span>${T('film_tra')}</span> <b class="pub-t">0:30</b></span><div class="pub-barra"><i></i></div>
      <button class="pub-up" data-azione="pub-upgrade">${T('senza_pub')}</button></div>` : ''}
    ${prossimo ? `<button class="btn bianco pl-prossimo" id="pl-prossimo" data-azione="pl-prossimo" hidden>${T('ep_successivo')} ›</button>` : ''}`;
  document.body.appendChild(el);
  document.body.classList.add('no-scroll');
  const v = $('#pl-video'), st = $('#pl-stato');
  const mostraStato = (html, errore = false) => { st.innerHTML = html; st.classList.toggle('errore', errore); st.hidden = false; };
  v.addEventListener('waiting', () => mostraStato(`<span class="spinner" aria-hidden="true"></span><span>${T('caricamento')}</span>`));
  v.addEventListener('playing', () => { st.hidden = true; });
  v.addEventListener('timeupdate', () => {
    if (player?.pub) return; // durante la pubblicità non conta come visione del film
    player.max = Math.max(player.max, v.currentTime);
    // negli ultimi 20 secondi di un episodio compare "Episodio successivo"
    const pb = $('#pl-prossimo'); if (pb && v.duration) pb.hidden = v.duration - v.currentTime > 20;
  });
  v.addEventListener('ended', () => { if (!player?.pub && player?.prossimo) avantiEpisodio(); });
  v.addEventListener('error', () => { if (player?.pub) return; mostraStato(`<span>⚠️ ${T('errore_video')}</span>
    <span class="pl-err-az"><button class="btn bianco" data-azione="pl-riprova">↻ ${T('riprova')}</button><a class="btn grigio" href="${paginaArchivio(c)}" target="_blank" rel="noopener">archive.org ↗</a></span>`, true); });
  const avviaFilm = () => {
    if (!player) return;
    player.pub = false; v.controls = true;
    v.src = url + (player.da ? '#t=' + Math.floor(player.da) : '');
    v.play?.().catch(() => mostraStato(`<span>▶ ${T('tocca_avvia')}</span>`));
    caricaSottotitoli(v, c);
  };
  if (nSpot) { player.pub = true; riproduciPubblicita(v, scegliSpot(nSpot), avviaFilm); }
  else avviaFilm();
  v.focus();
}
// Sottotitoli veri: i file .srt/.vtt dell'Internet Archive vengono scaricati, convertiti in WebVTT e aggiunti al video
async function caricaSottotitoli(v, c) {
  const subs = c.sottotitoli || [];
  const voluta = profiloCorr()?.lingua || 'it';
  for (const [l, file] of subs) {
    try {
      const r = await fetch(DB.urlVideo(c.id_archivio, file));
      if (!r.ok) continue;
      let t = await r.text();
      if (!/^WEBVTT/.test(t)) t = 'WEBVTT\n\n' + t.replace(/\r/g, '').replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2');
      if (!player || !v.isConnected) return;
      const tr = document.createElement('track');
      tr.kind = 'subtitles'; tr.srclang = l; tr.label = nomeLingua(l);
      tr.src = URL.createObjectURL(new Blob([t], { type: 'text/vtt' }));
      v.appendChild(tr);
      // se il film non è nella lingua del profilo e ci sono i sottotitoli nella sua lingua, si attivano da soli
      if (l === voluta && c.lingua_originale !== voluta) setTimeout(() => scegliSub(l), 300);
    } catch (e) { /* sottotitolo non disponibile */ }
  }
}
function scegliSub(l) {
  const v = $('#pl-video'); if (!v) return;
  [...v.textTracks].forEach(t => { t.mode = t.language === l ? 'showing' : 'disabled'; });
  document.querySelectorAll('[data-azione="pl-sub"]').forEach(b => { const on = b.dataset.l === l; b.classList.toggle('on', on); b.textContent = (on ? '✓ ' : '') + (b.dataset.l ? nomeLingua(b.dataset.l) : T('disattivati')); });
  if (l && ![...v.textTracks].some(t => t.language === l)) toast(T('sub_caricamento'));
}
// dispositivo della riproduzione (attributo "dispositivo" di RIPRODUZIONE), ricavato dallo schermo in uso
const dispositivo = () => /iPad|Tablet/i.test(navigator.userAgent) || (/Android/i.test(navigator.userAgent) && !/Mobi/i.test(navigator.userAgent)) ? 'tablet' : /Mobi|iPhone|Android/i.test(navigator.userAgent) ? 'smartphone' : 'pc';
function salvaRiproduzione() {
  if (player?.yt) return salvaRiproduzioneYt();
  const v = $('#pl-video'); if (!player || !v) return null;
  if (player.pub && !player.max) return null; // uscito durante la pubblicità: il film non è ancora iniziato
  const secondi = Math.round(Math.max(player.pub ? 0 : v.currentTime || 0, player.max));
  if (secondi - player.da < 3) return null; // guardato meno di 3 secondi: non si salva niente
  const p = profiloCorr();
  const pad = n => String(n).padStart(2, '0'); const d = player.inizio;
  const nuovoId = Math.max(0, ...tab('riproduzione').map(r => r.id_riproduzione)) + 1;
  const durata = v.duration || durataSec(player.c, player.ep);
  stato.riproduzione.push({
    id_riproduzione: nuovoId, id_utente: p.id_utente, nome_profilo: p.nome_profilo, id_contenuto: player.c.id_contenuto,
    id_episodio: player.ep ? player.ep.id_episodio : null,
    data_ora_inizio: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
    secondi_riprodotti: secondi, completata: v.ended || secondi >= durata * 0.95, dispositivo: dispositivo(),
  });
  salva();
  return { id: nuovoId, secondi };
}
// Film dai canali ufficiali su YouTube: si guardano qui dentro, con il lettore ufficiale di YouTube
// (lettore ufficiale di YouTube; se YouTube rifiuta il video, videoBloccato() lo spiega e offre il link)
function apriYoutube(c, ep = null, da = 0) {
  document.querySelectorAll('.hero-video').forEach(v => v.pause());
  // il video: quello dell'episodio (EPISODIO.id_video) oppure quello del film (FILM.id_video)
  const vid = ep?.id_video || sotto(c)?.id_video || c.youtube;
  const prossimo = ep && (DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione && x.n_episodio === ep.n_episodio + 1)
    || DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione + 1 && x.n_episodio === 1));
  player = { c, ep, prossimo, inizio: new Date(), da: +da || 0, max: 0, yt: true };
  const el = document.createElement('div');
  el.className = 'player vero yt'; el.id = 'player';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Riproduzione di ' + c.titolo);
  el.innerHTML = `<iframe class="yt-frame" src="https://www.youtube.com/embed/${encodeURIComponent(vid)}?autoplay=1&rel=0&playsinline=1&modestbranding=1&hl=it&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${+da ? '&start=' + Math.round(+da) : ''}"
      title="${esc(c.titolo)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
    <div class="pl-top">
      <button class="pl-indietro" data-azione="pl-chiudi" aria-label="${T('chiudi_player')}">‹</button>
      <div class="pl-titolo"><b>${esc(c.titolo)}</b><small>${ep ? `S${ep.n_stagione}:E${ep.n_episodio} «${esc(ep.titolo)}»` : esc(infoBreve(c))} · dal canale ufficiale ${esc(c.canale || 'Minerva Pictures')}</small></div>
      ${prossimo ? `<button class="btn grigio piccolo-g pl-prossimo-yt" data-azione="pl-prossimo">${T('ep_successivo')} ›</button>` : ''}
      <a class="btn grigio piccolo-g pl-su-yt" href="https://www.youtube.com/watch?v=${encodeURIComponent(vid)}${+da ? '&t=' + Math.round(+da) : ''}" target="_blank" rel="noopener">Non parte? Guarda su YouTube ↗</a>
    </div>`;
  player.vid = vid;
  document.body.appendChild(el); document.body.classList.add('no-scroll');
  el.querySelector('.pl-indietro').focus();
  // la RIPRODUZIONE nasce subito (così resta anche se si chiude la scheda) e poi si aggiorna con i secondi veri
  try {
    const pr = profiloCorr(), d = new Date(), pad = n => String(n).padStart(2, '0');
    const rec = { id_riproduzione: Math.max(0, ...tab('riproduzione').map(r => r.id_riproduzione)) + 1, id_utente: pr.id_utente, nome_profilo: pr.nome_profilo,
      id_contenuto: c.id_contenuto, id_episodio: ep ? ep.id_episodio : null, data_ora_inizio: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
      secondi_riprodotti: Math.max(1, +da || 0), completata: false, dispositivo: dispositivo() };
    stato.riproduzione.push(rec); player.rec = rec;
    salva();
  } catch (e) { /* la cronologia non è indispensabile */ }
  // il lettore di YouTube manda a Lanterna il punto in cui si trova il video (API ufficiale via postMessage)
  const f = el.querySelector('.yt-frame');
  const ascolta = () => { try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'lanterna', channel: 'widget' }), '*'); } catch (e) { /* niente */ } };
  f.addEventListener('load', () => { ascolta(); setTimeout(ascolta, 1500); });
  // ogni 10 secondi il punto raggiunto viene salvato: si ricorda anche se si chiude la scheda del browser
  player.timer = setInterval(() => aggiornaRecYt(), 10000);
}
// aggiorna la riga di RIPRODUZIONE del lettore YouTube con i secondi raggiunti
function aggiornaRecYt() {
  if (!player?.yt || !player.rec) return null;
  const durata = player.durata || durataSec(player.c, player.ep);
  const secondi = Math.round(Math.max(player.max, player.rec.secondi_riprodotti));
  player.rec.secondi_riprodotti = secondi;
  player.rec.completata = !!player.finito || (durata > 0 && secondi >= durata * 0.95);
  salva();
  return secondi;
}
function salvaRiproduzioneYt() {
  clearInterval(player.timer);
  const secondi = aggiornaRecYt();
  return secondi && secondi - player.da >= 3 && !player.rec.completata ? { id: player.rec.id_riproduzione, secondi } : null;
}
window.addEventListener('message', e => {
  if (!player?.yt || !['https://www.youtube-nocookie.com', 'https://www.youtube.com'].includes(e.origin)) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (err) { return; }
  if (d && d.event === 'onError') return videoBloccato(d.info);
  const info = d && d.event === 'infoDelivery' && d.info; if (!info) return;
  if (typeof info.currentTime === 'number' && info.currentTime > player.max) player.max = info.currentTime;
  if (typeof info.duration === 'number' && info.duration > 0) player.durata = info.duration;
  if (info.playerState === 0) { // finito: si segna come visto e, nelle serie, parte l'episodio dopo
    player.finito = true; aggiornaRecYt();
    if (player.prossimo) avantiEpisodio();
  }
});
// YouTube ha rifiutato il video (codici 100, 101, 150, 152, 153): lo si dice chiaro e si offre un'alternativa
function videoBloccato(codice) {
  const el = $('#player'); if (!el || el.querySelector('.pl-errore')) return;
  const vid = player.vid, rimosso = +codice === 100;
  if (vid && !player.ep) { stato.ytBloccati = [...new Set([...(stato.ytBloccati || []), vid])]; salva(); }
  if (player.rec) { stato.riproduzione = stato.riproduzione.filter(r => r !== player.rec); player.rec = null; salva(); }
  el.insertAdjacentHTML('beforeend', `<div class="pl-errore" role="alert">
    <h2>${rimosso ? 'Questo film è stato tolto da YouTube' : 'YouTube non lascia vedere questo film fuori dal suo sito'}</h2>
    <p>${rimosso ? 'Il canale lo ha rimosso.' : 'Il canale ha bloccato la visione su altri siti. Su YouTube invece si vede.'} L'ho tolto dal catalogo di Lanterna.</p>
    <div class="pl-errore-btn">${rimosso ? '' : `<a class="btn bianco" href="https://www.youtube.com/watch?v=${encodeURIComponent(vid)}" target="_blank" rel="noopener">Guarda su YouTube ↗</a>`}
      <button class="btn grigio" data-azione="pl-chiudi">Scegli un altro film</button></div></div>`);
}
function chiudiPlayer(poi) {
  if (!player) return;
  const v = $('#pl-video');
  const r = salvaRiproduzione();
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); } // interrompe lo scaricamento del video
  const pel = $('#player');
  if (pel.animate && !RIDOTTO) pel.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.03)' }], { duration: 220, easing: 'ease-in' }).onfinish = () => pel.remove();
  else pel.remove();
  document.body.classList.remove('no-scroll');
  if (r) toast(`✓ ${T('riprendi')} ${T('da')} ${fmtDurata(r.secondi)}`);
  player = null;
  if (poi) { poi(); return; }
  render();
}
function avantiEpisodio() {
  const { c, prossimo } = player;
  chiudiPlayer(() => apriPlayer(c.id_contenuto, prossimo.n_stagione, prossimo.n_episodio));
}

/* =========================== AZIONI =========================== */
function nuovaPlaylist(primoContenuto) {
  const nome = prompt('Nome della nuova playlist:');
  if (!nome || !nome.trim()) return null;
  const p = profiloCorr();
  const id = Math.max(999, ...tab('playlist').map(x => x.id_playlist)) + 1;
  stato.playlist.push({ id_playlist: id, id_utente: p.id_utente, nome_profilo: p.nome_profilo, nome: nome.trim().slice(0, 60), descrizione: null, pubblica: confirm('Rendere la playlist pubblica (visibile agli altri profili)?'), data_creazione: new Date().toISOString().slice(0, 10) });
  if (primoContenuto) aggiungiA(id, primoContenuto);
  salva();
  return id;
}
function aggiungiA(idPl, idC) {
  const righe = tab('contiene').filter(r => r.id_playlist === idPl);
  if (righe.some(r => r.id_contenuto === idC)) return toast('È già nella playlist');
  stato.rimossi = stato.rimossi.filter(x => !(x.id_playlist === idPl && x.id_contenuto === idC));
  stato.contiene.push({ id_playlist: idPl, id_contenuto: idC, posizione: Math.max(0, ...righe.map(r => r.posizione)) + 1, data_aggiunta: new Date().toISOString().slice(0, 10) });
  salva();
  toast('Aggiunto a «' + tab('playlist').find(p => p.id_playlist === idPl).nome + '»');
}
// Per modificare righe "di esempio" le copiamo nello stato locale
function materializza(idPl) {
  const righe = tab('contiene').filter(r => r.id_playlist === idPl).map(r => ({ ...r }));
  DB.contiene.filter(r => r.id_playlist === idPl).forEach(r => { if (!stato.rimossi.some(x => x.id_playlist === idPl && x.id_contenuto === r.id_contenuto)) stato.rimossi.push({ id_playlist: idPl, id_contenuto: r.id_contenuto }); });
  stato.contiene = stato.contiene.filter(r => r.id_playlist !== idPl).concat(righe);
  return stato.contiene.filter(r => r.id_playlist === idPl).sort((a, b) => a.posizione - b.posizione);
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione]');
  if (!b || b.tagName === 'SELECT') return;
  const a = b.dataset.azione, d = b.dataset;
  if (a === 'scegli-profilo') {
    const prof = DB.profilo.find(x => x.id_utente === +d.u && x.nome_profilo === d.p);
    // profilo bloccato: prima il PIN (js/accesso.js), poi si entra
    if (prof && prof.pin && !(stato.profilo && stessoProfilo(prof))) { chiediPin(prof, () => entraNelProfilo(prof, b)); return; }
    entraNelProfilo(prof, b);
    return;
  }
  if (a === 'filtro-tipo') {
    ev.preventDefault();
    const cambia = filtroTipo !== d.t || d.lingua !== undefined || (location.hash !== '#/' && location.hash !== '');
    if (filtroTipo !== d.t) { filtroGenere = ''; if (d.lingua === undefined) filtroLingua = ''; }
    if (d.lingua !== undefined) filtroLingua = d.lingua;
    filtroTipo = d.t;
    if (location.hash !== '#/' && location.hash !== '') { location.hash = '#/'; return; }
    if (cambia) transizione(() => { render(); window.scrollTo(0, 0); });
    return;
  }
  if (a === 'scorri') {
    const sc = b.parentElement.querySelector('.scroller');
    sc.scrollBy({ left: +d.d * sc.clientWidth * 0.92, behavior: RIDOTTO ? 'auto' : 'smooth' });
    return;
  }
  if (a === 'ant-pl') {
    const p = profiloCorr(), mie = tab('playlist').filter(pl => stessoProfilo(pl, p));
    if (mie.length) aggiungiA(mie[0].id_playlist, +d.id); else nuovaPlaylist(+d.id);
    return;
  }
  if (a === 'hero') { heroIdx = +d.i; aggiornaHero(); avviaHero(); return; }
  if (a === 'play') { ev.preventDefault(); chiudiAnteprima(true); apriPlayer(+d.id, d.s, d.e, d.da); return; }
  if (a === 'pl-chiudi') { chiudiPlayer(); return; }
  if (a === 'pl-prossimo') { avantiEpisodio(); return; }
  if (a === 'pl-lingue') { const pn = $('#pl-lingue'); pn.hidden = !pn.hidden; return; }
  if (a === 'pl-sub') { scegliSub(d.l); setTimeout(() => { const pn = $('#pl-lingue'); if (pn) pn.hidden = true; }, 250); return; }
  if (a === 'pub-upgrade') { chiudiPlayer(() => { location.hash = '#/account'; }); return; }
  if (a === 'ricordami') {
    const k = +d.id; stato.ricorda_titoli = stato.ricorda_titoli || [];
    const on = !stato.ricorda_titoli.includes(k);
    stato.ricorda_titoli = on ? [...stato.ricorda_titoli, k] : stato.ricorda_titoli.filter(x => x !== k);
    salva(); b.classList.toggle('on', on); b.querySelector('span').textContent = on ? T('ti_avviseremo') : T('ricordamelo');
    if (on && !RIDOTTO) b.querySelector('i')?.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(18deg)' }, { transform: 'rotate(-16deg)' }, { transform: 'rotate(10deg)' }, { transform: 'rotate(0)' }], { duration: 600, easing: 'ease-out' });
    toast(on ? T('avviso_on', cont(k).titolo, fmtGiorno(cont(k).data_aggiunta)) : T('avviso_off')); return;
  }
  if (a === 'filtro-lingua') { filtroLingua = d.l; transizione(() => render()); return; }
  if (a === 'apri-cerca') { const ct = $('#cerca-top'); ct.classList.add('aperta'); $('#cerca-input').focus(); return; }
  if (a === 'imposta-lingua') {
    const p = profiloCorr(); stato.lingue = stato.lingue || {};
    stato.lingue[p.id_utente + '|' + p.nome_profilo] = d.l; p.lingua = d.l; salva();
    transizione(() => render()); toast(T('lingua_ok')); return;
  }
  if (a === 'pl-riprova') { const v = $('#pl-video'); const t = Math.floor(player.max || player.da); v.src = videoDi(player.c, player.ep) + (t ? '#t=' + t : ''); v.load(); v.play().catch(() => {}); return; }
  if (a === 'audio') { // attiva/disattiva l'audio del video di anteprima nel banner
    const f = b.closest('.hero, .det-hero')?.querySelector('.hero-yt-frame');
    if (f) { const muto = f.dataset.muto !== '1'; ytComando(f, muto ? 'mute' : 'unMute'); f.dataset.muto = muto ? '1' : '0'; b.textContent = muto ? '🔇' : '🔊'; b.setAttribute('aria-label', muto ? "Attiva l'audio dell'anteprima" : "Disattiva l'audio dell'anteprima"); return; }
    const v = b.closest('.hero, .det-hero')?.querySelector('.hero-video'); if (!v) return;
    v.muted = !v.muted; b.textContent = v.muted ? '🔇' : '🔊'; b.setAttribute('aria-label', v.muted ? "Attiva l'audio dell'anteprima" : "Disattiva l'audio dell'anteprima"); return;
  }
  if (a === 'tutti-pag') { b.closest('.acc-sez, .box').classList.add('aperto'); b.remove(); return; }
  if (a === 'vai-piani') { $('#acc-piani')?.scrollIntoView({ behavior: RIDOTTO ? 'auto' : 'smooth', block: 'center' }); return; }
  if (a === 'vota') {
    const p = profiloCorr();
    stato.valuta = stato.valuta.filter(v => !(stessoProfilo(v, p) && v.id_contenuto === +d.id));
    stato.valuta.push({ id_utente: p.id_utente, nome_profilo: p.nome_profilo, id_contenuto: +d.id, voto: +d.v, data: new Date().toISOString().slice(0, 10) });
    salva(); toast(`Voto ${d.v}/5 salvato`); render(); return;
  }
  if (a === 'nuova-pl') { const id = nuovaPlaylist(); if (id) location.hash = '#/playlist/' + id; return; }
  if (a === 'elimina-pl') {
    if (!confirm('Eliminare la playlist?')) return;
    stato.playlist = stato.playlist.filter(p => p.id_playlist !== +d.id);
    stato.contiene = stato.contiene.filter(r => r.id_playlist !== +d.id);
    salva(); location.hash = '#/playlist'; return;
  }
  if (a === 'rimuovi' || a === 'sposta') {
    const idPl = +d.pl, idC = +d.c;
    let righe = materializza(idPl);
    if (a === 'rimuovi') {
      stato.contiene = stato.contiene.filter(r => !(r.id_playlist === idPl && r.id_contenuto === idC));
      righe = righe.filter(r => r.id_contenuto !== idC);
    } else {
      const i = righe.findIndex(r => r.id_contenuto === idC), j = i + +d.d;
      if (j >= 0 && j < righe.length) [righe[i], righe[j]] = [righe[j], righe[i]];
    }
    righe.forEach((r, i) => { r.posizione = i + 1; });
    salva(); render(); return;
  }
});

document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.azione === 'stagione') { stagioneSel = +t.value; render(); return; }
  if (t.dataset.azione === 'aggiungi-pl') {
    const idC = +t.dataset.id;
    if (t.value === 'nuova') nuovaPlaylist(idC);
    else if (t.value) aggiungiA(+t.value, idC);
    t.value = ''; return;
  }
  if (t.dataset.f) { cerca[t.dataset.f] = t.value; $('#risultati').innerHTML = risultati(); attivaAltri(); }
  if (t.dataset.azione === 'filtro-genere') { filtroGenere = t.value; transizione(() => render()); }
  if (t.dataset.azione === 'filtro-ordine') { filtroOrdine = t.value; transizione(() => render()); }
});
// ricerca dall'intestazione con suggerimenti mentre scrivi (come nelle app di streaming)
// testo normalizzato (senza accenti e maiuscole) per confrontare "citta" con "città"
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const _testoCerca = new Map();
function testoRicerca(c) {
  let t = _testoCerca.get(c.id_contenuto);
  if (!t) {
    t = norm([c.titolo, c.regista || '', c.attori || '', c.canale || '', c.anno_uscita, nomeLingua(c.lingua_originale), ...generiDi(c).map(g => g.nome + ' ' + nomeGenere(g)),
      ...castDi(c).map(r => nomePersona(r.p) + ' ' + (r.personaggio || '')), ...(c.tipo === 'serie' ? episodiDi(c.id_contenuto).map(e => e.titolo) : []), c.trama].join(' | '));
    _testoCerca.set(c.id_contenuto, t);
  }
  return t;
}
// punteggio: titolo che inizia con la ricerca > parola del titolo > titolo che la contiene > resto della scheda
function punteggio(c, q) {
  const tit = norm(c.titolo);
  if (tit === q) return 100;
  if (tit.startsWith(q)) return 80;
  if (tit.split(/[^a-z0-9]+/).some(w => w.startsWith(q))) return 60;
  if (tit.includes(q)) return 45;
  const t = testoRicerca(c);
  if (t.includes(q)) return t.indexOf(q) < tit.length + 60 ? 25 : 10;
  return 0;
}
function cercaTitoli(q, lista = catalogo()) {
  q = norm(q.trim()); if (!q) return [];
  return lista.map(c => ({ c, p: punteggio(c, q) })).filter(x => x.p).sort((a, b) => b.p - a.p || popolarita(b.c) - popolarita(a.c)).map(x => x.c);
}
const evidenzia = (testo, q) => {
  const i = norm(testo).indexOf(norm(q.trim()));
  return i < 0 || !q.trim() ? esc(testo) : esc(testo.slice(0, i)) + '<mark>' + esc(testo.slice(i, i + q.trim().length)) + '</mark>' + esc(testo.slice(i + q.trim().length));
};
const recenti = () => (stato.ricerche || []).slice(0, 5);
function ricordaRicerca(q) {
  q = q.trim(); if (q.length < 2) return;
  stato.ricerche = [q, ...(stato.ricerche || []).filter(x => norm(x) !== norm(q))].slice(0, 8); salva();
}
let suggSel = -1;
function mostraSuggerimenti() {
  const inp = $('#cerca-input'), box = $('#cerca-sugg'); if (!inp || !box) return;
  const q = inp.value;
  let html = '';
  if (!q.trim()) {
    const rec = recenti(), pop = topDieci('film').slice(0, 6);
    html = (rec.length ? `<div class="sg-tit">🕘 ${T('sg_recenti')}<button class="sg-pulisci" data-azione="sg-pulisci">${T('sg_cancella')}</button></div>${rec.map(r => `<a class="sg-voce sg-testo" href="#/cerca" data-sg-q="${esc(r)}"><span class="sg-ic">🕘</span><span>${esc(r)}</span></a>`).join('')}` : '')
      + `<div class="sg-tit">🔥 ${T('sg_popolari')}</div>${pop.map(c => voceSugg(c, '')).join('')}`;
  } else {
    const ris = cercaTitoli(q), primi = ris.slice(0, 7);
    const generi = DB.genere.filter(g => norm(nomeGenere(g)).includes(norm(q.trim())) || norm(g.nome).includes(norm(q.trim()))).slice(0, 3);
    html = `<a class="sg-voce sg-testo sg-tutti" href="#/cerca" data-sg-q="${esc(q)}"><span class="sg-ic">🔍</span><span>${T('sg_tutti', esc(q.trim()))}</span><small>${ris.length}</small></a>`
      + generi.map(g => `<a class="sg-voce sg-testo" href="#/genere/${g.id_genere}"><span class="sg-ic">🏷️</span><span>${T('generi_k')}: <b>${esc(nomeGenere(g))}</b></span></a>`).join('')
      + (primi.length ? `<div class="sg-tit">${T('sg_titoli')}</div>${primi.map(c => voceSugg(c, q)).join('')}` : `<div class="sg-vuoto">${T('sg_nessuno', esc(q.trim()))}</div>`);
  }
  box.innerHTML = html; box.hidden = false; suggSel = -1;
  inp.setAttribute('aria-expanded', 'true');
}
function voceSugg(c, q) {
  return `<a class="sg-voce" href="#/c/${c.id_contenuto}" role="option">
    <span class="sg-img" ${sfondo(c)}>${c.copertina ? `<img src="${c.copertina}" alt="" loading="lazy" decoding="async">` : ''}</span>
    <span class="sg-txt"><b>${evidenzia(c.titolo, q)}</b><small>${c.anno_uscita ? c.anno_uscita + ' · ' : ''}${generiDi(c).slice(0, 2).map(nomeGenere).join(' · ')}${c.lingua_originale !== 'en' ? ' · ' + nomeLingua(c.lingua_originale) : ''}</small></span>
    ${prossimamente(c) ? `<span class="badge-pross">${fmtGiorno(c.data_aggiunta)}</span>` : `<span class="sg-play" data-azione="play" data-id="${c.id_contenuto}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''} title="${T('riproduci')}">▶</span>`}
  </a>`;
}
function chiudiSuggerimenti() { const box = $('#cerca-sugg'); if (box) box.hidden = true; $('#cerca-input')?.setAttribute('aria-expanded', 'false'); suggSel = -1; }
function vaiRisultati(q) {
  cerca.q = q; ricordaRicerca(q); chiudiSuggerimenti();
  const inp = $('#cerca-input'); if (inp) inp.value = q;
  if (!location.hash.startsWith('#/cerca')) location.hash = '#/cerca';
  else { const r = $('#risultati'); if (r) { r.innerHTML = risultati(); attivaAltri(); } const qi = $('#q'); if (qi) qi.value = q; }
}
let cercaTimer;
document.addEventListener('input', ev => {
  if (ev.target.id !== 'cerca-input') return;
  clearTimeout(cercaTimer);
  cercaTimer = setTimeout(() => {
    mostraSuggerimenti();
    // se sei già nella pagina dei risultati, si aggiornano anche quelli
    if (location.hash.startsWith('#/cerca')) { cerca.q = ev.target.value; const r = $('#risultati'); if (r) { r.innerHTML = risultati(); attivaAltri(); } const q = $('#q'); if (q) q.value = cerca.q; }
  }, 120);
});
document.addEventListener('focusin', ev => { if (ev.target.id === 'cerca-input') { $('#cerca-top')?.classList.add('aperta'); mostraSuggerimenti(); } });
document.addEventListener('click', ev => {
  const v = ev.target.closest('#cerca-sugg [data-sg-q]');
  if (v) { ev.preventDefault(); vaiRisultati(v.dataset.sgQ); return; }
  if (ev.target.closest('[data-azione="sg-pulisci"]')) { ev.preventDefault(); stato.ricerche = []; salva(); mostraSuggerimenti(); $('#cerca-input')?.focus(); return; }
  if (ev.target.closest('#cerca-sugg a')) { const q = $('#cerca-input')?.value; if (q) ricordaRicerca(q); chiudiSuggerimenti(); $('#cerca-input')?.blur(); return; }
  if (!ev.target.closest('#cerca-top')) { chiudiSuggerimenti(); const i = $('#cerca-input'); if (i && !i.value) $('#cerca-top')?.classList.remove('aperta'); }
});
document.addEventListener('keydown', ev => {
  if (ev.target.id !== 'cerca-input') return;
  const voci = [...document.querySelectorAll('#cerca-sugg .sg-voce')];
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault(); if (!voci.length) return;
    if (ev.key === 'ArrowDown') suggSel = suggSel + 1 >= voci.length ? -1 : suggSel + 1;
    else suggSel = suggSel - 1 < -1 ? voci.length - 1 : suggSel - 1;
    voci.forEach((x, i) => x.classList.toggle('sel', i === suggSel));
    voci[suggSel]?.scrollIntoView({ block: 'nearest' });
  }
  if (ev.key === 'Enter') {
    ev.preventDefault();
    const v = voci[suggSel];
    if (v) { if (v.dataset.sgQ !== undefined) vaiRisultati(v.dataset.sgQ); else { ricordaRicerca(ev.target.value); chiudiSuggerimenti(); location.hash = v.getAttribute('href'); ev.target.blur(); } }
    else if (ev.target.value.trim()) vaiRisultati(ev.target.value);
  }
  if (ev.key === 'Escape') { if (!$('#cerca-sugg')?.hidden) chiudiSuggerimenti(); else { ev.target.value = ''; ev.target.blur(); } }
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'q') { cerca.q = ev.target.value; $('#risultati').innerHTML = risultati(); attivaAltri(); const ci = $('#cerca-input'); if (ci) ci.value = cerca.q; }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && player) chiudiPlayer(); });

let toastT;
function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2500);
}

/* =========================== MOVIMENTO: regole generali =========================== */
// Tutte le animazioni usano solo transform e opacity (composite-only → 60 fps).
// Chi ha attivato "riduci movimento" nel sistema non vede intro, zoom, autoplay del banner né anteprime animate.
const mqRidotto = matchMedia('(prefers-reduced-motion: reduce)');
let RIDOTTO = mqRidotto.matches;
mqRidotto.addEventListener?.('change', e => { RIDOTTO = e.matches; if (RIDOTTO) clearInterval(heroTimer); });
const HOVER = matchMedia('(hover: hover) and (pointer: fine)');
const EASE = 'cubic-bezier(.2,.8,.2,1)';

/* =========================== HERO: dissolvenza tra i titoli =========================== */
function aggiornaHero() {
  const h = $('#hero'); if (!h) return;
  const lista = heroLista();
  const tmp = document.createElement('div'); tmp.innerHTML = heroHtml(lista[heroIdx % lista.length]);
  const nuovoBg = tmp.querySelector('.hero-bg'), nuovoTxt = tmp.querySelector('.hero-txt'), nuoviDots = tmp.querySelector('.hero-dots');
  const vecchiBg = [...h.querySelectorAll('.hero-bg')], vecchioTxt = h.querySelector('.hero-txt');
  if (RIDOTTO) { h.innerHTML = tmp.innerHTML; return; }
  nuovoBg.classList.add('in-arrivo', 'sfarfalla');
  h.insertBefore(nuovoBg, vecchioTxt);
  vecchioTxt?.classList.add('esce');
  requestAnimationFrame(() => requestAnimationFrame(() => nuovoBg.classList.remove('in-arrivo')));
  h.querySelector('.hero-dots')?.replaceWith(nuoviDots);
  h.querySelector('.hero-locandina')?.replaceWith(tmp.querySelector('.hero-locandina'));
  const audio = h.querySelector('.hero-audio'); if (audio) { audio.hidden = true; audio.textContent = '🔇'; }
  setTimeout(() => {
    vecchiBg.forEach(b => { b.querySelector('video')?.removeAttribute('src'); b.remove(); });
    if (vecchioTxt && vecchioTxt.isConnected) { nuovoTxt.classList.add('entra'); vecchioTxt.replaceWith(nuovoTxt); }
    avviaVideoSfondo();
    if (typeof aggiornaAmbiente === 'function') aggiornaAmbiente();
  }, 450);
}
function avviaHero() {
  clearInterval(heroTimer);
  if (RIDOTTO) return;
  heroTimer = setInterval(() => {
    if (!$('#hero') || document.hidden || player || $('#anteprima') || $('#hero .hero-video.on') || $('#hero .hero-yt-frame')) return; // anche mentre l'anteprima YouTube si carica o è in onda // non cambia mentre l'anteprima video è in onda
    heroIdx = (heroIdx + 1) % heroLista().length; aggiornaHero();
  }, 8000);
}

/* =========================== CAROSELLI: frecce e indicatore di pagina =========================== */
function aggiornaCarosello(sc) {
  const car = sc.parentElement, max = sc.scrollWidth - sc.clientWidth - 2;
  car.classList.toggle('inizio', sc.scrollLeft <= 2);
  car.classList.toggle('fine', sc.scrollLeft >= max);
  const ind = car.parentElement.querySelector('.pagine-riga');
  if (!ind) return;
  const n = Math.max(1, Math.ceil(sc.scrollWidth / sc.clientWidth - 0.05));
  const att = Math.min(n - 1, Math.round(sc.scrollLeft / sc.clientWidth));
  if (ind.childElementCount !== n) ind.innerHTML = n > 1 ? '<i></i>'.repeat(n) : '';
  [...ind.children].forEach((b, i) => b.classList.toggle('on', i === att));
}
function preparaCaroselli(root = document) {
  root.querySelectorAll('.scroller').forEach(sc => {
    if (sc.dataset.ok) return; sc.dataset.ok = 1;
    sc.addEventListener('scroll', () => aggiornaCarosello(sc), { passive: true });
    aggiornaCarosello(sc);
  });
}
window.addEventListener('resize', () => document.querySelectorAll('.scroller').forEach(aggiornaCarosello), { passive: true });

/* =========================== COMPARSA ALLO SCROLL + RIGHE "LAZY" CON SKELETON =========================== */
const osservaRivela = 'IntersectionObserver' in window ? new IntersectionObserver(voci => voci.forEach(v => {
  if (!v.isIntersecting) return;
  v.target.classList.add('vis'); osservaRivela.unobserve(v.target);
}), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
const osservaLazy = 'IntersectionObserver' in window ? new IntersectionObserver(voci => voci.forEach(v => {
  if (!v.isIntersecting) return;
  osservaLazy.unobserve(v.target);
  setTimeout(() => { v.target.classList.remove('in-attesa'); v.target.classList.add('caricata'); v.target.querySelector('.skel-in-riga')?.remove(); }, RIDOTTO ? 0 : 280);
}), { rootMargin: '150px 0px' }) : null;
function preparaRivela(stessa = false) {
  if (stessa) { // aggiornamento della stessa pagina (voto, playlist…): niente animazioni di comparsa
    document.querySelectorAll('.rivela').forEach(el => el.classList.add('vis'));
    return;
  }
  const gruppi = ['.riga', '.blocco', '.box', '.stat > div', '.griglia > *', '.lista > li', '.pl-griglia > *', '.cast > *', '.scheda > div', '.generi > *', '.episodi > li'];
  const piega = innerHeight + 40;
  // prima si misurano tutti gli elementi, poi si modificano: così il browser calcola la pagina una volta sola
  // (con 1000 titoli, misurare e modificare a turno bloccava la pagina per molti secondi)
  const els = [...document.querySelectorAll(gruppi.join(','))];
  const tops = els.map(el => el.getBoundingClientRect().top);
  els.forEach((el, i) => {
    if (el.closest('.hero') || el.classList.contains('rivela')) return;
    // ciò che è già sullo schermo all'apertura si vede subito (entra con la pagina); si anima solo il resto
    if (tops[i] < piega) return;
    // ritardo "a cascata" solo per gli elementi di una griglia; righe e riquadri compaiono subito
    const inGriglia = !el.matches('.riga, .blocco, .box');
    const fratelli = inGriglia && el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
    el.classList.add('rivela'); el.style.setProperty('--i', Math.min(fratelli, 8));
    if (osservaRivela) osservaRivela.observe(el); else el.classList.add('vis');
  });
  // in home le righe sotto la piega si "caricano" quando arrivano sullo schermo (skeleton → contenuto)
  document.querySelectorAll('.righe > .riga').forEach(r => {
    const car = r.querySelector('.carosello');
    if (!car || !osservaLazy || r.getBoundingClientRect().top < piega + 100) return;
    r.classList.add('in-attesa');
    car.insertAdjacentHTML('beforeend', `<div class="skel-carte skel-in-riga">${'<i class="skel"></i>'.repeat(6)}</div>`);
    osservaLazy.observe(r);
  });
}

/* =========================== ANTEPRIMA AL PASSAGGIO DEL MOUSE (card che si espande) =========================== */
let antTimer = null, antChiudiTimer = null, antSorgente = null;
function chiudiAnteprima(subito = false) {
  clearTimeout(antTimer); clearTimeout(antChiudiTimer);
  const el = $('#anteprima'); if (!el) return;
  antSorgente = null;
  el.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  if (subito || RIDOTTO || !el.animate) { el.remove(); return; }
  const a = el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `scale(.92)` }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => el.remove();
}
function apriAnteprima(src) {
  const id = +src.dataset.card, c = cont(id); if (!c) return;
  chiudiAnteprima(true);
  antSorgente = src;
  const r = src.getBoundingClientRect();
  const w = Math.max(320, Math.min(r.width * 1.55, 420));
  let left = r.left + r.width / 2 - w / 2;
  left = Math.max(12, Math.min(left, innerWidth - w - 12));
  const top = Math.max(76, r.top - 30) + scrollY;
  const med = media(c), gen = generiDi(c).map(g => g.nome).slice(0, 3);
  const el = document.createElement('div');
  el.id = 'anteprima'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Anteprima di ' + c.titolo);
  el.style.cssText = `left:${left}px;top:${top}px;width:${w}px`;
  el.innerHTML = `
    <a class="ant-img" href="#/c/${id}" data-card-link="${id}">${arte(c, 'sfondo', 'p', c.titolo)}${locandina(c, c.youtube ? 'no-lazy' : 'no-lazy sfocata')}<span class="ant-luce"></span><b class="ant-tit">${esc(c.titolo)}</b></a>
    <div class="ant-info">
      <div class="ant-btn">
        <button class="tondo bianco" data-azione="play" data-id="${id}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''} aria-label="Riproduci">▶</button>
        <button class="tondo" data-azione="ant-pl" data-id="${id}" aria-label="Aggiungi alla playlist" title="Aggiungi alla playlist">＋</button>
        <button class="tondo" data-azione="vota" data-id="${id}" data-v="5" aria-label="Mi piace (voto 5)" title="Mi piace">👍</button>
        <a class="tondo dx" href="#/c/${id}" data-card-link="${id}" aria-label="Apri la scheda" title="Altre info">⌄</a>
      </div>
      <div class="hero-meta">${med ? `<span class="match">${Math.round(med.m * 20)}% di gradimento</span>` : ''}<span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span><span>${esc(infoBreve(c).split(' · ').slice(1).join(' · '))}</span></div>
      <div class="ant-gen">${gen.map(esc).join('<i>•</i>')}</div>
    </div>`;
  document.body.appendChild(el);
  el.addEventListener('mouseleave', () => { antChiudiTimer = setTimeout(() => chiudiAnteprima(), 120); });
  el.addEventListener('mouseenter', () => clearTimeout(antChiudiTimer));
  // dopo un attimo, nell'anteprima parte il video vero (senza audio), come sulle piattaforme di streaming
  // film di YouTube: anteprima senza audio con il lettore ufficiale, da un punto avanti nel film
  if (false && c.youtube && !RIDOTTO) setTimeout(() => { // disattivato: il lettore di YouTube può mostrare pubblicità anche nell'anteprima
    if (!el.isConnected) return;
    const f = document.createElement('iframe');
    const inizio = Math.round((sotto(c)?.durata_min || 90) * 60 * 0.15);
    f.className = 'ant-video ant-yt'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = 'Anteprima';
    f.allow = 'autoplay; encrypted-media';
    f.src = `https://www.youtube.com/embed/${encodeURIComponent(c.youtube)}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&start=${inizio}`;
    f.addEventListener('load', () => setTimeout(() => f.classList.add('on'), 900), { once: true });
    el.querySelector('.ant-img').appendChild(f);
  }, 700);
  if (VIDEO_ANTEPRIMA && !RIDOTTO) setTimeout(() => {
    const u = videoDi(c); if (!el.isConnected || !u) return;
    const v = document.createElement('video');
    v.className = 'ant-video'; v.muted = true; v.playsInline = true; v.src = u + '#t=' + inizioAnteprima(c);
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });
    el.querySelector('.ant-img').appendChild(v); v.play().catch(() => {});
  }, 800);
  if (RIDOTTO || !el.animate) return;
  // FLIP: parte esattamente sopra la card e si espande
  const er = el.getBoundingClientRect();
  const sx = r.width / er.width, dx = r.left - er.left, dy = r.top - er.top;
  el.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(${sx})`, opacity: .4 },
    { transform: 'none', opacity: 1 },
  ], { duration: 280, easing: EASE });
  el.querySelector('.ant-info').animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 90, easing: EASE, fill: 'backwards' });
}
document.addEventListener('mouseover', ev => {
  if (!HOVER.matches || player) return;
  const src = ev.target.closest('[data-card]');
  if (!src || src === antSorgente) return;
  clearTimeout(antTimer);
  antTimer = setTimeout(() => { if (src.matches(':hover')) apriAnteprima(src); }, RIDOTTO ? 0 : 450);
});
document.addEventListener('mouseout', ev => {
  const src = ev.target.closest('[data-card]');
  if (!src || src.contains(ev.relatedTarget)) return;
  clearTimeout(antTimer);
  if ($('#anteprima') && !ev.relatedTarget?.closest?.('#anteprima')) antChiudiTimer = setTimeout(() => chiudiAnteprima(), 120);
});
window.addEventListener('scroll', () => { if ($('#anteprima')) chiudiAnteprima(); }, { passive: true });
document.addEventListener('scroll', ev => { if (ev.target.classList?.contains('scroller') && $('#anteprima')) chiudiAnteprima(); }, { capture: true, passive: true });

/* =========================== TRANSIZIONI TRA PAGINE =========================== */
// View Transitions API: dissolvenza morbida tra le pagine e "zoom" della card nella locandina della scheda dettaglio.
// Se il browser non la supporta (o movimento ridotto) si usa una semplice dissolvenza CSS.
function transizione(aggiorna, cardId) {
  chiudiAnteprima(true);
  if (RIDOTTO) { aggiorna(); return; }
  if (!document.startViewTransition) {
    aggiorna();
    const m = $('#app'); m.classList.remove('entra'); void m.offsetWidth; m.classList.add('entra');
    return;
  }
  if (cardId) {
    const s = document.querySelector(`[data-ultimo-click] .thumb, [data-ultimo-click].poster, [data-ultimo-click] .arte`);
    if (s) s.style.viewTransitionName = `poster-${cardId}`;
  }
  document.documentElement.classList.toggle('vt-dettaglio', !!cardId);
  // sicurezza: se il browser non avvia la transizione (scheda in background) la pagina si aggiorna comunque
  let fatto = false;
  const esegui = () => { if (fatto) return; fatto = true; aggiorna(); };
  const t = document.startViewTransition(esegui);
  setTimeout(esegui, 500);
  t.finished.catch(() => {}).finally(() => document.documentElement.classList.remove('vt-dettaglio'));
  t.ready?.catch(() => {});
}
document.addEventListener('click', ev => {
  const l = ev.target.closest('a[href^="#/c/"], [data-card-link]');
  document.querySelectorAll('[data-ultimo-click]').forEach(x => x.removeAttribute('data-ultimo-click'));
  if (!l) return;
  const src = l.closest('[data-card]') || (antSorgente && l.closest('#anteprima') ? antSorgente : null) || l;
  src.setAttribute('data-ultimo-click', '');
}, true);

/* =========================== SCHEMA E/R: zoom e trascinamento =========================== */

/* =========================== FOTOGRAMMI VERI E VIDEO DI ANTEPRIMA =========================== */
// L'Internet Archive genera da ogni video delle miniature (cartella "<id>.thumbs/", il numero nel nome è il secondo).
// Si leggono una volta con l'API pubblica /metadata e si usano per le scene dei film e per gli episodi.
const metaArchivio = new Map();
function fileArchivio(id) {
  if (!metaArchivio.has(id)) metaArchivio.set(id, fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/files`).then(r => r.json()).then(j => j.result || []).catch(() => []));
  return metaArchivio.get(id);
}
async function fotogrammiDi(c, fileVideo) {
  if (!c.id_archivio) return [];
  const files = await fileArchivio(c.id_archivio);
  const base = fileVideo.replace(/\.[^.]+$/, '').replace(/_512kb$/, '').split('/').pop();
  const tutti = files.filter(f => /\.thumbs\/.+_\d{6}\.jpg$/.test(f.name)).map(f => ({ url: DB.urlVideo(c.id_archivio, f.name), sec: +f.name.match(/_(\d{6})\.jpg$/)[1], nome: f.name.split('/').pop() }));
  const suoi = tutti.filter(t => t.nome.startsWith(base + '_'));
  return (suoi.length ? suoi : tutti).sort((a, b) => a.sec - b.sec);
}
function caricaFotogrammi() {
  if (SENZA_FOTO) return;
  document.querySelectorAll('.galleria[data-scene]').forEach(async g => {
    const c = cont(g.dataset.id);
    const fr = await fotogrammiDi(c, g.dataset.scene);
    g.querySelectorAll('.scena').forEach(b => {
      b.classList.remove('skel');
      if (!fr.length) { b.insertAdjacentHTML('afterbegin', arte(c, 'sfondo', 'sc' + b.dataset.da)); return; }
      const t = fr.reduce((m, x) => Math.abs(x.sec - b.dataset.da) < Math.abs(m.sec - b.dataset.da) ? x : m);
      b.dataset.da = t.sec; // la scena parte esattamente dal fotogramma mostrato
      b.querySelector('.scena-t').textContent = fmtDurata(t.sec);
      b.setAttribute('aria-label', 'Guarda da ' + fmtDurata(t.sec));
      b.insertAdjacentHTML('afterbegin', `<img class="foto" src="${t.url}" alt="" loading="lazy" decoding="async" onload="this.classList.add('ok')" onerror="this.remove()">`);
    });
  });
  document.querySelectorAll('img[data-fotogramma]:not([src])').forEach(async img => {
    const c = cont(img.closest('[data-id]')?.dataset.id); if (!c) return;
    const fr = await fotogrammiDi(c, img.dataset.fotogramma);
    if (fr.length) img.src = fr[Math.floor(fr.length * 0.35)].url; else img.remove();
  });
}
// Video di anteprima (solo su computer, senza "riduci movimento" e senza risparmio dati)
const VIDEO_ANTEPRIMA = !SENZA_FOTO && matchMedia('(hover: hover) and (pointer: fine)').matches && !navigator.connection?.saveData;
let videoTimer = null;
function avviaVideoSfondo() {
  clearTimeout(videoTimer);
  if (!VIDEO_ANTEPRIMA || RIDOTTO) return;
  // il video del banner parte solo quando la pagina e le immagini sono già caricate, così non le rallenta
  const attesa = document.readyState === 'complete' ? 2500 : 0;
  if (!attesa) { window.addEventListener('load', avviaVideoSfondo, { once: true }); return; }
  videoTimer = setTimeout(() => {
    const yt = [...document.querySelectorAll('.hero .hero-yt, .det-hero .hero-yt')].pop();
    if (yt && yt.classList.contains('caricato')) return;
    if (yt && !player && !document.hidden) {
      yt.classList.add('caricato');
      const f = document.createElement('iframe');
      f.className = 'hero-video hero-yt-frame'; f.tabIndex = -1; f.title = 'Anteprima'; f.allow = 'autoplay; encrypted-media';
      f.src = `https://www.youtube.com/embed/${encodeURIComponent(yt.dataset.yt)}?autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&start=${yt.dataset.start}&origin=${encodeURIComponent(location.origin)}`;
      f.addEventListener('load', () => setTimeout(() => {
        if (!f.isConnected) return;
        f.classList.add('on');
        const b = f.closest('.hero, .det-hero')?.querySelector('.hero-audio'); if (b) { b.hidden = false; b.textContent = '🔇'; f.dataset.muto = '1'; }
        // dopo 45 secondi l'anteprima sfuma e il banner può passare al titolo successivo
        setTimeout(() => { f.classList.remove('on'); setTimeout(() => f.remove(), 900); if (b) b.hidden = true; }, 45000);
      }, 1800), { once: true });
      yt.appendChild(f);
      return;
    }
    const v = document.querySelector('.hero .hero-video:not([src]), .det-hero .hero-video:not([src])');
    if (!v || player || document.hidden) return;
    v.src = v.dataset.src; v.muted = true;
    v.addEventListener('playing', () => {
      v.classList.add('on');
      const b = v.closest('.hero, .det-hero')?.querySelector('.hero-audio'); if (b) b.hidden = false;
      // dopo 45 secondi l'anteprima sfuma e il banner può passare al titolo successivo
      setTimeout(() => { v.classList.remove('on'); setTimeout(() => { v.pause(); v.removeAttribute('src'); v.load(); }, 900); if (b) b.hidden = true; }, 45000);
    }, { once: true });
    v.play().catch(() => {});
  }, attesa);
}
function fermaVideoSfondo() {
  clearTimeout(videoTimer);
  document.querySelectorAll('video.hero-video[src], #anteprima video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  document.querySelectorAll('.hero-yt-frame').forEach(f => f.remove());
}

/* =========================== INTRO =========================== */
function intro(fatto) {
  const el = $('#intro');
  let vista = false;
  try { vista = sessionStorage.getItem('flusso-intro') === '1'; sessionStorage.setItem('flusso-intro', '1'); } catch (e) { /* storage non disponibile */ }
  if (!el || RIDOTTO || vista || new URLSearchParams(location.search).has('nointro')) { el?.remove(); fatto(); return; }
  el.classList.add('parte');
  let chiuso = false;
  const chiudi = () => {
    if (chiuso) return; chiuso = true;
    fatto();
    el.classList.add('esce');
    setTimeout(() => el.remove(), 650);
  };
  el.addEventListener('click', chiudi);
  setTimeout(chiudi, 2100);
}

/* =========================== ROUTER =========================== */
function render() {
  _medie = null; // i voti possono essere cambiati
  const [, nome = '', arg] = location.hash.replace(/^#/, '').split('/');
  const p = profiloCorr();
  // come nelle app di streaming: senza accesso si vede solo la pagina di benvenuto, accedi e registrati;
  // dopo l'accesso si sceglie il profilo; poi tutto il resto
  const PUBBLICHE = ['benvenuto', 'accedi', 'registrati'];
  const PRIMA_DEL_PROFILO = ['chi', 'nuovo-profilo', 'modifica-profilo'];
  // senza accesso la prima cosa che si vede è il login (la presentazione del servizio è su #/benvenuto)
  const pag = !stato.sessione ? (PUBBLICHE.includes(nome) ? nome : 'accedi')
    : !p ? (PRIMA_DEL_PROFILO.includes(nome) ? nome : 'chi')
    : PUBBLICHE.includes(nome) || !pagine[nome] ? 'home' : (nome || 'home');
  document.body.classList.toggle('ospite', !stato.sessione);
  const fn = pagine[pag] || pagine.home;
  if (pag !== 'c') stagioneSel = 1;
  fermaVideoSfondo();
  let html;
  try { html = fn(arg ? decodeURIComponent(arg) : undefined); } catch (e) { console.error(e); html = errorePagina(e); }
  $('#app').innerHTML = html;
  const attiva = pag === 'home' && filtroTipo !== 'tutti' ? filtroTipo : (['c', 'genere', 'p', 'decennio', 'italiani'].includes(pag) ? 'home' : pag);
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === attiva));
  document.querySelectorAll('[data-nav="serie"]').forEach(a => { a.hidden = !ciSonoSerie(); });
  const pb = $('#profilo-corrente');
  pb.innerHTML = p ? `${avatarProfilo(p, p.id_utente + DB.profilo.filter(x => x.id_utente === p.id_utente).indexOf(p), 'mini')}<span class="pnome">${esc(p.nome_profilo)}</span>` : '';
  pb.hidden = !p;
  // menu del profilo: gli altri profili dell'account (cambio al volo) e "Gestisci profili e immagine"
  const mp = $('#menu-profili');
  if (mp) mp.innerHTML = p ? DB.profilo.filter(x => x.id_utente === p.id_utente && !stessoProfilo(x, p)).map((x, i) =>
    `<a href="#/" data-azione="scegli-profilo" data-u="${x.id_utente}" data-p="${esc(x.nome_profilo)}">${avatarProfilo(x, x.id_utente + i + 1)}${esc(x.nome_profilo)}</a>`).join('') : '';
  const mm = $('#menu-modifica'); if (mm && p) mm.href = '#/modifica-profilo/' + encodeURIComponent(p.nome_profilo);
  document.body.classList.toggle('profilo-bambino', !!p && p.tipo === 'bambino');
  traduciPagina();
  document.body.classList.toggle('senza-profilo', !p);
  document.body.classList.toggle('con-hero', pag === 'home' && filtroTipo === 'tutti' || pag === 'c');
  document.title = 'Lanterna' + (pag !== 'home' && pag !== 'chi' ? ' · ' + pag : '');
  if (pag === 'home') avviaHero(); else clearInterval(heroTimer);
  const chiave = pag + '/' + (arg || '') + '/' + filtroTipo;
  const stessa = chiave === ultimaChiave;
  preparaCaroselli(); preparaRivela(stessa); ultimaChiave = chiave;
  if (typeof dopoRender === 'function') dopoRender(stessa, pag);
  if (typeof dopoDati === 'function') dopoDati(pag);
  attivaAltri();
  if (typeof aggiornaAmbiente === 'function') aggiornaAmbiente();
  caricaFotogrammi();
  avviaVideoSfondo();
}
let ultimaChiave = '';
// ?profilo=1:Marco seleziona subito un profilo (utile per demo e screenshot)
const qp = new URLSearchParams(location.search).get('profilo');
if (qp) { const [u, n] = qp.split(':'); if (DB.profilo.some(p => p.id_utente === +u && p.nome_profilo === n)) { stato.profilo = { id_utente: +u, nome_profilo: n }; stato.sessione = +u; } }
let ultimoHash = location.hash;
window.addEventListener('hashchange', () => {
  const [, n1, a1] = ultimoHash.replace(/^#/, '').split('/');
  const [, n2, a2] = location.hash.replace(/^#/, '').split('/');
  ultimoHash = location.hash;
  const cambiaPagina = !(n1 === n2 && a1 === a2);
  transizione(() => { render(); if (cambiaPagina) window.scrollTo(0, 0); }, n2 === 'c' && cambiaPagina ? a2 : null);
});
// navbar: lo sfondo compare durante lo scroll (gestito in CSS con opacity)
let scrollTick = false;
window.addEventListener('scroll', () => {
  if (scrollTick) return; scrollTick = true;
  requestAnimationFrame(() => { document.body.classList.toggle('scrollato', window.scrollY > 40); scrollTick = false; });
}, { passive: true });
// avvio: skeleton già visibile (in index.html) → intro → contenuti
// mentre scorre l'intro si scaricano già le locandine (file piccoli, nel progetto): quando la home compare sono pronte
if (!SENZA_FOTO) DB.contenuto.filter(inCatalogo).sort((a, b) => (b.popolarita || 0) - (a.popolarita || 0)).slice(0, 60).forEach(c => { if (c.copertina) { const i = new Image(); i.decoding = 'async'; i.src = c.copertina; } });
// si parte quando tutti gli script (anche accesso.js e guide.js) sono stati letti
document.addEventListener('DOMContentLoaded', () => intro(() => { render(); $('#app').classList.add('entra'); }));

/* =========================== PWA =========================== */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
let promptInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstall = e; $('#installa').hidden = false; });
$('#installa').addEventListener('click', async () => { if (!promptInstall) return; promptInstall.prompt(); await promptInstall.userChoice; promptInstall = null; $('#installa').hidden = true; });
