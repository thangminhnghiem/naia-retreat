// Service worker: lưu sẵn giao diện để app mở được cả khi mất mạng.
// Dữ liệu lịch KHÔNG lưu ở đây (app tự lưu bản gần nhất trong máy).
// Mỗi lần sửa app: tăng số PHIEN_BAN để điện thoại tải bản mới.
const PHIEN_BAN = 'naia-v44';
const TEP = [
  './', 'index.html', 'style.css', 'app.js', 'config.js', 'ket_noi.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'itinerary/', 'itinerary/index.html', 'itinerary/retreat.html', 'itinerary/mini.html',
  'lich.html', 'lich_thuc_te.js', 'ngay.html', 'lich_ngay.js',
  'van-hanh/', 'van-hanh/index.html', 'van-hanh/van_hanh.js', 'van-hanh/van_hanh.css', 'van-hanh/manifest.webmanifest',
  'fonts/BeVietnamPro-400-latin.woff2', 'fonts/BeVietnamPro-400-vietnamese.woff2', 'fonts/BeVietnamPro-500-latin.woff2', 'fonts/BeVietnamPro-500-vietnamese.woff2', 'fonts/BeVietnamPro-600-latin.woff2', 'fonts/BeVietnamPro-600-vietnamese.woff2', 'fonts/BeVietnamPro-700-latin.woff2', 'fonts/BeVietnamPro-700-vietnamese.woff2', 'fonts/Fraunces-600-latin.woff2', 'fonts/Fraunces-600-vietnamese.woff2',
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
// ---------- Thông báo điện thoại (app Vận hành) ----------
// Apps Script gửi qua Firebase dạng { data: { title, body, url, tag } }.
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (x) { p = { data: { body: e.data ? e.data.text() : '' } }; }
  const d = Object.assign({}, p.notification || {}, p.data || {});
  const goc = self.registration.scope;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'Naia Vận hành', {
      body: d.body || 'Lịch có thay đổi.',
      tag: d.tag || 'naia',
      renotify: true,
      icon: new URL('van-hanh/icons/icon-192.png', goc).href,
      badge: new URL('van-hanh/icons/icon-192.png', goc).href,
      data: { url: new URL(d.url || 'van-hanh/?man=thay-doi', goc).href },
    }),
    // App đang mở thì tải lại dữ liệu ngay.
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ds) => ds.forEach((c) => c.postMessage({ loai: 'thay-doi' }))),
  ]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || new URL('van-hanh/', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ds) => {
    const c = ds.find((x) => x.url.includes('/van-hanh/'));
    if (c) { c.postMessage({ loai: 'mo-thay-doi' }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
