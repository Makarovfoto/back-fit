// Offline-first Service Worker for Спина и Кор PWA
const CACHE_NAME = 'backfit-pwa-v5';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.json',
  './js/app.js',
  './js/exercises.js',
  './js/voice-cues.js',
  './js/facts.js',
  './js/facts-durations.js',
  './js/rewards.js',
  './js/avatar.js',
  './js/audio.js',
  './js/timer.js',
  './js/tabata.js',
  './js/storage.js',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './assets/cat-cow.webp',
  './assets/figure-four.webp',
  './assets/pelvic-tilt.webp',
  './assets/glute-bridge.webp',
  './assets/crunches.webp',
  './assets/dead-bug.webp',
  './assets/bird-dog.webp',
  './assets/forearm-plank.webp',
  './assets/side-plank.webp',
  './assets/hip-flexor-lunge.webp',
  './assets/child-pose.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate' || event.request.destination === 'document') {
            return caches.match('./index.html');
          }
          return Response.error();
        });
    })
  );
});
