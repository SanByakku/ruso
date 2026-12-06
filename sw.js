/* Entrenador de ruso: funciona sin conexión.
   La página se pide primero a la red (para recibir mejoras) y, si no hay red, sale de la copia guardada. */
var CACHE = "ruso-v10";
var FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function fromNetwork(req, ms) {
  return new Promise(function (ok, ko) {
    var t = setTimeout(ko, ms);
    fetch(req, { cache: "no-cache" }).then(function (r) { clearTimeout(t); r && r.ok ? ok(r) : ko(); }, function () { clearTimeout(t); ko(); });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  var isPage = /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (isPage) {
    /* red primero (3 s), guardando la copia; sin red, la copia */
    e.respondWith(fromNetwork(req, 3000).then(function (r) {
      var copy = r.clone();
      caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
      return r;
    }).catch(function () {
      return caches.match("./index.html").then(function (r) { return r || caches.match("./"); });
    }));
    return;
  }
  /* iconos y manifiesto: copia guardada primero */
  e.respondWith(caches.match(req).then(function (r) { return r || fetch(req); }));
});
