const CACHE_NAME = 'importaplus-admin-shell-v1';
const STATIC_ASSETS = [
  '/admin-manifest.webmanifest',
  '/admin-icons/icon-180.png',
  '/admin-icons/icon-192.png',
  '/admin-icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('importaplus-admin-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Nunca cachear endpoints /api/ para garantizar datos siempre frescos de Supabase
  if (url.pathname.startsWith('/api/')) return;

  // Para assets estáticos del shell PWA, cache-first con actualización en red
  if (url.pathname.startsWith('/admin-icons/') || url.pathname === '/admin-manifest.webmanifest') {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req))
    );
    return;
  }

  // Navegación /admin: network-first con fallback limpio si no hay red
  if (req.mode === 'navigate' && url.pathname.startsWith('/admin')) {
    event.respondWith(
      fetch(req).catch(() =>
        new Response(
          `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>IMPORTA+ Admin · Sin conexión</title><style>body{font-family:Inter,system-ui,sans-serif;background:#F5F5F7;color:#1D1D1F;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px}.card{background:#fff;border:1px solid #E5E7EB;border-radius:18px;padding:32px;max-width:420px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.06)}h1{margin:0 0 8px;color:#530618;font-size:20px}p{margin:0 0 20px;color:#6E6E73;font-size:14px;line-height:1.5}button{background:#530618;color:#fff;border:none;border-radius:10px;padding:10px 20px;font-weight:600;cursor:pointer}</style></head><body><div class="card"><h1>IMPORTA+ Admin</h1><p>No hay conexión a Internet en este momento para conectar con Supabase Cloud.</p><button onclick="location.reload()">Reintentar</button></div></body></html>`,
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
      )
    );
  }
});
