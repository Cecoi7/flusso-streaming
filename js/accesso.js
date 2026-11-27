// Lanterna — accesso come in una vera app di streaming:
// pagina di benvenuto → registrazione (password, piano, pagamento simulato, profili) → accesso con email e password
// → "Chi vuole guardare?" (con PIN sui profili bloccati) → catalogo. "Esci" riporta alla pagina di benvenuto.
// Tutto è salvato nel browser (localStorage) e le righe nuove finiscono nelle tabelle UTENTE, PROFILO,
// ABBONAMENTO e PAGAMENTO, quindi si vedono anche in "Database" e in SQL Lab.

const PASSWORD_DEMO = 'lanterna'; // (funziona anche la vecchia password 'flusso') // password degli account d'esempio (marco.rossi@example.com, …)
const AVATAR_SCELTA = ['😎', '🦄', '🐱', '🐶', '🦊', '🐼', '🚀', '🌸', '🎮', '⚽', '🎸', '🍕'];
const PAESI = { IT: 'Italia', FR: 'Francia', ES: 'Spagna', DE: 'Germania', CH: 'Svizzera', GB: 'Regno Unito', US: 'Stati Uniti' };

/* ---------- utilità ---------- */
const oggiISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const adessoISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '); };
const prossimoId = (righe, campo) => righe.reduce((m, r) => Math.max(m, r[campo]), 0) + 1;
const emailValida = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const utenteDaEmail = e => DB.utente.find(u => u.email.toLowerCase() === e.trim().toLowerCase());

// La password non viene mai salvata in chiaro: si salva l'impronta SHA-256 (come password_hash nel DB)
async function impronta(email, pw) {
  const testo = email.trim().toLowerCase() + ':' + pw;
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
    return 'sha256$' + [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381; for (const ch of testo) h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; // riserva se crypto non c'è
  return 'djb2$' + h.toString(16);
}
async function passwordGiusta(u, pw) {
  if (/^(sha256|djb2)\$/.test(u.password_hash)) return (await impronta(u.email, pw)) === u.password_hash;
  return pw === PASSWORD_DEMO || pw === 'flusso'; // account d'esempio
}

/* ---------- muro di locandine che scorre (sfondo della pagina di benvenuto) ---------- */
function muroLocandine() {
  // 4 righe da 18 locandine (le più viste): con tutto il catalogo il nastro era lunghissimo e correva troppo
  const cop = [...DB.contenuto].filter(c => c.copertina).sort((a, b) => (b.popolarita || 0) - (a.popolarita || 0)).slice(0, 72);
  const righe = [0, 1, 2, 3].map(r => {
    const giro = cop.slice(r * 18, r * 18 + 18);
    const html = giro.map(c => `<img src="${c.copertina}" alt="" loading="${r < 2 ? 'eager' : 'lazy'}" decoding="async">`).join('');
    return `<div class="muro-riga ${r % 2 ? 'inversa' : ''}" style="--d:${200 + r * 30}s"><div class="muro-nastro">${html}${html}</div></div>`;
  }).join('');
  return `<div class="land-muro" aria-hidden="true"><div class="muro-inclinato">${righe}</div></div>`;
}

/* ---------- pagina di benvenuto ---------- */
const FAQ = [
  ['Che cos\'è Lanterna?', 'Una piattaforma di streaming per il cinema classico: film muti, noir, horror, western, commedie, cartoni e cortometraggi, quasi tutti girati tra il 1902 e il 1963. I video sono veri e arrivano dall\'Internet Archive.'],
  ['Perché questi film si possono guardare gratis?', 'Sono opere di pubblico dominio. Negli Stati Uniti i film usciti prima del 1929 lo sono tutti, e molti film fino al 1963 lo sono diventati perché nessuno ha rinnovato il copyright. I pochi titoli più recenti sono stati pubblicati dai loro autori con licenza Creative Commons.'],
  ['Quanto costa?', 'Il piano Gratis non costa niente e non chiede la carta: prima del film va in onda la pubblicità. Gli altri piani vanno da 5,99 € a 15,99 € al mese. È un progetto scolastico: il pagamento è simulato e non viene addebitato niente.'],
  ['Dove posso guardare?', 'Su computer, tablet e telefono, dal browser. Lanterna si installa anche come un\'app; le pagine funzionano offline, i video richiedono internet.'],
  ['Va bene per i bambini?', 'Sì: i profili Bambini vedono solo i titoli adatti, soprattutto cartoni e comiche, e i profili degli adulti si possono proteggere con un PIN di 4 cifre.'],
  ['Posso provarlo senza registrarmi?', `Sì, con un account d'esempio: email <b>marco.rossi@example.com</b>, password <b>${PASSWORD_DEMO}</b> (il profilo di Marco ha il PIN <b>1234</b>).`],
];
pagine.benvenuto = () => {
  const min = Math.min(...DB.piano.filter(p => p.prezzo_mensile > 0).map(p => p.prezzo_mensile));
  const cat = catalogo();
  const annoMin = Math.min(...cat.map(c => c.anno_uscita));
  const nCorti = DB.classificato.filter(r => r.id_genere === 15).length;
  const nLingue = new Set(cat.map(c => c.lingua_originale).filter(l => l !== 'muto')).size;
  const nMuti = cat.filter(c => c.lingua_originale === 'muto').length;
  const formEmail = (id) => `<form class="land-form" data-form="inizia">
      <p>Inserisci l'email per creare un account, oppure accedi se ce l'hai già.</p>
      <div class="land-campo"><label class="campo-flottante"><input type="email" name="email" id="${id}" placeholder=" " autocomplete="email" required><span>Indirizzo email</span></label>
      <button class="btn rosso grande">Inizia <span aria-hidden="true">›</span></button></div></form>`;
  return `<div class="land">
    ${muroLocandine()}
    <div class="land-velo"></div>
    <div class="land-txt">
      <span class="kicker land-sotto" style="--i:0"><svg class="marchio" aria-hidden="true"><use href="#marchio"/></svg> LANTERNA</span>
      <h1><span style="--i:1">Il cinema</span> <span style="--i:2">che <em>è di tutti</em>.</span></h1>
      <p class="land-sotto" style="--i:3">${cat.length.toLocaleString('it-IT')} film, corti e serie dal ${annoMin} agli anni Sessanta, di pubblico dominio: si guardano gratis e legalmente. Con la pubblicità d'epoca, oppure senza da ${euro(min)} al mese.</p>
      <div style="--i:4" class="land-entra">${formEmail('email-land')}</div>
    </div>
  </div>
  <div class="land-curva" aria-hidden="true"></div>
  <section class="land-sez">
    <h2>Sessant'anni di cinema, un decennio alla volta</h2>
    <p class="muted">Ogni fotogramma è un decennio: dai primi film muti alle commedie in Technicolor.</p>
    ${strisciaDecenni(cat)}
  </section>
  <section class="land-sez">
    <div class="land-fatti">
      <div class="fatto"><b>${nCorti}</b><p><strong>cortometraggi</strong>: le comiche di Chaplin e Keaton, Betty Boop, Popeye e il Superman dei fratelli Fleischer del 1941.</p></div>
      <div class="fatto"><b>${nMuti}</b><p><strong>film muti</strong>, da <em>Viaggio nella Luna</em> (1902) a <em>Metropolis</em>.</p></div>
      <div class="fatto"><b>${nLingue}</b><p><strong>lingue originali</strong>, con i sottotitoli quando ci sono.</p></div>
    </div>
  </section>
  <section class="land-sez">
    <h2>Domande frequenti</h2>
    <div class="faq">${FAQ.map(([d, r]) => `<details><summary>${d}<span class="faq-piu" aria-hidden="true">+</span></summary><div class="faq-r">${r}</div></details>`).join('')}</div>
    <div class="land-fondo">${formEmail('email-land-2')}</div>
  </section>`;
};
/* ---------- accesso ---------- */
pagine.accedi = () => `<div class="auth">
  ${muroLocandine()}<div class="land-velo forte"></div>
  <form class="auth-box" data-form="accedi" novalidate>
    <svg class="marchio auth-marchio" aria-hidden="true"><use href="#marchio"/></svg>
    <h1>Accedi</h1>
    <div class="auth-err" role="alert" hidden></div>
    <label class="campo-flottante"><input type="email" name="email" placeholder=" " autocomplete="username" required value="${esc(reg.email || '')}"><span>Email</span></label>
    <label class="campo-flottante con-occhio"><input type="password" name="pw" placeholder=" " autocomplete="current-password" required><span>Password</span>
      <button type="button" class="occhio" data-azione="mostra-pw" aria-label="Mostra la password">MOSTRA</button></label>
    <button class="btn rosso pieno">Accedi</button>
    <label class="ricordami"><input type="checkbox" name="ricorda" checked> Ricordami</label>
    <p class="auth-nuovo">Prima volta su Lanterna? <a href="#/registrati/1">Registrati ora</a>. · <a href="#/benvenuto">Scopri Lanterna</a></p>
    <div class="auth-demo"><b>Account di prova</b><br>marco.rossi@example.com · laura.verdi@example.com · ahmed.benali@example.com<br>Password: <code>${PASSWORD_DEMO}</code> · PIN del profilo Marco: <code>1234</code>
      <button type="button" class="btn grigio piccolo-g" data-azione="riempi-demo">Usa l'account di Marco</button></div>
  </form></div>`;

/* ---------- registrazione in 4 passi ---------- */
const reg = { email: '', impronta: '', piano: 2, metodo: 'carta', nome: '', cognome: '', nascita: '', paese: 'IT', profili: [] };
const PASSI = ['Crea una password', 'Scegli il piano', 'Pagamento', 'Chi guarderà Lanterna?'];
pagine.registrati = (n) => {
  let passo = Math.min(4, Math.max(1, +n || 1));
  if (passo > 1 && !reg.impronta) passo = 1;
  const testa = `<div class="reg-testa"><small>PASSO <b>${passo}</b> DI 4</small><div class="reg-barra"><i style="--p:${passo / 4}"></i></div></div>`;
  let corpo = '';
  if (passo === 1) corpo = `<form class="reg-form" data-form="reg-1" novalidate>
      <h1>${PASSI[0]} per avviare l'abbonamento</h1>
      <p>Mancano solo pochi passaggi! Anche noi odiamo la burocrazia.</p>
      <div class="auth-err" role="alert" hidden></div>
      <label class="campo-flottante chiaro"><input type="email" name="email" placeholder=" " autocomplete="email" required value="${esc(reg.email)}"><span>Email</span></label>
      <label class="campo-flottante chiaro con-occhio"><input type="password" name="pw" placeholder=" " autocomplete="new-password" minlength="6" required><span>Aggiungi una password</span>
        <button type="button" class="occhio" data-azione="mostra-pw" aria-label="Mostra la password">MOSTRA</button></label>
      <div class="forza" aria-hidden="true"><i></i><i></i><i></i><i></i></div><small class="forza-txt muted">Almeno 6 caratteri</small>
      <button class="btn rosso pieno grande">Avanti</button>
      <p class="muted">Hai già un account? <a href="#/accedi">Accedi</a>.</p></form>`;
  if (passo === 2) corpo = `<div class="reg-form largo">
      <h1>${PASSI[1]} che fa per te</h1>
      <ul class="reg-spunte"><li>Guarda tutto ciò che vuoi.</li><li>Consigli su misura per te.</li><li>Cambia o disdici il piano in qualsiasi momento.</li></ul>
      <div class="reg-piani" role="radiogroup" aria-label="Piano">
        ${[...DB.piano].sort((a, b) => a.prezzo_mensile - b.prezzo_mensile).map((p, i) => `<button type="button" role="radio" aria-checked="${reg.piano === p.id_piano}" class="reg-piano ${reg.piano === p.id_piano ? 'scelto' : ''}" data-azione="reg-piano" data-piano="${p.id_piano}" style="--i:${i}">
          <span class="rp-testa rp-${p.id_piano}"><b>${esc(p.nome)}</b><span>${p.qualita_max}</span><i class="rp-spunta" aria-hidden="true">✓</i></span>
          <span class="rp-prezzo">${p.prezzo_mensile ? `${euro(p.prezzo_mensile)}<small>/mese</small>` : 'Gratis'}</span>
          <span class="rp-riga">Schermi contemporanei <b>${p.schermi_max}</b></span>
          <span class="rp-riga">Download <b>${p.download ? 'Sì' : 'No'}</b></span>
          <span class="rp-riga">Pubblicità <b>${p.pubblicita ? 'Sì' : 'No'}</b></span>
          <span class="rp-riga">Qualità <b>${p.qualita_max}</b></span>
          ${p.id_piano === 2 ? '<span class="rp-top">Il più scelto</span>' : p.prezzo_mensile === 0 ? '<span class="rp-top verde">Senza carta</span>' : ''}
        </button>`).join('')}
      </div>
      <a class="btn rosso pieno grande" href="#/registrati/3">Avanti</a></div>`;
  if (passo === 3) {
    const pi = DB.piano.find(p => p.id_piano === reg.piano);
    corpo = `<form class="reg-form" data-form="reg-3" novalidate>
      <h1>${pi.prezzo_mensile ? 'Imposta il pagamento' : 'Ultimi dati'}</h1>
      <div class="reg-riepilogo"><div><small>Piano scelto</small><b>${esc(pi.nome)}</b><span>${pi.prezzo_mensile ? euro(pi.prezzo_mensile) + ' al mese' : 'Gratis, con 1-2 spot prima di ogni film'}</span></div><a href="#/registrati/2">Cambia</a></div>
      <div class="auth-err" role="alert" hidden></div>
      ${pi.prezzo_mensile === 0 ? '<p class="simulato">🎉 <b>Piano gratuito:</b> nessun pagamento. Prima di ogni film vedrai 2 brevi spot pubblicitari d\'epoca.</p>' : `<div class="metodi" role="radiogroup" aria-label="Metodo di pagamento">
        ${[['carta', '💳', 'Carta di credito o debito'], ['paypal', '🅿️', 'PayPal'], ['giftcard', '🎁', 'Codice regalo']].map(([v, ic, t]) =>
          `<label class="metodo"><input type="radio" name="metodo" value="${v}" ${reg.metodo === v ? 'checked' : ''}><span>${ic}</span><b>${t}</b></label>`).join('')}
      </div>
      <p class="simulato">🔒 <b>Pagamento simulato.</b> È un progetto scolastico: non ti chiediamo i dati della carta e non viene addebitato nulla. Nel database si registra solo il metodo scelto.</p>`}
      <div class="due"><label class="campo-flottante chiaro"><input name="nome" placeholder=" " autocomplete="given-name" required value="${esc(reg.nome)}"><span>Nome</span></label>
      <label class="campo-flottante chiaro"><input name="cognome" placeholder=" " autocomplete="family-name" required value="${esc(reg.cognome)}"><span>Cognome</span></label></div>
      <div class="due"><label class="campo-flottante chiaro"><input type="date" name="nascita" placeholder=" " required max="${oggiISO()}" value="${esc(reg.nascita)}"><span>Data di nascita</span></label>
      <label class="campo-flottante chiaro"><select name="paese">${Object.entries(PAESI).map(([k, v]) => `<option value="${k}" ${reg.paese === k ? 'selected' : ''}>${v}</option>`).join('')}</select><span>Paese</span></label></div>
      <button class="btn rosso pieno grande">${pi.prezzo_mensile ? "Avvia l'abbonamento" : 'Inizia a guardare gratis'}</button></form>`;
  }
  if (passo === 4) corpo = `<form class="reg-form" data-form="reg-4" novalidate>
      <h1>${PASSI[3]}</h1>
      <p>Ogni persona ha il suo profilo, con consigli, cronologia e playlist separati. Puoi aggiungerne fino a 5.</p>
      <div class="reg-profili">
        <div class="reg-prof io"><span class="avatar c0"><span class="av-emoji">😎</span></span><b>${esc(reg.nome)}</b><small>Il tuo profilo</small></div>
        ${[1, 2, 3, 4].map(i => `<div class="reg-prof" style="--i:${i}"><span class="avatar c${i}"><span class="av-emoji">${AVATAR_SCELTA[i + 1]}</span></span>
          <input name="p${i}" placeholder="Nome" maxlength="20" aria-label="Nome del profilo ${i + 1}">
          <label class="mini-check"><input type="checkbox" name="b${i}"> Bambini</label></div>`).join('')}
      </div>
      <div class="auth-err" role="alert" hidden></div>
      <button class="btn rosso pieno grande">Fine</button></form>`;
  return `<div class="reg">${testa}<div class="reg-passo" data-passo="${passo}">${corpo}</div></div>`;
};

/* ---------- scelta dell'immagine del profilo: galleria, foto tua o solo emoji ---------- */
const GALLERIA = Array.from({ length: 16 }, (_, i) => `img/avatar/${String(i + 1).padStart(2, '0')}.svg`);
const chiaveImg = (idU, nome) => idU + '|' + nome;
function sceltaImmagine(attuale) {
  const foto = attuale && attuale.startsWith('data:') ? attuale : '';
  return `<fieldset class="galleria-av"><legend>Scegli l'immagine</legend>
    <div class="ga-griglia">
      ${GALLERIA.map((src, i) => `<label style="--i:${i}"><input type="radio" name="immagine" value="${src}" ${attuale === src ? 'checked' : ''}><img src="${src}" alt="Avatar ${i + 1}" loading="lazy"></label>`).join('')}
      <label class="ga-foto ${foto ? '' : 'vuota'}" style="--i:16"><input type="radio" name="immagine" value="${esc(foto)}" ${foto ? 'checked' : ''} ${foto ? '' : 'disabled'}>${foto ? `<img src="${foto}" alt="La tua foto">` : '<span>📷</span>'}</label>
      <label class="ga-emoji" style="--i:17"><input type="radio" name="immagine" value="emoji" ${attuale === 'emoji' ? 'checked' : ''}><span>Solo<br>emoji</span></label>
    </div>
    <label class="btn grigio piccolo-g ga-carica">📷 Carica una tua foto<input type="file" accept="image/*" data-carica-foto hidden></label>
  </fieldset>`;
}
const anteprimaAv = (emoji, img) => `<span class="avatar c3 np-anteprima"><span class="av-emoji">${emoji}</span>${img && img !== 'emoji' ? `<img class="foto su-arte ok" src="${esc(img)}" alt="">` : ''}</span>`;
// una foto caricata viene ritagliata quadrata e ridotta a 160×160 (pochi KB, così sta nel browser)
function riduciFoto(file) {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onerror = ko;
    r.onload = () => {
      const im = new Image();
      im.onerror = ko;
      im.onload = () => {
        const lato = Math.min(im.width, im.height), c = document.createElement('canvas');
        c.width = c.height = 160;
        c.getContext('2d').drawImage(im, (im.width - lato) / 2, (im.height - lato) / 2, lato, lato, 0, 0, 160, 160);
        ok(c.toDataURL('image/jpeg', 0.82));
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  });
}

/* ---------- nuovo profilo ---------- */
pagine['nuovo-profilo'] = () => `<div class="chi nuovo-prof"><form class="np-box" data-form="nuovo-profilo" novalidate>
  <h1>Aggiungi profilo</h1><p class="muted">Aggiungi un profilo per un'altra persona che guarda Lanterna.</p>
  <div class="np-riga">
    ${anteprimaAv(AVATAR_SCELTA[2], GALLERIA[0])}
    <div class="np-campi">
      <label class="campo-flottante"><input name="nome" placeholder=" " maxlength="20" required autofocus><span>Nome</span></label>
      <label class="mini-check"><input type="checkbox" name="bambino"> Bambini? Vedrà solo titoli adatti (T, 7+, 12+)</label>
    </div>
  </div>
  ${sceltaImmagine(GALLERIA[0])}
  <div class="np-emoji" role="radiogroup" aria-label="Emoji del profilo (si vede se l'immagine non carica)">${AVATAR_SCELTA.map((e, i) => `<label><input type="radio" name="avatar" value="${e}" ${i === 2 ? 'checked' : ''}><span>${e}</span></label>`).join('')}</div>
  <label class="campo-flottante"><input name="pin" placeholder=" " inputmode="numeric" maxlength="4" pattern="\\d{4}"><span>PIN di 4 cifre (facoltativo)</span></label>
  <div class="auth-err" role="alert" hidden></div>
  <div class="np-btn"><button class="btn bianco">Salva</button><a class="btn contorno" href="#/chi">Annulla</a></div>
</form></div>`;

/* ---------- modifica profilo (immagine) ---------- */
pagine['modifica-profilo'] = (nome) => {
  const p = DB.profilo.find(x => x.id_utente === stato.sessione && x.nome_profilo === nome);
  if (!p) return `<div class="chi"><h1>Profilo non trovato</h1><a class="btn bianco" href="#/chi">Torna ai profili</a></div>`;
  const attuale = stato.immagini[chiaveImg(p.id_utente, p.nome_profilo)] || '';
  const vista = attuale || (fotoProfilo(p).match(/src="([^"]+)"/) || [])[1] || 'emoji';
  return `<div class="chi nuovo-prof"><form class="np-box" data-form="modifica-profilo" data-p="${esc(p.nome_profilo)}" novalidate>
    <h1>Modifica profilo</h1>
    <div class="np-riga">${anteprimaAv(p.avatar || '👤', vista)}
      <div class="np-campi"><b class="np-nome">${esc(p.nome_profilo)}</b><span class="muted">${p.tipo === 'bambino' ? 'Profilo Bambini' : 'Profilo standard'}${p.pin ? ' · protetto da PIN' : ''}</span></div></div>
    ${sceltaImmagine(attuale)}
    <div class="np-btn"><button class="btn bianco">Salva</button><a class="btn contorno" href="#/chi">Annulla</a></div>
  </form></div>`;
};

/* ---------- PIN del profilo ---------- */
function chiediPin(prof, ok) {
  document.getElementById('pin')?.remove();
  const el = document.createElement('div');
  el.id = 'pin'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<button class="pin-chiudi" aria-label="Chiudi">✕</button>
    <p class="pin-info">Il blocco profilo è attivo.</p>
    <h2>Inserisci il PIN per accedere al profilo di ${esc(prof.nome_profilo)}.</h2>
    <div class="pin-celle">${'<input inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Cifra del PIN">'.repeat(4)}</div>
    <p class="pin-err" role="alert"></p>`;
  document.body.appendChild(el);
  const celle = [...el.querySelectorAll('input')];
  const chiudi = () => { el.classList.add('esce'); setTimeout(() => el.remove(), RIDOTTO ? 0 : 250); };
  el.querySelector('.pin-chiudi').onclick = chiudi;
  el.addEventListener('keydown', e => { if (e.key === 'Escape') chiudi(); });
  celle.forEach((c, i) => {
    c.addEventListener('input', () => {
      c.value = c.value.replace(/\D/g, '').slice(-1);
      if (c.value) { c.classList.add('piena'); celle[i + 1]?.focus(); } else c.classList.remove('piena');
      const pin = celle.map(x => x.value).join('');
      if (pin.length < 4) return;
      if (pin === prof.pin) { el.classList.add('giusto'); setTimeout(() => { el.remove(); ok(); }, RIDOTTO ? 0 : 300); return; }
      el.querySelector('.pin-err').textContent = 'Ops, PIN sbagliato. Riprova.';
      scuoti(el.querySelector('.pin-celle'));
      setTimeout(() => { celle.forEach(x => { x.value = ''; x.classList.remove('piena'); }); celle[0].focus(); }, 350);
    });
    c.addEventListener('keydown', e => { if (e.key === 'Backspace' && !c.value) celle[i - 1]?.focus(); });
  });
  setTimeout(() => celle[0].focus(), 50);
}
function scuoti(el) {
  if (!el || RIDOTTO || !el.animate) return;
  el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' });
}

/* ---------- entrata nel profilo: avatar al centro con l'anello che gira, poi il catalogo ---------- */
function entraNelProfilo(prof, btn) {
  if (!prof) return;
  stato.profilo = { id_utente: prof.id_utente, nome_profilo: prof.nome_profilo }; salva();
  filtroTipo = 'tutti'; heroIdx = 0; gestisciProfili = false;
  const vai = () => {
    if (location.hash === '#/' || location.hash === '') transizione(() => { render(); window.scrollTo(0, 0); });
    else location.hash = '#/';
  };
  const av = btn && btn.querySelector('.avatar');
  if (!av || RIDOTTO) { vai(); return; }
  const r = av.getBoundingClientRect();
  const ov = document.createElement('div');
  ov.id = 'entra-prof';
  ov.innerHTML = `<div class="ep-av">${av.outerHTML}</div><span class="ep-anello" aria-hidden="true"></span>`;
  document.body.appendChild(ov);
  const box = ov.querySelector('.ep-av');
  const dx = r.left + r.width / 2 - innerWidth / 2, dy = r.top + r.height / 2 - innerHeight / 2;
  box.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${r.width / 130})` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
  setTimeout(vai, 900);
  setTimeout(() => { ov.classList.add('esce'); setTimeout(() => ov.remove(), 400); }, 1100);
}

/* ---------- azioni ---------- */
function esci() {
  stato.sessione = null; stato.profilo = null; gestisciProfili = false; salva();
  try { sessionStorage.removeItem('flusso-attiva'); } catch (e) { /* niente */ }
  if (location.hash === '#/' || location.hash === '') transizione(() => { render(); window.scrollTo(0, 0); });
  else location.hash = '#/';
  toast('Sei uscito da Lanterna. A presto!');
}
function accedi(u, ricorda = true) {
  stato.sessione = u.id_utente; stato.profilo = null; stato.ricorda = ricorda; salva();
  try { sessionStorage.setItem('flusso-attiva', '1'); } catch (e) { /* niente */ }
  location.hash = '#/chi';
}
function mostraErrore(form, msg) {
  const e = form.querySelector('.auth-err'); if (!e) return;
  e.innerHTML = msg; e.hidden = false; scuoti(form);
}
function nuovoAbbonamento(idU, idPiano, metodo) {
  const a = { id_abbonamento: prossimoId(DB.abbonamento, 'id_abbonamento'), id_utente: idU, id_piano: idPiano, data_inizio: oggiISO(), data_fine: null, stato: 'attivo', rinnovo_auto: true };
  DB.abbonamento.push(a); stato.abbonamenti.push(a);
  if (!DB.piano.find(x => x.id_piano === idPiano).prezzo_mensile) return a; // piano gratuito: nessun pagamento
  const id = prossimoId(DB.pagamento, 'id_pagamento');
  const p = { id_pagamento: id, id_abbonamento: a.id_abbonamento, data_ora: adessoISO(), importo: DB.piano.find(x => x.id_piano === idPiano).prezzo_mensile, metodo, esito: 'ok', codice_transazione: 'TX' + String(100000 + id * 7919).slice(-6) + a.id_abbonamento };
  DB.pagamento.push(p); stato.pagamenti.push(p);
  return a;
}

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-azione]'); if (!b) return;
  const a = b.dataset.azione;
  if (a === 'esci') { ev.preventDefault(); esci(); }
  else if (a === 'modifica-profilo') location.hash = '#/modifica-profilo/' + encodeURIComponent(b.dataset.p);
  else if (a === 'gestisci-profili') { gestisciProfili = !gestisciProfili; transizione(() => render()); }
  else if (a === 'elimina-profilo') {
    const nome = b.dataset.p, idU = stato.sessione;
    if (!confirm(`Eliminare il profilo «${nome}»? Si cancellano anche la sua cronologia, i voti e le playlist.`)) return;
    const via = r => !(r.id_utente === idU && r.nome_profilo === nome);
    stato.profili = stato.profili.filter(via); delete stato.immagini[chiaveImg(idU, nome)];
    DB.profilo.splice(0, DB.profilo.length, ...DB.profilo.filter(via));
    const pl = stato.playlist.filter(p => !via(p)).map(p => p.id_playlist);
    stato.riproduzione = stato.riproduzione.filter(via); stato.valuta = stato.valuta.filter(via);
    stato.playlist = stato.playlist.filter(via); stato.contiene = stato.contiene.filter(r => !pl.includes(r.id_playlist));
    salva();
    const cella = b.closest('.profilo-cella');
    if (cella && !RIDOTTO && cella.animate) cella.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.7)' }], { duration: 260, easing: 'ease-in' }).onfinish = () => render();
    else render();
    toast(`Profilo «${nome}» eliminato`);
  }
  else if (a === 'reg-piano') {
    reg.piano = +b.dataset.piano;
    document.querySelectorAll('.reg-piano').forEach(x => { const on = x === b; x.classList.toggle('scelto', on); x.setAttribute('aria-checked', on); });
  }
  else if (a === 'mostra-pw') {
    const i = b.parentElement.querySelector('input');
    const vedi = i.type === 'password'; i.type = vedi ? 'text' : 'password';
    b.textContent = vedi ? 'NASCONDI' : 'MOSTRA'; b.setAttribute('aria-label', vedi ? 'Nascondi la password' : 'Mostra la password');
  }
  else if (a === 'riempi-demo') {
    const f = b.closest('form');
    f.email.value = 'marco.rossi@example.com'; f.pw.value = PASSWORD_DEMO;
    f.querySelectorAll('input').forEach(i => i.dispatchEvent(new Event('input')));
  }
  else if (a === 'cambia-piano') {
    const idU = profiloCorr().id_utente, nuovo = +b.dataset.piano;
    const att = DB.abbonamento.find(x => x.id_utente === idU && x.stato === 'attivo');
    const nomeP = DB.piano.find(x => x.id_piano === nuovo).nome;
    if (!confirm(`Passare al piano «${nomeP}»? L'abbonamento attuale si chiude oggi (pagamento simulato).`)) return;
    if (att) { att.stato = 'cancellato'; att.data_fine = oggiISO(); att.rinnovo_auto = false; stato.chiusi[att.id_abbonamento] = att.data_fine; }
    nuovoAbbonamento(idU, nuovo, att ? (DB.pagamento.filter(p => p.id_abbonamento === att.id_abbonamento).pop()?.metodo || 'carta') : 'carta');
    salva();
    const r = b.getBoundingClientRect();
    if (typeof esplodi === 'function') esplodi(r.left + r.width / 2, r.top, ['✦', '★', '🎉'], 16);
    toast(`Ora hai il piano ${nomeP}`); render();
  }
});

// forza della password (4 tacche che si riempiono)
document.addEventListener('input', ev => {
  const i = ev.target;
  if (i.name === 'pw' && i.closest('[data-form="reg-1"]')) {
    const v = i.value;
    const punti = (v.length >= 6) + (v.length >= 10) + (/[A-Z]/.test(v) && /[a-z]/.test(v)) + (/\d/.test(v) && /[^A-Za-z0-9]/.test(v) || /\d/.test(v) && v.length >= 12);
    const f = i.closest('form');
    f.querySelectorAll('.forza i').forEach((t, k) => t.classList.toggle('on', k < (v ? Math.max(1, punti) : 0)));
    f.querySelector('.forza').dataset.livello = v ? Math.max(1, punti) : 0;
    f.querySelector('.forza-txt').textContent = !v ? 'Almeno 6 caratteri' : v.length < 6 ? 'Troppo corta' : ['', 'Debole', 'Discreta', 'Buona', 'Ottima'][Math.max(1, punti)];
  }
  if (i.closest('[data-form="nuovo-profilo"]') && i.name === 'avatar') i.closest('form').querySelector('.np-anteprima .av-emoji').textContent = i.value;
  if (i.closest('[data-form="nuovo-profilo"]') && i.name === 'pin') i.value = i.value.replace(/\D/g, '').slice(0, 4);
});
document.addEventListener('change', async ev => {
  const t = ev.target, form = t.closest('form');
  // immagine scelta dalla galleria → anteprima
  if (t.name === 'immagine' && form) {
    const av = form.querySelector('.np-anteprima');
    av.querySelector('img')?.remove();
    if (t.value !== 'emoji') av.insertAdjacentHTML('beforeend', `<img class="foto su-arte ok" src="${esc(t.value)}" alt="">`);
    if (!RIDOTTO && av.animate) av.animate([{ transform: 'scale(.82) rotate(-6deg)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  // foto caricata dal computer o dal telefono
  if (t.matches('[data-carica-foto]') && t.files[0]) {
    try {
      const url = await riduciFoto(t.files[0]);
      const cella = form.querySelector('.ga-foto'), radio = cella.querySelector('input');
      cella.classList.remove('vuota'); cella.querySelector('span, img')?.remove();
      cella.insertAdjacentHTML('beforeend', `<img src="${url}" alt="La tua foto">`);
      radio.value = url; radio.disabled = false; radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) { toast('Non riesco a leggere questa immagine: prova con una JPG o PNG'); }
    t.value = '';
  }
  if (ev.target.name === 'avatar' && ev.target.closest('[data-form="nuovo-profilo"]')) {
    const av = ev.target.closest('form').querySelector('.np-anteprima');
    av.querySelector('.av-emoji').textContent = ev.target.value;
    if (!RIDOTTO && av.animate) av.animate([{ transform: 'scale(.8) rotate(-8deg)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
});

/* ---------- invio dei moduli ---------- */
document.addEventListener('submit', async ev => {
  const f = ev.target.closest('form[data-form]'); if (!f) return;
  ev.preventDefault();
  const tipo = f.dataset.form, btn = f.querySelector('button:not([type="button"])');
  const occupato = on => { if (btn) { btn.classList.toggle('carica', on); btn.disabled = on; } };

  if (tipo === 'inizia') {
    const email = f.email.value.trim();
    if (!emailValida(email)) { scuoti(f); f.email.focus(); return; }
    reg.email = email;
    if (utenteDaEmail(email)) { location.hash = '#/accedi'; toast('Hai già un account: inserisci la password'); return; }
    location.hash = '#/registrati/1';
  }

  if (tipo === 'accedi') {
    const email = f.email.value.trim(), pw = f.pw.value;
    if (!emailValida(email)) return mostraErrore(f, 'Inserisci un indirizzo email valido.');
    if (pw.length < 4) return mostraErrore(f, 'La password deve contenere da 4 a 60 caratteri.');
    occupato(true);
    await new Promise(r => setTimeout(r, RIDOTTO ? 0 : 650)); // il tempo di "contattare il server"
    const u = utenteDaEmail(email);
    if (!u) { occupato(false); return mostraErrore(f, `Non riusciamo a trovare un account con questo indirizzo email. Riprova o <a href="#/registrati/1">crea un nuovo account</a>.`); }
    if (!(await passwordGiusta(u, pw))) { occupato(false); f.pw.value = ''; return mostraErrore(f, '<b>Password errata.</b> Riprova oppure usa un account di prova qui sotto.'); }
    reg.email = '';
    accedi(u, f.ricorda.checked);
  }

  if (tipo === 'reg-1') {
    const email = f.email.value.trim(), pw = f.pw.value;
    if (!emailValida(email)) return mostraErrore(f, 'Inserisci un indirizzo email valido.');
    if (utenteDaEmail(email)) return mostraErrore(f, `Esiste già un account con questa email. <a href="#/accedi">Accedi</a>.`);
    if (pw.length < 6 || pw.length > 60) return mostraErrore(f, 'La password deve contenere da 6 a 60 caratteri.');
    reg.email = email; reg.impronta = await impronta(email, pw);
    location.hash = '#/registrati/2';
  }

  if (tipo === 'reg-3') {
    const nome = f.nome.value.trim(), cognome = f.cognome.value.trim(), nascita = f.nascita.value;
    if (!nome || !cognome) return mostraErrore(f, 'Inserisci nome e cognome.');
    if (!nascita) return mostraErrore(f, 'Inserisci la data di nascita.');
    const anni = (Date.now() - new Date(nascita)) / 31557600000;
    if (anni < 18) return mostraErrore(f, "Per abbonarti devi essere maggiorenne: per i più piccoli c'è il profilo Bambini.");
    Object.assign(reg, { nome, cognome, nascita, paese: f.paese.value, metodo: f.metodo?.value || 'carta' });
    occupato(true);
    await new Promise(r => setTimeout(r, RIDOTTO ? 0 : 900));
    location.hash = '#/registrati/4';
  }

  if (tipo === 'reg-4') {
    const nomi = [reg.nome];
    const profili = [{ nome_profilo: reg.nome, avatar: '😎', tipo: 'standard' }];
    for (const i of [1, 2, 3, 4]) {
      const n = f['p' + i].value.trim(); if (!n) continue;
      if (nomi.some(x => x.toLowerCase() === n.toLowerCase())) return mostraErrore(f, `Ci sono due profili chiamati «${esc(n)}»: ogni profilo deve avere un nome diverso.`);
      nomi.push(n); profili.push({ nome_profilo: n, avatar: AVATAR_SCELTA[i + 1], tipo: f['b' + i].checked ? 'bambino' : 'standard' });
    }
    if (utenteDaEmail(reg.email)) return mostraErrore(f, 'Questo account esiste già.');
    const u = { id_utente: prossimoId(DB.utente, 'id_utente'), email: reg.email, password_hash: reg.impronta, nome: reg.nome, cognome: reg.cognome, data_nascita: reg.nascita, paese: reg.paese, telefono: null, data_registrazione: adessoISO() };
    DB.utente.push(u); stato.utenti.push(u);
    for (const p of profili) { const r = { id_utente: u.id_utente, ...p, lingua: 'it', pin: null }; DB.profilo.push(r); stato.profili.push(r); }
    nuovoAbbonamento(u.id_utente, reg.piano, reg.metodo);
    salva();
    Object.assign(reg, { email: '', impronta: '', nome: '', cognome: '', nascita: '' });
    const r = btn.getBoundingClientRect();
    if (typeof esplodi === 'function') { esplodi(r.left + r.width / 2, r.top, ['🎉', '✦', '★', '🍿'], 22); }
    toast(`Benvenuto su Lanterna, ${u.nome}! Account creato.`);
    setTimeout(() => accedi(u, true), RIDOTTO ? 0 : 500);
  }

  if (tipo === 'nuovo-profilo') {
    const idU = stato.sessione, nome = f.nome.value.trim(), pin = f.pin.value.trim();
    if (!nome) return mostraErrore(f, 'Inserisci un nome.');
    if (DB.profilo.some(p => p.id_utente === idU && p.nome_profilo.toLowerCase() === nome.toLowerCase())) return mostraErrore(f, 'Esiste già un profilo con questo nome.');
    if (DB.profilo.filter(p => p.id_utente === idU).length >= 5) return mostraErrore(f, 'Hai già 5 profili, il massimo per un account.');
    if (pin && !/^\d{4}$/.test(pin)) return mostraErrore(f, 'Il PIN deve avere esattamente 4 cifre.');
    const r = { id_utente: idU, nome_profilo: nome, avatar: f.avatar.value, tipo: f.bambino.checked ? 'bambino' : 'standard', lingua: 'it', pin: pin || null };
    DB.profilo.push(r); stato.profili.push(r);
    const img = f.querySelector('input[name="immagine"]:checked')?.value;
    if (img) stato.immagini[chiaveImg(idU, nome)] = img;
    salva();
    toast(`Profilo «${nome}» creato`);
    location.hash = '#/chi';
  }

  if (tipo === 'modifica-profilo') {
    const img = f.querySelector('input[name="immagine"]:checked')?.value;
    if (img) stato.immagini[chiaveImg(stato.sessione, f.dataset.p)] = img;
    salva();
    toast('Immagine del profilo aggiornata');
    location.hash = '#/chi';
  }
});
