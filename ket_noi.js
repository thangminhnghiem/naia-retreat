/* Kết nối Apps Script dùng chung cho app lịch và trang itinerary.
   Cần config.js nạp trước (window.NAIA_API_URL). Không có URL = chế độ DEMO: itinerary lưu trong máy. */
(function () {
  'use strict';
  const API = (window.NAIA_API_URL || '').trim();
  const DEMO = !API || /[?&]demo\b/.test(location.search);
  const KHOA_PIN = 'naia_pin';
  const KHOA_DEMO = 'naia_demo_itin';

  // Phải giống maBooking_ trong apps_script/Code.gs.
  function maBooking(vao, ten) {
    return vao + '|' + String(ten || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
  }

  function khoDemo() { try { return JSON.parse(localStorage.getItem(KHOA_DEMO) || '{}'); } catch (e) { return {}; } }
  function bayGio() {
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // Gửi lệnh POST (luuItin / docItin). Trả object JSON của Apps Script, lỗi mạng thì throw.
  async function goi(lenh) {
    if (DEMO) {
      const kho = khoDemo();
      if (lenh.action === 'luuItin') {
        const bk = lenh.booking || {};
        if (!bk.ma) return { ok: false, thongBao: 'Itinerary này chưa gắn với booking.' };
        kho[bk.ma] = { capNhat: bayGio(), duLieu: lenh.duLieu, hang: bk.hang, vao: bk.vao };
        localStorage.setItem(KHOA_DEMO, JSON.stringify(kho));
        return { ok: true, capNhat: kho[bk.ma].capNhat };
      }
      if (lenh.action === 'docItin') {
        const m = kho[lenh.ma];
        return m ? { ok: true, capNhat: m.capNhat, duLieu: m.duLieu } : { ok: false, thongBao: 'Không tìm thấy itinerary.' };
      }
      return { ok: false, thongBao: 'Lệnh không hợp lệ.' };
    }
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // text/plain: không cần preflight CORS
      body: JSON.stringify(Object.assign({ pin: localStorage.getItem(KHOA_PIN) || '' }, lenh)),
    });
    return r.json();
  }

  // Demo: gắn trạng thái itinerary đã lưu trong máy vào danh sách booking giả.
  function ganItinDemo(ds) {
    const kho = khoDemo();
    return ds.map((k) => {
      const ma = maBooking(k.vao, k.ten);
      const m = kho[ma];
      return Object.assign({}, k, { ma, itin: m ? { ma, capNhat: m.capNhat } : null });
    });
  }

  window.NaiaKetNoi = { DEMO, maBooking, goi, ganItinDemo };
})();
