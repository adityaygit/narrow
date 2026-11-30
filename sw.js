// Bump VERSION whenever any file below changes, or installed copies keep the old one.
// tests/sw.test.js checks that every file the pages load is listed here.
var VERSION = 'narrow-v9';
var FILES = [
  './', 'index.html', 'app.html', 'manifest.webmanifest',
  'base.css', 'components.css', 'landing.css',
  'css/app-shell.css', 'css/library.css', 'css/progress.css', 'css/intro.css', 'css/workspace.css',
  'css/tests.css', 'css/fix.css', 'css/panes.css', 'css/summary.css', 'css/tour.css', 'css/python.css',
  'js/theme.js', 'js/cases.js', 'js/progress.js', 'js/landing.js', 'js/py-worker.js',
  'js/app/core.js', 'js/app/views-library.js', 'js/app/views-progress.js', 'js/app/views-intro.js',
  'js/app/views-workspace.js', 'js/app/views-tests.js', 'js/app/views-fix.js', 'js/app/views-panes.js',
  'js/app/views-summary.js', 'js/app/views-python.js', 'js/app/keyboard.js', 'js/app/tour.js', 'js/app/boot.js',
  'assets/narrow-icon.png', 'assets/narrow-wordmark.png',
  'assets/fonts/Geist-Variable.woff2', 'assets/fonts/GeistMono-Variable.woff2',
  'assets/landing/annot-hero.png'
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

if (typeof module !== 'undefined') module.exports = { FILES: FILES };
