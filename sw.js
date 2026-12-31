// Mi Golf: permite abrir la app sin cobertura. Al cambiar index.html basta con abrirla una vez con conexión.
var CACHE = "mi-golf-v1";
var CDN = "https://cdnjs.cloudflare.com/ajax/libs/";
var LIBS = ["react/18.2.0/umd/react.production.min.js","react-dom/18.2.0/umd/react-dom.production.min.js","xlsx/0.18.5/xlsx.full.min.js",
  "jspdf/2.5.1/jspdf.umd.min.js","jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js"].map(function(x){return CDN+x;});
var SCOPE = new URL("./", self.location.href).href;
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll([SCOPE+"index.html"].concat(LIBS)); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){return k.indexOf("mi-golf-")===0 && k!==CACHE;}).map(function(k){return caches.delete(k);}));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener("fetch", function(e){
  if (e.request.method!=="GET") return;
  var url = e.request.url.split(/[?#]/)[0];
  if (LIBS.indexOf(url)>=0) {
    e.respondWith(caches.match(url).then(function(r){ return r || fetch(e.request); }));
  } else if (url===SCOPE || url===SCOPE+"index.html") {
    // Primero la red (versión más nueva); si tarda más de 3 s o no hay, la copia guardada
    var net = fetch(e.request, {cache:"no-store"}).then(function(r){
      if (!r.ok) return r;
      var copy = r.clone();
      return caches.open(CACHE).then(function(c){ return c.put(SCOPE+"index.html", copy); }).then(function(){ return r; });
    });
    var saved = function(){ return caches.match(SCOPE+"index.html"); };
    e.respondWith(Promise.race([net, new Promise(function(ok, ko){ setTimeout(ko, 3000); })])
      .catch(function(){ return saved().then(function(r){ return r || net; }); }));
    e.waitUntil(net.catch(function(){}));
  }
});
