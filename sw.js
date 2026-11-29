/* Alice in Ufa — service worker: офлайн-режим для GitHub Pages */
'use strict';

const CACHE = 'alice-ufa-v6';
const CORE = [
  './',
  './index.html',
  './css/style.css',
  './assets/fonts/fonts.css',
  './js/ufa-game.js',
  './js/ufa-data.js',
  './js/ufa-i18n.js',
  './js/art.js',
  './js/audio.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => Promise.all(CORE.map(url =>
      fetch(url).then(res => { if (res.ok) return cache.put(url, res); }).catch(() => {}))
    )).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Range-запросы (перемотка аудио/видео) не кэшируем: браузеру нужен 206.
  if (req.headers.get('range')) return;

  const networkFirst = req.mode === 'navigate' || req.destination === 'script' || req.destination === 'style';
  if (networkFirst) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.ok && res.status === 200) caches.open(CACHE).then(c => c.put(req, res.clone())).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok && res.status === 200) caches.open(CACHE).then(c => c.put(req, res.clone())).catch(() => {});
      return res;
    }).catch(() => hit))
  );
});
