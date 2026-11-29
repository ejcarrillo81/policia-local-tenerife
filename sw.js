'use strict';
const scope = self.registration.scope;
const prefix = 'policia-tf-' + new URL(scope).pathname + '@';
const cacheName = prefix + 'network-first-v4-1-ui';
const urlFor = path => new URL(path, scope).href;
const home = urlFor('index.html');
const optional = ['manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'];
const assets = [home, ...optional.map(urlFor)];

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  // The actual application is essential; missing icons must not block offline study.
  await cache.add(new Request(home, {cache:'reload'}));
  await Promise.allSettled(optional.map(path => cache.add(new Request(urlFor(path), {cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
  await self.clients.claim();
})()));
async function freshOrSaved(key, html) {
  const cache = await caches.open(cacheName);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const response = await fetch(key, {cache:'no-cache', signal:controller.signal});
    if (!response.ok || (html && !(response.headers.get('content-type') || '').includes('text/html'))) throw new Error('Invalid response');
    // Finish copying the response before serving it, even when the network is slow.
    try { await cache.put(key, response.clone()); } catch (_) {}
    return response;
  } catch (_) {
    const saved = await cache.match(key);
    if (saved) return saved;
    return new Response(html ? 'No hay una copia guardada. Abre la aplicación con conexión y vuelve a intentarlo.' : 'Archivo no disponible sin conexión.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  } finally { clearTimeout(timeout); }
}
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url); url.search=''; url.hash='';
  if (req.mode === 'navigate' && (url.href === scope || url.href === home)) {
    event.respondWith(freshOrSaved(home, true));
  } else if (assets.includes(url.href)) {
    event.respondWith(freshOrSaved(url.href, url.href === home));
  }
});
