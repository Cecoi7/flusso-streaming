// Lanterna — pubblicità per i piani "con pubblicità".
// Sono spot televisivi veri degli anni '50-'70, di pubblico dominio, presi dall'Internet Archive
// (raccolte "Classic TV Commercials" e Prelinger). Prima del film parte 1 spot (piano Base) o 2 spot (piano Gratis):
// si vede il conto alla rovescia e non si possono saltare, come nelle app di streaming con pubblicità.

const PUBBLICITA = [
  { id: 'Coke_Commercial', file: 'Coke_Commercial_512kb.mp4', marca: 'Coca-Cola', anno: 1954 },
  { id: '1977CocaColaCokeAddsLife', file: '1977 Coca-Cola (Coke Adds Life).mp4', marca: 'Coca-Cola', anno: 1977 },
  { id: 'KelloggsSugarFrostedFlakesCereal1976', file: "Kellogg's Sugar Frosted Flakes Cereal (1976).mp4", marca: "Kellogg's Frosted Flakes", anno: 1976 },
  { id: '1960KelloggsOKsCerealWithYogiBear', file: "1960 Kellogg's OK's Cereal with Yogi Bear.mp4", marca: "Kellogg's OK's", anno: 1960 },
  { id: '1955FlyingSupermanFromKelloggsCornFlakes', file: "1955 Flying Superman from Kellogg's Corn Flakes.mp4", marca: "Kellogg's Corn Flakes", anno: 1955 },
  { id: 'QuispCerealTelevisionCommercial1966', file: 'Quisp_1966_512kb.mp4', marca: 'Quisp', anno: 1966 },
  { id: 'idealcountdown', file: 'toycommercial002_512kb.mp4', marca: 'Ideal Toys', anno: 1962 },
  { id: 'deluxemeninspace', file: 'toycomercial001_512kb.mp4', marca: 'Deluxe Reading', anno: 1960 },
  { id: 'ShastaSodaCommercial-Frankenstein', file: 'Commercial-ShastaFrankenstein_512kb.mp4', marca: 'Shasta', anno: 1960 },
  { id: '1977AlmondJoyMounds', file: '1977 Almond Joy Mounds.mp4', marca: 'Almond Joy', anno: 1977 },
  { id: 'GE_Dish_Washer', file: 'GE_Dish-Washer_512kb.mp4', marca: 'General Electric', anno: 1952 },
  { id: 'Chevrolet_Commercial_1956', file: 'Chevrolet1956_512kb.mp4', marca: 'Chevrolet', anno: 1956 },
  { id: 'DeSoto5', file: 'DeSoto5_512kb.mp4', marca: 'DeSoto', anno: 1955 },
  { id: 'UNIVAC-AD-2', file: 'UNIVAC2_512kb.mp4', marca: 'UNIVAC', anno: 1956 },
];
const PUB_MAX_SEC = 30; // ogni spot dura al massimo 30 secondi

// quanti spot prima del film per il piano dell'utente (0 = niente pubblicità)
function spotPerPiano(idUtente) {
  const p = typeof pianoAttivo === 'function' ? pianoAttivo(idUtente) : null;
  if (!p || !p.pubblicita) return 0;
  return p.prezzo_mensile === 0 ? 2 : 1;
}
function scegliSpot(n) {
  const lista = [...PUBBLICITA];
  for (let i = lista.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [lista[i], lista[j]] = [lista[j], lista[i]]; }
  return lista.slice(0, n);
}

// Riproduce gli spot nel video del player, poi chiama fine(). Mostra "Pubblicità · 1 di 2 · 0:24".
function riproduciPubblicita(v, spot, fine) {
  const box = document.getElementById('pl-pub');
  let i = 0, finito = false;
  const chiudi = () => {
    if (finito) return; finito = true;
    v.removeEventListener('timeupdate', aggiorna); v.removeEventListener('ended', prossimo); v.removeEventListener('error', prossimo);
    box?.classList.add('esce'); setTimeout(() => box?.remove(), 300);
    fine();
  };
  const durata = () => Math.min(PUB_MAX_SEC, isFinite(v.duration) && v.duration ? v.duration : PUB_MAX_SEC);
  const restanti = () => {
    let s = Math.max(0, durata() - v.currentTime);
    for (let k = i + 1; k < spot.length; k++) s += PUB_MAX_SEC;
    return Math.ceil(s);
  };
  function aggiorna() {
    if (!box) return;
    const r = restanti();
    box.querySelector('.pub-n').textContent = spot.length > 1 ? `${i + 1} di ${spot.length}` : '';
    box.querySelector('.pub-t').textContent = `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
    box.querySelector('.pub-barra i').style.transform = `scaleX(${Math.min(1, v.currentTime / durata())})`;
    if (v.currentTime >= PUB_MAX_SEC) prossimo();
  }
  function prossimo() {
    i++;
    if (i >= spot.length) { chiudi(); return; }
    avvia();
  }
  function avvia() {
    const s = spot[i];
    box.querySelector('.pub-marca').textContent = `${s.marca} · ${s.anno}`;
    box.querySelector('.pub-barra i').style.transform = 'scaleX(0)';
    v.src = DB.urlVideo(s.id, s.file);
    v.play().catch(() => {});
  }
  v.controls = false;
  v.addEventListener('timeupdate', aggiorna);
  v.addEventListener('ended', prossimo);
  v.addEventListener('error', prossimo); // se uno spot non si carica si passa oltre
  avvia();
}
