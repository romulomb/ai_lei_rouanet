// =============================================================
// Service Worker — Agente Lei Rouanet
// Intercepta chamadas para /api/chat, injeta a API Key e
// encaminha para o webhook real do n8n (URL oculta no front).
// =============================================================

const N8N_URL = "https://holyechidna-n8n.cloudfy.live/webhook/lei-rouanet-chat";
const API_KEY = "Cloudfy-Super-Secret-Token-2026"; // troque por um token forte

// ===== Ciclo de vida =====
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// ===== Fetch unificado =====
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1) Rota da API: intercepta, injeta header e faz proxy para o n8n
  if (url.pathname === '/api/chat' && event.request.method === 'POST') {
    event.respondWith(handleApiRequest(event.request));
    return;
  }

  // 2) Demais requisições: deixa a rede responder normalmente
  // (não cacheamos nada; apenas garantimos que o SW responda,
  // o que é necessário para o navegador considerar o PWA instalável)
  event.respondWith(fetch(event.request));
});

// ===== Handler da API =====
async function handleApiRequest(request) {
  try {
    const body = await request.text();

    const response = await fetch(N8N_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY
      },
      body: body
    });

    const data = await response.text();

    return new Response(data, {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Falha na comunicação com o agente." }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
}