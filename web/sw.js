// Oui Chef! service worker: network first, so users always get the latest recipes and code,
// with a cached copy as a fallback when they're offline. Account data (Supabase) is never cached.
const CACHE = "ouichef-v1";
const SHELL = ["./", "index.html", "styles.css", "js/app.js", "js/matcher.js", "js/gear.js", "js/explore.js",
  "js/account.js", "js/gate.js", "js/config.js", "vendor/supabase.js", "data/recipes.json", "manifest.webmanifest",
  "icons/icon-192.png", "privacy.html", "terms.html"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return; // leave Supabase and fonts alone
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match("index.html")))
  );
});
