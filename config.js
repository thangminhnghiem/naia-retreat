// Dán URL Ứng dụng web của Apps Script vào giữa hai dấu nháy (kết thúc bằng /exec).
// Để trống "" thì app chạy chế độ DEMO với khách giả.
window.NAIA_API_URL = "https://script.google.com/macros/s/AKfycbyovqLXRYBrUekoqyStSR0yDKKyhy1vG4vOzCA4KPSTpaAcN_jnYCwZ5vLi3kk5hbNjmA/exec";

// Thông báo điện thoại của app Vận hành (Firebase). Để null / "" = chưa bật (xem HUONG_DAN.md).
// Đây là mã công khai của Firebase, để trong file này được. KHÔNG dán khoá service account (.json) vào đây.
window.NAIA_FIREBASE = {
  apiKey: "AIzaSyDiUEtmZjyCXlsk3E6CK__DZxnfqiBK9eE",
  authDomain: "naia-van-hanh.firebaseapp.com",
  projectId: "naia-van-hanh",
  storageBucket: "naia-van-hanh.firebasestorage.app",
  messagingSenderId: "313907098115",
  appId: "1:313907098115:web:d3d7e7dcaef7da74029436"
};
window.NAIA_VAPID_KEY = "BFwf5goVuB2Zr2cGfi90UlTPiB5f8nl2WQEKLDdAw6j5K3wv09mEn-pU9ujtMpjHwGyic4I6AtEJaOCO_lYiQFo";    // Cloud Messaging → Web Push certificates → Key pair
