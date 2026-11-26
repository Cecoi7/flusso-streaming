// Flusso — app PWA (JavaScript puro, nessuna libreria).
// I dati arrivano da js/data.js (oggetto DB): ogni array è una tabella del database.
// Le modifiche fatte dall'utente (riproduzioni, voti, playlist) sono salvate nel browser.

/* =========================== STATO LOCALE =========================== */
const KEY = 'flusso-stato-v3'; // v3: catalogo vero (film e serie dall'Internet Archive), senza musica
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
const cont = id => DB.contenuto.find(c => c.id_contenuto === +id);
const sotto = c => DB[c.tipo].find(x => x.id_contenuto === c.id_contenuto);
const generiDi = c => DB.classificato.filter(r => r.id_contenuto === c.id_contenuto).map(r => DB.genere.find(g => g.id_genere === r.id_genere));
const castDi = c => DB.partecipa.filter(r => r.id_contenuto === c.id_contenuto).map(r => ({ ...r, p: DB.persona.find(p => p.id_persona === r.id_persona) }));
const episodiDi = id => DB.episodio.filter(e => e.id_serie === +id);
const episodio = id => id ? DB.episodio.find(e => e.id_episodio === +id) : null;
const nomePersona = p => p.cognome ? `${p.nome} ${p.cognome}` : p.nome;
const iniziali = p => nomePersona(p).split(' ').map(x => x[0]).join('').slice(0, 2);
const profiloCorr = () => stato.profilo && DB.profilo.find(p => p.id_utente === stato.profilo.id_utente && p.nome_profilo === stato.profilo.nome_profilo);
const stessoProfilo = (r, p = profiloCorr()) => p && r.id_utente === p.id_utente && r.nome_profilo === p.nome_profilo;
const ETA_BAMBINO = ['T', '7+', '12+'];
const visibile = c => { const p = profiloCorr(); return !p || p.tipo !== 'bambino' || ETA_BAMBINO.includes(c.classificazione_eta); };
const catalogo = () => DB.contenuto.filter(visibile);

function media(c) {
  const v = tab('valuta').filter(x => x.id_contenuto === c.id_contenuto);
  return v.length ? { m: v.reduce((a, b) => a + b.voto, 0) / v.length, n: v.length } : null;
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
  if (c.tipo === 'film') return `${c.anno_uscita} · ${Math.floor(s.durata_min / 60)} h ${s.durata_min % 60} min`;
  const st = nStagioni(c); return `${c.anno_uscita} · ${st} ${st > 1 ? 'stagioni' : 'stagione'}`;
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
const locandina = (c, cls = '') => c.copertina ? foto(c.copertina, '', '', 'su-arte ' + cls) : '';
// Sfondo dei banner: locandina sfocata + (su computer) il video vero che parte in silenzio
const sfondoBanner = (c) => `${arte(c, 'sfondo', 'b')}${locandina(c, 'no-lazy sfocata')}`;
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
      ${arte(c, 'poster', '', c.titolo)}
      ${locandina(c)}
      <span class="riflesso" aria-hidden="true"></span>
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
    <span class="poster" data-card="${c.id_contenuto}" ${sfondo(c)}>${arte(c, 'poster', '', c.titolo)}${locandina(c)}</span>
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
  const nuovo = profili.length < 5 ? `<div class="profilo-cella" style="--i:${profili.length}"><a class="profilo-btn" href="#/nuovo-profilo"><span class="avatar aggiungi">＋</span><span class="pn">Aggiungi profilo</span></a></div>` : '';
  return `<div class="chi"><h1>${gestisciProfili ? 'Gestisci profili' : 'Chi vuole guardare Flusso?'}</h1>
    <div class="profili grandi">${tile}${nuovo}</div>
    <div class="chi-azioni">
      <button class="btn contorno" data-azione="gestisci-profili">${gestisciProfili ? 'Fatto' : 'Gestisci profili'}</button>
      <button class="btn testo" data-azione="esci">Esci da Flusso</button>
    </div>
    ${gestisciProfili ? '<p class="muted">Clicca su un profilo per cambiarne l\'immagine. Con ✕ elimini i profili che hai creato tu.</p>' : ''}
    <p class="nota">Account di <b>${esc(u.nome)} ${esc(u.cognome)}</b> · ${esc(pianoAttivo(u.id_utente)?.nome || 'nessun piano attivo')}. Ogni profilo è un'<b>entità debole</b>: esiste solo dentro un account UTENTE ed è identificato da utente + nome del profilo.</p></div>`;
};

// --- Home / catalogo ---
const HERO = [4, 13, 3, 2];
let heroIdx = 0, heroTimer = null, filtroTipo = 'tutti';
// video di sfondo del banner: parte da un punto "interessante" (circa il 20% del film)
const inizioAnteprima = c => c.tipo === 'film' ? Math.round(sotto(c).durata_min * 60 * 0.2) : 60;
const videoSfondo = c => { const u = videoDi(c); return u ? `<video class="hero-video" muted playsinline preload="none" data-src="${u}#t=${inizioAnteprima(c)}" aria-hidden="true"></video>` : ''; };
function heroHtml(c) {
  const med = media(c), gen = generiDi(c).map(g => g.nome).join(' · ');
  return `<div class="hero-bg" ${sfondo(c)}>${sfondoBanner(c)}${videoSfondo(c)}</div>
    <button class="hero-audio" data-azione="audio" aria-label="Attiva l'audio dell'anteprima" hidden>🔇</button>
    <div class="hero-locandina">${locandina(c, 'no-lazy')}</div>
    <div class="hero-txt">
      <span class="kicker"><b>F</b> ${TIPO[c.tipo].label.toUpperCase()}</span>
      <h1>${esc(c.titolo)}</h1>
      <div class="hero-meta">${med ? `<span class="match">${Math.round(med.m * 20)}% di gradimento</span>` : ''}<span>${c.anno_uscita}</span><span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span><span>${esc(infoBreve(c).split(' · ').slice(1).join(' · '))}</span></div>
      <p>${esc(c.trama)}</p>
      <div class="hero-gen">${esc(gen)}</div>
      <div class="hero-btn">
        <button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ Riproduci</button>
        <a class="btn grigio" href="#/c/${c.id_contenuto}">ⓘ Altre info</a>
      </div>
    </div>
    <div class="hero-dots">${heroLista().map((h, i) => `<button class="${i === heroIdx ? 'on' : ''}" data-azione="hero" data-i="${i}" aria-label="Titolo ${i + 1}"></button>`).join('')}</div>`;
}
const heroLista = () => HERO.map(cont).filter(visibile).concat(catalogo().filter(c => !HERO.includes(c.id_contenuto))).slice(0, 4);

pagine.home = () => {
  const p = profiloCorr();
  const mieRip = tab('riproduzione').filter(r => stessoProfilo(r, p)).sort((a, b) => b.data_ora_inizio.localeCompare(a.data_ora_inizio));
  const continua = [];
  for (const r of mieRip) if (!r.completata && !continua.some(x => x.id_contenuto === r.id_contenuto)) continua.push(r);
  const cat = catalogo();
  const top = cat.map(c => ({ c, m: media(c) })).filter(x => x.m).sort((a, b) => b.m.m - a.m.m || b.m.n - a.m.n).slice(0, 10).map(x => x.c);
  const novita = [...cat].sort((a, b) => b.data_aggiunta.localeCompare(a.data_aggiunta)).slice(0, 12);
  const generiVisibili = DB.genere.filter(g => cat.some(c => DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === g.id_genere)));
  const hero = heroLista()[heroIdx % heroLista().length];
  const perGenere = [5, 3, 9, 6, 2].map(id => DB.genere.find(g => g.id_genere === id)).map(g => ({ g, lista: cat.filter(c => DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === g.id_genere)) })).filter(x => x.lista.length >= 2);

  if (filtroTipo !== 'tutti') {
    const lista = cat.filter(c => c.tipo === filtroTipo);
    return `<div class="sotto-header"><h1>${TIPO[filtroTipo].label}</h1>${filtri()}</div>
      ${pagina(`<div class="griglia">${lista.map(c => card(c)).join('')}</div>`)}`;
  }
  return `
  <section class="hero" id="hero">${heroHtml(hero)}</section>
  <div class="righe">
    ${filtri()}
    ${continua.length ? riga(`Continua a guardare per ${esc(p.nome_profilo)}`, continua.map(r => {
      const c = cont(r.id_contenuto); const ep = episodio(r.id_episodio);
      const perc = Math.min(100, r.secondi_riprodotti / durataSec(c, ep) * 100);
      return card(c, { perc, dett: ep ? `S${ep.n_stagione}:E${ep.n_episodio} «${ep.titolo}»` : `Riprendi da ${fmtDurata(r.secondi_riprodotti)}` })
        .replace('<a class="card', `<a data-azione="play" data-id="${c.id_contenuto}" ${ep ? `data-s="${ep.n_stagione}" data-e="${ep.n_episodio}"` : ''} data-da="${r.secondi_riprodotti}" class="card`);
    }).join('') + consigliati(continua, top).map(c => card(c, { dett: 'Consigliato per te' })).join('')) : ''}
    ${riga('I 10 titoli più votati oggi', top.map((c, i) => poster(c, i + 1)).join(''), 'riga-top')}
    ${riga('Nuovi arrivi', novita.map(c => card(c)).join(''))}
    ${perGenere.map(x => riga(esc(x.g.nome), x.lista.map(c => card(c)).join(''), '', `<a class="vedi" href="#/genere/${x.g.id_genere}">Vedi tutto ›</a>`)).join('')}
    ${riga('Serie TV', cat.filter(c => c.tipo === 'serie').map(c => card(c)).join(''), '', `<a class="vedi" data-azione="filtro-tipo" data-t="serie" href="#/">Vedi tutto ›</a>`)}
    <section class="riga"><div class="riga-h"><h2>Sfoglia per genere</h2></div>
      <div class="generi">${generiVisibili.map(g => {
        const primo = cat.find(c => DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === g.id_genere));
        const n = cat.filter(c => DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === g.id_genere)).length;
        return `<a class="genere-tile" href="#/genere/${g.id_genere}" ${sfondo(primo)}>${arte(primo, 'sfondo', 'g')}${locandina(primo)}<span>${esc(g.nome)}<small>${n} ${n === 1 ? 'titolo' : 'titoli'}</small></span></a>`;
      }).join('')}</div>
    </section>
  </div>`;
};
// Riempie la riga "Continua a guardare" fino a 6 titoli con contenuti mai visti dal profilo
function consigliati(continua, top) {
  const visti = new Set(tab('riproduzione').filter(r => stessoProfilo(r)).map(r => r.id_contenuto));
  return top.concat(catalogo()).filter((c, i, a) => a.indexOf(c) === i && !visti.has(c.id_contenuto)).slice(0, Math.max(0, 6 - continua.length));
}
const filtri = () => `<div class="chips" role="tablist">${['tutti', 'film', 'serie'].map(t => `<button class="chip ${filtroTipo === t ? 'on' : ''}" data-azione="filtro-tipo" data-t="${t}">${t === 'tutti' ? 'Tutto' : TIPO[t].label}</button>`).join('')}<button class="chip sorpresa" data-azione="sorpresa" title="Scegli un titolo a caso">🎲 Sorprendimi</button></div>`;

// --- Elenco per genere ---
pagine.genere = (id) => {
  const g = DB.genere.find(x => x.id_genere === +id);
  if (!g) return pagina(vuoto('Genere non trovato.'));
  const lista = catalogo().filter(c => DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === g.id_genere));
  return `<div class="sotto-header"><a class="indietro" href="#/">‹ Home</a><h1>${esc(g.nome)}</h1>
    <p class="muted">Relazione N:M <b>CLASSIFICATO</b> · ${lista.length} titoli</p></div>
    ${pagina(`<div class="griglia">${lista.map(c => card(c)).join('') || vuoto('Nessun contenuto disponibile per questo profilo.')}</div>`)}`;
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
  const ruoli = { attore: 'Cast', regista: 'Regia' };
  const perRuolo = r => cast.filter(x => x.ruolo === r).map(x => `<a href="#/p/${x.id_persona}">${esc(nomePersona(x.p))}</a>`).join(', ');
  let scheda = [];
  if (c.tipo === 'film') scheda = [['Durata', `${s.durata_min} min`], ['Paese', s.paese_produzione || '—']];
  if (c.tipo === 'serie') scheda = [['Stato', s.stato], ['Stagioni', `${nStagioni(c)} (derivato)`], ['Episodi', episodiDi(c.id_contenuto).length]];
  scheda.push(['Lingua', c.lingua_originale.toUpperCase()], ['Nel catalogo dal', fmtData(c.data_aggiunta)]);

  let episodi = '';
  if (c.tipo === 'serie') {
    const eps = episodiDi(c.id_contenuto), nStag = nStagioni(c);
    if (stagioneSel > nStag) stagioneSel = 1;
    const visti = tab('riproduzione').filter(r => stessoProfilo(r, p) && r.id_episodio);
    episodi = `<section class="blocco"><div class="riga-h"><h2>Episodi</h2>
      ${nStag > 1 ? `<select class="sel" data-azione="stagione" aria-label="Stagione">${Array.from({ length: nStag }, (_, i) => `<option value="${i + 1}" ${stagioneSel === i + 1 ? 'selected' : ''}>Stagione ${i + 1}</option>`).join('')}</select>` : '<span class="muted">Stagione 1</span>'}</div>
      <ol class="episodi">${eps.filter(e => e.n_stagione === stagioneSel).map(e => {
        const v = visti.filter(r => r.id_episodio === e.id_episodio).pop();
        const perc = v ? (v.completata ? 100 : Math.min(100, v.secondi_riprodotti / (e.durata_min * 60) * 100)) : 0;
        return `<li><button class="ep" data-azione="play" data-id="${c.id_contenuto}" data-s="${e.n_stagione}" data-e="${e.n_episodio}" ${v && !v.completata ? `data-da="${v.secondi_riprodotti}"` : ''}>
          <span class="ep-n">${e.n_episodio}</span>
          <span class="ep-img" ${sfondo(c)}>${arte(c, 'sfondo', 'e' + e.id_episodio)}<img class="foto" data-fotogramma="${esc(e.file_video)}" data-n="2" alt="" loading="lazy" decoding="async" onload="this.classList.add('ok')" onerror="this.remove()"><span class="ep-play">▶</span>${perc ? `<span class="barra"><i style="width:${perc}%"></i></span>` : ''}</span>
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
    <div class="det-poster" style="view-transition-name: poster-${c.id_contenuto}">${arte(c, 'poster', '', c.titolo)}${locandina(c, 'no-lazy')}</div>
    <div class="det-hero-txt">
      <a class="indietro" href="#/">‹ Indietro</a>
      <span class="kicker"><b>F</b> ${TIPO[c.tipo].label.toUpperCase()}</span>
      <h1>${esc(c.titolo)}</h1>
      <div class="hero-meta">${med ? `<span class="match">${Math.round(med.m * 20)}% di gradimento</span>` : ''}<span>${c.anno_uscita}</span><span class="eta eta-${c.classificazione_eta.replace('+', '')}">${c.classificazione_eta}</span><span>${esc(infoBreve(c).split(' · ').slice(1).join(' · '))}</span></div>
      <div class="hero-btn">
        ${(() => { // se il profilo ha lasciato a metà questo titolo, il pulsante riprende da lì
          const r = tab('riproduzione').filter(x => stessoProfilo(x, p) && x.id_contenuto === c.id_contenuto).sort((a, b) => b.data_ora_inizio.localeCompare(a.data_ora_inizio))[0];
          const ep = r && episodio(r.id_episodio);
          if (r && !r.completata) return `<button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${ep ? `data-s="${ep.n_stagione}" data-e="${ep.n_episodio}"` : ''} data-da="${r.secondi_riprodotti}">▶ Riprendi${ep ? ` S${ep.n_stagione}:E${ep.n_episodio}` : ''} da ${fmtDurata(r.secondi_riprodotti)}</button>`;
          return `<button class="btn bianco" data-azione="play" data-id="${c.id_contenuto}" ${c.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ ${c.tipo === 'serie' ? 'Riproduci S1:E1' : 'Riproduci'}</button>`;
        })()}
        <label class="btn grigio sel-pl">＋ La mia playlist
          <select data-azione="aggiungi-pl" data-id="${c.id_contenuto}" aria-label="Aggiungi a playlist">
            <option value="">Scegli…</option>${mie.map(pl => `<option value="${pl.id_playlist}">${esc(pl.nome)}</option>`).join('')}<option value="nuova">＋ Nuova playlist…</option>
          </select></label>
        <span class="voto" title="Il tuo voto (relazione VALUTA)">${[1, 2, 3, 4, 5].map(i => `<button data-azione="vota" data-id="${c.id_contenuto}" data-v="${i}" class="${mio && i <= mio.voto ? 'on' : ''}" aria-label="Voto ${i} su 5">★</button>`).join('')}</span>
      </div>
    </div>
  </section>
  ${pagina(`
  <div class="det-corpo">
    <div>
      <p class="trama">${esc(c.trama || '')}</p>
      <div class="scheda">${scheda.map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
      <p class="fonte">🎞️ Video in streaming gratuito dall'<a href="${paginaArchivio(c)}" target="_blank" rel="noopener">Internet Archive ↗</a> · ${c.anno_uscita >= 2008 ? 'licenza Creative Commons (Blender Foundation)' : 'pubblico dominio'}</p>
    </div>
    <div class="det-lato">
      ${['regista', 'attore'].filter(r => cast.some(x => x.ruolo === r)).map(r => `<p><span class="muted">${ruoli[r]}:</span> ${perRuolo(r)}</p>`).join('')}
      <p><span class="muted">Generi:</span> ${gen.map(g => `<a href="#/genere/${g.id_genere}">${esc(g.nome)}</a>`).join(', ')}</p>
      ${med ? `<p><span class="muted">Valutazione:</span> ${stelle(med.m)} <b>${med.m.toFixed(1)}</b> <small class="muted">(${med.n} voti)</small></p>` : ''}
    </div>
  </div>
  ${episodi}
  ${c.tipo === 'film' ? `<section class="blocco"><h2>Scene <small class="muted">· fotogrammi veri del film: tocca una scena per guardarla da quel punto</small></h2>
    <div class="galleria" data-scene="${esc(s.file_video)}" data-id="${c.id_contenuto}">${[0, 1, 2, 3, 4, 5].map(i => `<button class="scena skel" data-azione="play" data-id="${c.id_contenuto}" data-da="${Math.round(s.durata_min * 60 * (i + 0.5) / 6)}" aria-label="Guarda da ${fmtDurata(s.durata_min * 60 * (i + 0.5) / 6)}">
      <span class="scena-t">${fmtDurata(s.durata_min * 60 * (i + 0.5) / 6)}</span></button>`).join('')}</div></section>` : ''}
  ${cast.length ? `<section class="blocco"><h2>Persone <small class="muted">· relazione N:M PARTECIPA (ruolo, personaggio)</small></h2>
    <div class="cast">${cast.map(r => `<a class="persona" href="#/p/${r.id_persona}">${fotoPersona(r.p)}
      <span><b>${esc(nomePersona(r.p))}</b><small>${ruoli[r.ruolo]}${r.personaggio ? ' · ' + esc(r.personaggio) : ''}</small></span></a>`).join('')}</div></section>` : ''}
  ${simili.length ? `<section class="blocco"><h2>Altri titoli simili</h2><div class="griglia riempi">${simili.slice(0, 6).map(x => card(x)).join('')}</div></section>` : ''}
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
    <div><span class="kicker">${esc(ruoli.toUpperCase())}</span><h1>${esc(nomePersona(p))}</h1><p class="muted">${p.data_nascita ? 'Nato/a il ' + fmtData(p.data_nascita) : ''}${p.nazionalita ? ' · ' + p.nazionalita : ''} · ${lista.length} titoli su Flusso</p></div></div>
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
      <select class="sel" data-f="anno" aria-label="Anno"><option value="">Qualsiasi anno</option>${[...new Set(DB.contenuto.map(c => c.anno_uscita))].sort((a, b) => b - a).map(a => `<option ${cerca.anno == a ? 'selected' : ''}>${a}</option>`).join('')}</select>
      <select class="sel" data-f="eta" aria-label="Età"><option value="">Qualsiasi età</option>${['T', '7+', '12+', '14+', '18+'].map(e => `<option ${cerca.eta === e ? 'selected' : ''}>${e}</option>`).join('')}</select>
    </div>
  </div>
  <div id="risultati">${risultati()}</div>`);

function risultati() {
  const q = cerca.q.trim().toLowerCase();
  const lista = catalogo().filter(c => {
    if (cerca.tipo && c.tipo !== cerca.tipo) return false;
    if (cerca.genere && !DB.classificato.some(r => r.id_contenuto === c.id_contenuto && r.id_genere === +cerca.genere)) return false;
    if (cerca.anno && c.anno_uscita !== +cerca.anno) return false;
    if (cerca.eta && c.classificazione_eta !== cerca.eta) return false;
    if (!q) return true;
    const testo = [c.titolo, c.trama, ...(c.tipo === 'serie' ? episodiDi(c.id_contenuto).map(e => e.titolo) : []), ...castDi(c).map(r => nomePersona(r.p) + ' ' + (r.personaggio || '')), ...generiDi(c).map(g => g.nome)].join(' ').toLowerCase();
    return testo.includes(q);
  });
  const persone = q ? DB.persona.filter(p => nomePersona(p).toLowerCase().includes(q)) : [];
  return `${persone.length ? `<h2 class="h2">Persone</h2><div class="cast">${persone.map(p => `<a class="persona" href="#/p/${p.id_persona}">${fotoPersona(p)}<span><b>${esc(nomePersona(p))}</b><small>${[...new Set(DB.partecipa.filter(r => r.id_persona === p.id_persona).map(r => r.ruolo))].join(', ')}</small></span></a>`).join('')}</div>` : ''}
    <h2 class="h2">${q || cerca.tipo || cerca.genere || cerca.anno || cerca.eta ? 'Risultati' : 'Esplora tutto il catalogo'} <span class="muted">(${lista.length})</span></h2>
    <div class="griglia">${lista.map(c => card(c)).join('') || vuoto('Nessun risultato. Prova a cambiare i filtri.')}</div>`;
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
      <p class="nota">Relazione N:M <b>CONTIENE</b> con gli attributi <i>posizione</i> e <i>data_aggiunta</i>.</p>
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
  return pagina(`<div class="acc-testa"><div><h1>Account</h1><p class="muted">Iscritto da ${fmtData(u.data_registrazione)}</p></div><button class="btn grigio" data-azione="esci">Esci da Flusso</button></div>
  <div class="acc-griglia">
    <section class="box"><h2>Abbonamento</h2>
      ${att ? `<div class="piano-att"><small>PIANO ATTUALE</small><b>${esc(piano(att.id_piano).nome)}</b><span>${euro(piano(att.id_piano).prezzo_mensile)} al mese · ${piano(att.id_piano).qualita_max} · ${piano(att.id_piano).schermi_max} schermi</span>
        <small>Attivo dal ${fmtData(att.data_inizio)} · rinnovo automatico ${att.rinnovo_auto ? 'attivo' : 'disattivato'}</small></div>` : '<p>Nessun abbonamento attivo.</p>'}
      <h3>Storico abbonamenti</h3>
      <table class="tabella"><thead><tr><th>#</th><th>Piano</th><th>Dal</th><th>Al</th><th>Stato</th></tr></thead><tbody>
      ${abb.map(a => `<tr><td>${a.id_abbonamento}</td><td>${esc(piano(a.id_piano).nome)}</td><td>${fmtData(a.data_inizio)}</td><td>${a.data_fine ? fmtData(a.data_fine) : '—'}</td><td><span class="stato ${a.stato}">${a.stato}</span></td></tr>`).join('')}
      </tbody></table></section>
    <section class="box"><h2>Dettagli account</h2>
      <dl class="dati">
        <dt>Nome</dt><dd>${esc(u.nome)} ${esc(u.cognome)}</dd><dt>Email</dt><dd>${esc(u.email)}</dd>
        <dt>Data di nascita</dt><dd>${fmtData(u.data_nascita)}</dd><dt>Paese</dt><dd>${u.paese}</dd>
        <dt>Telefono</dt><dd>${esc(u.telefono || '— (opzionale)')}</dd><dt>Password</dt><dd>••••••••</dd>
      </dl>
      <h3>Profili (${profili.length} di 5)</h3>
      <div class="profili piccoli">${profili.map((x, i) => `<button class="profilo-btn ${stessoProfilo(x, p) ? 'on' : ''}" data-azione="scegli-profilo" data-u="${x.id_utente}" data-p="${esc(x.nome_profilo)}">${avatarProfilo(x, u.id_utente + i)}<span class="pn">${esc(x.nome_profilo)}</span>${x.tipo === 'bambino' ? '<span class="badge">Bambini</span>' : ''}</button>`).join('')}</div>
    </section>
  </div>
  <section class="box"><h2>Piani disponibili</h2><div class="piani">
    ${DB.piano.map(pi => `<div class="piano ${att && att.id_piano === pi.id_piano ? 'corrente' : ''}"><div class="piano-top"><b>${esc(pi.nome)}</b><span>${pi.qualita_max}</span></div><div class="prezzo">${euro(pi.prezzo_mensile)}<small>/mese</small></div>
      <ul><li>${pi.schermi_max} schermi contemporanei</li><li>${pi.download ? '✓ Download offline' : '✕ Niente download'}</li><li>${pi.pubblicita ? 'Con pubblicità' : '✓ Senza pubblicità'}</li></ul>
      ${att && att.id_piano === pi.id_piano ? '<span class="badge rosso">Il tuo piano</span>' : `<button class="btn grigio piccolo-g" data-azione="cambia-piano" data-piano="${pi.id_piano}">Passa a ${esc(pi.nome)}</button>`}</div>`).join('')}
  </div><p class="muted">Cambiare piano chiude l'abbonamento attuale e ne apre uno nuovo (nuove righe in ABBONAMENTO e PAGAMENTO). Pagamento simulato: nessun addebito.</p></section>
  <section class="box"><h2>Pagamenti <small class="muted">· ${pag.length} addebiti · totale pagato ${euro(totale)}</small></h2>
    <div class="tab-scroll"><table class="tabella"><thead><tr><th>#</th><th>Data</th><th>Abb.</th><th>Importo</th><th>Metodo</th><th>Esito</th><th>Transazione</th></tr></thead><tbody>
    ${pag.map((x, i) => `<tr class="${i >= 8 ? 'extra' : ''}"><td>${x.id_pagamento}</td><td>${fmtData(x.data_ora)}</td><td>${x.id_abbonamento}</td><td>${euro(x.importo)}</td><td>${x.metodo}</td><td><span class="stato ${x.esito}">${x.esito}</span></td><td><code>${x.codice_transazione || '—'}</code></td></tr>`).join('')}
    </tbody></table></div>
    ${pag.length > 8 ? `<button class="btn grigio piccolo-g" data-azione="tutti-pag">Mostra tutti i ${pag.length} pagamenti</button>` : ''}</section>`);
};

// --- Esplora database: ogni tabella così come sarebbe nel DB ---
pagine.db = (nome) => {
  const tabelle = Object.keys(DB.meta);
  nome = tabelle.includes(nome) ? nome : 'contenuto';
  const righe = tab(nome);
  const m = DB.meta[nome];
  const col = righe.length ? Object.keys(righe[0]) : [];
  const val = v => v === null || v === undefined ? '<span class="null">NULL</span>' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : esc(v);
  return pagina(`${datiNav('db')}<h1>Database</h1>
    <p class="nota">Le 17 tabelle dello schema logico (13 entità + 4 relazioni N:M) con i dati usati dall'app. <b>PK</b> = chiave primaria · <b>FK</b> = chiave esterna.</p>
    <div class="db-layout">
      <nav class="db-tabs">${tabelle.map(t => `<a href="#/db/${t}" class="${t === nome ? 'on' : ''}"><span>${t}</span><small>${tab(t).length}</small></a>`).join('')}</nav>
      <section class="box db-box"><h2>${nome.toUpperCase()} <small class="muted">· ${m.tipo} · ${righe.length} righe</small></h2>
      <div class="tab-scroll"><table class="tabella db"><thead><tr>${col.map(k => `<th>${k}${m.pk.includes(k) ? ' <span class="k pk">PK</span>' : ''}${m.fk.includes(k) ? ' <span class="k fk">FK</span>' : ''}</th>`).join('')}</tr></thead>
      <tbody>${righe.slice(0, 200).map(r => `<tr>${col.map(k => `<td>${val(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
    </div>`);
};

// --- Navigazione comune alle pagine "dati" ---
const datiNav = att => `<nav class="dati-nav" aria-label="Sezione dati">${[
  ['db', '🗄️', 'Tabelle'], ['sql', '⌨️', 'SQL Lab'], ['statistiche', '📊', 'Statistiche'], ['er', '🧩', 'Schema E/R'],
].map(([k, i, t]) => `<a href="#/${k}" class="${k === att ? 'on' : ''}">${i} ${t}</a>`).join('')}<a href="presentazione.html">🎤 Presentazione</a></nav>`;

/* =========================== SQL LAB =========================== */
// Le tabelle che il motore SQL può interrogare: le stesse della pagina Database (dati di esempio + dati creati nell'app).
const TABELLE_SQL = Object.fromEntries(Object.keys(DB.meta).map(k => [k, () => tab(k)]));
const ESEMPI_SQL = [
  { t: 'I film più recenti', c: 'SELECT · WHERE · ORDER BY', s: `SELECT titolo, anno_uscita, classificazione_eta
FROM contenuto
WHERE tipo = 'film'
ORDER BY anno_uscita DESC;`, d: 'La query più semplice: filtra con WHERE e ordina con ORDER BY. Il campo <i>tipo</i> è il discriminatore della generalizzazione.' },
  { t: 'Film con la loro durata', c: 'Generalizzazione · JOIN', s: `-- padre (contenuto) + figlia (film): stessa chiave id_contenuto
SELECT c.titolo, f.durata_min, f.paese_produzione
FROM contenuto c
JOIN film f ON f.id_contenuto = c.id_contenuto
ORDER BY f.durata_min DESC;`, d: 'La generalizzazione è stata ristrutturata con tabelle figlie: per leggere un film si unisce la riga del padre con quella della figlia sulla stessa chiave.' },
  { t: 'Il cast di ogni titolo', c: 'N:M · 3 tabelle', s: `SELECT c.titolo, pe.nome, pe.cognome, pa.ruolo, pa.personaggio
FROM partecipa pa
JOIN persona pe   ON pe.id_persona   = pa.id_persona
JOIN contenuto c  ON c.id_contenuto  = pa.id_contenuto
ORDER BY c.titolo, pa.ruolo;`, d: 'PARTECIPA è una relazione molti a molti: diventa una tabella con le chiavi di PERSONA e CONTENUTO più i suoi attributi (ruolo, personaggio).' },
  { t: 'Generi con almeno 3 titoli', c: 'GROUP BY · HAVING', s: `SELECT g.nome AS genere, COUNT(*) AS titoli
FROM classificato cl
JOIN genere g ON g.id_genere = cl.id_genere
GROUP BY g.nome
HAVING COUNT(*) >= 3
ORDER BY titoli DESC;`, d: 'GROUP BY crea un gruppo per genere, COUNT(*) conta le righe di ogni gruppo e HAVING filtra i gruppi (WHERE invece filtra le singole righe).' },
  { t: 'Classifica per voto medio', c: 'AVG · ROUND · N:M', s: `SELECT c.titolo,
       ROUND(AVG(v.voto), 1) AS media,
       COUNT(*)              AS voti
FROM valuta v
JOIN contenuto c ON c.id_contenuto = v.id_contenuto
GROUP BY c.titolo
ORDER BY media DESC, voti DESC;`, d: 'I voti stanno nella relazione N:M VALUTA. AVG calcola la media del gruppo; è la stessa query che usa la home per il "% di gradimento".' },
  { t: 'Profili e il loro utente', c: 'Entità debole', s: `-- PROFILO è debole: la chiave è (id_utente, nome_profilo)
SELECT u.email, p.nome_profilo, p.tipo, p.lingua
FROM profilo p
JOIN utente u ON u.id_utente = p.id_utente
ORDER BY u.id_utente, p.nome_profilo;`, d: 'Nel profilo la chiave primaria è composta: id_utente (ereditata dall\'UTENTE tramite POSSIEDE) + nome_profilo. Per questo due utenti possono avere un profilo con lo stesso nome.' },
  { t: 'Titoli mai guardati', c: 'NOT EXISTS · subquery correlata', s: `SELECT c.titolo, c.tipo
FROM contenuto c
WHERE NOT EXISTS (
  SELECT * FROM riproduzione r
  WHERE r.id_contenuto = c.id_contenuto
)
ORDER BY c.tipo, c.titolo;`, d: 'La subquery è <b>correlata</b>: per ogni contenuto cerca se esiste almeno una riproduzione. Prova a guardare uno di questi titoli e riesegui: sparisce dalla lista!' },
  { t: 'Stesso risultato con LEFT JOIN', c: 'LEFT JOIN · IS NULL', s: `SELECT c.titolo, c.tipo
FROM contenuto c
LEFT JOIN riproduzione r ON r.id_contenuto = c.id_contenuto
WHERE r.id_riproduzione IS NULL
ORDER BY c.tipo, c.titolo;`, d: 'Il LEFT JOIN tiene anche i contenuti senza riproduzioni: per loro le colonne di <i>r</i> sono NULL. È un modo alternativo alla query precedente.' },
  { t: 'Quanti episodi ha ogni serie', c: 'Subquery scalare', s: `SELECT c.titolo,
       (SELECT COUNT(*) FROM episodio e WHERE e.id_serie = c.id_contenuto) AS episodi,
       (SELECT MAX(n_stagione) FROM episodio e WHERE e.id_serie = c.id_contenuto) AS stagioni
FROM contenuto c
WHERE c.tipo = 'serie'
ORDER BY episodi DESC;`, d: 'Le stagioni sono un <b>attributo derivato</b> di SERIE: non si salvano, si calcolano con MAX(n_stagione) sugli episodi.' },
  { t: 'Chi ha guardato cosa', c: '4 tabelle · LEFT JOIN', s: `SELECT r.nome_profilo AS profilo, c.titolo,
       e.n_stagione AS st, e.n_episodio AS ep,
       ROUND(r.secondi_riprodotti / 60) AS minuti, r.dispositivo
FROM riproduzione r
JOIN contenuto c      ON c.id_contenuto = r.id_contenuto
LEFT JOIN episodio e  ON e.id_episodio  = r.id_episodio
ORDER BY r.data_ora_inizio DESC;`, d: 'RIF_EPISODIO è (0,1): per i film l\'episodio non c\'è, quindi serve LEFT JOIN. Le riproduzioni che fai nell\'app (con i secondi guardati davvero) compaiono qui in cima.' },
  { t: 'Dove si trova ogni video', c: 'CONCAT · generalizzazione', s: `-- l'indirizzo del video si costruisce con due attributi:
-- id_archivio (CONTENUTO) + file_video (FILM)
SELECT c.titolo,
       CONCAT('https://archive.org/download/', c.id_archivio, '/', f.file_video) AS url_video
FROM contenuto c
JOIN film f ON f.id_contenuto = c.id_contenuto
ORDER BY c.anno_uscita;`, d: 'Il database non contiene i video, solo dove trovarli: <i>id_archivio</i> è l\'oggetto sull\'Internet Archive e <i>file_video</i> il file. Il player dell\'app costruisce proprio questo indirizzo.' },
  { t: 'Incassi mese per mese', c: 'SUM · SUBSTR · GROUP BY alias', s: `SELECT SUBSTR(data_ora, 1, 7) AS mese,
       COUNT(*)                AS pagamenti,
       ROUND(SUM(importo), 2)  AS incasso
FROM pagamento
WHERE esito = 'ok'
GROUP BY mese
ORDER BY mese DESC;`, d: 'Si raggruppano i pagamenti riusciti per mese (i primi 7 caratteri della data). Il grafico degli incassi nella pagina Statistiche usa proprio questa query.' },
  { t: 'Abbonamenti attivi', c: '3 tabelle · 1:N', s: `SELECT u.nome, u.cognome, p.nome AS piano, p.prezzo_mensile, a.data_inizio
FROM abbonamento a
JOIN utente u ON u.id_utente = a.id_utente
JOIN piano  p ON p.id_piano  = a.id_piano
WHERE a.stato = 'attivo';`, d: 'ABBONAMENTO è dal lato N di due relazioni 1:N (SOTTOSCRIVE e RIF_PIANO): per questo contiene le chiavi esterne id_utente e id_piano.' },
  { t: 'Profilo più attivo', c: 'CASE · SUM', s: `SELECT nome_profilo AS profilo,
       COUNT(*) AS riproduzioni,
       ROUND(SUM(secondi_riprodotti) / 60) AS minuti,
       CASE WHEN SUM(secondi_riprodotti) > 7200 THEN 'Super fan'
            WHEN SUM(secondi_riprodotti) > 1800 THEN 'Abituale'
            ELSE 'Occasionale' END AS livello
FROM riproduzione
GROUP BY id_utente, nome_profilo
ORDER BY minuti DESC;`, d: 'CASE WHEN assegna un\'etichetta in base a una condizione, come un if. Il gruppo usa la chiave completa del profilo: (id_utente, nome_profilo).' },
];
let sqlTesto = (() => { try { return sessionStorage.getItem('flusso-sql') || ESEMPI_SQL[0].s; } catch (e) { return ESEMPI_SQL[0].s; } })();
let sqlEsempio = 0;

const KW_SQL = new Set([...FlussoSQL.KW, 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'UPPER', 'LOWER', 'LENGTH', 'COALESCE', 'IFNULL', 'ABS', 'YEAR', 'MONTH', 'SUBSTR', 'SUBSTRING', 'CONCAT', 'NOW']);
function evidenziaSQL(src, err) {
  // colori della sintassi; l'eventuale errore viene sottolineato nel punto esatto
  let out = '', i = 0;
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
    out += h; i = pos + t.length;
    if (!t.length) re.lastIndex++;
  }
  // errore alla fine della query (es. manca un pezzo): un segnaposto evidenziato dopo l'ultimo carattere
  if (err !== undefined && err !== null && err >= src.length) out += '<mark class="fine">␣</mark>';
  return out + '\n';
}
pagine.sql = () => {
  const ex = ESEMPI_SQL[sqlEsempio] || { c: 'Query di un grafico', d: 'Questa query genera un grafico della pagina Statistiche: prova a modificarla ed eseguila di nuovo.' };
  return pagina(`${datiNav('sql')}
  <div class="sql-head"><div><h1>SQL Lab</h1>
    <p class="muted">Interroga il database di Flusso con il <b>SQL vero</b>. Il motore è scritto da zero in JavaScript
    (<code>js/sql.js</code>): tokenizer, parser ed esecutore di JOIN, GROUP BY, HAVING, subquery. Lavora sui dati <b>vivi</b> dell'app.</p></div></div>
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
      ${Object.entries(DB.meta).map(([t, m]) => {
        const righe = tab(t); const cols = righe.length ? Object.keys(righe[0]) : [];
        return `<details${t === 'contenuto' ? ' open' : ''}><summary><span data-azione="sql-inserisci" data-v="${t}">${t}</span><small>${righe.length}</small></summary>
          <ul>${cols.map(c => `<li data-azione="sql-inserisci" data-v="${c}">${c}${m.pk.includes(c) ? ' <span class="k pk">PK</span>' : ''}${m.fk.includes(c) ? ' <span class="k fk">FK</span>' : ''}</li>`).join('')}</ul></details>`;
      }).join('')}
    </aside>
  </div>`, 'pagina-sql');
};
function eseguiSQL() {
  const ta = $('#sql-in'); if (!ta) return;
  sqlTesto = ta.value;
  try { sessionStorage.setItem('flusso-sql', sqlTesto); } catch (e) { /* ignora */ }
  const out = $('#sql-out'), st = $('#sql-stato');
  try {
    const r = FlussoSQL.query(sqlTesto, TABELLE_SQL);
    $('#sql-evid').innerHTML = evidenziaSQL(sqlTesto);
    st.innerHTML = `<b>${r.righe.length}</b> ${r.righe.length === 1 ? 'riga' : 'righe'} · ${r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(1)} ms`;
    st.className = 'sql-stato ok';
    const val = v => v === null || v === undefined ? '<span class="null">NULL</span>' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? `<span class="s-num">${Number.isInteger(v) ? v : Math.round(v * 100) / 100}</span>` : esc(v);
    out.innerHTML = r.righe.length ? `<div class="tab-scroll sql-tab"><table class="tabella db"><thead><tr><th>#</th>${r.colonne.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${r.righe.slice(0, 300).map((rw, i) => `<tr style="--i:${Math.min(i, 20)}"><td class="muted">${i + 1}</td>${rw.map(v => `<td>${val(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<div class="vuoto">La query è corretta ma non restituisce righe.</div>`;
  } catch (e) {
    const pos = e.pos ?? null;
    $('#sql-evid').innerHTML = evidenziaSQL(sqlTesto, pos);
    st.textContent = 'Errore'; st.className = 'sql-stato ko';
    const riga = pos !== null ? sqlTesto.slice(0, pos).split('\n').length : null;
    out.innerHTML = `<div class="sql-errore"><b>⚠ ${esc(e.name === 'ErroreSQL' ? 'Errore nella query' : 'Errore')}${riga ? ` (riga ${riga})` : ''}</b><p>${esc(e.message)}</p></div>`;
  }
}

/* =========================== STATISTICHE (ogni grafico è una query) =========================== */
const STAT_SQL = {
  generi: { t: 'Minuti guardati per genere', s: `SELECT g.nome AS genere, ROUND(SUM(r.secondi_riprodotti) / 60) AS minuti
FROM riproduzione r
JOIN classificato cl ON cl.id_contenuto = r.id_contenuto
JOIN genere g        ON g.id_genere     = cl.id_genere
GROUP BY g.nome
ORDER BY minuti DESC;`, tipo: 'barre-o', unita: 'min' },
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
  ['Utenti', `SELECT COUNT(*) FROM utente`, ''],
  ['Profili', `SELECT COUNT(*) FROM profilo`, ''],
  ['Titoli nel catalogo', `SELECT COUNT(*) FROM contenuto`, ''],
  ['Ore guardate', `SELECT ROUND(SUM(secondi_riprodotti) / 3600, 1) FROM riproduzione`, 'h'],
  ['Incasso totale', `SELECT ROUND(SUM(importo), 2) FROM pagamento WHERE esito = 'ok'`, '€'],
];
const fmtNum = (v, u) => u === '€' ? euro(v) : (Number.isInteger(v) ? v.toLocaleString('it-IT') : v.toLocaleString('it-IT', { maximumFractionDigits: 1 })) + (u && u !== '€' ? ' ' + u : '');
function grafico(id) {
  const g = STAT_SQL[id];
  let r; try { r = FlussoSQL.query(g.s, TABELLE_SQL); } catch (e) { return vuoto('Errore: ' + esc(e.message)); }
  const et = r.righe.map(x => x[0]), val = r.righe.map(x => +x[1] || 0);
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
      <button class="g-q" data-azione="g-query" aria-expanded="false">⌨️ Query</button></div>
      ${grafico(id)}
      <div class="g-sql" hidden><pre class="evidenza statica">${evidenziaSQL(STAT_SQL[id].s)}</pre>
      <button class="btn grigio piccolo-g" data-azione="sql-apri" data-id="${id}">Apri nel SQL Lab ›</button></div></section>`;
  return pagina(`${datiNav('statistiche')}<h1>Statistiche</h1>
    <p class="nota">Ogni numero e ogni grafico è il risultato di una <b>query SQL</b> eseguita dal motore di Flusso sui dati vivi: tocca "Query" per vederla.</p>
    <div class="kpi-riga">${kpi}</div>
    <div class="g-griglia">${card('incassi', 'largo')}${card('generi')}${card('voti')}${card('dispositivi')}</div>`);
};
// tooltip unico per i grafici
document.addEventListener('mouseover', ev => {
  const t = ev.target.closest('[data-tip]'); let tip = $('#g-tip');
  if (!t) { tip?.classList.remove('on'); return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'g-tip'; document.body.appendChild(tip); }
  tip.textContent = t.dataset.tip; tip.classList.add('on');
});
document.addEventListener('mousemove', ev => {
  const tip = $('#g-tip'); if (!tip || !tip.classList.contains('on')) return;
  tip.style.transform = `translate(${Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8)}px, ${ev.clientY - 40}px)`;
}, { passive: true });

// --- Diagramma E/R ---
pagine.er = () => pagina(`${datiNav('er')}<h1>Diagramma E/R</h1>
  <div class="stat">
    <div><b>13</b><small>entità</small></div><div><b>4</b><small>relazioni N:M</small></div>
    <div><b>1</b><small>generalizzazione (t,e)</small></div><div><b>1</b><small>entità debole (PROFILO)</small></div>
  </div>
  <div class="er-guida">
    <div><span class="er-pallino centro"></span><b>Centro</b><small>CONTENUTO, il cuore del catalogo</small></div>
    <div><span class="er-pallino a1"></span><b>Anello 1</b><small>relazioni dirette di CONTENUTO</small></div>
    <div><span class="er-pallino a2"></span><b>Anello 2</b><small>entità collegate (generi, persone, playlist…)</small></div>
    <div><span class="er-pallino a3"></span><b>Anelli 3-5</b><small>utenti, abbonamenti e pagamenti, più lontani</small></div>
  </div>
  <div class="er-vista" aria-label="Diagramma E/R: trascina per spostare, rotellina o pulsanti per lo zoom">
    <div class="er-tela"><img src="docs/er-diagram.svg" alt="Diagramma E/R di Flusso a orbite" draggable="false"></div>
    <div class="er-comandi">
      <button data-er="meno" aria-label="Riduci">−</button><span class="er-zoom-val">100%</span><button data-er="piu" aria-label="Ingrandisci">+</button>
      <button data-er="adatta" aria-label="Adatta allo schermo">⤢</button>
      <a href="docs/er-diagram.svg" target="_blank" rel="noopener" aria-label="Apri a schermo intero">↗</a>
    </div>
    <p class="er-suggerimento">Trascina per spostarti · rotellina o doppio clic per lo zoom</p>
  </div>
  <p class="nota">In buildER: <i>Importa schema .erschema</i> → <code>docs/flusso-orbite.erschema</code> (stessa disposizione a orbite).</p>
  <div class="acc-griglia">
  <section class="box"><h2>Entità</h2><ul class="lista-er">
    ${Object.entries(DB.meta).filter(([, m]) => !m.tipo.startsWith('Relazione')).map(([k, m]) => `<li><a href="#/db/${k}"><b>${k.toUpperCase()}</b></a> <small>${m.tipo} · PK (${m.pk.join(', ')})</small></li>`).join('')}
  </ul></section>
  <section class="box"><h2>Relazioni</h2><ul class="lista-er">
    <li><b>POSSIEDE</b> UTENTE (1,N) — PROFILO (1,1) <small>identificante, max 5 profili</small></li>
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
    <li><b>Generalizzazione</b> CONTENUTO → FILM | SERIE <small>totale, esclusiva</small></li>
  </ul></section></div>`);

/* =========================== PLAYER (crea una RIPRODUZIONE) =========================== */
let player = null;
function apriPlayer(id, s, e, da = 0) {
  const c = cont(id); if (!c) return;
  if (!visibile(c)) return toast('Titolo non adatto a questo profilo');
  let ep = null;
  if (c.tipo === 'serie') ep = DB.episodio.find(x => x.id_serie === c.id_contenuto && x.n_stagione === +(s || 1) && x.n_episodio === +(e || 1));
  const url = videoDi(c, ep);
  if (!url) return toast('Video non disponibile');
  document.querySelectorAll('.hero-video').forEach(v => v.pause()); // ferma le anteprime di sfondo
  const prossimo = ep && (DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione && x.n_episodio === ep.n_episodio + 1)
    || DB.episodio.find(x => x.id_serie === ep.id_serie && x.n_stagione === ep.n_stagione + 1 && x.n_episodio === 1));
  player = { c, ep, prossimo, inizio: new Date(), da: +da || 0, max: 0 };
  const el = document.createElement('div');
  el.className = 'player vero'; el.id = 'player';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Riproduzione di ' + c.titolo);
  el.innerHTML = `<video id="pl-video" playsinline controls autoplay preload="auto" src="${url}${player.da ? '#t=' + Math.floor(player.da) : ''}"></video>
    <div class="pl-top">
      <button class="pl-indietro" data-azione="pl-chiudi" aria-label="Chiudi e salva la riproduzione">‹</button>
      <div class="pl-titolo"><b>${esc(c.titolo)}</b><small>${ep ? `S${ep.n_stagione}:E${ep.n_episodio} «${esc(ep.titolo)}»` : esc(infoBreve(c))}</small></div>
      <a class="pl-fonte" href="${paginaArchivio(c)}" target="_blank" rel="noopener" title="Apri la pagina del video sull'Internet Archive">archive.org ↗</a>
    </div>
    <div class="pl-stato" id="pl-stato" role="status"><span class="spinner" aria-hidden="true"></span><span>Caricamento del video…</span></div>
    ${prossimo ? `<button class="btn bianco pl-prossimo" id="pl-prossimo" data-azione="pl-prossimo" hidden>Episodio successivo ›</button>` : ''}`;
  document.body.appendChild(el);
  document.body.classList.add('no-scroll');
  const v = $('#pl-video'), st = $('#pl-stato');
  const mostraStato = (html, errore = false) => { st.innerHTML = html; st.classList.toggle('errore', errore); st.hidden = false; };
  v.addEventListener('waiting', () => mostraStato('<span class="spinner" aria-hidden="true"></span><span>Caricamento…</span>'));
  v.addEventListener('playing', () => { st.hidden = true; });
  v.addEventListener('timeupdate', () => {
    player.max = Math.max(player.max, v.currentTime);
    // negli ultimi 20 secondi di un episodio compare "Episodio successivo"
    const pb = $('#pl-prossimo'); if (pb && v.duration) pb.hidden = v.duration - v.currentTime > 20;
  });
  v.addEventListener('ended', () => { if (player?.prossimo) avantiEpisodio(); });
  v.addEventListener('error', () => mostraStato(`<span>⚠️ Il video non si carica (rete lenta o server dell'Internet Archive occupato).</span>
    <span class="pl-err-az"><button class="btn bianco" data-azione="pl-riprova">↻ Riprova</button><a class="btn grigio" href="${paginaArchivio(c)}" target="_blank" rel="noopener">Guardalo su archive.org ↗</a></span>`, true));
  v.play?.().catch(() => mostraStato('<span>▶ Tocca il video per avviarlo</span>'));
  v.focus();
}
// dispositivo della riproduzione (attributo "dispositivo" di RIPRODUZIONE), ricavato dallo schermo in uso
const dispositivo = () => /iPad|Tablet/i.test(navigator.userAgent) || (/Android/i.test(navigator.userAgent) && !/Mobi/i.test(navigator.userAgent)) ? 'tablet' : /Mobi|iPhone|Android/i.test(navigator.userAgent) ? 'smartphone' : 'pc';
function salvaRiproduzione() {
  const v = $('#pl-video'); if (!player || !v) return null;
  const secondi = Math.round(Math.max(v.currentTime || 0, player.max));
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
function chiudiPlayer(poi) {
  if (!player) return;
  const v = $('#pl-video');
  const r = salvaRiproduzione();
  if (v) { v.pause(); v.removeAttribute('src'); v.load(); } // interrompe lo scaricamento del video
  const pel = $('#player');
  if (pel.animate && !RIDOTTO) pel.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.03)' }], { duration: 220, easing: 'ease-in' }).onfinish = () => pel.remove();
  else pel.remove();
  document.body.classList.remove('no-scroll');
  toast(r ? `Riproduzione #${r.id} salvata in RIPRODUZIONE (${fmtDurata(r.secondi)})` : 'Riproduzione troppo breve: non salvata');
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
    const cambia = filtroTipo !== d.t || (location.hash !== '#/' && location.hash !== '');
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
  if (a === 'pl-riprova') { const v = $('#pl-video'); const t = Math.floor(player.max || player.da); v.src = videoDi(player.c, player.ep) + (t ? '#t=' + t : ''); v.load(); v.play().catch(() => {}); return; }
  if (a === 'audio') { // attiva/disattiva l'audio del video di anteprima nel banner
    const v = b.closest('.hero, .det-hero')?.querySelector('.hero-video'); if (!v) return;
    v.muted = !v.muted; b.textContent = v.muted ? '🔇' : '🔊'; b.setAttribute('aria-label', v.muted ? "Attiva l'audio dell'anteprima" : "Disattiva l'audio dell'anteprima"); return;
  }
  if (a === 'sql-esempio') {
    sqlEsempio = +d.i; sqlTesto = ESEMPI_SQL[sqlEsempio].s;
    document.querySelectorAll('.sql-es').forEach((x, i) => x.classList.toggle('on', i === sqlEsempio));
    $('#sql-in').value = sqlTesto;
    $('#sql-spiega').innerHTML = `<span class="kicker">${esc(ESEMPI_SQL[sqlEsempio].c)}</span><p>${ESEMPI_SQL[sqlEsempio].d}</p>`;
    eseguiSQL(); return;
  }
  if (a === 'sql-esegui') { eseguiSQL(); return; }
  if (a === 'sql-pulisci') { const ta = $('#sql-in'); ta.value = ''; $('#sql-evid').innerHTML = '\n'; ta.focus(); return; }
  if (a === 'sql-copia') { navigator.clipboard?.writeText($('#sql-in').value).then(() => toast('Query copiata'), () => toast('Copia non disponibile')); return; }
  if (a === 'sql-inserisci') {
    ev.preventDefault();
    const ta = $('#sql-in'), s = ta.selectionStart, e2 = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + d.v + ta.value.slice(e2);
    ta.focus(); ta.selectionStart = ta.selectionEnd = s + d.v.length;
    $('#sql-evid').innerHTML = evidenziaSQL(ta.value); return;
  }
  if (a === 'g-query') {
    const box = b.closest('.g-card').querySelector('.g-sql');
    box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); return;
  }
  if (a === 'sql-apri') {
    sqlTesto = STAT_SQL[d.id].s; sqlEsempio = -1;
    try { sessionStorage.setItem('flusso-sql', sqlTesto); } catch (e) { /* ignora */ }
    location.hash = '#/sql'; return;
  }
  if (a === 'tutti-pag') { b.closest('.box').classList.add('aperto'); b.remove(); return; }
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
  if (t.dataset.f) { cerca[t.dataset.f] = t.value; $('#risultati').innerHTML = risultati(); }
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'q') { cerca.q = ev.target.value; $('#risultati').innerHTML = risultati(); }
  if (ev.target.id === 'sql-in') { $('#sql-evid').innerHTML = evidenziaSQL(ev.target.value); }
});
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
  nuovoBg.classList.add('in-arrivo');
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
  }, 450);
}
function avviaHero() {
  clearInterval(heroTimer);
  if (RIDOTTO) return;
  heroTimer = setInterval(() => {
    if (!$('#hero') || document.hidden || player || $('#anteprima') || $('#hero .hero-video.on')) return; // non cambia mentre l'anteprima video è in onda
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
  document.querySelectorAll(gruppi.join(',')).forEach((el, i) => {
    if (el.closest('.hero') || el.classList.contains('rivela')) return;
    // ciò che è già sullo schermo all'apertura si vede subito (entra con la pagina); si anima solo il resto
    if (el.getBoundingClientRect().top < piega) return;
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
    <a class="ant-img" href="#/c/${id}" data-card-link="${id}">${arte(c, 'sfondo', 'p', c.titolo)}${locandina(c, 'no-lazy sfocata')}<span class="ant-luce"></span></a>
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
function preparaSchema() {
  const v = $('.er-vista'); if (!v) return;
  const tela = v.querySelector('.er-tela'), img = tela.querySelector('img');
  let s = 1, x = 0, y = 0, base = 1;
  const applica = (anim) => {
    tela.style.transition = anim && !RIDOTTO ? `transform .35s ${EASE}` : 'none';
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
  v.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { px: e.clientX, py: e.clientY, x, y }; v.setPointerCapture(e.pointerId); v.classList.add('trascina'); });
  v.addEventListener('pointermove', e => { if (!drag) return; x = drag.x + e.clientX - drag.px; y = drag.y + e.clientY - drag.py; applica(false); });
  const fine = () => { drag = null; v.classList.remove('trascina'); };
  v.addEventListener('pointerup', fine); v.addEventListener('pointercancel', fine);
  v.addEventListener('dblclick', e => { const r = v.getBoundingClientRect(); zoom(1.8, e.clientX - r.left, e.clientY - r.top); });
  v.querySelector('[data-er="piu"]').onclick = () => zoom(1.4);
  v.querySelector('[data-er="meno"]').onclick = () => zoom(1 / 1.4);
  v.querySelector('[data-er="adatta"]').onclick = () => adatta(true);
}

/* =========================== FOTOGRAMMI VERI E VIDEO DI ANTEPRIMA =========================== */
// L'Internet Archive genera da ogni video delle miniature (cartella "<id>.thumbs/", il numero nel nome è il secondo).
// Si leggono una volta con l'API pubblica /metadata e si usano per le scene dei film e per gli episodi.
const metaArchivio = new Map();
function fileArchivio(id) {
  if (!metaArchivio.has(id)) metaArchivio.set(id, fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/files`).then(r => r.json()).then(j => j.result || []).catch(() => []));
  return metaArchivio.get(id);
}
async function fotogrammiDi(c, fileVideo) {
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
  document.querySelectorAll('.hero-video[src], #anteprima video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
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
  setTimeout(chiudi, 1300);
}

/* =========================== ROUTER =========================== */
function render() {
  const [, nome = '', arg] = location.hash.replace(/^#/, '').split('/');
  const p = profiloCorr();
  // come nelle app di streaming: senza accesso si vede solo la pagina di benvenuto, accedi e registrati;
  // dopo l'accesso si sceglie il profilo; poi tutto il resto
  const PUBBLICHE = ['benvenuto', 'accedi', 'registrati'];
  const PRIMA_DEL_PROFILO = ['chi', 'nuovo-profilo', 'modifica-profilo'];
  // senza accesso la prima cosa che si vede è il login (la presentazione del servizio è su #/benvenuto)
  const pag = !stato.sessione ? (PUBBLICHE.includes(nome) ? nome : 'accedi')
    : !p ? (PRIMA_DEL_PROFILO.includes(nome) ? nome : 'chi')
    : PUBBLICHE.includes(nome) ? 'home' : (nome || 'home');
  document.body.classList.toggle('ospite', !stato.sessione);
  const fn = pagine[pag] || pagine.home;
  if (pag !== 'c') stagioneSel = 1;
  fermaVideoSfondo();
  let html;
  try { html = fn(arg ? decodeURIComponent(arg) : undefined); } catch (e) { console.error(e); html = errorePagina(e); }
  $('#app').innerHTML = html;
  const attiva = pag === 'home' && filtroTipo !== 'tutti' ? filtroTipo : (['c', 'genere', 'p'].includes(pag) ? 'home' : pag);
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === attiva));
  const pb = $('#profilo-corrente');
  pb.innerHTML = p ? `${avatarProfilo(p, p.id_utente + DB.profilo.filter(x => x.id_utente === p.id_utente).indexOf(p), 'mini')}<span class="pnome">${esc(p.nome_profilo)}</span>` : '';
  pb.hidden = !p;
  document.body.classList.toggle('senza-profilo', !p);
  document.body.classList.toggle('con-hero', pag === 'home' && filtroTipo === 'tutti' || pag === 'c');
  document.title = 'Flusso' + (pag !== 'home' && pag !== 'chi' ? ' · ' + pag : '');
  if (pag === 'home') avviaHero(); else clearInterval(heroTimer);
  const chiave = pag + '/' + (arg || '') + '/' + filtroTipo;
  const stessa = chiave === ultimaChiave;
  preparaCaroselli(); preparaRivela(stessa); ultimaChiave = chiave;
  if (pag === 'er') preparaSchema();
  if (pag === 'sql') eseguiSQL();
  if (typeof dopoRender === 'function') dopoRender(stessa, pag);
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
if (!SENZA_FOTO) DB.contenuto.forEach(c => { if (c.copertina) { const i = new Image(); i.decoding = 'async'; i.src = c.copertina; } });
// si parte quando tutti gli script (anche accesso.js e guide.js) sono stati letti
document.addEventListener('DOMContentLoaded', () => intro(() => { render(); $('#app').classList.add('entra'); }));

/* =========================== PWA =========================== */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
let promptInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstall = e; $('#installa').hidden = false; });
$('#installa').addEventListener('click', async () => { if (!promptInstall) return; promptInstall.prompt(); await promptInstall.userChoice; promptInstall = null; $('#installa').hidden = true; });
