var CACHE = "twentyeight-hours-v2";
var ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); })
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      // Only clear old 28 Hours caches, never another app's caches on the same site.
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf("twentyeight-hours-") === 0; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var isPage = event.request.mode === "navigate";
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      var network = fetch(event.request).then(function (res) {
        // Refill the cache as files load, so it recovers if another app on the same site wiped it.
        var u = new URL(event.request.url);
        if (res && res.ok && u.origin === self.location.origin && !u.search) cache.put(event.request, res.clone());
        return res;
      });
      return cache.match(event.request).then(function (cached) {
        // The page itself loads fresh when online (so updates arrive), and from cache when offline.
        if (isPage) return network.catch(function () { return cached || cache.match("./index.html"); });
        if (cached) { network.catch(function () {}); return cached; }
        return network;
      });
    })
  );
});
