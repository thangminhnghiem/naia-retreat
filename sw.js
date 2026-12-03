// Service worker: lưu sẵn giao diện để app mở được cả khi mất mạng.
// Dữ liệu lịch KHÔNG lưu ở đây (app tự lưu bản gần nhất trong máy).
// Mỗi lần sửa app: tăng số PHIEN_BAN để điện thoại tải bản mới.
const PHIEN_BAN = 'naia-v7';
const TEP = [
  './', 'index.html', 'style.css', 'app.js', 'config.js', 'ket_noi.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'itinerary/', 'itinerary/index.html', 'itinerary/retreat.html', 'itinerary/mini.html',
  'lich.html', 'lich_thuc_te.js',
  'van-hanh/', 'van-hanh/index.html', 'van-hanh/van_hanh.js', 'van-hanh/van_hanh.css', 'van-hanh/manifest.webmanifest',
  'van-hanh/icons/icon-192.png', 'van-hanh/icons/icon-512.png', 'van-hanh/icons/apple-touch-icon.png',
];
const CDN = 'https://cdnjs.cloudflare.com/';   // thư viện xuất PNG/PDF của itinerary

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

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Thư viện CDN: dùng bản đã lưu, chưa có thì tải rồi lưu.
  if (e.request.url.startsWith(CDN)) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      const ban = r.clone(); caches.open(PHIEN_BAN).then((c) => c.put(e.request, ban)); return r;
    })));
    return;
  }
  if (url.origin !== location.origin) return;
  // Tệp của app: lấy bản mới trên mạng trước (no-cache: luôn hỏi lại máy chủ), mất mạng thì dùng bản đã lưu.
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