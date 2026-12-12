/* Promoção Relâmpago — service worker simples para instalar como app (PWA).
   Cacheia só a casca do site. NUNCA cacheia a API (/actions, /api) nem
   requisições para outro domínio (API no Render, Mercado Pago, lojas). */
const CACHE = 'promocao-relampago-v1';
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return; // POST /actions etc.: rede, sem cache

  const url = new URL(request.url);
  // API e qualquer outro domínio: sempre rede, nunca cache.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/actions') || url.pathname.startsWith('/api')) return;

  // Navegação: rede primeiro (pega a versão nova), casca em cache se offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put('/index.html', copy));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Arquivos do próprio site (JS/CSS com hash, ícones, manifest):
  // cache primeiro, rede como reserva, guardando o que baixar.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return res;
      });
    })
  );
});
