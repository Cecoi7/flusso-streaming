// Lanterna — "I miei film": raccolta personale del profilo, come in un lettore multimediale (Plex, VLC).
// Si aggiunge un file video dal proprio dispositivo oppure il link diretto a un file video (.mp4, .webm).
// Tutto resta solo in questo browser: niente viene caricato o pubblicato.
// I file scelti dal computer si possono guardare finché la pagina è aperta; dopo, basta ricollegarli.

const fileSessione = new Map(); // id → URL temporaneo del file scelto (vale finché la pagina resta aperta)
const chiaveMiei = () => { const p = profiloCorr(); return p ? p.id_utente + '|' + p.nome_profilo : ''; };
function mieiFilm() { stato.miei = stato.miei || {}; return stato.miei[chiaveMiei()] = stato.miei[chiaveMiei()] || []; }
const linkVideoValido = u => /^https?:\/\/\S+\.(mp4|webm|ogv|ogg|m4v|mov)(\?\S*)?$/i.test(u.trim());

function cardMio(m) {
  const pronto = m.url || fileSessione.has(m.id);
  return `<button class="card mio" data-azione="mio-play" data-id="${m.id}" aria-label="${esc(m.titolo)}">
    <div class="thumb mio-thumb" style="--h:${[...m.titolo].reduce((a, c) => a + c.charCodeAt(0), 0) % 360}">
      ${m.img ? `<img class="foto su-arte ok" src="${esc(m.img)}" alt="">` : `<span class="mio-ic">🎞️</span>`}
      <span class="card-tit-riserva">${esc(m.titolo)}</span>
      <span class="badge-mio">${m.url ? '🔗' : '💾'} ${pronto ? '' : 'Da ricollegare'}</span>
    </div>
    <div class="card-info"><b>${esc(m.titolo)}</b><small>${m.anno ? m.anno + ' · ' : ''}${m.url ? 'Link' : 'File sul tuo dispositivo'}</small></div>
  </button>`;
}

pagine.miei = () => {
  const lista = mieiFilm();
  return pagina(`<div class="miei-testa"><div><h1>🎞️ I miei film</h1>
      <p class="muted">La tua raccolta personale: aggiungi file video dal tuo dispositivo o link diretti a file video. Resta solo in questo browser e la vede solo il profilo <b>${esc(profiloCorr().nome_profilo)}</b>.</p></div></div>
    <form class="mio-form box" data-form="mio-nuovo" novalidate>
      <h2>＋ Aggiungi un film</h2>
      <div class="mio-campi">
        <label class="campo-flottante"><input name="titolo" placeholder=" " maxlength="80" required><span>Titolo</span></label>
        <label class="campo-flottante"><input name="anno" placeholder=" " inputmode="numeric" maxlength="4"><span>Anno (facoltativo)</span></label>
      </div>
      <div class="mio-scelta">
        <label class="campo-flottante mio-link"><input name="url" type="url" placeholder=" "><span>Link diretto al file video (.mp4, .webm)</span></label>
        <span class="muted">oppure</span>
        <label class="btn grigio">💾 Scegli un file dal dispositivo<input type="file" name="file" accept="video/*" hidden></label>
        <small class="mio-file muted"></small>
      </div>
      <label class="campo-flottante"><input name="img" type="url" placeholder=" "><span>Link a un'immagine per la locandina (facoltativo)</span></label>
      <div class="auth-err" role="alert" hidden></div>
      <button class="btn rosso">Aggiungi a I miei film</button>
      <p class="muted piccolo">Le pagine dei siti di streaming non sono file video e non si possono collegare: serve il link al file (finisce con .mp4 o .webm) oppure il file stesso.</p>
    </form>
    <h2>${lista.length} ${lista.length === 1 ? 'film' : 'film'} nella tua raccolta</h2>
    <div class="griglia">${lista.map(m => `<div class="mio-cella">${cardMio(m)}<button class="mio-via" data-azione="mio-elimina" data-id="${m.id}" aria-label="Togli ${esc(m.titolo)}">✕</button></div>`).join('') || vuoto('🎞️ Non hai ancora aggiunto film.')}</div>`);
};

function apriMio(m) {
  const src = m.url || fileSessione.get(m.id);
  if (!src) { ricollegaFile(m); return; }
  const el = document.createElement('div');
  el.className = 'player vero'; el.id = 'player-mio';
  el.innerHTML = `<video id="mio-video" playsinline controls autoplay src="${esc(src)}${m.pos ? '#t=' + Math.floor(m.pos) : ''}"></video>
    <div class="pl-top"><button class="pl-indietro" data-azione="mio-chiudi" aria-label="Chiudi">‹</button>
      <div class="pl-titolo"><b>${esc(m.titolo)}</b><small>I miei film</small></div></div>
    <div class="pl-stato" id="mio-stato" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add('no-scroll');
  const v = el.querySelector('video'), st = el.querySelector('#mio-stato');
  v.addEventListener('timeupdate', () => { m.pos = v.currentTime; });
  v.addEventListener('error', () => { st.hidden = false; st.classList.add('errore'); st.innerHTML = `<span>⚠️ Questo video non si può riprodurre. ${m.url ? 'Controlla che il link porti direttamente a un file .mp4 o .webm (non a una pagina web).' : 'Il formato del file non è supportato dal browser: prova con un MP4.'}</span>`; });
  v.play().catch(() => {});
}
function chiudiMio() { const el = document.getElementById('player-mio'); if (!el) return; salva(); el.remove(); document.body.classList.remove('no-scroll'); }
function ricollegaFile(m) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*';
  i.onchange = () => { if (i.files[0]) { fileSessione.set(m.id, URL.createObjectURL(i.files[0])); apriMio(m); } };
  toast('Scegli di nuovo il file «' + m.titolo + '» dal tuo dispositivo'); i.click();
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione]'); if (!b) return;
  const a = b.dataset.azione;
  if (a === 'mio-play') { ev.preventDefault(); const m = mieiFilm().find(x => x.id === b.dataset.id); if (m) apriMio(m); }
  if (a === 'mio-chiudi') chiudiMio();
  if (a === 'mio-elimina') {
    const m = mieiFilm().find(x => x.id === b.dataset.id); if (!m || !confirm(`Togliere «${m.titolo}» da I miei film?`)) return;
    stato.miei[chiaveMiei()] = mieiFilm().filter(x => x.id !== m.id); fileSessione.delete(m.id); salva(); render();
  }
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape') chiudiMio(); });
document.addEventListener('change', ev => {
  const f = ev.target.closest('[data-form="mio-nuovo"]'); if (!f || ev.target.name !== 'file') return;
  const file = ev.target.files[0]; f.querySelector('.mio-file').textContent = file ? '✓ ' + file.name : '';
  if (file && !f.titolo.value) f.titolo.value = file.name.replace(/\.[^.]+$/, '').replace(/[._]+/g, ' ');
  f.titolo.dispatchEvent(new Event('input'));
});
document.addEventListener('submit', ev => {
  const f = ev.target.closest('[data-form="mio-nuovo"]'); if (!f) return;
  ev.preventDefault();
  const err = m => { const e = f.querySelector('.auth-err'); e.textContent = m; e.hidden = false; };
  const titolo = f.titolo.value.trim(), url = f.url.value.trim(), file = f.file.files[0], img = f.img.value.trim();
  if (!titolo) return err('Scrivi il titolo.');
  if (!url && !file) return err('Incolla il link diretto a un file video oppure scegli un file.');
  if (url && !linkVideoValido(url)) return err('Il link deve portare direttamente a un file video (che finisce con .mp4, .webm…), non a una pagina di un sito.');
  if (img && !/^https?:\/\//i.test(img)) return err("Il link dell'immagine deve iniziare con http:// o https://");
  const m = { id: 'm' + Date.now().toString(36), titolo, anno: /^\d{4}$/.test(f.anno.value) ? +f.anno.value : null, url: url || null, nomeFile: file ? file.name : null, img: img || null, aggiunto: new Date().toISOString().slice(0, 10) };
  if (file) fileSessione.set(m.id, URL.createObjectURL(file));
  mieiFilm().unshift(m); salva();
  toast(`«${titolo}» aggiunto a I miei film`); render();
});
