// Icon dùng chung 2 app (bộ Framework7 Icons, MIT, cùng bộ với thanh dưới). Thay cho ký tự › ‹ ✓ + × 🔗 ↻. Nạp trước mọi file khác.
window.NaiaIc = (function () {
  const v = (ten, d) => '<svg class="ve sf i-' + ten + '" viewBox="0 0 56 56" aria-hidden="true">' + d + '</svg>';
  return {
    phai: v('phai', '<path d="M18.695 48.367c.586 0 1.102-.234 1.524-.633L38.78 29.57c.446-.445.68-.984.68-1.57c0-.61-.234-1.172-.68-1.57L20.22 8.289a2.07 2.07 0 0 0-1.524-.656a2.12 2.12 0 0 0-2.156 2.156c0 .563.258 1.125.633 1.524L34.21 28L17.17 44.688c-.374.398-.632.937-.632 1.523c0 1.219.938 2.156 2.156 2.156"/>'),
    trai: v('trai', '<path d="M35.805 47.723c.398.398.914.633 1.523.633c1.219 0 2.133-.915 2.133-2.133c0-.586-.234-1.125-.61-1.524L21.79 28.012l17.063-16.688c.375-.398.609-.96.609-1.523c0-1.219-.914-2.157-2.133-2.157c-.61 0-1.125.235-1.523.633L17.242 26.441c-.445.375-.703.961-.703 1.57c0 .587.258 1.126.703 1.571Z"/>'),
    duoi: v('duoi', '<path d="M28 39.46a2.1 2.1 0 0 0 1.57-.679l18.164-18.586a2.1 2.1 0 0 0 .633-1.5a2.12 2.12 0 0 0-2.156-2.156a2.27 2.27 0 0 0-1.523.61L28 34.21L11.313 17.148a2.23 2.23 0 0 0-1.524-.609a2.12 2.12 0 0 0-2.156 2.156c0 .586.234 1.102.633 1.524L26.43 38.78c.445.446.96.68 1.57.68"/>'),
    them: v('them', '<path d="M27.988 47.734c1.149 0 2.11-.914 2.11-2.039V30.11h15.14c1.125 0 2.11-.96 2.11-2.109c0-1.148-.985-2.086-2.11-2.086h-15.14v-15.61c0-1.124-.961-2.038-2.11-2.038c-1.148 0-2.086.914-2.086 2.039v15.61h-15.14c-1.125 0-2.11.937-2.11 2.085s.985 2.11 2.11 2.11h15.14v15.585c0 1.125.938 2.04 2.086 2.04"/>'),
    dung: v('dung', '<path d="m45.646 14.646l.708.708a2 2 0 0 1 0 2.828l-22.94 22.94a2 2 0 0 1-2.828 0l-9.94-9.94a2 2 0 0 1 0-2.828l.708-.708a2 2 0 0 1 2.828 0l6.404 6.404a2 2 0 0 0 2.828 0l19.404-19.404a2 2 0 0 1 2.828 0"/>'),
    lienket: v('lienket', '<path d="m27.707 37.656l3.117-3.164c-3.093-.234-5.109-1.172-6.632-2.695c-4.102-4.102-4.079-9.914-.024-13.969l7.64-7.64c4.102-4.079 9.868-4.102 13.946 0c4.125 4.101 4.078 9.89.024 13.945l-4.594 4.594c.656 1.5.797 3.234.562 4.757l6.867-6.867c5.626-5.625 5.672-13.57-.023-19.265s-13.64-5.649-19.266-.024l-7.992 8.016c-5.625 5.625-5.672 13.594.024 19.265c1.476 1.477 3.351 2.532 6.351 3.047m.586-19.312l-3.117 3.164c3.094.258 5.11 1.172 6.633 2.695c4.101 4.102 4.078 9.914.023 13.969l-7.664 7.64c-4.078 4.079-9.867 4.102-13.945.024c-4.102-4.125-4.078-9.89 0-13.969l4.593-4.594c-.656-1.476-.82-3.234-.585-4.757l-6.868 6.867c-5.601 5.625-5.648 13.594.024 19.265c5.695 5.696 13.664 5.649 19.266.047l8.015-8.039c5.625-5.625 5.672-13.593-.023-19.265c-1.477-1.477-3.352-2.532-6.352-3.047"/>'),
    doi: v('doi', '<path d="M53.949 26.303h-3.087c-1.24-11.47-11.11-20.597-22.873-20.597c-6.851 0-13.07 3.11-17.307 8c-.857.97-.722 2.163.157 2.794c.902.631 1.96.429 2.705-.405a19.12 19.12 0 0 1 14.445-6.558a19.074 19.074 0 0 1 18.997 16.766h-3.358c-1.6 0-2.028 1.082-1.15 2.321l5.026 7.189c.721 1.037 1.803 1.06 2.547 0l5.047-7.166c.902-1.262.474-2.344-1.149-2.344m-51.898 4.8h3.087c1.24 11.47 11.11 20.575 22.85 20.575c6.896 0 13.116-3.133 17.353-8c.811-.97.698-2.186-.158-2.817c-.901-.631-1.96-.406-2.704.428c-3.47 4.034-8.654 6.558-14.49 6.558A19.05 19.05 0 0 1 9.014 31.103h3.358c1.6 0 2.028-1.104 1.15-2.32l-5.049-7.19c-.72-1.036-1.78-1.059-2.524 0L.901 28.76C0 30 .428 31.104 2.051 31.104"/>'),
    xoa: v('xoa', '<path d="M10.023 43.023c-.796.797-.82 2.157 0 2.954c.82.796 2.157.796 2.977 0l15-15l15 15c.797.796 2.156.82 2.977 0c.796-.82.796-2.157 0-2.954L30.953 28l15.024-15c.796-.797.82-2.156 0-2.953c-.844-.82-2.18-.82-2.977 0l-15 15l-15-15c-.82-.82-2.18-.844-2.977 0c-.796.82-.796 2.156 0 2.953l15 15Z"/>'),
    ngay: v('ngay', '<path d="M11.992 49.574h32.016c4.899 0 7.36-2.437 7.36-7.265V13.69c0-4.828-2.461-7.265-7.36-7.265H11.992c-4.875 0-7.36 2.414-7.36 7.265v28.62c0 4.851 2.485 7.265 7.36 7.265m-.328-3.773c-2.086 0-3.258-1.102-3.258-3.282V20.419c0-2.156 1.172-3.281 3.258-3.281h32.649c2.085 0 3.28 1.125 3.28 3.281V42.52c0 2.18-1.195 3.28-3.28 3.28Zm11.742-20.25h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.281-1.078-1.102-1.078h-1.383c-.82 0-1.078.258-1.078 1.078v1.383c0 .82.258 1.055 1.078 1.055m7.805 0h1.36c.843 0 1.101-.235 1.101-1.055v-1.383c0-.82-.258-1.078-1.102-1.078h-1.359c-.82 0-1.101.258-1.101 1.078v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.078-1.102-1.078h-1.383c-.82 0-1.101.258-1.101 1.078v1.383c0 .82.281 1.055 1.101 1.055m-23.367 7.664h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.281-1.054-1.102-1.054h-1.383c-.82 0-1.078.234-1.078 1.054v1.383c0 .82.258 1.055 1.078 1.055m7.805 0h1.36c.843 0 1.101-.235 1.101-1.055v-1.383c0-.82-.258-1.054-1.102-1.054h-1.359c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.281 1.055 1.101 1.055m-23.367 7.687h1.383c.82 0 1.102-.258 1.102-1.078v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.078 1.101 1.078m7.781 0h1.383c.82 0 1.102-.258 1.102-1.078v-1.383c0-.82-.281-1.054-1.102-1.054h-1.383c-.82 0-1.078.234-1.078 1.054v1.383c0 .82.258 1.078 1.078 1.078m7.805 0h1.36c.843 0 1.101-.258 1.101-1.078v-1.383c0-.82-.258-1.054-1.102-1.054h-1.359c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.078 1.101 1.078"/>'),
    bl: v('bl', '<path d="M16.586 52.246c1.172 0 1.969-.61 3.375-1.875l8.11-7.195h15.023c6.984 0 10.734-3.867 10.734-10.735V14.488c0-6.867-3.75-10.734-10.734-10.734H12.906c-6.96 0-10.734 3.844-10.734 10.734v17.953c0 6.891 3.773 10.735 10.734 10.735h1.125v6.093c0 1.805.938 2.977 2.555 2.977m.96-4.289V41.16c0-1.265-.468-1.758-1.757-1.758h-2.86c-4.757 0-6.984-2.414-6.984-6.984v-17.93c0-4.57 2.227-6.96 6.985-6.96h30.164c4.734 0 6.96 2.39 6.96 6.96v17.93c0 4.57-2.226 6.984-6.96 6.984H27.906c-1.289 0-1.968.188-2.86 1.102Z"/>'),
    chuong: v('chuong', '<path d="M9.426 43.75h23.601c-.164 3.164-2.203 5.18-5.015 5.18c-2.836 0-4.852-2.016-5.04-5.18h-3.656c.188 4.5 3.727 8.46 8.696 8.46c4.945 0 8.484-3.96 8.672-8.46h9.89c2.227 0 3.54-1.148 3.54-2.836c0-2.344-2.368-4.453-4.407-6.539c-1.547-1.617-1.969-4.945-2.133-7.64c-.187-9.235-2.554-15.212-8.812-17.462c-.774-3.046-3.305-5.484-6.75-5.484c-3.47 0-5.977 2.438-6.774 5.484c-6.234 2.25-8.625 8.227-8.789 17.461c-.187 2.696-.586 6.024-2.156 7.641c-2.016 2.086-4.406 4.195-4.406 6.54c0 1.687 1.336 2.835 3.539 2.835m1.031-3.54v-.28c.422-.703 1.805-2.063 3.047-3.446c1.664-1.875 2.46-4.875 2.672-9.468c.187-10.22 3.234-13.5 7.265-14.578c.586-.141.891-.446.914-1.032c.094-2.46 1.477-4.172 3.657-4.172c2.156 0 3.562 1.711 3.633 4.172c.023.586.351.89.937 1.031c4.008 1.079 7.055 4.36 7.266 14.579c.187 4.593.984 7.593 2.672 9.468c1.218 1.383 2.624 2.743 3.046 3.446v.28Z"/>'),
    chuongtat: v('chuongtat', '<path d="m39.942 33.79l8.39 8.577a2.64 2.64 0 0 0 .586-1.687c0-1.875-1.945-3.633-3.633-5.32c-1.922-2.157-2.625-4.477-2.742-7.829c-.117-9.96-2.602-15.984-8.883-18.258c-.867-3.28-3.515-5.484-6.75-5.484c-3.258 0-5.883 2.203-6.773 5.484c-1.266.422-2.344 1.008-3.281 1.758l2.695 2.742c.844-.585 1.781-1.078 2.789-1.335c.586-.165.89-.446.914-1.032c.094-2.46 1.477-4.172 3.656-4.172c2.133 0 3.563 1.711 3.633 4.172c.024.586.352.89.938 1.031c4.101 1.032 7.172 4.5 7.335 15.188c.118 2.86.352 4.594 1.125 6.164m8.015 17.413a1.81 1.81 0 0 0 2.555 0c.703-.68.703-1.851 0-2.555L9.285 7.468a1.84 1.84 0 0 0-2.578 0c-.68.68-.68 1.852 0 2.555ZM8.324 43.75h23.602c-.164 3.164-2.203 5.18-5.016 5.18c-2.836 0-4.851-2.016-5.039-5.18h-3.656c.188 4.5 3.727 8.46 8.695 8.46c4.782 0 8.25-3.702 8.625-8.038l-.422-.422h1.524l-3.54-3.54H9.357v-.28c.421-.703 1.804-2.063 3.047-3.446c1.663-1.875 2.46-4.875 2.671-9.468a40 40 0 0 1 .352-4.477l-3.281-3.281c-.492 2.18-.75 4.664-.797 7.476c-.188 2.696-.61 6.024-2.157 7.641c-2.015 2.086-4.406 4.195-4.406 6.54c0 1.71 1.313 2.835 3.54 2.835"/>'),
    tai: v('tai', '<path d="M27.145 26.184c.562 0 1.007-.188 1.359-.54l9.656-9.703a1.9 1.9 0 0 0 .586-1.406c0-.515-.21-1.031-.586-1.406l-9.656-9.797c-.328-.375-.797-.562-1.383-.562c-1.031 0-1.828.843-1.828 1.921c0 .493.164.961.516 1.336l6.257 6.14a24 24 0 0 0-4.078-.374A20.626 20.626 0 0 0 7.293 32.488c0 11.508 9.21 20.743 20.695 20.743a20.67 20.67 0 0 0 20.719-20.743c0-1.125-.797-1.945-1.969-1.945c-1.101 0-1.804.82-1.804 1.945a16.9 16.9 0 0 1-16.946 16.969c-9.398 0-16.922-7.547-16.922-16.969a16.855 16.855 0 0 1 16.922-16.922c1.805 0 3.422.141 4.852.446l-7.008 6.96a1.84 1.84 0 0 0-.539 1.337c0 1.078.797 1.875 1.852 1.875"/>'),
    khoa: v('khoa', '<path d="M28 4.094c-6.54 0-12.516 4.664-12.516 14.25v5.32c-2.718.375-4.078 2.133-4.078 5.461v17.227c0 3.82 1.758 5.554 5.274 5.554h22.64c3.516 0 5.274-1.734 5.274-5.554V29.125c0-3.328-1.36-5.086-4.078-5.46v-5.321c0-9.586-5.977-14.25-12.516-14.25m-8.742 13.734c0-6.539 3.89-10.125 8.742-10.125c4.828 0 8.742 3.586 8.742 10.125v5.742H19.258Zm19.945 9.281c1.102 0 1.617.47 1.617 1.758v17.719c0 1.312-.515 1.805-1.617 1.805H16.797c-1.078 0-1.617-.493-1.617-1.805V28.867c0-1.289.539-1.758 1.617-1.758Z"/>'),
    len: v('len', '<path d="M27.988 50.137c1.22 0 2.11-.844 2.11-2.063V17.207l-.188-4.992l7.008 7.687l5.344 5.25c.375.375.937.563 1.476.563c1.172 0 2.04-.89 2.04-2.04c0-.562-.212-1.054-.657-1.523L29.56 6.566c-.446-.468-.985-.703-1.57-.703c-.563 0-1.102.235-1.548.703L10.88 22.152c-.445.47-.656.961-.656 1.524c0 1.148.867 2.039 2.015 2.039c.563 0 1.125-.188 1.5-.563l5.32-5.25l7.032-7.71l-.188 5.015v30.867c0 1.219.867 2.063 2.086 2.063"/>'),
    xuong: v('xuong', '<path d="M27.988 5.863c-1.218 0-2.086.844-2.086 2.063v30.867l.188 5.016l-7.031-7.711l-5.32-5.25c-.376-.375-.938-.563-1.5-.563c-1.15 0-2.016.89-2.016 2.04c0 .562.21 1.054.656 1.523L26.44 49.434c.446.468.985.703 1.547.703c.586 0 1.125-.235 1.57-.703L45.12 33.848c.445-.47.656-.961.656-1.524c0-1.148-.867-2.039-2.039-2.039c-.539 0-1.101.188-1.476.563l-5.344 5.25l-7.008 7.687l.188-4.992V7.926c0-1.219-.89-2.063-2.11-2.063"/>'),
    can: v('can', '<path d="M28.012 37.363c1.242 0 2.11-.82 2.133-2.086l.21-27.304c0-1.336-1.101-2.25-2.367-2.25c-1.242 0-2.343.914-2.343 2.25l.257 27.304c.024 1.266.89 2.086 2.11 2.086m-.024 12.914a3.33 3.33 0 0 0 3.352-3.328c0-1.851-1.477-3.328-3.352-3.328a3.326 3.326 0 0 0-3.328 3.328a3.34 3.34 0 0 0 3.328 3.328"/>'),
  };
})();

/* Kết nối Apps Script dùng chung cho app Quản lý, trang itinerary và app Vận hành.
   Cần config.js nạp trước (window.NAIA_API_URL). Không có URL = chế độ DEMO: dữ liệu lưu trong máy,
   các lệnh được giả lập giống hệt apps_script/Code.gs. */
(function () {
  'use strict';
  const API = (window.NAIA_API_URL || '').trim();
  const DEMO = !API || /[?&]demo\b/.test(location.search);
  const KHOA_PIN = 'naia_pin';
  const KHOA_DEMO = 'naia_demo_itin';
  const KHOA_DEMO_LICH = 'naia_demo_lich';
  const KHOA_DEMO_XE = 'naia_demo_xe';
  const KHOA_DEMO_NHAC = 'naia_demo_nhac_dp', NHAC_CACH_PHUT = 10;   // nhắc dọn phòng: cách nhau ít nhất 10 phút / phòng
  function nhacDemo() {
    let k = {}; try { k = JSON.parse(localStorage.getItem(KHOA_DEMO_NHAC) || '{}'); } catch (e) { k = {}; }
    return k.ngay === homNay() ? k.ds || {} : {};
  }
  // "HH:MM" hôm nay → số phút so với bây giờ (âm = đã qua)
  function phutTu(hhmm) { const [h, m] = String(hhmm).split(':').map(Number); const n = new Date(); return h * 60 + m - (n.getHours() * 60 + n.getMinutes()); }

  // ---------- Team vận hành ----------
  // Thứ tự xét: Spa → Yoga → Bếp. Không khớp từ khoá nào → Lễ tân.
  // Yoga: lớp xếp theo lịch tháng, do team giáo viên yoga riêng phụ trách (rieng: true) → vẫn nằm trong lịch
  // của khách để lễ tân / khách biết giờ, nhưng KHÔNG phải việc của team vận hành (không "Đã làm", không thông báo).
  const TEAM = [
    { id: 'spa', ten: 'Spa', icon: '', kw: ['massage', 'scrub', 'wrap', 'foot bath', 'facial', 'spa', 'treatment', 'xông', 'ngâm', 'tắm'] },
    { id: 'yoga', ten: 'Yoga', icon: '', rieng: true, kw: ['yoga', 'breathwork', 'meditation', 'sound healing', 'pilates', 'thiền', 'nidra'] },
    { id: 'bep', ten: 'Bếp', icon: '', kw: ['breakfast', 'lunch', 'dinner', 'meal', 'brunch', 'tea break', 'snack', 'ăn sáng', 'ăn trưa', 'ăn tối', 'bữa',
      'đồ uống', 'drink', 'juice', 'smoothie', 'coffee', 'cà phê', 'nước ép', 'sinh tố'] },
    { id: 'hk', ten: 'Housekeeping', icon: '', kw: ['dọn phòng', 'housekeeping', 'turn down', 'turndown', 'thay khăn', 'thay ga', 'làm phòng'] },
    { id: 'le_tan', ten: 'Lễ tân', icon: '', kw: [] },
    // Lịch riêng của khách (đi phố cổ, ra ngoài…): mọi team đều thấy, không có "Đã làm".
    { id: 'ngoai', ten: 'Khách ra ngoài', icon: '', chung: true,
      kw: ['phố cổ', 'old town', 'free time', 'tự do', 'ra ngoài', 'shopping', 'đi chợ', 'city tour', 'tham quan', 'sightseeing', 'day trip', 'đi chơi', 'hội an', 'beach', 'biển'] },
  ];
  function teamCua(text) {
    const t = String(text || '').toLowerCase();
    const x = TEAM.find((k) => k.kw.some((w) => t.includes(w)) && k.id !== 'ngoai') || TEAM.find((k) => k.id === 'ngoai' && k.kw.some((w) => t.includes(w)));
    return x ? x.id : 'le_tan';
  }
  function thongTinTeam(id) { return TEAM.find((t) => t.id === id) || TEAM.find((t) => t.id === 'le_tan'); }
  // Bữa ăn (cho team Bếp): 'Sáng' | 'Trưa' | 'Tối' | ''.
  function buaAn(text) {
    const t = String(text || '').toLowerCase();
    if (/breakfast|ăn sáng|brunch/.test(t)) return 'Sáng';
    if (/lunch|ăn trưa/.test(t)) return 'Trưa';
    if (/dinner|ăn tối/.test(t)) return 'Tối';
    return '';
  }

  // "8:30am" / "12pm" / "14:00" / "9h" → "08:30"; không đọc được → "".
  function gio24(s) {
    const m = String(s || '').trim().toLowerCase().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*(am|pm|h)?/);
    if (!m) return '';
    let h = +m[1]; const ph = +(m[2] || 0);
    if (m[3] === 'pm' && h < 12) h += 12;
    if (m[3] === 'am' && h === 12) h = 0;
    if (h > 23 || ph > 59) return '';
    return String(h).padStart(2, '0') + ':' + String(ph).padStart(2, '0');
  }

  // "4:00-5:00pm" / "4pm – 5pm" / "16:00–17:00" / "8:30am" → { gio: "16:00", den: "17:00" } (den = "" nếu không có)
  function khoangGio(s) {
    const p = String(s || '').split(/\s*[-–—]\s*|\s+to\s+|\s+đến\s+/i);
    let gio = gio24(p[0]);
    const den = p.length > 1 ? gio24(p[1]) : '';
    // "4:00-5:00pm": giờ đầu không ghi am/pm → theo giờ sau.
    if (gio && den && !/am|pm/i.test(p[0]) && /pm/i.test(p[1]) && +gio.slice(0, 2) < 12 && +gio.slice(0, 2) + 12 <= +den.slice(0, 2)) {
      gio = String(+gio.slice(0, 2) + 12).padStart(2, '0') + gio.slice(2);
    }
    return { gio, den: den && den > gio ? den : '' };
  }
  const phut = (g) => +g.slice(0, 2) * 60 + +g.slice(3, 5);
  // Hoạt động nằm trong giờ khách ra ngoài → { id hoạt động: dòng "ra ngoài" }.
  function trungGioVang(dong) {
    const vang = dong.filter((x) => x.team === 'ngoai' && x.tt !== 'Huỷ' && x.gio && x.den);
    const kq = {};
    dong.forEach((x) => {
      if (x.team === 'ngoai' || x.team === 'khach' || x.tt === 'Huỷ' || !x.gio) return;
      const v = vang.find((n) => n.ma === x.ma && n.ngay === x.ngay && phut(x.gio) >= phut(n.gio) && phut(x.gio) < phut(n.den));
      if (v) kq[x.id] = v;
    });
    return kq;
  }
  function khungGio(x) { return (x.gio || '—') + (x.den ? '–' + x.den : ''); }

  function congNgay(iso, n) {
    const p = iso.split('-');
    const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
    return d.toISOString().slice(0, 10);
  }
  function homNay() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function soDem(vao, ra) {
    if (!vao || !ra) return 0;
    return Math.round((Date.parse(ra) - Date.parse(vao)) / 86400000);
  }
  function ngayNgan(iso) { const p = String(iso || '').split('-'); return p.length === 3 ? (+p[2]) + '/' + (+p[1]) : '?'; }

  // Itinerary (state của trang itinerary) → danh sách hoạt động cho "Chốt lịch".
  function tuItinerary(st, vao) {
    const kq = [];
    (st.days || []).forEach((d, i) => {
      (d.rows || []).forEach((r) => {
        const hd = String(r.text || '').trim();
        if (!hd) return;
        const k = khoangGio(r.time);
        kq.push({ ngay: congNgay(vao, i), gio: k.gio, den: k.den, hd, team: teamCua(hd) });
      });
    });
    return kq;
  }
  // Thông tin khách cho team (KHÔNG lấy số điện thoại).
  function thongTinTuItinerary(st, ghiChu) {
    const g = (st && st.guest) || {};
    return [
      g.diet && 'Ăn uống: ' + g.diet,
      g.health && 'Sức khoẻ: ' + g.health,
      g.requests && 'Yêu cầu: ' + g.requests,
      g.arrival && 'Đến: ' + g.arrival,
      ...remarkTheoTeam(ghiChu),
    ].filter(Boolean).join('\n');
  }

  // Chuyến xe x có thuộc booking b không. Code.gs cũ (trước naia-v77) lọc nhầm ngày trong mã booking
  // (coi "2026-12-16" là số điện thoại) → mã xe thành "|tên khách": khớp theo tên + ngày xe trong kỳ ở.
  function xeKhop(b, x) {
    if (!b || !x) return false;
    const ma = b.ma || maBooking(b.vao, b.ten);
    if (x.ma === ma) return true;
    return /^\|/.test(x.ma || '') && x.ma === ma.slice(ma.indexOf('|')) &&
      !!b.vao && !!b.ra && x.ngay >= congNgay(b.vao, -1) && x.ngay <= congNgay(b.ra, 1);
  }

  // ---------- Housekeeping: việc dọn phòng (tính từ booking, không lưu sẵn) ----------
  // 3 loại: 'ra' sau check-out (ngày khách đi), 'vao' trước check-in (ngày khách đến), 'o' trong kỳ ở (cần lễ tân hỏi khách),
  // bỏ qua ngày check-in (phòng vừa dọn) → 'o' bắt đầu từ ngày thứ 2 của retreat (08/12, trước đó là ngày thứ 3).
  const GIO_CHECK_IN = '14:00', GIO_CHECK_OUT = '12:00';
  const LOAI_DON = { ra: 'Sau check-out', vao: 'Trước check-in', o: 'Dọn trong kỳ ở' };
  // booking [{ma, ten, phong, pax, vao, ra}] + trạng thái đã lưu (tab "Dọn phòng") → việc dọn phòng ngày d.
  function viecDonPhong(bookings, luu, d, duaDon) {
    const theoId = {};
    (luu || []).forEach((x) => { theoId[x.id] = x; });
    const kq = [];
    (bookings || []).forEach((b) => {
      if (!b.vao || !b.ra || b.ra <= b.vao) return;
      const loai = b.ra === d ? 'ra' : b.vao === d ? 'vao' : b.vao < d && d < b.ra ? 'o' : '';
      if (!loai) return;
      const id = loai + '|' + b.ma + '|' + d, s = theoId[id] || {};
      const xe = loai === 'ra' && (duaDon || []).find((x) => xeKhop(b, x) && x.ngay === d && x.loai === 'Tiễn' && x.tt !== 'Huỷ');
      kq.push({ id, loai, ngay: d, ma: b.ma, khach: b.ten, phong: b.phong || '', pax: b.pax || '',
        gio: loai === 'o' ? s.gio || '' : loai === 'ra' ? GIO_CHECK_OUT : GIO_CHECK_IN,
        can: loai === 'o' ? s.can || '' : 'Cần dọn', hoiBoi: s.hoiBoi || '', hoiLuc: s.hoiLuc || '',
        xong: s.tt === 'Đã dọn', xongLuc: s.xongLuc || '', nguoi: s.nguoi || '', ghiChu: s.ghiChu || '', xeDi: xe ? xe.gio : '',
        kiem: loai === 'o' ? '' : s.kiem || '', kiemLuc: s.kiemLuc || '', kiemBoi: s.kiemBoi || '' });
    });
    // Cùng phòng: khách trả phòng + khách mới đến trong ngày → dọn gấp.
    kq.forEach((x) => {
      const p = String(x.phong).trim().toUpperCase();
      if (!p || x.loai === 'o') return;
      const doi = kq.find((y) => y !== x && y.loai === (x.loai === 'ra' ? 'vao' : 'ra') && String(y.phong).trim().toUpperCase() === p);
      if (doi) x.gap = doi.khach;
    });
    const thuTu = (x) => x.loai === 'ra' ? (x.gap ? 0 : 1) : x.loai === 'vao' ? (x.gap ? 2 : 3) : x.can === 'Cần dọn' ? 4 : x.can ? 6 : 5;
    return kq.sort((a, b) => thuTu(a) - thuTu(b) || (a.gio || '99').localeCompare(b.gio || '99') || String(a.phong).localeCompare(String(b.phong)));
  }

  // ---------- Remark theo team ----------
  // Thông tin khách lưu thành từng dòng; Remark ghi riêng cho từng team: "Remark Spa: …", "Remark Bếp: …", "Remark Lễ tân: …".
  // Spa chỉ thấy sức khoẻ + Remark Spa; Bếp chỉ thấy ăn uống + Remark Bếp; Lễ tân thấy tất cả.
  const REMARK_TEAM = [['spa', 'Spa'], ['bep', 'Bếp'], ['le_tan', 'Lễ tân']];
  const MAU_REMARK = /^remark(?:\s+(spa|bếp|bep|lễ tân|le tan))?\s*:\s*/i;
  function teamRemark(chu) {
    const t = String(chu || '').toLowerCase();
    return t === 'spa' ? 'spa' : t === 'bếp' || t === 'bep' ? 'bep' : 'le_tan';
  }
  // Remark gốc trong Sheet → các dòng theo team. Sales có thể ghi "Spa: … ; Bếp: … ; Lễ tân: …" (chỗ không ghi team → Lễ tân).
  function remarkTheoTeam(ghiChu) {
    const gom = { spa: [], bep: [], le_tan: [] };
    String(ghiChu || '').split(/\n|;|\|/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const m = /^(spa|massage|bếp|bep|kitchen|lễ tân|le tan|reception)\s*:\s*/i.exec(x);
      const t = !m ? 'le_tan' : /^(spa|massage)$/i.test(m[1]) ? 'spa' : /^(bếp|bep|kitchen)$/i.test(m[1]) ? 'bep' : 'le_tan';
      gom[t].push(m ? x.slice(m[0].length) : x);
    });
    return REMARK_TEAM.filter(([id]) => gom[id].length).map(([id, ten]) => 'Remark ' + ten + ': ' + gom[id].join(' · '));
  }
  // Tách thông tin khách: { khac: các dòng không phải Remark, spa, bep, le_tan }.
  function tachRemark(tt) {
    const kq = { khac: [], spa: [], bep: [], le_tan: [] };
    String(tt || '').split('\n').forEach((d) => {
      const m = MAU_REMARK.exec(d.trim());
      if (m) kq[teamRemark(m[1])].push(d.trim().slice(m[0].length));
      else if (d.trim()) kq.khac.push(d);
    });
    return { khac: kq.khac.join('\n'), spa: kq.spa.join(' · '), bep: kq.bep.join(' · '), le_tan: kq.le_tan.join(' · ') };
  }
  function ghepRemark(khac, r) {
    return [String(khac || '').trim()].concat(REMARK_TEAM.filter(([id]) => String(r[id] || '').trim())
      .map(([id, ten]) => 'Remark ' + ten + ': ' + String(r[id]).replace(/\s*\n\s*/g, ' · ').trim())).filter(Boolean).join('\n');
  }
  // Các dòng thông tin khách team được xem (Lễ tân: tất cả).
  function luuYTeam(tt, team) {
    if (!tt) return '';
    if (team === 'le_tan') return tt;
    const loc = team === 'bep' ? /^(ăn|diet|dị ứng)/i : /^(sức khoẻ|sức khỏe|health)/i;
    return tt.split('\n').filter((d) => { const m = MAU_REMARK.exec(d.trim()); return m ? teamRemark(m[1]) === team : loc.test(d); }).join('\n');
  }

  // Cảnh báo nổi bật (nhãn đỏ) trên thẻ việc Bếp / Spa: dị ứng, ăn kiêng, sức khoẻ cần chú ý.
  // Lấy từ thông tin khách (bỏ Remark của team khác), mỗi dòng khớp từ khoá → 1 nhãn.
  const NGUY_CO = {
    bep: /dị ứng|allerg|chay|vegan|vegetarian|gluten|lactose|không ăn|kiêng|tiểu đường|diabet|hải sản|seafood|đậu phộng|peanut|halal/i,
    spa: /dị ứng|allerg|bầu|mang thai|pregnan|huyết áp|tim mạch|bệnh tim|tiểu đường|diabet|đau|chấn thương|phẫu thuật|injur|surgery|nhạy cảm|sensitive|thoát vị|tĩnh mạch/i,
  };
  NGUY_CO.yoga = NGUY_CO.spa;   // lớp Yoga (Lễ tân bấm) cũng cần biết khách mang thai, đau lưng… (20/12)
  // Dòng ghi riêng "Ăn uống: …" (Bếp) / "Sức khoẻ: …" (Spa, Yoga) luôn lên nhãn đỏ, kể cả khi không khớp từ khoá.
  const DONG_RIENG = { bep: /^(ăn uống|diet)\s*:/i, spa: /^(sức khoẻ|sức khỏe|health)\s*:/i, yoga: /^(sức khoẻ|sức khỏe|health)\s*:/i };
  function canhBaoKhach(tt, team) {
    const re = NGUY_CO[team];
    if (!re || !tt) return [];
    return String(tt).split('\n').map((d) => d.trim()).filter((d) => {
      const m = MAU_REMARK.exec(d);
      return (!m || !m[1] || teamRemark(m[1]) === team) && (re.test(d) || DONG_RIENG[team].test(d));
    }).map((d) => d.replace(MAU_REMARK, '').replace(/^(ăn uống|ăn|diet|sức khoẻ|sức khỏe|health|yêu cầu)\s*:\s*/i, '')).slice(0, 3);
  }

  // Lịch mẫu theo số đêm (dùng khi booking chưa có itinerary).
  // Theo file "4-Day Wellness Retreat" của Naia (06/12/2026): Day 1 Arrival · Day 2 Refresh · Day 3 Recovery · Day 4 Rebalance.
  // Ở dài hơn 3 đêm: các ngày giữa lặp Refresh / Recovery. "Yoga class or Sound Healing": Lễ tân hỏi khách rồi sửa.
  const R = (gio, hd) => ({ gio, hd });
  const YS = 'Yoga class or Sound Healing';
  const NGAY_DAU = [R('14:00', 'Check-in'), R('14:20', '90-min body massage'), R('16:00', YS), R('18:00', 'Dinner')];   // Arrival
  const NGAY_A = [R('08:00', 'Yoga class'), R('09:00', 'Breakfast'), R('12:00', YS), R('13:00', 'Lunch'), R('14:00', '90-min body massage'), R('16:00', YS), R('18:00', 'Dinner')];   // Refresh
  const NGAY_B = [R('08:00', 'Breakfast'), R('10:00', 'Yoga class'), R('12:00', YS), R('13:00', 'Lunch'), R('14:00', '90-min body massage'), R('16:00', YS), R('18:00', 'Dinner')];   // Recovery
  const NGAY_CUOI = [R('08:00', 'Yoga class'), R('09:00', 'Breakfast'), R('10:00', 'Yoga class'), R('11:00', 'Lunch'), R('12:00', 'Check-out')];   // Rebalance

  function lichMau(vao, ra) {
    const n = Math.min(Math.max(soDem(vao, ra), 1), 13);
    const kq = [];
    for (let i = 0; i <= n; i++) {
      const mau = i === 0 ? NGAY_DAU : i === n ? NGAY_CUOI : (i % 2 ? NGAY_A : NGAY_B);
      mau.forEach((r) => kq.push({ ngay: congNgay(vao, i), gio: r.gio, hd: r.hd, team: teamCua(r.hd) }));
    }
    return kq;
  }

  // Phải giống maBooking_ trong apps_script/Code.gs.
  function maBooking(vao, ten) {
    return vao + '|' + String(ten || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
  }

  // ---------- DEMO: giả lập Apps Script trong máy ----------
  function khoDemo() { try { return JSON.parse(localStorage.getItem(KHOA_DEMO) || '{}'); } catch (e) { return {}; } }
  function bayGio(phutTruoc) {
    const d = new Date(Date.now() - (phutTruoc || 0) * 60000), p = (n) => String(n).padStart(2, '0');
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // Booking giả (DEMO) dùng chung cho app Quản lý và app Vận hành (Housekeeping).
  function bookingDemo() {
    const h = homNay();
    const mau = [
      [-3, 3, '4Y-New', 'SPA - LÚA', 'Anna Beispiel', 1, ''],
      [-2, 3, '4Y-New', 'SPA - TRƯỚC', 'Ben & Clara', 2, 'Đón sân bay 10:30'],
      [-1, 4, '4Y-New + 1ET', 'NAIA MỚI', 'David Demo', 1, ''],
      [0, 3, '4Y-New', 'SPA - LÚA', 'Emma Test', 1, 'Ăn chay'],
      [0, 5, '1ET + 4Y.N', 'SPA - TRƯỚC', 'Frank Mẫu', 2, ''],
      [2, 3, '3Y', 'NAIA MỚI', 'Grace Sample (HUỶ)', 1, ''],
      [4, 3, '4Y-New', 'SPA - LÚA', 'Hana Ví Dụ', 1, 'Đưa sân bay chiều về'],
      [9, 4, '4Y-New + 1ET', 'SPA - TRƯỚC', 'Ivan Thử', 1, ''],
      [16, 3, '4Y-New', 'SPA - LÚA', 'Julia Giả', 3, 'Nhóm 3 người'],
      [26, 3, '4Y-New', 'SPA', 'Kai Demo', 1, ''],
      [-5, 3, '4Y-New', 'NAIA MỚI', 'Laura Đã Về', 1, ''],
    ];
    return mau.map((m, i) => {
      const vao = congNgay(h, m[0]), ra = congNgay(vao, m[1]);
      return { hang: i + 2, status: m[0] < 0 ? 'on going' : 'Upcoming', vao, ra, vaoChu: vao, raChu: ra,
        retreat: m[2], noiO: m[3], ten: m[4], pax: String(m[5]), ghiChu: m[6] };
    });
  }

  // Khách giả đang ở (trùng tên + ngày với khách giả trong app.js) đã được chốt lịch sẵn.
  function hatGiongLich() {
    const h = homNay();
    const khach = [
      { ten: 'Ben & Clara', vao: congNgay(h, -2), dem: 3, phong: 'SPA - TRƯỚC', pax: '2', tt: 'Ăn uống: Clara dị ứng đậu phộng\nSức khoẻ: Ben đau lưng dưới, massage lực nhẹ\nRemark Spa: Clara thích phòng ấm, nhạc nhỏ\nRemark Lễ tân: Đón sân bay 10:30' },
      { ten: 'David Demo', vao: congNgay(h, -1), dem: 4, phong: 'NAIA MỚI', pax: '1', tt: 'Ăn uống: không ăn cay\nYêu cầu: phòng yên tĩnh\nRemark Bếp: ăn tối sớm, trước 18:30' },
      { ten: 'Emma Test', vao: h, dem: 3, phong: 'SPA - LÚA', pax: '1', tt: 'Ăn uống: ăn chay, có ăn trứng\nRemark Bếp: Ăn chay, không hành tỏi' },
    ];
    const dong = [];
    let so = 0;
    const id = () => 'H' + String(++so).padStart(5, '0');
    const gioNay = new Date().getHours() * 60 + new Date().getMinutes();
    khach.forEach((k) => {
      const ma = maBooking(k.vao, k.ten), ra = congNgay(k.vao, k.dem);
      const chung = { ma, khach: k.ten, phong: k.phong, pax: k.pax };
      const luc = bayGio(60 * 24 * Math.max(0, -soDem(h, k.vao)) + 120);
      dong.push(Object.assign({ id: id(), ngay: k.vao, gio: '', hd: 'Thông tin khách', team: 'khach', tt: '', ghiChu: k.tt, thayDoi: '', suaBoi: 'Lan (lễ tân)', suaLuc: luc, xongLuc: '' }, chung));
      lichMau(k.vao, ra).forEach((r) => {
        const p = r.gio.split(':');
        const daQua = r.ngay < h || (r.ngay === h && +p[0] * 60 + +p[1] < gioNay - 30);
        dong.push(Object.assign({ id: id(), ngay: r.ngay, gio: r.gio, hd: r.hd, team: r.team, tt: daQua ? 'Đã làm' : 'Chưa làm',
          ghiChu: '', thayDoi: '', suaBoi: 'Lan (lễ tân)', suaLuc: luc, xongLuc: daQua ? luc : '' }, chung));
      });
    });
    // Demo: 1 việc hôm qua team quên bấm "Đã làm" (để app Quản lý báo "quá giờ").
    const quen = dong.find((x) => x.ngay === congNgay(h, -1) && (x.team === 'spa' || x.team === 'bep'));
    if (quen) { quen.tt = 'Chưa làm'; quen.xongLuc = ''; }
    const quen2 = dong.find((x) => x.ngay === congNgay(h, -2) && x.team === 'spa');   // và 1 việc hôm kia
    if (quen2) { quen2.tt = 'Chưa làm'; quen2.xongLuc = ''; }
    // Vài thay đổi sau khi khách tới (để thấy ở bảng "Thay đổi").
    const tim = (ten, ngay, hd) => dong.find((x) => x.khach === ten && x.ngay === ngay && x.hd === hd);
    const sua = (x, moi, mo, ai, phut) => { if (!x) return; Object.assign(x, moi, { thayDoi: mo, suaBoi: ai, suaLuc: bayGio(phut), tt: moi.tt || 'Chưa làm', xongLuc: '' }); };
    const benSpa = tim('Ben & Clara', h, '90-min body massage') || tim('Ben & Clara', h, 'Herbal scrub & wrap');
    if (benSpa) sua(benSpa, { gio: '16:00' }, 'Dời giờ ' + benSpa.gio + ' → 16:00', 'Lan (lễ tân)', 45);
    sua(tim('David Demo', h, 'Sound Healing') || tim('David Demo', h, 'Yoga nidra'), { hd: 'Breathwork 1:1' }, 'Đổi: Sound Healing → Breathwork 1:1', 'Thắng (sales)', 90);
    sua(tim('David Demo', congNgay(h, 1), 'Dinner'), { tt: 'Huỷ' }, 'Huỷ', 'Lan (lễ tân)', 30);
    const emma = dong.find((x) => x.khach === 'Emma Test');
    dong.push(Object.assign({}, emma, { id: id(), ngay: h, gio: '16:00', den: '18:00', hd: 'Đi phố cổ', team: 'ngoai', tt: 'Chưa làm', ghiChu: 'Đi xe Grab, tự về', thayDoi: 'Thêm mới', suaBoi: 'Lan (lễ tân)', suaLuc: bayGio(10), xongLuc: '' }));
    // Món ăn / đồ uống lễ tân đã hỏi khách (cho team Bếp).
    const mon = (ten, ngay, hd, an, uong) => { const x = tim(ten, ngay, hd); if (x) Object.assign(x, { an, uong }); };
    mon('Ben & Clara', h, 'Dinner', 'Ben: bò lúc lắc · Clara: cà ri chay (KHÔNG đậu phộng)', '2 nước ép dứa');
    mon('Ben & Clara', congNgay(h, 1), 'Breakfast', 'Bánh mì trứng ×2', '1 cà phê sữa, 1 trà gừng');
    mon('Emma Test', h, 'Dinner', 'Đậu hũ sốt cà, cơm gạo lứt', 'Trà sả');
    mon('David Demo', congNgay(h, 1), 'Lunch', 'Phở gà (không ớt)', 'Nước dừa');
    // Liệu trình spa lễ tân đã ghi (cho team Spa).
    dong.forEach((x) => {
      if (x.team !== 'spa') return;
      if (x.khach === 'Ben & Clara') x.lieuTrinh = /scrub/i.test(x.hd) ? 'Tẩy da chết thảo mộc + ủ lá. Ben: lực nhẹ, tránh lưng dưới' : 'Ben: massage Thuỵ Điển lực nhẹ · Clara: đá nóng';
      if (x.khach === 'Ben & Clara' && !/scrub/i.test(x.hd)) x.dau = 'Ben: không mùi · Clara: oải hương';
      else if (x.khach === 'David Demo') { x.lieuTrinh = 'Lực vừa, tập trung vai gáy'; x.dau = 'Sả chanh'; }
    });
    const ben = dong.find((x) => x.khach === 'Ben & Clara');
    dong.push(Object.assign({}, ben, { id: id(), ngay: congNgay(h, 1), gio: '10:00', hd: 'Đưa ra sân bay', team: 'le_tan', tt: 'Chưa làm', ghiChu: 'Xe 7 chỗ, 2 vali lớn', thayDoi: 'Thêm mới', suaBoi: 'Lan (lễ tân)', suaLuc: bayGio(20), xongLuc: '' }));
    // Hôm qua lễ tân đã hỏi lịch hôm nay của cả 3 khách; lịch ngày mai mới hỏi Ben & Clara.
    const xacNhan = khach.filter((k) => k.vao <= h).map((k) => ({ ngay: h, ma: maBooking(k.vao, k.ten), khach: k.ten, nguoi: 'Lan (lễ tân)', luc: bayGio(60 * 15) }));
    xacNhan.push({ ngay: congNgay(h, 1), ma: maBooking(khach[0].vao, khach[0].ten), khach: khach[0].ten, nguoi: 'Lan (lễ tân)', luc: bayGio(25) });
    // Bình luận mẫu: Spa báo lại (chưa ai trả lời); Bếp hỏi, lễ tân đã trả lời.
    const binhLuan = [];
    const bl = (khachTen, loc, boPhan, nguoi, noiDung, phut) => {
      const v = dong.find((x) => x.khach === khachTen && x.ngay === h && loc.test(x.hd));
      if (v) binhLuan.push({ id: 'BL' + (Date.now() - phut * 60000), luc: bayGio(phut), ngay: v.ngay, ma: v.ma, khach: v.khach, idViec: v.id,
        viec: (v.gio ? v.gio + ' ' : '') + v.hd, team: v.team, boPhan, nguoi, noiDung });
    };
    bl('Ben & Clara', /dinner/i, 'bep', 'Tuấn', 'Hết dứa rồi, đổi sang nước ép cam được không?', 50);
    bl('Ben & Clara', /dinner/i, 'quan_ly', 'Lan', 'Đã hỏi khách, OK đổi cam nhé.', 40);
    bl('Emma Test', /foot bath/i, 'spa', 'Hoa', 'Khách nhắn muốn lùi 15 phút, có được không?', 12);
    [[3, 'Mai Anh', 'spa', '60-min massage', 'Hết dầu / đồ dùng: dầu sả chanh còn 1 chai', 'quan_ly', 'Lan', 'Đã đặt thêm 3 chai'],
      [5, 'Tom Lee', 'bep', 'Dinner', 'Khách khen 👍 món cà ri', '', '', ''],
      [6, 'Mai Anh', 'spa', 'Herbal scrub', 'Khách đến muộn 20 phút', 'quan_ly', 'Lan', 'OK, đã báo khách'],
      [9, 'Sophie', 'spa', 'Foot bath', 'Hết dầu / đồ dùng: hết khăn nóng', 'chu', 'Hương', 'Mai mua thêm'],
      [11, 'Tom Lee', 'bep', 'Lunch', 'Khách đến muộn, giữ món nóng 30 phút', '', '', ''],
      [14, 'Sophie', 'spa', 'Massage', 'Khách khen 👍 lực vừa, rất thư giãn', '', '', '']].forEach((r, i) => {
      const ngay = congNgay(h, -r[0]), idViec = 'HCU' + i, ma = 'CU' + i;
      binhLuan.push({ id: 'BL' + (Date.now() - r[0] * 86400000), luc: bayGio(r[0] * 1440), ngay, ma, khach: r[1], idViec, viec: '10:00 ' + r[3], team: r[2], boPhan: r[2], nguoi: r[2] === 'spa' ? 'Hoa' : 'Tuấn', noiDung: r[4] });
      if (r[5]) binhLuan.push({ id: 'BL' + (Date.now() - r[0] * 86400000 + 600000), luc: bayGio(r[0] * 1440 - 10), ngay, ma, khach: r[1], idViec, viec: '10:00 ' + r[3], team: r[2], boPhan: r[5], nguoi: r[6], noiDung: r[7] });
    });
    // Housekeeping: lễ tân đã hỏi Ben & Clara (cần dọn 10:30), David chưa hỏi.
    const donPhong = [{ id: 'o|' + maBooking(congNgay(h, -2), 'Ben & Clara') + '|' + h, ngay: h, loai: 'Trong kỳ ở', ma: maBooking(congNgay(h, -2), 'Ben & Clara'),
      khach: 'Ben & Clara', phong: 'SPA - TRƯỚC', can: 'Cần dọn', gio: '10:30', hoiBoi: 'Lan', hoiLuc: bayGio(180), tt: '', xongLuc: '', nguoi: '', ghiChu: '' }];
    return { ngay: h, dong, xacNhan, binhLuan, donPhong };
  }
  function khoLich() {
    let k = null;
    try { k = JSON.parse(localStorage.getItem(KHOA_DEMO_LICH) || 'null'); } catch (e) { k = null; }
    if (!k || k.ngay !== homNay()) { k = hatGiongLich(); luuKhoLich(k); }   // sang ngày mới: tạo lại khách giả
    return k;
  }
  function xnDemo(tu, den) { return (khoLich().xacNhan || []).filter((x) => x.ngay >= tu && x.ngay <= den); }
  function blDemo(tu, den) { return (khoLich().binhLuan || []).filter((x) => x.ngay >= tu && x.ngay <= den); }
  function luuKhoLich(k) { localStorage.setItem(KHOA_DEMO_LICH, JSON.stringify(k)); }
  function idMoi(dong) {
    let lon = 0;
    dong.forEach((x) => { const m = /^H(\d+)$/.exec(x.id); if (m) lon = Math.max(lon, +m[1]); });
    return 'H' + String(lon + 1).padStart(5, '0');
  }

  // ---------- Demo đưa đón ----------
  function khoXe() {
    let k = null;
    try { k = JSON.parse(localStorage.getItem(KHOA_DEMO_XE) || 'null'); } catch (e) { k = null; }
    if (!k || k.ngay !== homNay()) {
      const h = homNay();
      const xe = (so, ten, vaoLech, loai, ngayLech, gio, tt, them) => Object.assign({ id: 'X' + String(so).padStart(5, '0'),
        ma: maBooking(congNgay(h, vaoLech), ten), khach: ten, loai, ngay: congNgay(h, ngayLech), gio, chuyenBay: '', diem: 'Sân bay Đà Nẵng',
        soKhach: '1', hanhLy: '', xe: '4 chỗ', taiXe: 'anh Hiệu', ghiChu: '', tt, suaBoi: 'Lan (lễ tân)', suaLuc: bayGio(600), xongLuc: tt === 'Xong' ? bayGio(300) : '' }, them || {});
      k = { ngay: h, ds: [
        xe(1, 'Ben & Clara', -2, 'Đón', -2, '10:30', 'Xong', { chuyenBay: 'VN 125', soKhach: '2', hanhLy: '2 vali lớn', xe: '7 chỗ' }),
        xe(2, 'Frank Mẫu', 0, 'Đón', 0, '08:15', 'Đã báo', { chuyenBay: 'VJ 512', soKhach: '2', hanhLy: '2 vali' }),
        xe(3, 'Ben & Clara', -2, 'Tiễn', 1, '10:00', 'Đã báo', { chuyenBay: 'VN 130 · bay 12:30', soKhach: '2', hanhLy: '2 vali lớn', xe: '7 chỗ', ghiChu: 'Khách muốn ghé phố cổ 15 phút' }),
        xe(4, 'Hana Ví Dụ', 4, 'Đón', 4, '14:20', 'Chưa báo', { chuyenBay: 'QH 103' }),
        xe(5, 'Hana Ví Dụ', 4, 'Tiễn', 7, '', 'Chưa báo', { ghiChu: 'Đưa sân bay chiều về, chưa có giờ bay' }),
      ] };
      localStorage.setItem(KHOA_DEMO_XE, JSON.stringify(k));
    }
    return k;
  }
  function xeDemo(tu, den) { return khoXe().ds.filter((x) => x.ngay >= tu && x.ngay <= den); }
  function demoXe(lenh) {
    const k = khoXe();
    if (lenh.action === 'luuXe') {
      const v = lenh.xe || {};
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.ngay || '')) return { ok: false, thongBao: 'Ngày không hợp lệ.' };
      let x = v.id ? k.ds.find((d) => d.id === v.id) : null;
      if (v.id && !x) return { ok: false, thongBao: 'Không tìm thấy chuyến xe.' };
      if (!x) {
        let lon = 0;
        k.ds.forEach((d) => { const m = /^X(\d+)$/.exec(d.id); if (m) lon = Math.max(lon, +m[1]); });
        x = { id: 'X' + String(lon + 1).padStart(5, '0'), xongLuc: '' };
        k.ds.push(x);
      }
      Object.assign(x, v, { id: x.id, loai: v.loai === 'Tiễn' ? 'Tiễn' : 'Đón', tt: v.tt || 'Chưa báo', suaBoi: lenh.nguoi || '', suaLuc: bayGio() });
      if (x.tt !== 'Xong') x.xongLuc = '';
      localStorage.setItem(KHOA_DEMO_XE, JSON.stringify(k));
      return { ok: true, xe: x };
    }
    if (lenh.action === 'xongXe') {
      const x = k.ds.find((d) => d.id === lenh.id);
      if (!x) return { ok: false, thongBao: 'Không tìm thấy chuyến xe.' };
      if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Chuyến này đã huỷ.' };
      x.tt = lenh.xong ? 'Xong' : 'Đã báo'; x.xongLuc = lenh.xong ? bayGio() : '';
      localStorage.setItem(KHOA_DEMO_XE, JSON.stringify(k));
      return { ok: true, xe: x };
    }
    return null;
  }

  // ---------- Demo giữ phòng ----------
  const KHOA_DEMO_GIU = 'naia_demo_giu';
  function giuDemo() {
    let k = null;
    try { k = JSON.parse(localStorage.getItem(KHOA_DEMO_GIU) || 'null'); } catch (e) { k = null; }
    if (!k || k.ngay !== homNay()) {
      const h = homNay();
      k = { ngay: h, ds: [{ id: 'G00001', phong: 'SPA - TRƯỚC', tu: congNgay(h, 15), gioTu: '14:00', den: congNgay(h, 20), gioDen: '12:00', lyDo: 'Sửa phòng', tt: 'Đang giữ', suaBoi: 'Lan', suaLuc: bayGio(600) }] };
      localStorage.setItem(KHOA_DEMO_GIU, JSON.stringify(k));
    }
    return k.ds;
  }
  function demoGiu(lenh) {
    if (lenh.action !== 'luuGiu') return null;
    const ds = giuDemo(), v = lenh.giu || {};
    const cu = v.id ? ds.find((d) => d.id === v.id) : null;
    if (v.id && !cu) return { ok: false, thongBao: 'Không tìm thấy lượt giữ phòng này.' };
    if (!lenh.bo) {
      const trung = ds.find((d) => d !== cu && d.phong === v.phong && d.tu + d.gioTu < v.den + v.gioDen && v.tu + v.gioTu < d.den + d.gioDen);
      if (trung) return { ok: false, thongBao: 'Phòng này đã giữ cho "' + trung.lyDo + '" từ ' + ngayNgan(trung.tu) + ' đến ' + ngayNgan(trung.den) + '.' };
    }
    const x = Object.assign({}, cu || { id: 'G' + String(Date.now()).slice(-8) }, lenh.bo ? {} : v, { tt: lenh.bo ? 'Đã bỏ' : 'Đang giữ', suaBoi: lenh.nguoi || '', suaLuc: bayGio() });
    if (!x.id) x.id = 'G' + String(Date.now()).slice(-8);
    localStorage.setItem(KHOA_DEMO_GIU, JSON.stringify({ ngay: homNay(), ds: ds.filter((d) => d !== cu).concat(lenh.bo ? [] : [x]) }));
    return { ok: true, giu: x, bo: !!lenh.bo };
  }

  function demoLich(lenh) {
    const k = khoLich();
    const a = lenh.action;
    if (a === 'chotLich') {
      const bk = lenh.booking || {};
      const cu = k.dong.filter((x) => x.ma === bk.ma);
      if (cu.length && !lenh.ghiDe) return { ok: false, loi: 'da_chot', thongBao: 'Booking này đã chốt lịch rồi.', soDong: cu.length };
      if (!(lenh.hoatDong || []).length) return { ok: false, thongBao: 'Lịch chưa có hoạt động nào.' };
      k.dong = k.dong.filter((x) => x.ma !== bk.ma);
      const luc = bayGio(), chung = { ma: bk.ma, khach: bk.ten, phong: bk.phong || '', pax: String(bk.pax || '') };
      const moi = [Object.assign({ id: idMoi(k.dong), ngay: lenh.hoatDong[0].ngay, gio: '', hd: 'Thông tin khách', team: 'khach', tt: '', ghiChu: lenh.thongTin || '', thayDoi: '', suaBoi: lenh.nguoi || '', suaLuc: luc, xongLuc: '' }, chung)];
      k.dong.push(moi[0]);
      lenh.hoatDong.forEach((h) => {
        const x = Object.assign({ id: idMoi(k.dong), ngay: h.ngay, gio: h.gio || '', den: h.den || '', hd: h.hd, team: h.team || 'le_tan', tt: 'Chưa làm', ghiChu: h.ghiChu || '', an: h.an || '', uong: h.uong || '', lieuTrinh: h.lieuTrinh || '', dau: h.dau || '', thayDoi: '', suaBoi: lenh.nguoi || '', suaLuc: luc, xongLuc: '' }, chung);
        k.dong.push(x); moi.push(x);
      });
      luuKhoLich(k);
      return { ok: true, capNhat: luc, dong: moi };
    }
    if (a === 'docLich') return { ok: true, dong: k.dong.filter((x) => x.ma === lenh.ma), binhLuan: (k.binhLuan || []).filter((x) => x.ma === lenh.ma) };
    if (a === 'suaLich') {
      const x = k.dong.find((d) => d.id === lenh.id);
      if (!x) return { ok: false, thongBao: 'Không tìm thấy hoạt động.' };
      const s = lenh.sua || {}, mo = [];
      if (s.ngay !== undefined && s.ngay !== x.ngay) { mo.push('Đổi ngày ' + ngayNgan(x.ngay) + ' → ' + ngayNgan(s.ngay)); x.ngay = s.ngay; }
      if (s.gio !== undefined && s.gio !== x.gio) { mo.push('Dời giờ ' + (x.gio || '?') + ' → ' + (s.gio || '?')); x.gio = s.gio; }
      if (s.den !== undefined && s.den !== (x.den || '')) { mo.push(s.den ? 'Kết thúc ' + s.den : 'Bỏ giờ kết thúc'); x.den = s.den; }
      if (s.hd !== undefined && s.hd !== x.hd) { mo.push('Đổi: ' + x.hd + ' → ' + s.hd); x.hd = s.hd; }
      if (s.team !== undefined && s.team !== x.team && x.team !== 'khach') { mo.push('Chuyển team'); x.team = s.team; }
      if (s.tt !== undefined && s.tt !== x.tt && x.team !== 'khach') { mo.push(s.tt === 'Huỷ' ? 'Huỷ' : 'Khôi phục'); x.tt = s.tt; x.xongLuc = ''; }
      if (s.an !== undefined && s.an !== (x.an || '') && x.team !== 'khach') { mo.push(s.an ? 'Món: ' + s.an : 'Bỏ món'); x.an = s.an; }
      if (s.uong !== undefined && s.uong !== (x.uong || '') && x.team !== 'khach') { mo.push(s.uong ? 'Đồ uống: ' + s.uong : 'Bỏ đồ uống'); x.uong = s.uong; }
      if (s.lieuTrinh !== undefined && s.lieuTrinh !== (x.lieuTrinh || '') && x.team !== 'khach') { mo.push(s.lieuTrinh ? 'Liệu trình: ' + s.lieuTrinh : 'Bỏ liệu trình'); x.lieuTrinh = s.lieuTrinh; }
      if (s.dau !== undefined && s.dau !== (x.dau || '') && x.team !== 'khach') { mo.push(s.dau ? 'Dầu: ' + s.dau : 'Bỏ dầu massage'); x.dau = s.dau; }
      if (s.ghiChu !== undefined && s.ghiChu !== x.ghiChu) { mo.push('Sửa ghi chú'); x.ghiChu = s.ghiChu; }
      if (!mo.length) return { ok: true, dong: x, khongDoi: true };
      Object.assign(x, { thayDoi: mo.join(' · '), suaBoi: lenh.nguoi || '', suaLuc: bayGio() });
      luuKhoLich(k);
      return { ok: true, dong: x };
    }
    if (a === 'themLich') {
      const goc = k.dong.find((x) => x.ma === lenh.ma);
      if (!goc) return { ok: false, thongBao: 'Booking này chưa chốt lịch.' };
      const h = lenh.hd || {};
      const x = { id: idMoi(k.dong), ma: goc.ma, khach: goc.khach, phong: goc.phong, pax: goc.pax, ngay: h.ngay, gio: h.gio || '', den: h.den || '', hd: h.hd, team: h.team || 'le_tan',
        tt: 'Chưa làm', ghiChu: h.ghiChu || '', an: h.an || '', uong: h.uong || '', lieuTrinh: h.lieuTrinh || '', dau: h.dau || '', thayDoi: 'Thêm mới', suaBoi: lenh.nguoi || '', suaLuc: bayGio(), xongLuc: '' };
      k.dong.push(x); luuKhoLich(k);
      return { ok: true, dong: x };
    }
    if (a === 'docVanHanh') {
      const h = homNay(), tu = congNgay(h, -7), den = congNgay(h, 7), coMa = {};
      k.dong.forEach((x) => { if (x.team !== 'khach' && x.ngay >= tu && x.ngay <= den) coMa[x.ma] = 1; });
      const booking = bookingDemo().filter((b) => b.vao && b.ra && b.ra >= tu && b.vao <= den && !/HUỶ/.test(b.ten))
        .map((b) => ({ ma: maBooking(b.vao, b.ten), ten: b.ten, phong: b.noiO, pax: b.pax, vao: b.vao, ra: b.ra }));
      const dem = {}, mai = congNgay(h, 1), itin = khoDemo();
      k.dong.forEach((x) => { if (x.team !== 'khach') dem[x.ma] = (dem[x.ma] || 0) + 1; });
      const chotLich = bookingDemo().filter((b) => b.vao && b.ra && b.vao <= mai && b.ra >= h && !/HUỶ/.test(b.ten)).map((b) => {
        const ma = maBooking(b.vao, b.ten);
        return { hang: b.hang, ma, ten: b.ten, pax: b.pax, vao: b.vao, ra: b.ra, retreat: b.retreat, noiO: b.noiO, ghiChu: b.ghiChu,
          itin: itin[ma] ? { ma, capNhat: itin[ma].capNhat } : null, lich: dem[ma] || 0 };
      });
      return { ok: true, capNhat: bayGio(), homNay: h, duaDon: xeDemo(tu, den), xacNhan: xnDemo(tu, den), binhLuan: blDemo(tu, den), chotLich,
        booking, donPhong: (k.donPhong || []).filter((x) => x.ngay >= tu && x.ngay <= den), dong: k.dong.filter((x) => coMa[x.ma] && (x.team === 'khach' || (x.ngay >= tu && x.ngay <= den))) };
    }
    if (a === 'docNgay') {
      const d = lenh.ngay, can = {}, chot = {};
      (lenh.ma || []).forEach((m) => { can[m] = 1; });
      k.dong.forEach((x) => { if (x.team !== 'khach' && x.ngay === d) can[x.ma] = 1; });
      k.dong.forEach((x) => { if (can[x.ma]) chot[x.ma] = (chot[x.ma] || 0) + 1; });
      return { ok: true, ngay: d, chot, xacNhan: xnDemo(d, d), binhLuan: blDemo(d, d), donPhong: (k.donPhong || []).filter((x) => x.ngay === d), dong: k.dong.filter((x) => can[x.ma] && (x.team === 'khach' || x.ngay === d)) };
    }
    if (a === 'xacNhanNgay') {
      k.xacNhan = (k.xacNhan || []).filter((x) => !(x.ngay === lenh.ngay && x.ma === lenh.ma));
      const x = lenh.xong ? { ngay: lenh.ngay, ma: lenh.ma, khach: lenh.khach || '', nguoi: lenh.nguoi || '', luc: bayGio() } : null;
      if (x) k.xacNhan.push(x);
      luuKhoLich(k);
      return { ok: true, xacNhan: x };
    }
    if (a === 'binhLuan') {
      const noiDung = String(lenh.noiDung || '').trim().slice(0, 500), nguoi = String(lenh.nguoi || '').trim().slice(0, 40);
      const boPhan = lenh.khoaPin === 'naia_pin_vh' ? lenh.boPhan : 'quan_ly';
      if (!noiDung) return { ok: false, thongBao: 'Chưa ghi nội dung.' };
      if (!nguoi) return { ok: false, thongBao: 'Chưa ghi tên người viết.' };
      const v = k.dong.find((d) => d.id === lenh.idViec && d.team !== 'khach');
      if (!v) return { ok: false, thongBao: 'Không tìm thấy hoạt động.' };
      const x = { id: 'BL' + Date.now(), luc: bayGio(), ngay: v.ngay, ma: v.ma, khach: v.khach, idViec: v.id, viec: (v.gio ? v.gio + ' ' : '') + v.hd,
        team: v.team, boPhan, nguoi, noiDung };
      (k.binhLuan = k.binhLuan || []).push(x);
      luuKhoLich(k);
      return { ok: true, binhLuan: x };
    }
    if (a === 'donPhong') {
      const v = lenh.viec || {}, sua = lenh.sua || {};
      const m = /^(vao|ra|o)\|(.+)\|(\d{4}-\d{2}-\d{2})$/.exec(String(v.id || ''));
      if (!m) return { ok: false, thongBao: 'Việc dọn phòng không hợp lệ.' };
      k.donPhong = k.donPhong || [];
      let x = k.donPhong.find((d) => d.id === v.id);
      if (!x) { x = { id: v.id, ngay: m[3], loai: { vao: 'Trước check-in', ra: 'Sau check-out', o: 'Trong kỳ ở' }[m[1]], ma: m[2], can: '', gio: '', hoiBoi: '', hoiLuc: '', tt: '', xongLuc: '', nguoi: '', ghiChu: '' }; k.donPhong.push(x); }
      x.khach = v.khach || ''; x.phong = v.phong || '';
      if (sua.can !== undefined) { x.can = sua.can; x.hoiBoi = sua.can ? lenh.nguoi || '' : ''; x.hoiLuc = sua.can ? bayGio() : ''; }
      if (sua.gio !== undefined) x.gio = sua.gio;
      if (sua.ghiChu !== undefined) x.ghiChu = sua.ghiChu;
      if (sua.xong !== undefined) { x.tt = sua.xong ? 'Đã dọn' : ''; x.xongLuc = sua.xong ? bayGio() : ''; x.nguoi = sua.xong ? lenh.nguoi || '' : ''; x.kiem = ''; x.kiemLuc = ''; x.kiemBoi = ''; }
      if (sua.kiem !== undefined) {
        if (m[1] === 'o') return { ok: false, thongBao: 'Sai lựa chọn kiểm tra.' };
        if (sua.kiem === 'Đạt' && !x.tt) return { ok: false, thongBao: 'Housekeeping chưa bấm Đã dọn phòng này.' };
        x.kiem = sua.kiem; x.kiemLuc = sua.kiem ? bayGio() : ''; x.kiemBoi = sua.kiem ? lenh.nguoi || '' : '';
        if (sua.kiem === 'Dọn lại') { x.tt = ''; x.xongLuc = ''; }
      }
      luuKhoLich(k);
      return { ok: true, donPhong: x };
    }
    if (a === 'danhDau') {
      const x = k.dong.find((d) => d.id === lenh.id);
      if (!x || x.team === 'khach') return { ok: false, thongBao: 'Không tìm thấy hoạt động.' };
      if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Hoạt động này đã bị huỷ.' };
      if (x.team === 'ngoai') return { ok: false, thongBao: 'Lịch riêng của khách không cần đánh dấu.' };
      x.tt = lenh.xong ? 'Đã làm' : 'Chưa làm'; x.xongLuc = lenh.xong ? bayGio() : '';
      luuKhoLich(k);
      return { ok: true, dong: x };
    }
    return null;
  }

  // Gửi lệnh POST. Trả object JSON của Apps Script, lỗi mạng thì throw.
  async function goi(lenh) {
    if (DEMO) {
      await new Promise((r) => setTimeout(r, 150));   // giả độ trễ mạng
      const kho = khoDemo();
      if (lenh.action === 'luuItin') {
        const bk = lenh.booking || {};
        if (!bk.ma) return { ok: false, thongBao: 'Itinerary này chưa gắn với booking.' };
        kho[bk.ma] = { capNhat: bayGio(), duLieu: lenh.duLieu, hang: bk.hang, vao: bk.vao };
        localStorage.setItem(KHOA_DEMO, JSON.stringify(kho));
        return { ok: true, capNhat: kho[bk.ma].capNhat };
      }
      if (lenh.action === 'guiItin') {
        const m = kho[lenh.ma];
        if (!m) return { ok: false, thongBao: 'Chưa có itinerary của booking này. Tạo itinerary trước.' };
        const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
        m.daGui = lenh.gui ? p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear() + (lenh.nguoi ? ' · ' + lenh.nguoi : '') : '';
        localStorage.setItem(KHOA_DEMO, JSON.stringify(kho));
        return { ok: true, daGui: m.daGui };
      }
      if (lenh.action === 'docItin') {
        const m = kho[lenh.ma];
        return m ? { ok: true, capNhat: m.capNhat, duLieu: m.duLieu } : { ok: false, thongBao: 'Không tìm thấy itinerary.' };
      }
      if (lenh.action === 'nhacDonPhong') {   // DEMO: không gửi thông báo thật, chỉ ghi giờ đã nhắc
        const k = nhacDemo(), id = (lenh.viec || {}).id || '', luc = bayGio().slice(-5);
        if (k[id] && phutTu(k[id]) > -NHAC_CACH_PHUT) return { ok: false, thongBao: 'Vừa nhắc lúc ' + k[id] + '. Đợi ' + NHAC_CACH_PHUT + ' phút rồi nhắc lại.' };
        k[id] = luc;
        localStorage.setItem(KHOA_DEMO_NHAC, JSON.stringify({ ngay: homNay(), ds: k }));
        return { ok: true, luc };
      }
      return demoXe(lenh) || demoGiu(lenh) || demoLich(lenh) || { ok: false, thongBao: 'Lệnh không hợp lệ.' };
    }
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // text/plain: không cần preflight CORS
      body: JSON.stringify(Object.assign({ pin: localStorage.getItem(lenh.khoaPin || KHOA_PIN) || '' }, lenh, { khoaPin: undefined })),
    });
    return r.json();
  }

  // Demo: gắn trạng thái itinerary / lịch thực tế đã lưu trong máy vào danh sách booking giả.
  function ganItinDemo(ds) {
    const kho = khoDemo();
    const dem = {}, viec = {};
    khoLich().dong.forEach((x) => {
      if (x.team === 'khach') return;
      dem[x.ma] = (dem[x.ma] || 0) + 1;
      (viec[x.ma] = viec[x.ma] || []).push({ ngay: x.ngay, gio: x.gio, den: x.den || '', hd: x.hd, team: x.team, tt: x.tt, xongLuc: x.xongLuc });
    });
    return ds.map((k) => {
      const ma = maBooking(k.vao, k.ten);
      const m = kho[ma];
      return Object.assign({}, k, { ma, itin: m ? { ma, capNhat: m.capNhat, daGui: m.daGui || '' } : null, lich: dem[ma] || 0, viec: viec[ma] || [] });
    });
  }

  // Việc phải bấm "Đã làm" (không tính thông tin khách, lịch riêng của khách, việc đã huỷ).
  // Lớp yoga (giáo viên riêng dạy) do Lễ tân bấm "Đã làm" (07/12).
  function canDanhDau(x) {
    if (!x || x.team === 'khach' || x.tt === 'Huỷ' || x.tt === 'Không đến') return false;   // 'Không đến': Mini-retreat (20/12)
    const t = TEAM.find((t) => t.id === x.team);
    return !(t && t.chung);
  }
  function phutCua(gio) { const p = String(gio || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : null; }
  // Quá giờ mà team chưa bấm "Đã làm": ngày đã qua, hoặc hôm nay đã quá giờ kết thúc 15 phút
  // (không ghi giờ kết thúc thì coi như dài 60 phút; không ghi giờ thì chờ hết ngày).
  function chuaXongQuaGio(x, luc) {
    if (!canDanhDau(x) || x.tt === 'Đã làm') return false;
    const hn = homNay();
    if (x.ngay < hn) return true;
    if (x.ngay > hn || !x.gio) return false;
    const bd = phutCua(x.gio), kt = phutCua(x.den);
    if (bd == null) return false;
    const now = luc || new Date();
    return now.getHours() * 60 + now.getMinutes() > (kt != null && kt > bd ? kt : bd + 60) + 15;
  }
  // Tiến độ 1 booking: { tong, xong, quaGio: [việc] }
  function tienDo(viec, luc) {
    const ds = (viec || []).filter(canDanhDau);
    return { tong: ds.length, xong: ds.filter((x) => x.tt === 'Đã làm').length,
      quaGio: ds.filter((x) => chuaXongQuaGio(x, luc)).sort((a, b) => (a.ngay + a.gio).localeCompare(b.ngay + b.gio)) };
  }

  // ---------- Bình luận ----------
  const BO_PHAN_BL = { spa: 'Spa', bep: 'Bếp', le_tan: 'Lễ tân', hk: 'Housekeeping', quan_ly: 'Quản lý', chu: 'Hương' };
  // Bình luận theo việc: { idViec: [bl…] } (cũ → mới).
  function blTheoViec(ds) {
    const m = {};
    (ds || []).slice().sort((a, b) => a.id.localeCompare(b.id)).forEach((x) => { (m[x.idViec] = m[x.idViec] || []).push(x); });
    return m;
  }
  // Việc có bình luận cuối do team (Spa / Bếp) viết = chưa ai trả lời. Trả [bình luận cuối…].
  function blChuaTraLoi(ds) {
    const m = blTheoViec(ds);
    return Object.keys(m).map((k) => m[k][m[k].length - 1]).filter((x) => x.boPhan === 'spa' || x.boPhan === 'bep');
  }

  window.NaiaKetNoi = { DEMO, maBooking, goi, ganItinDemo, xeDemo, xnDemo, blDemo, bookingDemo, nhacDemo, giuDemo };
  window.NaiaLich = { xeKhop, canhBaoKhach, viecDonPhong, LOAI_DON, GIO_CHECK_IN, GIO_CHECK_OUT, remarkTheoTeam, tachRemark, ghepRemark, luuYTeam, BO_PHAN_BL, blTheoViec, blChuaTraLoi, canDanhDau, chuaXongQuaGio, tienDo, TEAM, teamCua, thongTinTeam, buaAn, gio24, khoangGio, trungGioVang, khungGio, congNgay, homNay, ngayNgan, tuItinerary, thongTinTuItinerary, lichMau };
})();

// Kiểu App Store: dòng ngày nhỏ (VD "CHỦ NHẬT, 6 THÁNG 12") ở trên tiêu đề lớn của mỗi trang.
(function () {
  const THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  function gan() {
    const d = new Date();
    const chu = THU[d.getDay()] + ', ' + d.getDate() + ' tháng ' + (d.getMonth() + 1);
    document.querySelectorAll('.dau h1').forEach((h) => {
      let p = h.previousElementSibling;
      if (!p || !p.classList.contains('ngay-tren')) { p = document.createElement('p'); p.className = 'ngay-tren'; h.before(p); }
      p.textContent = chu;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', gan); else gan();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) gan(); });
})();

// Đồ hoạ nhỏ kiểu Apple, dùng chung 2 app.
(function () {
  // Vòng tiến độ kiểu Apple Fitness. xong/tong = số việc; co = cỡ (px).
  function vong(xong, tong, co) {
    co = co || 64; const net = Math.max(6, Math.round(co / 8)), r = (co - net) / 2, cv = 2 * Math.PI * r;
    const tl = tong ? Math.min(1, xong / tong) : 0;
    return '<svg class="vong" width="' + co + '" height="' + co + '" viewBox="0 0 ' + co + ' ' + co + '" role="img" aria-label="Đã làm ' + xong + ' trên ' + tong + '">' +
      '<circle cx="' + co / 2 + '" cy="' + co / 2 + '" r="' + r + '" fill="none" stroke-width="' + net + '" class="vong-nen"/>' +
      '<circle cx="' + co / 2 + '" cy="' + co / 2 + '" r="' + r + '" fill="none" stroke-width="' + net + '" stroke-linecap="round" class="vong-chay" ' +
      'stroke-dasharray="' + cv.toFixed(1) + '" stroke-dashoffset="' + (cv * (1 - tl)).toFixed(1) + '" transform="rotate(-90 ' + co / 2 + ' ' + co / 2 + ')"/></svg>';
  }
  // Ảnh đại diện chữ cái đầu (như Danh bạ iPhone), màu theo tên.
  function avt(ten) {
    const t = String(ten || '?').replace(/&/g, ' ').trim().split(/\s+/).filter(Boolean);
    const chu = ((t[0] || '?')[0] + (t.length > 1 ? t[t.length - 1][0] : '')).toUpperCase();
    let h = 0; for (const c of String(ten)) h = (h * 31 + c.charCodeAt(0)) % 360;
    return '<span class="avt" style="--h:' + h + '" aria-hidden="true">' + chu.replace(/[<>&"]/g, '') + '</span>';
  }
  // Chấm tiến độ ngày ở retreat: ●●●○
  function chamNgay(thu, tong) {
    if (!tong || tong > 14) return '';
    let s = ''; for (let i = 1; i <= tong; i++) s += '<i class="' + (i < thu ? 'qua' : i === thu ? 'nay' : '') + '"></i>';
    return '<span class="cham-ngay" aria-hidden="true">' + s + '</span>';
  }
  // Khung xám nhấp nháy khi đang tải (thay chữ "Đang tải")
  function khungTai() {
    const the = '<div class="kt-the"><i class="kt kt-tron"></i><div><i class="kt" style="width:55%"></i><i class="kt" style="width:80%"></i></div></div>';
    return '<div class="khung-tai" aria-busy="true" aria-label="Đang tải"><i class="kt kt-tieu-de"></i><div class="kt-luoi"><i class="kt kt-o"></i><i class="kt kt-o"></i><i class="kt kt-o"></i></div>' + the + the + the + '</div>';
  }
  function hienKhungTai() { const m = document.getElementById('noi-dung'); if (m && !m.innerHTML.trim()) m.innerHTML = khungTai(); }
  window.NaiaUI = { vong, avt, chamNgay, khungTai, hienKhungTai };
  // Tiêu đề lớn thu nhỏ khi cuộn (như iOS).
  let cuon = false;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (!cuon && y > 64) { cuon = true; document.body.classList.add('da-cuon'); }
    else if (cuon && y < 8) { cuon = false; document.body.classList.remove('da-cuon'); }
  }, { passive: true });
})();

// 19/12: đã bỏ đoạn chặn phóng to (khongZoom: chặn chụm 2 ngón, Ctrl/⌘ + lăn chuột, Ctrl/⌘ + - 0) theo yêu cầu cho phóng to.

// ---------- Menu Bếp (09/12) + Spa (10/12): ô Món ăn / Đồ uống / Liệu trình / Dầu ở app Vận hành có danh sách chọn theo menu Naia Cafe (không giá, bỏ Cake) ----------
// Chọn 1 món → thêm vào ô chữ (chọn lại món đã có → tăng số lượng "2 Pancakes"). Ô chữ vẫn gõ thêm được (VD: không hành, ít đá).
(function () {
  'use strict';
  const MENU_AN = [
    ['Veggie breakfasts', ['Pancakes', 'Spinach Omelet', 'Cheese Omelet', 'Mushroom + Avocado Toast', 'Grilled Cheese Toastie', 'Salmon + Avocado Toast']],
    ['All day vegan dishes', ['Vegan Tempeh Spring Rolls', 'Vegan Caramelised Tempeh', 'Bún Riêu Vegan Noodle Soup']],
    ['All day seafood dishes', ['Grilled Tuna Salad', 'Bún Cá Fish Noodle Soup', 'Bún Chả Noodle Salad', 'Shrimp in Garlic + Olive Oil']],
    ['Smoothie bowls & yogurt', ['Green Smoothie Bowl', 'Coconut Smoothie Bowl', 'Blueberry Smoothie Bowl', 'Seasonal Fruits with Yogurt']],
  ];
  const MENU_UONG = [
    ['Smoothie', ['Mixed Smoothies', 'Mixed Coconut Smoothies', 'Mango Smoothies']],
    ['Detox juice', ['Green Glow', 'Heart Beat', 'Orange Sunrise']],
    ['Juice', ['Pineapple Juice', 'Orange Juice', 'Passion Fruit Juice', 'Lime Juice']],
    ['Kombucha', ['Kombucha Hibiscus', 'Kombucha Original', 'Kombucha Salted Lime']],
    ['Coconut · water', ['Fresh Coconut', 'Mineral Water', 'Sparkling Water']],
    ['Coffee', ['Vietnamese Milk Coffee', 'Cappuccino', 'Latte', 'Flat White', 'Coconut Coffee', 'Espresso', 'Americano']],
    ['Matcha', ['Coconut Matcha', 'Matcha Latte']],
    ['Tea', ['Green Tea', 'Ginger Tea', 'Brown Rice Tea']],
  ];
  // Menu Spa (10/12): tiêu đề trong menu spa Naia, không giá, không số phút (người dùng bỏ); Scrub / Wrap / Facial chỉ 1 mục, không tách loại.
  const MENU_SPA = [
    ['Body therapy', ['Aromatherapy Massage', 'Herbal Compress Massage', 'Hot Stone Massage', 'Bamboo Roller Massage', 'Trigger Point Massage']],
    ['Khác', ['Body Scrub', 'Body Wrap', 'Facial Care', 'Foot Care']],
  ];
  const MENU_DAU = [['Dầu massage', ['Green Scent', 'Spring Garden', 'Love Cuddle', 'Tra Que Herb']]];
  const escM = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function themMon(o, ten) {
    const ds = o.value.split(/\s*,\s*/).filter(Boolean);
    const i = ds.findIndex((s) => s.replace(/^\d+\s*x?\s*/i, '').toLowerCase() === ten.toLowerCase());
    if (i >= 0) { const m = /^(\d+)/.exec(ds[i]); ds[i] = ((m ? +m[1] : 1) + 1) + ' ' + ten; } else ds.push(ten);
    o.value = ds.join(', ');
    o.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function gan(id, menu, nhan, goiY) {
    const o = document.getElementById(id);
    if (!o || o.dataset.menu) return;
    o.dataset.menu = '1';
    o.removeAttribute('list');
    o.placeholder = goiY || 'Chọn ở trên, hoặc gõ thêm ghi chú (VD: không hành)';
    const s = document.createElement('select');
    s.className = 'chon-mon'; s.setAttribute('aria-label', nhan);
    s.innerHTML = '<option value="">＋ ' + nhan + '</option>' + menu.map(([g, ds]) =>
      '<optgroup label="' + escM(g) + '">' + ds.map((t) => '<option>' + escM(t) + '</option>').join('') + '</optgroup>').join('');
    s.addEventListener('change', () => { if (s.value) { themMon(o, s.value); s.value = ''; } });
    o.parentNode.insertBefore(s, o);
    // Các món đã chọn hiện thành nút nhỏ có dấu ×: bấm × bớt 1 phần (còn 1 thì xoá món đó).
    const ds = document.createElement('div');
    ds.className = 'mon-da-chon';
    o.parentNode.insertBefore(ds, o.nextSibling);
    const veDs = () => {
      const mon = o.value.split(/\s*,\s*/).filter(Boolean);
      ds.innerHTML = mon.map((t, i) => '<button type="button" data-i="' + i + '" aria-label="Bớt ' + escM(t) + '">' + escM(t) + ' ' + NaiaIc.xoa + '</button>').join('');
    };
    ds.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return;
      const mon = o.value.split(/\s*,\s*/).filter(Boolean), i = +b.dataset.i;
      const m = /^(\d+)\s+(.+)$/.exec(mon[i] || '');
      if (m && +m[1] > 2) mon[i] = (+m[1] - 1) + ' ' + m[2]; else if (m && +m[1] === 2) mon[i] = m[2]; else mon.splice(i, 1);
      o.value = mon.join(', '); veDs();
    });
    o.addEventListener('input', veDs);
    // Hộp mở lại với món khác (app gán .value trực tiếp) → vẽ lại khi ô được hiện / bấm vào hộp.
    new MutationObserver(veDs).observe(o.closest('dialog') || document.body, { attributes: true, attributeFilter: ['open', 'hidden'], subtree: true });
    veDs();
  }
  function chay() {
    if (!/\/van-hanh\//.test(location.pathname)) return;   // chỉ app Vận hành (app Quản lý chỉ xem)
    gan('f-an', MENU_AN, 'Chọn món từ menu');
    gan('f-uong', MENU_UONG, 'Chọn đồ uống từ menu');
    gan('f-lieu', MENU_SPA, 'Chọn liệu trình từ menu', 'Chọn ở trên, hoặc gõ thêm ghi chú (VD: lực nhẹ)');
    gan('f-dau', MENU_DAU, 'Chọn dầu massage', 'Chọn ở trên (không bắt buộc)');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})();

// Giao diện "kiểu Apple" (18/12): luôn bật cho cả 2 app (người dùng chọn, không có công tắc tắt).
(function kieuApple() {
  if (typeof document === 'undefined') return;
  try { localStorage.removeItem('naia-apple'); } catch (e) { /* bỏ qua */ }
  const goc = (document.currentScript && document.currentScript.src || location.href).replace(/[^/]*$/, '');
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = goc + 'apple.css'; document.head.append(l);
  const s = document.createElement('script'); s.src = goc + 'apple.js'; s.defer = true; document.head.append(s);
  // Giao diện Liquid Glass (18/12): luôn bật (người dùng chọn, không có công tắc)
  try { localStorage.removeItem('naia-glass'); } catch (e) { /* bỏ qua */ }
  document.documentElement.classList.add('glass');
  const g = document.createElement('link'); g.rel = 'stylesheet'; g.href = goc + 'glass.css'; document.head.append(g);
})();

// Hộp hỏi / báo của app (19/12, soát giao diện): thay alert / confirm / prompt của trình duyệt
// (hộp xám, không hợp giao diện kính, chặn cả trang). Dùng dialog.hop nên có lò xo + vuốt xuống để đóng như các hộp khác.
//   NaiaHoi.bao('Lỗi …')                       → Promise, chỉ có nút OK
//   await NaiaHoi.hoi('Xoá …?', { nut: 'Xoá', nguy: true })   → true / false
//   await NaiaHoi.nhap('Tên của bạn', 'gợi ý')  → chuỗi đã gõ, hoặc null nếu Huỷ
(function hopHoi() {
  if (typeof document === 'undefined') return;
  function mo(chu, tuyChon) {
    const o = tuyChon || {};
    return new Promise((xong) => {
      let kq = false;   // không dựa vào returnValue: apple.js vá close() (lò xo) nên giá trị trả về bị mất
      const h = document.createElement('dialog');
      h.className = 'hop hop-hoi';
      h.setAttribute('aria-label', 'Hộp hỏi');
      const f = document.createElement('form'); f.method = 'dialog';
      const p = document.createElement('p'); p.className = 'hoi-chu'; p.textContent = chu; f.append(p);
      let o_ = null;
      if (o.nhap) {
        o_ = document.createElement('input'); o_.className = 'hoi-o'; o_.value = o.macDinh || '';
        o_.setAttribute('aria-label', chu); o_.autocomplete = o.autocomplete || 'off'; o_.enterKeyHint = 'done'; if (o.inputmode) o_.inputMode = o.inputmode;
        f.append(o_);
      }
      const hang = document.createElement('div'); hang.className = 'hang-nut';
      if (!o.chiOk) {
        const huy = document.createElement('button'); huy.type = 'button'; huy.className = 'nut-chinh'; huy.textContent = o.huy || 'Huỷ';
        huy.onclick = () => { kq = false; h.close(); }; hang.append(huy);
      }
      const ok = document.createElement('button'); ok.type = 'submit'; ok.value = 'ok';
      ok.className = o.nguy ? 'nut-chinh hoi-nguy' : 'nut-phu'; ok.textContent = o.nut || 'OK';  // repo này: .nut-phu = nút đậm, .nut-chinh = nút nhạt
      hang.append(ok); f.append(hang); h.append(f);
      f.addEventListener('submit', (e) => { e.preventDefault(); kq = true; h.close(); });
      h.addEventListener('close', () => {
        const dong = kq;
        setTimeout(() => h.remove(), 600);
        if (o.nhap) xong(dong ? o_.value : null); else xong(o.chiOk ? undefined : dong);
      }, { once: true });
      document.body.append(h);
      h.showModal();
      if (o_) setTimeout(() => o_.focus(), 50);
    });
  }
  window.NaiaHoi = {
    bao: (chu) => mo(chu, { chiOk: true }),
    hoi: (chu, tuyChon) => mo(chu, tuyChon),
    nhap: (chu, macDinh, tuyChon) => mo(chu, Object.assign({ nhap: true, macDinh, nut: 'Xong' }, tuyChon)),
  };
})();
