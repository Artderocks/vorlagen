// Offline-Speicher. Seite und Daten kommen frisch aus dem Netz, wenn es da ist, sonst aus dem Speicher.
const CACHE = 'hv-v1';
const FILES = ['./', 'daten.bin', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
// Nur eigene alte Speicher löschen, andere Seiten teilen sich dieselbe Adresse.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('hv-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), ziel = r.mode === 'navigate' ? './' : r;
    const netz = fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(async res => { if (res.ok && !res.redirected) await c.put(ziel, res.clone()); return res; });
    netz.catch(() => {});
    const hit = await c.match(ziel, { ignoreSearch: true });
    if (!hit) return netz;
    try { const res = await Promise.race([netz, new Promise((_, no) => setTimeout(() => no(new Error('zu langsam')), 4000))]); return res.ok ? res : hit; }
    catch (x) { return hit; }
  })());
});
