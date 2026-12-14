/* Fonctionnement hors connexion. Gardez ce fichier à côté de index.html. */
const CACHE = 'releve-v1';
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const FICHIERS = ['./', FB + 'firebase-app.js', FB + 'firebase-auth.js', FB + 'firebase-firestore.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(noms => Promise.all(noms.filter(n => n.startsWith('releve-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    /* La page : version en ligne si elle répond en 4 s (pour recevoir les mises à jour), sinon la copie */
    const reseau = fetch(req).then(async r => {
      if (!r.ok) throw new Error(r.status);
      await (await caches.open(CACHE)).put('./', r.clone());
      return r;
    });
    e.waitUntil(reseau.catch(() => {}));
    const lent = new Promise((_, non) => setTimeout(non, 4000));
    e.respondWith(Promise.race([reseau, lent])
      .catch(async () => (await caches.match('./')) || reseau));
    return;
  }
  if (req.url.startsWith(FB)) {
    e.respondWith(caches.match(req.url).then(r => r || fetch(req)));
  }
});
