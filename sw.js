// 서비스 워커: 앱 파일을 휴대폰에 보관해 두고, 인터넷이 없어도 앱이 열리게 해요.
// 자산 데이터는 여기서 다루지 않아요(데이터는 브라우저 저장소에만 있어요).
// 앱 파일을 고친 뒤 배포할 때는 아래 버전 숫자를 하나 올려 주세요.
var VERSION = 'asset-manager-v81';
var FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon-32.png',
  './pretendard.woff2'
];

self.addEventListener('install', function (e) {
  // cache:'reload' = 새 버전을 보관할 때 브라우저에 남은 옛 파일이 섞이지 않게 서버에서 직접 받아요
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// 보관해 둔 파일로 바로 열고, 인터넷이 되면 뒤에서 새 버전으로 바꿔 둬요(다음에 열 때 적용).
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      // cache:'no-cache' = 브라우저에 남은 옛 파일 대신 항상 서버에 새 버전이 있는지 물어봐요
      var net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (res) {
        if (res && res.ok) c.put(key, res.clone());
        return res;
      }).catch(function () { return hit; });
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    });
  }));
});
