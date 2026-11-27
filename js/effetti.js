/* Lanterna — effetti extra (caricato dopo app.js, ne usa le funzioni: cont, catalogo, arte, foto, ...).
   Tutto si anima solo con transform e opacity; con "riduci movimento" attivo gli effetti si spengono. */

/* ---------- 1. Barra di avanzamento dello scroll ---------- */
const barraProg = document.createElement('div');
barraProg.id = 'progresso'; barraProg.setAttribute('aria-hidden', 'true');
document.body.appendChild(barraProg);

/* ---------- 2. Parallasse del banner + barra di scroll (un solo rAF) ---------- */
function aggiornaScrollFx() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  barraProg.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  if (RIDOTTO) return;
  const h = document.querySelector('.hero, .det-hero');
  if (!h) return;
  const alt = h.offsetHeight;
  // usa la proprietà CSS "translate" (separata da transform) così non tocca le dissolvenze del banner
  h.style.setProperty('--par', Math.min(y, alt));
}
// aggiorna solo una variabile CSS e una scaleX: abbastanza leggero da farlo a ogni evento di scroll
window.addEventListener('scroll', aggiornaScrollFx, { passive: true });
window.addEventListener('resize', aggiornaScrollFx, { passive: true });

/* ---------- 3. Inclinazione 3D con riflesso di luce (locandine, generi, galleria) ---------- */
const TILT = '.poster, .det-poster, .genere-tile, .kpi';
document.addEventListener('pointermove', ev => {
  if (RIDOTTO || ev.pointerType !== 'mouse') return;
  const el = ev.target.closest?.(TILT);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
  const forza = el.classList.contains('kpi') ? 6 : 10;
  el.classList.add('inclina');
  el.style.transform = `perspective(800px) rotateX(${(0.5 - py) * forza}deg) rotateY(${(px - 0.5) * forza}deg) scale(1.04)`;
  let luce = el.querySelector(':scope > .luce');
  if (!luce) { luce = document.createElement('i'); luce.className = 'luce'; el.appendChild(luce); }
  luce.style.transform = `translate(${(px - 0.5) * 100}%, ${(py - 0.5) * 100}%)`;
}, { passive: true });
document.addEventListener('pointerout', ev => {
  const el = ev.target.closest?.(TILT);
  if (!el || el.contains(ev.relatedTarget)) return;
  el.style.transform = ''; el.classList.remove('inclina');
});

/* ---------- 4. Onda al clic sui pulsanti ---------- */
document.addEventListener('pointerdown', ev => {
  if (RIDOTTO) return;
  const b = ev.target.closest('.btn, .chip, .tondo, .sql-es');
  if (!b) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
  const o = document.createElement('span');
  o.className = 'onda';
  o.style.cssText = `width:${d}px;height:${d}px;left:${ev.clientX - r.left - d / 2}px;top:${ev.clientY - r.top - d / 2}px`;
  b.appendChild(o);
  setTimeout(() => o.remove(), 650);
});

/* ---------- 5. Esplosione di particelle (voto, mi piace, playlist) ---------- */
function esplodi(x, y, simboli, n = 14) {
  if (RIDOTTO) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span');
    p.className = 'particella';
    p.textContent = simboli[i % simboli.length];
    p.style.left = x + 'px'; p.style.top = y + 'px';
    document.body.appendChild(p);
    const ang = (Math.PI * 2 * i) / n + Math.random() * 0.5, dist = 50 + Math.random() * 70;
    p.animate([
      { transform: 'translate(-50%, -50%) scale(.4)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 30}px)) scale(${0.8 + Math.random() * 0.6}) rotate(${Math.random() * 120 - 60}deg)`, opacity: 0 },
    ], { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => p.remove();
  }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione]');
  if (!b) return;
  const a = b.dataset.azione;
  const x = ev.clientX || b.getBoundingClientRect().left + 10, y = ev.clientY || b.getBoundingClientRect().top + 10;
  if (a === 'vota') esplodi(x, y, +b.dataset.v >= 4 ? ['★', '✦', '❤'] : ['★'], +b.dataset.v >= 4 ? 16 : 8);
  if (a === 'ant-pl') esplodi(x, y, ['＋', '♪', '✦'], 10);
}, true);
document.addEventListener('change', ev => {
  if (ev.target.dataset?.azione !== 'aggiungi-pl' || !ev.target.value || ev.target.value === 'nuova') return;
  const r = ev.target.closest('.btn').getBoundingClientRect();
  esplodi(r.left + r.width / 2, r.top + r.height / 2, ['＋', '♪', '✦'], 12);
}, true);

/* ---------- 6. Numeri che contano (KPI, % di gradimento) ---------- */
function contaNumeri(root = document) {
  if (RIDOTTO) return;
  root.querySelectorAll('.kpi b, .det-hero .match, .hero .match').forEach(el => {
    const testo = el.textContent, m = testo.match(/\d[\d.]*(,\d+)?/);
    if (!m) return;
    const dec = m[1] ? m[1].length - 1 : 0;
    const fine = parseFloat(m[0].replace(/\./g, '').replace(',', '.'));
    if (!isFinite(fine) || fine === 0) return;
    const prima = testo.slice(0, m.index), dopo = testo.slice(m.index + m[0].length);
    const t0 = performance.now(), dur = 1100;
    const passo = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = prima + (fine * e).toLocaleString('it-IT', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + dopo;
      if (k < 1 && el.isConnected) requestAnimationFrame(passo); else el.textContent = testo;
    };
    requestAnimationFrame(passo);
  });
}

/* ---------- 7. Scene ---------- */
// La vecchia galleria di foto è stata sostituita dalle "Scene" della scheda film (fotogrammi veri che avviano il video da quel punto).
const chiudiGal = () => {};

/* ---------- 8. "Sorprendimi": slot machine di locandine ---------- */
function sorprendimi() {
  if (document.getElementById('sorpresa')) return;
  const tutti = catalogo();
  if (!tutti.length) return;
  const scelto = tutti[Math.floor(Math.random() * tutti.length)];
  const N = 34, POS = 28; // la locandina scelta è la 28ª del rullo
  const rullo = Array.from({ length: N }, (_, i) => i === POS ? scelto : tutti[Math.floor(Math.random() * tutti.length)]);
  const el = document.createElement('div');
  el.id = 'sorpresa'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Titolo a sorpresa');
  el.innerHTML = `<div class="sp-box">
      <p class="kicker">Stasera su Lanterna</p>
      <div class="sp-slot"><div class="sp-rullo">${rullo.map(c => `<span class="sp-pos" style="--h:${hue(c.id_contenuto)};--h2:${(hue(c.id_contenuto) + 50) % 360}">${arte(c, 'poster', '', '')}</span>`).join('')}</div></div>
      <div class="sp-esito" hidden>
        <h2>${esc(scelto.titolo)}</h2>
        <p class="muted">${esc(infoBreve(scelto))}</p>
        <div class="hero-btn">
          <button class="btn bianco" data-azione="play" data-id="${scelto.id_contenuto}" ${scelto.tipo === 'serie' ? 'data-s="1" data-e="1"' : ''}>▶ Riproduci</button>
          <a class="btn grigio" href="#/c/${scelto.id_contenuto}">ⓘ Scheda</a>
          <button class="btn grigio" data-sp="ancora">🎲 Ancora</button>
        </div>
      </div>
      <button class="lb-x tondo" data-sp="x" aria-label="Chiudi">✕</button>
    </div>`;
  document.body.appendChild(el);
  const slot = el.querySelector('.sp-slot'), r = el.querySelector('.sp-rullo');
  const voce = r.children[POS];
  const fine = -(voce.offsetLeft + voce.offsetWidth / 2 - slot.clientWidth / 2);
  const mostraEsito = () => {
    voce.classList.add('vinto');
    const es = el.querySelector('.sp-esito'); es.hidden = false;
    if (!RIDOTTO) {
      es.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
      const vr = voce.getBoundingClientRect();
      esplodi(vr.left + vr.width / 2, vr.top + vr.height / 2, ['✦', '★', '🍿'], 18);
    }
  };
  if (RIDOTTO) { r.style.transform = `translateX(${fine}px)`; mostraEsito(); return; }
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  r.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${fine}px)` }],
    { duration: 3200, easing: 'cubic-bezier(.12,.75,.12,1)', fill: 'forwards' }).onfinish = mostraEsito;
}
function chiudiSorpresa(poi) {
  const el = document.getElementById('sorpresa'); if (!el) { poi?.(); return; }
  if (RIDOTTO) { el.remove(); poi?.(); return; }
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => { el.remove(); poi?.(); };
}
document.addEventListener('click', ev => {
  if (ev.target.closest('[data-azione="sorpresa"]')) { ev.preventDefault(); sorprendimi(); return; }
  const sp = ev.target.closest('#sorpresa'); if (!sp) return;
  const b = ev.target.closest('[data-sp], a, [data-azione="play"]');
  if (ev.target === sp || b?.dataset.sp === 'x') { chiudiSorpresa(); return; }
  if (b?.dataset.sp === 'ancora') { chiudiSorpresa(sorprendimi); return; }
  if (b) setTimeout(() => document.getElementById('sorpresa')?.remove(), 0);
});

/* ---------- 9. Scorciatoie da tastiera ---------- */
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { chiudiGal(); chiudiSorpresa(); return; }
  if (document.getElementById('guide')) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.key === '/') { ev.preventDefault(); location.hash = '#/cerca'; setTimeout(() => document.getElementById('q')?.focus(), 450); }
  if (ev.key.toLowerCase() === 's' && profiloCorr()) sorprendimi();
});

/* ---------- 10. Ingresso in sequenza degli elementi già visibili all'apertura ---------- */
// (quelli sotto la piega compaiono durante lo scroll, gestiti in app.js con la classe .rivela)
const INGRESSO = [
  '.hero-txt > *', '.det-hero-txt > *', '.det-poster', '.sotto-header > *', '.chips > *', '.riga-h',
  '.scroller > *', '.chi h1', '.profilo-btn', '.kpi', '.pagina > h1', '.pagina > .riga-h', '.pl-head > *',
  '.griglia > *', '.lista > li', '.pl-griglia > *', '.box', '.dati-nav > *', '.ricerca > *', '.persona-head > *',
  '.errore-pagina > *', '.vuoto',
].join(',');
function ingressoInSequenza() {
  if (RIDOTTO || !Element.prototype.animate) return;
  const piega = innerHeight + 20;
  // prima si misura (solo i primi elementi: con 1000 titoli misurarli tutti costerebbe troppo), poi si anima
  const scelti = [];
  for (const el of document.querySelectorAll('#app ' + INGRESSO.split(',').join(', #app '))) {
    if (scelti.length > 18) break;
    if (el.classList.contains('rivela') || el.closest('.rivela')) continue;
    const r = el.getBoundingClientRect();
    if (r.top > piega * 1.5) break; // in ordine di pagina: oltre lo schermo non serve continuare
    if (r.top > piega || r.bottom < 0 || r.left > innerWidth) continue;
    scelti.push(el);
  }
  scelti.forEach((el, n) => el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
    { duration: 420, delay: Math.min(n, 14) * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
}

/* ---------- 11. Liste che si riordinano in modo fluido (playlist: ↑ ↓ ✕) ---------- */
let flipPrima = null;
const chiaveRiga = li => li.querySelector('a[href^="#/c/"]')?.getAttribute('href');
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione="sposta"], [data-azione="rimuovi"]');
  if (!b || RIDOTTO) return;
  const li = b.closest('li');
  if (b.dataset.azione === 'rimuovi' && li && !b.dataset.via) {
    // prima la riga esce (scivola e sfuma), poi si esegue davvero la rimozione
    ev.stopImmediatePropagation(); ev.preventDefault();
    salvaPosizioni();
    li.style.pointerEvents = 'none';
    li.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(40px)' }], { duration: 260, easing: 'ease-in', fill: 'forwards' })
      .onfinish = () => { b.dataset.via = '1'; b.click(); };
    return;
  }
  salvaPosizioni();
}, true);
function salvaPosizioni() {
  flipPrima = new Map([...document.querySelectorAll('.lista > li')].map(li => [chiaveRiga(li), li.getBoundingClientRect().top]));
}
function eseguiFlip() {
  if (!flipPrima) return;
  document.querySelectorAll('.lista > li').forEach(li => {
    const prima = flipPrima.get(chiaveRiga(li));
    if (prima == null) return;
    const d = prima - li.getBoundingClientRect().top;
    if (Math.abs(d) < 1) return;
    li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
    li.classList.add('mossa'); // lampo rosso (solo opacity, in CSS)
  });
  flipPrima = null;
}

/* ---------- dopo ogni pagina ---------- */
function dopoRender(stessa) {
  aggiornaScrollFx();
  if (stessa) { eseguiFlip(); return; }
  flipPrima = null;
  contaNumeri();
  ingressoInSequenza();
}

/* ---------- Luce ambientale: lo sfondo prende il colore del film nel banner ---------- */
// Si legge una versione piccolissima (24×24) dell'immagine e si fa la media dei pixel più colorati.
// Le immagini sono nel progetto (stessa origine), quindi il canvas si può leggere.
const _ambCache = new Map();
function coloreDi(src) {
  if (_ambCache.has(src)) return Promise.resolve(_ambCache.get(src));
  return new Promise(ok => {
    const img = new Image();
    img.onload = () => {
      try {
        const cv = document.createElement('canvas'); cv.width = cv.height = 24;
        const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, 24, 24);
        const d = cx.getImageData(0, 0, 24, 24).data;
        let r = 0, g = 0, b = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          if (mx < 40 || mx - mn < 40) continue; // salta neri e grigi
          r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
        }
        // film in bianco e nero: si usa la luce ambra del marchio
        const col = n > 20 ? `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})` : '#ffb224';
        _ambCache.set(src, col); ok(col);
      } catch (e) { ok('#ffb224'); }
    };
    img.onerror = () => ok('#ffb224');
    img.src = src;
  });
}
function aggiornaAmbiente() {
  const im = document.querySelector('#hero .hero-locandina img, .det-hero .det-poster img, #hero .hero-bg:last-of-type img.foto');
  const src = im && im.getAttribute('src');
  if (!src) { document.documentElement.style.setProperty('--amb', '#ffb224'); return; }
  coloreDi(src).then(c => document.documentElement.style.setProperty('--amb', c));
}

/* ---------- Torcia: un alone di luce rossa segue il mouse sul muro di locandine ---------- */
document.addEventListener('pointermove', ev => {
  if (RIDOTTO || ev.pointerType !== 'mouse') return;
  const z = ev.target.closest?.('.land, .auth');
  if (!z) { document.querySelectorAll('.torcia-luce.on').forEach(l => l.classList.remove('on')); return; }
  let l = z.querySelector(':scope > .torcia-luce');
  if (!l) { l = document.createElement('i'); l.className = 'torcia-luce'; l.setAttribute('aria-hidden', 'true'); z.insertBefore(l, z.querySelector('.land-txt, .auth-box')); }
  const r = z.getBoundingClientRect();
  l.style.transform = `translate(${ev.clientX - r.left}px, ${ev.clientY - r.top}px)`;
  l.classList.add('on');
}, { passive: true });

/* ---------- La card del piano si inclina seguendo il mouse ---------- */
document.addEventListener('pointermove', ev => {
  if (RIDOTTO || ev.pointerType !== 'mouse') return;
  const el = ev.target.closest?.('.acc-piano');
  if (!el) return;
  const r = el.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width - .5, py = (ev.clientY - r.top) / r.height - .5;
  el.style.transform = `perspective(900px) rotateX(${-py * 6}deg) rotateY(${px * 8}deg)`;
}, { passive: true });
document.addEventListener('pointerout', ev => {
  const el = ev.target.closest?.('.acc-piano');
  if (el && !el.contains(ev.relatedTarget)) el.style.transform = '';
});
