// Modo offline: guarda os arquivos do app (nunca os registros). Ao publicar mudanças, aumente VERSION.
const VERSION = 'meu-ritmo-10';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'js/app.js', 'js/reading.js', 'js/reading-logic.js', 'js/reading-list.js', 'js/reading-lists.js', 'js/reading-api.js', 'js/speech.js', 'js/speech-content.js', 'js/money.js', 'js/period.js', 'js/fitness.js', 'js/fitness-data.js', 'js/plan.js', 'js/train-plan.js', 'js/guide.js', 'js/areas.js', 'js/evolution.js', 'js/schemas.js', 'js/calc.js', 'js/db.js', 'js/ui.js', 'js/reminders.js', 'js/phrases.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('meu-ritmo-') && x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).catch(x => { if (e.request.mode === 'navigate') return caches.match('index.html'); throw x; })));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(w => (w[0] ? w[0].focus() : self.clients.openWindow('./')))); });
