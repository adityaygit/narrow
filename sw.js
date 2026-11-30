// Bump VERSION whenever any file below changes, or installed copies keep the old one.
var VERSION = 'narrow-v7';
var FILES = [
  './', 'index.html', 'app.html', 'manifest.webmanifest',
  'landing.css', 'styles.css', 'styles-ide.css',
  'js/cases.js', 'js/progress.js', 'js/app.js', 'js/landing.js',
  'js/vendor/supabase.js', 'js/config.js', 'js/sync.js', 'js/py-worker.js',
  'assets/narrow-icon.png', 'assets/narrow-wordmark.png',
  'assets/fonts/Geist-Variable.woff2', 'assets/fonts/GeistMono-Variable.woff2',
  'assets/landing/annot-hero.png', 'assets/landing/annot-hero.svg'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  // Only this site's files; Pyodide (CDN) and any API calls go straight to the network.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || fetch(e.request); }));
});
