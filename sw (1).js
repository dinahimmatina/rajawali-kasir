// Rajawali Motor - service worker (agar aplikasi bisa dibuka tanpa internet)
var VERSI = 'rjw-offline-2026-11-offline-1';
var SHELL = ['./index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var CDN = [
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2",
  "https://cdn.jsdelivr.net/npm/chart.js",
  "https://unpkg.com/html5-qrcode",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js",
  "https://cdn.jsdelivr.net/npm/sweetalert2@11",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-regular-400.woff2",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2"
];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    var c = await caches.open(VERSI);
    await Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () {}); }));
    await Promise.all(CDN.map(async function (u) {
      try { var r = await fetch(u); if (r && r.ok) { await c.put(u, r); return; } } catch (err) {}
      try { var r2 = await fetch(u, { mode: 'no-cors' }); await c.put(u, r2); } catch (err2) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var nama = await caches.keys();
    await Promise.all(nama.filter(function (n) { return n.indexOf('rjw-offline-') === 0 && n !== VERSI; }).map(function (n) { return caches.delete(n); }));
    await self.clients.claim();
  })());
});

async function segarkan(req, kunci) {
  try {
    var r = await fetch(req, { cache: 'no-cache' });
    if (r && r.ok) { var c = await caches.open(VERSI); await c.put(kunci || req, r.clone()); }
  } catch (err) {}
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  // Membuka aplikasi: selalu dari salinan di HP, lalu diam-diam dicek versi terbaru
  if (req.mode === 'navigate') {
    e.respondWith((async function () {
      var shell = await caches.match('./index.html');
      if (shell) { e.waitUntil(segarkan(new Request('./index.html'), './index.html')); return shell; }
      try { return await fetch(req); } catch (err) { return new Response('Belum ada salinan aplikasi. Buka sekali dengan internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
    })());
    return;
  }

  e.respondWith((async function () {
    var hit = await caches.match(req);
    if (hit) {
      if (url.origin === self.location.origin) e.waitUntil(segarkan(req));
      return hit;
    }
    try {
      var res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) { var c = await caches.open(VERSI); c.put(req, res.clone()); }
      return res;
    } catch (err) {
      throw err;
    }
  })());
});
