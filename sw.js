// Offline support: caches the whole app on first visit.
// >>> Bump this every time you change any file, so phones pick up the update. <<<
const CACHE_VERSION = "tereo-v1";

const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "css/app.css",
  "js/app.js",
  "js/content.js",
  "js/srs.js",
  "js/store.js",
  "js/audio.js",
  "js/util.js",
  "js/views/home.js",
  "js/views/flashcards.js",
  "js/views/drills.js",
  "js/views/settings.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first, fall back to the network; page navigations fall back to index.html.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(e.request).catch(() =>
          e.request.mode === "navigate" ? caches.match("index.html") : Response.error()
        )
    )
  );
});
