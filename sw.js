/* Cache only the public application shell; never cache private API responses. */
const CACHE_PREFIX = 'sima-nh-shell-';
const CACHE_NAME = CACHE_PREFIX + '2027-01-01-v42-academic-profile-rc1';
const ROOT = new URL('./', self.location.href);
const ASSETS = [
  './', './index.html', './config.js', './manifest.webmanifest',
  './js/animations.js', './css/animations.css',
  './css/edu-ui.css', './css/login.css', './css/v42-academic-profile.css', './js/edu-ui.js',
  './css/clock-watermark.css', './css/sidebar-collapse.css', './js/sidebar-collapse.js', './js/clock-watermark.js',
  './icons/logo%20yayasan.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'
].map(path => new URL(path, ROOT).href);
const PATHS = new Set(ASSETS.map(url => new URL(url).pathname));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(names => Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin || !PATHS.has(url.pathname) || url.search) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response.ok && (response.type === 'basic' || response.type === 'default')) {
        try { await cache.put(request, response.clone()); } catch {}
      }
      return response;
    } catch {
      const saved = await cache.match(request);
      if (saved) return saved;
      if (request.mode === 'navigate') {
        const shell = await cache.match(new URL('./index.html', ROOT).href);
        if (shell) return shell;
      }
      return new Response('Aplikasi belum tersimpan di perangkat. Sambungkan internet dan buka SIMA NH kembali.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
