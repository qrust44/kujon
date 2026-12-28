// Offline kopie. Při každé změně souborů zvýšit verzi (hlídá tools/check.py).
const V = 'kujon-2.4';
const CORE = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icon.svg', 'js/intro.js', 'js/app.js', 'js/core.js', 'js/run.js', 'js/streak.js', 'js/ui.js', 'js/props.js', 'js/i18n.js', 'js/share.js', 'js/en.js', 'js/store.js', 'js/files.js', 'js/ai.js', 'js/blot.js', 'js/pose.js', 'js/sample.js', 'js/table.js', 'js/cal.js', 'js/say.js', 'js/pics.js', 'js/support.js', 'icons/hrot-star.svg', 'vendor/ts-fsrs.umd.js', 'vendor/fflate.umd.js', 'vendor/pdf.js', 'vendor/pdf.worker.js', 'fonts/kujon-display.woff2', 'fonts/recursive-casual-latin.woff2', 'fonts/recursive-casual-latin-ext.woff2', 'fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2', 'fonts/atkinson-hyperlegible-next-latin-ext-wght-normal.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon-2.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('kujon-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(V).then(async c => await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
