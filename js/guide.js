/* Flusso — guide animate "Guarda come si fa".
   Ogni guida è una piccola scena in HTML/CSS che riproduce l'interfaccia vera (stessi colori, copertine e dati),
   con un cursore finto che si muove, un alone sul pulsante giusto, un'onda al clic e il risultato.
   Niente video: tutto è generato qui, quindi resta leggero e sempre allineato all'app.
   Con "riduci movimento" le guide diventano una sequenza di immagini statiche con didascalia. */

/* ---------- pezzi di interfaccia in miniatura ---------- */
const gC = id => cont(id) || DB.contenuto[0];
const gArte = (c, forma, extra = '') => `<span class="gd-img" ${sfondo(c)}>${arte(c, forma, extra)}${forma === 'sfondo' ? locandina(c, 'no-lazy sfocata') : locandina(c, 'no-lazy')}</span>`;
const gTop = (attivo = 'home') => `<div class="gd-top"><b class="gd-logo">FLUSSO</b>
  <span class="gd-nav">${[['home', 'Home'], ['cerca', 'Cerca'], ['playlist', 'Playlist'], ['sql', 'SQL Lab']].map(([k, t]) => `<i data-n="${k}" class="${attivo === k ? 'on' : ''}">${t}</i>`).join('')}</span>
  <span class="gd-avatar">😎</span></div>`;
// la seconda card contiene l'anteprima (▶ ＋ 👍) che compare "al passaggio del mouse", come nell'app
const gCard = (c, i) => `<span class="gd-card" data-i="${i}">${gArte(c, 'poster')}${i === 1 ? `<span class="gd-ant"><span class="gd-tondo bianco gd-play">▶</span><span class="gd-tondo">＋</span><span class="gd-tondo">👍</span></span>` : ''}</span>`;
const G_RIGA = [4, 13, 3, 2, 15, 12];
const gHome = () => `<div class="gd-v on" data-v="home">${gTop('home')}
  <div class="gd-hero">${gArte(gC(4), 'sfondo', 'b')}<div class="gd-hero-t"><small><b>F</b> FILM</small><strong>${esc(gC(4).titolo)}</strong><span class="gd-btn bianco">▶ Riproduci</span></div></div>
  <p class="gd-h2">Nuovi arrivi</p><div class="gd-riga">${G_RIGA.map((id, i) => gCard(gC(id), i)).join('')}</div>
</div>`;
const gDettaglio = (c, on = false) => `<div class="gd-v ${on ? 'on' : ''}" data-v="det">${gTop('home')}
  <div class="gd-det">${gArte(c, 'sfondo', 'b')}<span class="gd-poster">${gArte(c, 'poster')}</span>
    <div class="gd-det-t"><small><b>F</b> ${TIPO[c.tipo].label.toUpperCase()}</small><strong>${esc(c.titolo)}</strong>
      <span class="gd-meta">${c.anno_uscita} · ${c.classificazione_eta}</span>
      <div class="gd-azioni"><span class="gd-btn bianco">▶ Riproduci</span><span class="gd-btn grigio gd-plbtn">＋ La mia playlist</span>
        <span class="gd-stelle">${[1, 2, 3, 4, 5].map(i => `<b style="--i:${i}">★</b>`).join('')}</span></div>
      <ul class="gd-menu"><li>🎶 Serata sci-fi</li><li>🎶 Preferiti</li><li>＋ Nuova playlist…</li></ul>
    </div></div></div>`;
const gToast = () => `<div class="gd-toast"></div>`;
const gVista = (P, nome) => P.querySelectorAll('.gd-v').forEach(v => v.classList.toggle('on', v.dataset.v === nome));
const gMsg = (P, testo) => { const t = P.querySelector('.gd-toast'); t.textContent = testo; t.classList.add('on'); };
async function gScrivi(P, el, testo, ctx) {
  if (ctx.ist) { el.textContent = testo; return; }
  for (let i = 1; i <= testo.length; i++) { el.textContent = testo.slice(0, i); await ctx.wait(85); }
}

/* ---------- le 6 guide ---------- */
const GUIDE = [
  {
    id: 'profilo', icona: '👤', titolo: 'Scegliere il profilo', pagine: ['chi'],
    scena: () => `<div class="gd-v on" data-v="chi"><p class="gd-chi-h">Chi vuole guardare Flusso?</p>
      <div class="gd-prof">${DB.profilo.slice(0, 3).map((p, i) => `<span class="gd-p"><span class="gd-av c${(p.id_utente + i) % 5}">${p.avatar}</span><small>${esc(p.nome_profilo)}</small></span>`).join('')}</div></div>
      ${gHome().replace('gd-v on', 'gd-v')}`,
    passi: [
      { testo: '1. Clicca sul tuo profilo', bersaglio: '.gd-v.on .gd-p:nth-child(1) .gd-av', azione: P => P.querySelector('.gd-p').classList.add('scelto') },
      { testo: '2. Si apre la tua Home personale', azione: P => gVista(P, 'home'), attesa: 1500 },
      { testo: '3. Per cambiarlo, clicca il tuo avatar in alto', bersaglio: '.gd-v.on .gd-avatar', clic: false, attesa: 1600 },
    ],
  },
  {
    id: 'riproduci', icona: '▶', titolo: 'Guardare un titolo', pagine: ['home', 'genere', 'p'],
    scena: () => `${gHome()}<div class="gd-player"><span class="gd-x">✕</span><strong>${esc(gC(13).titolo)}</strong><span class="gd-prog"><i></i></span><small>▶ 0:12 / 9:56 · video vero dall'Internet Archive</small></div>`,
    passi: [
      { testo: '1. Passa il mouse su un titolo', bersaglio: '.gd-card[data-i="1"]', clic: false, azione: P => { P.querySelector('.gd-card[data-i="1"]').classList.add('aperta'); P.querySelector('.gd-ant').classList.add('on'); } },
      { testo: '2. Premi ▶ per riprodurlo', bersaglio: '.gd-ant .gd-play', azione: P => P.querySelector('.gd-player').classList.add('on'), attesa: 1800 },
      { testo: '3. Chiudi: la visione è salvata in RIPRODUZIONE', bersaglio: '.gd-player .gd-x', azione: P => { P.querySelector('.gd-player').classList.remove('on'); P.querySelector('.gd-ant').classList.remove('on'); P.querySelector('.gd-card.aperta')?.classList.remove('aperta'); gMsg(P, '✓ Nuova riga nella tabella RIPRODUZIONE'); }, attesa: 1700 },
    ],
  },
  {
    id: 'voto', icona: '★', titolo: 'Dare un voto', pagine: ['c'],
    scena: () => `${gHome()}${gDettaglio(gC(3))}`,
    passi: [
      { testo: '1. Apri la scheda di un titolo', bersaglio: '.gd-card[data-i="2"]', azione: P => gVista(P, 'det') },
      { testo: '2. Clicca la quarta stella', bersaglio: '.gd-v.on .gd-stelle b:nth-child(4)', azione: P => P.querySelectorAll('.gd-v.on .gd-stelle b').forEach((b, i) => b.classList.toggle('on', i < 4)) },
      { testo: '3. Fatto! Il voto finisce nella relazione VALUTA', azione: P => gMsg(P, '★ Voto 4/5 salvato'), attesa: 1700 },
    ],
  },
  {
    id: 'playlist', icona: '🎶', titolo: 'Aggiungere a una playlist', pagine: ['playlist'],
    scena: () => `${gDettaglio(gC(15), true)}<div class="gd-v" data-v="pl">${gTop('playlist')}
      <div class="gd-pl"><small>PLAYLIST PUBBLICA</small><strong>Serata sci-fi</strong>
      <ol>${[4, 9].map(id => `<li>${gArte(gC(id), 'larga')}<span>${esc(gC(id).titolo)}</span></li>`).join('')}<li class="gd-nuova">${gArte(gC(15), 'larga')}<span>${esc(gC(15).titolo)}</span></li></ol></div></div>`,
    passi: [
      { testo: '1. Premi «＋ La mia playlist»', bersaglio: '.gd-v.on .gd-plbtn', azione: P => P.querySelector('.gd-v.on .gd-menu').classList.add('on') },
      { testo: '2. Scegli la playlist', bersaglio: '.gd-v.on .gd-menu li:nth-child(1)', azione: P => { P.querySelector('.gd-menu').classList.remove('on'); P.querySelector('.gd-plbtn').textContent = '✓ In playlist'; gMsg(P, '＋ Aggiunto a «Serata sci-fi»'); } },
      { testo: '3. Lo ritrovi in Playlist (relazione CONTIENE)', bersaglio: '.gd-v.on .gd-nav [data-n="playlist"]', azione: P => { P.querySelector('.gd-toast').classList.remove('on'); gVista(P, 'pl'); P.querySelector('.gd-nuova').classList.add('on'); }, attesa: 1700 },
    ],
  },
  {
    id: 'cerca', icona: '🔍', titolo: 'Cercare un titolo', pagine: ['cerca'],
    scena: () => {
      const lista = [6, 1, 10, 9, 3, 4].map(gC);
      return `${gHome()}<div class="gd-v" data-v="cerca">${gTop('cerca')}
        <div class="gd-cerca"><span class="gd-input">🔍 <span class="gd-txt"></span><i class="gd-caret"></i></span>
        <div class="gd-griglia">${lista.map((c, i) => `<span class="gd-ris ${c.titolo.toLowerCase().includes('luna') ? 'giusto' : ''}" data-i="${i}">${gArte(c, 'poster')}<small>${esc(c.titolo)}</small></span>`).join('')}</div></div></div>
        ${gDettaglio(gC(9))}`;
    },
    passi: [
      { testo: '1. Clicca su Cerca', bersaglio: '.gd-v.on .gd-nav [data-n="cerca"]', azione: P => gVista(P, 'cerca') },
      { testo: '2. Scrivi una parola, ad esempio «luna»', bersaglio: '.gd-v.on .gd-input', azione: async (P, ctx) => {
        await gScrivi(P, P.querySelector('.gd-txt'), 'luna', ctx);
        P.querySelectorAll('.gd-ris:not(.giusto)').forEach(r => r.classList.add('via'));
      } },
      { testo: '3. Apri il risultato', bersaglio: '.gd-v.on .gd-ris.giusto', azione: P => gVista(P, 'det'), attesa: 1600 },
    ],
  },
  {
    id: 'sql', icona: '⌨️', titolo: 'Provare una query nel SQL Lab', pagine: ['sql', 'statistiche', 'db', 'er'],
    scena: () => `<div class="gd-v on" data-v="sql">${gTop('sql')}
      <div class="gd-sql"><div class="gd-es"><span>Generalizzazione</span><span>Film più recenti</span><span>GROUP BY + HAVING</span></div>
      <div class="gd-sql-dx"><pre class="gd-editor"><span class="gd-codice"></span><i class="gd-caret"></i></pre>
      <span class="gd-btn bianco gd-esegui">▶ Esegui</span><span class="gd-stato"></span>
      <div class="gd-tab"></div></div></div></div>`,
    passi: [
      { testo: '1. Scegli una query d\'esempio', bersaglio: '.gd-es span:nth-child(2)', azione: async (P, ctx) => {
        P.querySelector('.gd-es span:nth-child(2)').classList.add('on');
        await gScrivi(P, P.querySelector('.gd-codice'), G_QUERY, ctx.ist ? ctx : { ...ctx, wait: ms => ctx.wait(ms / 4) });
      } },
      { testo: '2. Premi ▶ Esegui (oppure Ctrl+Invio)', bersaglio: '.gd-esegui', azione: P => {
        let r; try { r = FlussoSQL.query(G_QUERY, TABELLE_SQL); } catch (e) { r = { colonne: ['errore'], righe: [[e.message]], ms: 0 }; }
        P.querySelector('.gd-tab').innerHTML = `<table><tr>${r.colonne.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${r.righe.map((x, i) => `<tr style="--i:${i}">${x.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
        P.querySelector('.gd-stato').textContent = `✓ ${r.righe.length} righe`;
        P.querySelector('.gd-tab').classList.add('on');
      }, attesa: 1600 },
      { testo: '3. Ora modifica la query e riprova!', bersaglio: '.gd-editor', clic: false, attesa: 1600 },
    ],
  },
];
const G_QUERY = "SELECT titolo, anno_uscita\nFROM contenuto\nWHERE tipo = 'film'\nORDER BY anno_uscita DESC\nLIMIT 3;";

/* ---------- motore delle guide ---------- */
const CURSORE = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2.5 10.6 21l2.6-7.6 7.6-2.7z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
let gIdx = 0, gToken = null;

function nuovoPalco(g) {
  const P = document.createElement('div');
  P.className = 'gd-palco';
  P.innerHTML = g.scena() + gToast();
  return P;
}
// posiziona un elemento (alone) esattamente sopra il bersaglio, in coordinate del palco
function suBersaglio(P, el, b) {
  const p = P.getBoundingClientRect(), r = b.getBoundingClientRect(), k = p.width / P.offsetWidth || 1;
  el.style.cssText = `left:${(r.left - p.left) / k - 5}px;top:${(r.top - p.top) / k - 5}px;width:${r.width / k + 10}px;height:${r.height / k + 10}px`;
}
async function eseguiGuida(g, token) {
  const area = document.querySelector('.gd-scena');
  const didascalia = document.querySelector('.gd-didascalia');
  const passi = [...document.querySelectorAll('.gd-passi li')];
  const ctx = { ist: false, wait: ms => new Promise(res => { if (!token.stop) token.t.push(setTimeout(res, ms)); }) };
  while (!token.stop) {
    const P = nuovoPalco(g);
    P.insertAdjacentHTML('beforeend', `<span class="gd-alone"></span><span class="gd-cursore">${CURSORE}</span><span class="gd-onda"></span>`);
    area.replaceChildren(P);
    const cur = P.querySelector('.gd-cursore'), alone = P.querySelector('.gd-alone'), onda = P.querySelector('.gd-onda');
    let cx = P.offsetWidth * 0.82, cy = P.offsetHeight * 0.88;
    cur.style.transform = `translate(${cx}px, ${cy}px)`;
    passi.forEach(li => li.classList.remove('on', 'fatto'));
    await ctx.wait(500);
    for (let i = 0; i < g.passi.length; i++) {
      if (token.stop) return;
      const s = g.passi[i];
      didascalia.textContent = s.testo;
      passi.forEach((li, j) => { li.classList.toggle('on', j === i); li.classList.toggle('fatto', j < i); });
      const b = s.bersaglio && P.querySelector(s.bersaglio);
      if (b) {
        const p = P.getBoundingClientRect(), r = b.getBoundingClientRect(), k = p.width / P.offsetWidth || 1;
        cx = (r.left - p.left + r.width * 0.55) / k; cy = (r.top - p.top + r.height * 0.6) / k;
        cur.style.transform = `translate(${cx}px, ${cy}px)`;
        await ctx.wait(800);
        suBersaglio(P, alone, b); alone.classList.add('on');
        await ctx.wait(700);
        if (s.clic !== false) {
          onda.style.left = cx + 'px'; onda.style.top = cy + 'px';
          onda.classList.remove('via'); void onda.offsetWidth; onda.classList.add('via');
          cur.classList.add('premi'); b.classList.add('gd-premuto');
          await ctx.wait(220);
          cur.classList.remove('premi'); b.classList.remove('gd-premuto');
        }
        alone.classList.remove('on');
      }
      if (s.azione) await s.azione(P, ctx);
      await ctx.wait(s.attesa || 1200);
    }
    passi.forEach(li => { li.classList.remove('on'); li.classList.add('fatto'); });
    await ctx.wait(1300);
  }
}
// versione statica (riduci movimento): un fotogramma per passo, con l'alone fermo sul pulsante giusto
async function guidaStatica(g) {
  const area = document.querySelector('.gd-scena');
  area.replaceChildren();
  const ctx = { ist: true, wait: () => Promise.resolve() };
  const box = document.createElement('div'); box.className = 'gd-fotogrammi';
  area.appendChild(box);
  // prima si creano tutti i fotogrammi (così la griglia ha già le sue colonne), poi si applicano stati e aloni
  const palchi = g.passi.map(s => {
    const fig = document.createElement('figure');
    const P = nuovoPalco(g);
    fig.appendChild(P);
    fig.insertAdjacentHTML('beforeend', `<figcaption>${esc(s.testo)}</figcaption>`);
    box.appendChild(fig);
    return P;
  });
  for (let i = 0; i < g.passi.length; i++) {
    const P = palchi[i];
    for (let j = 0; j < i; j++) if (g.passi[j].azione) await g.passi[j].azione(P, ctx);
    const s = g.passi[i], b = s.bersaglio && P.querySelector(s.bersaglio);
    if (b) { const a = document.createElement('span'); a.className = 'gd-alone on fermo'; P.appendChild(a); suBersaglio(P, a, b); }
    if (s.azione && !b) await s.azione(P, ctx);
  }
  document.querySelector('.gd-didascalia').textContent = `${g.passi.length} passi da seguire, dall'alto in basso.`;
}

function fermaGuida() {
  if (gToken) { gToken.stop = true; gToken.t.forEach(clearTimeout); gToken = null; }
}
function mostraGuida(i) {
  fermaGuida();
  gIdx = (i + GUIDE.length) % GUIDE.length;
  const g = GUIDE[gIdx];
  document.querySelectorAll('.gd-lista button').forEach((b, j) => { b.classList.toggle('on', j === gIdx); b.setAttribute('aria-current', j === gIdx ? 'true' : 'false'); });
  document.querySelector('.gd-titolo').textContent = `${g.icona} ${g.titolo}`;
  document.querySelector('.gd-passi').innerHTML = g.passi.map(s => `<li>${esc(s.testo.replace(/^\d+\.\s*/, ''))}</li>`).join('');
  if (RIDOTTO) { guidaStatica(g); return; }
  gToken = { stop: false, t: [] };
  eseguiGuida(g, gToken);
}
function apriGuide(primaVolta = false) {
  if (document.getElementById('guide')) return;
  const pag = (location.hash.replace(/^#\/?/, '').split('/')[0]) || (profiloCorr() ? 'home' : 'chi');
  const start = Math.max(0, GUIDE.findIndex(g => g.pagine.includes(profiloCorr() ? pag : 'chi')));
  const el = document.createElement('div');
  el.id = 'guide'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'gd-tit');
  el.innerHTML = `<div class="gd-box">
    <div class="gd-testa"><div><span class="kicker"><b>F</b> GUARDA COME SI FA</span><h2 id="gd-tit" class="gd-titolo"></h2></div>
      <button class="tondo gd-chiudi" data-g="chiudi" aria-label="Chiudi le guide">✕</button></div>
    <div class="gd-corpo">
      <nav class="gd-lista" aria-label="Guide disponibili">${GUIDE.map((g, i) => `<button data-g="vai" data-i="${i}"><span>${g.icona}</span>${esc(g.titolo)}</button>`).join('')}</nav>
      <div class="gd-destra">
        <div class="gd-scena"></div>
        <p class="gd-didascalia" aria-live="polite"></p>
        <ol class="gd-passi"></ol>
        <div class="gd-comandi">
          <button class="btn grigio" data-g="prec">‹ Precedente</button>
          <button class="btn grigio" data-g="rivedi">↻ Rivedi</button>
          <button class="btn bianco" data-g="succ">Prossima guida ›</button>
        </div>
      </div>
    </div>
    <div class="gd-piede">${primaVolta ? '<span class="muted">👋 Benvenuto su Flusso! Ecco come si usa in pochi secondi.</span>' : '<span class="muted">Le guide si possono rivedere in qualsiasi momento dal pulsante <b>?</b> in alto.</span>'}
      <button class="btn grigio" data-g="chiudi">${primaVolta ? 'Salta le guide' : 'Chiudi'}</button></div>
  </div>`;
  document.body.appendChild(el);
  document.body.classList.add('blocca');
  if (!RIDOTTO) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
  if (!RIDOTTO) el.querySelector('.gd-box').animate([{ opacity: 0, transform: 'translateY(20px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  mostraGuida(start);
  el.querySelector('.gd-chiudi').focus();
}
function chiudiGuide() {
  const el = document.getElementById('guide'); if (!el) return;
  fermaGuida();
  try { localStorage.setItem('flusso-guide-viste', '1'); } catch (e) { /* storage non disponibile */ }
  document.body.classList.remove('blocca');
  if (RIDOTTO) { el.remove(); return; }
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).onfinish = () => el.remove();
  document.getElementById('guida-btn')?.focus();
}
document.addEventListener('click', ev => {
  if (ev.target.closest('[data-guida]')) { ev.preventDefault(); apriGuide(); return; }
  const el = document.getElementById('guide'); if (!el) return;
  if (ev.target === el) { chiudiGuide(); return; }
  const b = ev.target.closest('[data-g]'); if (!b) return;
  const a = b.dataset.g;
  if (a === 'chiudi') chiudiGuide();
  if (a === 'vai') mostraGuida(+b.dataset.i);
  if (a === 'prec') mostraGuida(gIdx - 1);
  if (a === 'succ') mostraGuida(gIdx + 1);
  if (a === 'rivedi') mostraGuida(gIdx);
});
document.addEventListener('keydown', ev => {
  if (!document.getElementById('guide')) return;
  if (ev.key === 'Escape') chiudiGuide();
  if (ev.key === 'ArrowRight') mostraGuida(gIdx + 1);
  if (ev.key === 'ArrowLeft') mostraGuida(gIdx - 1);
});
// al primo accesso le guide partono da sole (si possono saltare); ?noguide le disattiva (utile per gli screenshot)
(() => {
  let viste = false;
  try { viste = localStorage.getItem('flusso-guide-viste') === '1'; } catch (e) { viste = true; }
  if (viste || new URLSearchParams(location.search).has('noguide')) return;
  const attendi = setInterval(() => {
    // la guida parte solo dopo l'accesso (non sopra la pagina di benvenuto o il login)
    if (!stato.sessione || document.getElementById('intro') || document.getElementById('pin') || !document.querySelector('#app > :not(.skel-pagina)')) return;
    clearInterval(attendi);
    // prima si lascia vedere il sito per qualche secondo, poi parte la guida
    setTimeout(() => { if (stato.sessione && !document.getElementById('pin') && !document.getElementById('entra-prof')) apriGuide(true); }, 3500);
  }, 300);
})();
