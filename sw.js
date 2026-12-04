const cacheName = 'ra-life-lab-v2.4.2';
const assets = ['./', './index.html', './style.css?v=2.4.2', './app.js?v=2.4.2', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets.map(asset=>new Request(new URL(asset,self.registration.scope),{cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ra-life-lab-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  const url = new URL(event.request.url);
  if (!assets.some(asset => new URL(asset, self.registration.scope).href === url.href) && event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request,{cache:'no-store'}).catch(async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(event.request)) || (event.request.mode === 'navigate' ? await cache.match('./index.html') : Response.error());
  }));
});
