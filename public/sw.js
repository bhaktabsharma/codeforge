// Offline cache. Pages come from the network first; built files and language runtimes are cached on first use.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `codeforge-${VERSION}`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('codeforge-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const fresh = async () => {
    const response = await fetch(request);
    if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
    return response;
  };
  if (request.mode === 'navigate') event.respondWith(fresh().catch(() => caches.match(request, { ignoreSearch: true })));
  else event.respondWith(caches.match(request).then((hit) => hit || fresh()));
});
