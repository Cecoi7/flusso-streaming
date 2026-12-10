// Service worker: salva l'app in cache così funziona anche offline.
const CACHE = 'lanterna-v16';
const FILES = [
  './', './index.html', './css/style.css', './css/lanterna.css',  './js/data.js', './js/youtube.js', './js/serie.js', './js/collega.js', './js/esclusivi.js', './js/sql.js', './js/pubblicita.js', './js/lingue.js', './js/arte.js', './js/app.js', './js/dati.js', './js/accesso.js', './js/miei.js', './js/effetti.js', './js/guide.js', './presentazione.html',
  './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Rete prima (così vedi sempre l'ultima versione), cache se sei offline.
// Solo per i file dell'app: video e immagini di YouTube e richieste "Range"
// vanno direttamente in rete, altrimenti lo streaming non funzionerebbe.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return;
  if (e.request.headers.has('range')) return;
  // immagini (locandine, profili): prima la cache, così alla seconda apertura compaiono all'istante
  if (new URL(e.request.url).pathname.includes('/img/')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => {
      const copia = n.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return n;
    })));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      const copia = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copia));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
