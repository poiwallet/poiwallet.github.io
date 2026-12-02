/* PoiWallet service worker: offline-first app shell. Bump VERSION on every release. */
const VERSION = "poiwallet-1.5.1";
const SHELL = [
  "./", "index.html", "app.css", "app.js", "i18n.js", "apps.js", "mascot.js", "config.js", "manifest.webmanifest", "vendor/supabase.min.js",
  "vendor/bwip-js.min.js", "vendor/zxing.min.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "privacy.html"
];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("poiwallet-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // /hogen/ is a separate app with its own service worker; never cache it as PoiWallet's page.
  if (new URL(req.url).pathname.startsWith("/hogen/")) return;
  // /dice/ (ころころダイス) is a separate page too.
  if (new URL(req.url).pathname.startsWith("/dice/")) return;
  if (req.mode === "navigate") {
    // Network first for the page so updates arrive; fall back to cache offline.
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put("index.html", copy)); return r; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  })));
});
