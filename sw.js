const CACHE_NAME = 'rouanet-v3';
const ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// Instala o Service Worker e salva os arquivos no cache
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting(); // Ativa o novo Service Worker imediatamente
});

// Ativa e remove versões antigas do cache
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Intercepta as requisições
self.addEventListener('fetch', (event) => {
  // 1. Não intercepta requisições para o webhook (n8n/IA)
  if (event.request.url.includes('webhook')) {
    return;
  }

  // 2. Network First para HTML e JS (garante atualizações frescas)
  if (event.request.mode === 'navigate' || event.request.url.endsWith('.html') || event.request.url.endsWith('.js')) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          // Atualiza o cache com a versão mais nova
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          return networkResponse;
        })
        .catch(() => {
          // Se a internet falhar, tenta buscar no cache
          return caches.match(event.request);
        })
    );
  } else {
    // 3. Cache First para imagens, fontes e outros assets (mais rápido)
    event.respondWith(
      caches.match(event.request).then((response) => {
        return response || fetch(event.request);
      })
    );
  }
});