/* Fonctionnement hors connexion. Gardez ce fichier à côté de index.html. */
const CACHE = 'releve-v2';
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const FICHIERS = ['./', FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];

const IMAGES = ['bg.jpg', 'cover.jpg', 'icon-192.png'].map(f => new URL(f, self.location).href);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS).then(() => Promise.all(IMAGES.map(u => c.add(u).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('releve-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate' && new URL(req.url).pathname === new URL('./', self.location).pathname
      || req.mode === 'navigate' && req.url.split('?')[0].endsWith('index.html')) {
    /* La copie du téléphone s'affiche tout de suite ; la mise à jour se télécharge en arrière-plan
       et sera visible à l'ouverture suivante. */
    const reseau = fetch(req.url, { cache: 'no-cache' }).then(async r => {
      if (!r.ok) throw new Error(r.status);
      await (await caches.open(CACHE)).put('./', r.clone());
      return r;
    });
    e.waitUntil(reseau.catch(() => {}));
    e.respondWith(caches.match('./').then(c => c || reseau));
    return;
  }
  if (IMAGES.includes(req.url)) {
    e.respondWith(caches.match(req.url).then(r => r || fetch(req)));
    return;
  }
  if (req.url.startsWith(FB)) {
    e.respondWith(caches.match(req.url).then(r => r || fetch(req)));
  }
});
