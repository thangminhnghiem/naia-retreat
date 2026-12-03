// Service worker: lưu sẵn giao diện để app mở được cả khi mất mạng.
// Dữ liệu lịch KHÔNG lưu ở đây (app tự lưu bản gần nhất trong máy).
// Mỗi lần sửa app: tăng số PHIEN_BAN để điện thoại tải bản mới.
const PHIEN_BAN = 'naia-v4';
const TEP = [
  './', 'index.html', 'style.css', 'app.js', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(PHIEN_BAN).then((c) => c.addAll(TEP.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== PHIEN_BAN).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Tệp của app: lấy bản mới trên mạng trước, mất mạng thì dùng bản đã lưu.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // no-cache: luôn hỏi lại máy chủ (tránh trình duyệt giữ config.js / app.js cũ tới 10 phút).
  const layMoi = e.request.mode === 'navigate' ? fetch(e.request) : fetch(e.request.url, { cache: 'no-cache' });
  e.respondWith(
    layMoi
      .then((r) => {
        const ban = r.clone();
        caches.open(PHIEN_BAN).then((c) => c.put(e.request, ban));
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
