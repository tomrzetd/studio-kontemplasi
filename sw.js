/* Service worker: aplikasi tetap bisa dibuka tanpa internet.
   Strategi "jaringan dulu": saat online selalu memuat versi terbaru dari server, dan memakai salinan tersimpan hanya saat offline. */
const C = 'studio-kontemplasi-0.8.0';
const FILES = ['./', 'index.html', 'app.js', 'akun.js', 'identity.js', 'canvas.js', 'cbt.js', 'presensi.js', 'cbt/docx-soal.js', 'data.js', 'xlsx.js', 'engine.js', 'matrix.js', 'cp.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(FILES.map(f => fetch(new Request(f, { cache: 'reload' })).then(r => r.ok && c.put(f, r)).catch(() => { })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('studio-kontemplasi') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/ujian/') || u.pathname.includes('/ortu/')) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(e.request, cp)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
