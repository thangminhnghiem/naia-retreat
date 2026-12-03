// Dán URL Ứng dụng web của Apps Script vào giữa hai dấu nháy (kết thúc bằng /exec).
// Để trống "" thì app chạy chế độ DEMO với khách giả.
window.NAIA_API_URL = "";

// Thông báo điện thoại của app Vận hành (Firebase). Để null / "" = chưa bật (xem HUONG_DAN.md).
// Đây là mã công khai của Firebase, để trong file này được. KHÔNG dán khoá service account (.json) vào đây.
window.NAIA_FIREBASE = null;   // dán firebaseConfig: { apiKey: "...", authDomain: "...", projectId: "...", messagingSenderId: "...", appId: "..." }
window.NAIA_VAPID_KEY = "";    // Cloud Messaging → Web Push certificates → Key pair
