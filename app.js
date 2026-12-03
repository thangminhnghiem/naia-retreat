/* Naia 4D Retreat — app xem lịch retreat (chỉ đọc). */
(function () {
  'use strict';

  const API = (window.NAIA_API_URL || '').trim();
  const DEMO = !API || /[?&]demo\b/.test(location.search);
  const KHOA_PIN = 'naia_pin';
  const KHOA_DL = 'naia_du_lieu';

  const $ = (s) => document.querySelector(s);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let duLieu = null;          // { capNhat, dong: [...] }
  let man = 'ngay';
  let ngayChon = homNay();
  let thangChon = ngayChon.slice(0, 7);
  let tuKhoa = '';
  let caCu = false;

  // ---------- Ngày ----------
  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function homNay() { return iso(new Date()); }
  function tuIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function congNgay(s, n) { const d = tuIso(s); d.setDate(d.getDate() + n); return iso(d); }
  function soDem(a, b) { return Math.round((tuIso(b) - tuIso(a)) / 86400000); }
  function ngayNgan(s) { if (!s) return '?'; const d = tuIso(s); return d.getDate() + '/' + (d.getMonth() + 1); }
  function ngayDai(s) {
    const d = tuIso(s);
    return THU[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function tenThang(ym) { const [y, m] = ym.split('-'); return 'Tháng ' + Number(m) + '/' + y; }

  // ---------- Dữ liệu ----------
  function laHuy(k) {
    return /HUỶ|HỦY|HUỲ/.test((k.ten || '') + ' ' + (k.ghiChu || '')) || /cancel|huỷ|hủy/i.test(k.status || '');
  }
  function soKhach(k) { const n = parseInt(k.pax, 10); return n > 0 ? n : 1; }
  function chuanHoa(ds) {
    return ds.map((k) => Object.assign({}, k, { huy: laHuy(k) }));
  }
  function hopLe() { return duLieu ? duLieu.dong.filter((k) => k.vao && k.ra) : []; }

  function theoNgay(d) {
    const kq = { vao: [], o: [], ra: [] };
    hopLe().forEach((k) => {
      if (k.vao === d) kq.vao.push(k);
      else if (k.ra === d) kq.ra.push(k);
      else if (k.vao < d && d < k.ra) kq.o.push(k);
    });
    return kq;
  }
  function tongKhach(ds) { return ds.filter((k) => !k.huy).reduce((s, k) => s + soKhach(k), 0); }

  // ---------- Tải ----------
  async function tai(pin, imLang) {
    const nut = $('#nut-tai');
    nut.classList.add('dang-quay');
    try {
      let kq;
      if (DEMO) {
        kq = { ok: true, capNhat: new Date().toISOString(), dong: duLieuDemo() };
      } else {
        const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'pin=' + encodeURIComponent(pin), { cache: 'no-store' });
        kq = await r.json();
      }
      if (!kq.ok) {
        if (kq.loi === 'sai_pin' || kq.loi === 'khoa') { thoat(kq.thongBao); return false; }
        throw new Error(kq.thongBao || 'Lỗi không rõ');
      }
      duLieu = { capNhat: kq.capNhat, dong: chuanHoa(kq.dong) };
      caCu = false;
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      $('#bao-loi').hidden = true;
      return true;
    } catch (e) {
      const cu = localStorage.getItem(KHOA_DL);
      if (cu && !duLieu) duLieu = JSON.parse(cu);
      caCu = !!duLieu;
      if (!imLang || !duLieu) {
        $('#bao-loi').textContent = duLieu
          ? 'Không tải được dữ liệu mới (mất mạng?). Đang hiện bản lưu gần nhất.'
          : 'Không tải được dữ liệu: ' + e.message;
        $('#bao-loi').hidden = false;
      }
      return !!duLieu;
    } finally {
      nut.classList.remove('dang-quay');
      veDau();
    }
  }

  function veDau() {
    if (!duLieu) { $('#cap-nhat').textContent = ''; return; }
    const t = new Date(duLieu.capNhat);
    $('#cap-nhat').textContent = (caCu ? 'Bản lưu · ' : 'Cập nhật ') +
      t.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + t.toLocaleDateString('vi-VN');
  }

  // ---------- PIN ----------
  function thoat(thongBao) {
    localStorage.removeItem(KHOA_PIN);
    localStorage.removeItem(KHOA_DL);
    duLieu = null;
    $('#app').hidden = true;
    $('#man-pin').hidden = false;
    $('#loi-pin').textContent = thongBao || '';
    $('#o-pin').value = '';
  }

  $('#form-pin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const pin = $('#o-pin').value.trim();
    $('#loi-pin').textContent = 'Đang kiểm tra…';
    localStorage.setItem(KHOA_PIN, pin);
    $('#app').hidden = false; $('#man-pin').hidden = true;
    const ok = await tai(pin, false);
    if (ok) { $('#loi-pin').textContent = ''; ve(); }
    else if (!$('#man-pin').hidden) { /* đã về màn PIN */ }
    else { thoat('Không tải được dữ liệu. Kiểm tra mạng rồi thử lại.'); }
  });

  $('#nut-tai').addEventListener('click', async () => {
    if (await tai(localStorage.getItem(KHOA_PIN) || '', false)) ve();
  });

  document.querySelectorAll('.thanh-duoi button').forEach((b) => {
    b.addEventListener('click', () => { man = b.dataset.man; ve(); window.scrollTo(0, 0); });
  });

  // ---------- Vẽ ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function theKhach(k, loai, hienNgay) {
    const dem = k.vao && k.ra ? soDem(k.vao, k.ra) : null;
    return '<article class="the ' + (loai || '') + (k.huy ? ' huy' : '') + '">' +
      '<div class="hang1"><span class="ten">' + esc(k.ten || '(chưa có tên)') + '</span>' +
      '<span class="pax">' + soKhach(k) + ' khách</span></div>' +
      '<div class="chi-tiet">' +
      (k.retreat ? '<span class="nhan">' + esc(k.retreat) + '</span>' : '') +
      (k.noiO ? '<span class="nhan">' + esc(k.noiO) + '</span>' : '') +
      (hienNgay ? '<span class="nhan ngay">' + ngayNgan(k.vao) + ' → ' + ngayNgan(k.ra) + (dem ? ' · ' + dem + ' đêm' : '') + '</span>' : '') +
      (k.huy ? '<span class="nhan trang-thai">ĐÃ HUỶ</span>' : (k.status ? '<span class="nhan trang-thai">' + esc(k.status) + '</span>' : '')) +
      '</div>' +
      (k.ghiChu ? '<div class="ghi-chu">' + esc(k.ghiChu) + '</div>' : '') +
      '</article>';
  }

  function danhSach(ds, loai, hienNgay, rong) {
    if (!ds.length) return '<p class="trong">' + rong + '</p>';
    return ds.map((k) => theKhach(k, loai, hienNgay)).join('');
  }

  function veNgay() {
    const t = theoNgay(ngayChon);
    const nhan = ngayChon === homNay() ? 'Hôm nay' : ngayChon === congNgay(homNay(), 1) ? 'Ngày mai' : ngayDai(ngayChon);
    return '<div class="chon-ngay">' +
      '<button class="nut-nho" data-lui aria-label="Ngày trước">‹</button>' +
      '<div class="giua"><div class="ten-ngay">' + nhan + '</div>' +
      '<input type="date" id="o-ngay" value="' + ngayChon + '" aria-label="Chọn ngày"></div>' +
      '<button class="nut-nho" data-toi aria-label="Ngày sau">›</button></div>' +
      (ngayChon !== homNay() ? '<p style="text-align:center;margin:-4px 0 12px"><button class="nut-nho" data-hom-nay>Về hôm nay</button></p>' : '') +
      '<div class="tong">' +
      '<div class="o-so vao"><b>' + tongKhach(t.vao) + '</b><span>khách check-in</span></div>' +
      '<div class="o-so o"><b>' + tongKhach(t.o) + '</b><span>khách đang ở</span></div>' +
      '<div class="o-so ra"><b>' + tongKhach(t.ra) + '</b><span>khách check-out</span></div></div>' +
      '<h2 class="nhom">Check-in</h2>' + danhSach(t.vao, 'vao', true, 'Không có ai check-in.') +
      '<h2 class="nhom">Đang ở</h2>' + danhSach(t.o, 'o', true, 'Không có ai đang ở.') +
      '<h2 class="nhom">Check-out</h2>' + danhSach(t.ra, 'ra', true, 'Không có ai check-out.');
  }

  function veSapToi() {
    const hn = homNay();
    const ds = hopLe().filter((k) => k.ra >= hn).sort((a, b) => a.vao.localeCompare(b.vao) || a.ten.localeCompare(b.ten));
    let html = '';
    const loi = duLieu.dong.filter((k) => !(k.vao && k.ra) && !/finish/i.test(k.status || ''));
    if (loi.length) {
      html += '<p class="bao bao-loi" style="margin:0 0 12px">' + loi.length +
        ' dòng có ngày check-in/out không đọc được (hàng ' + loi.map((k) => k.hang).join(', ') +
        ' trong Sheet). Kiểm tra lại cột ngày.</p>';
    }
    if (!ds.length) return html + '<p class="trong">Chưa có booking sắp tới.</p>';
    let thang = '';
    ds.forEach((k) => {
      const ym = k.vao < hn ? hn.slice(0, 7) : k.vao.slice(0, 7);
      if (ym !== thang) { thang = ym; html += '<h2 class="nhom">' + tenThang(ym) + '</h2>'; }
      html += theKhach(k, k.vao <= hn ? 'o' : '', true);
    });
    return html;
  }

  function veLich() {
    const [y, m] = thangChon.split('-').map(Number);
    const dau = new Date(y, m - 1, 1);
    const batDau = new Date(dau); batDau.setDate(1 - ((dau.getDay() + 6) % 7)); // tuần bắt đầu thứ 2
    const hn = homNay();
    const ds = hopLe().filter((k) => !k.huy);
    let o = '';
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach((t) => { o += '<div class="thu">' + t + '</div>'; });
    for (let i = 0; i < 42; i++) {
      const d = new Date(batDau); d.setDate(batDau.getDate() + i);
      const s = iso(d);
      if (i >= 35 && d.getMonth() !== m - 1) break;
      const dangO = ds.filter((k) => k.vao <= s && s < k.ra).reduce((t, k) => t + soKhach(k), 0);
      const coVao = ds.some((k) => k.vao === s), coRa = ds.some((k) => k.ra === s);
      o += '<button class="ngay' + (d.getMonth() !== m - 1 ? ' ngoai' : '') + (s === hn ? ' hom-nay' : '') +
        (dangO ? ' co-khach' : '') + '" data-ngay="' + s + '" aria-label="' + ngayDai(s) + ': ' + dangO + ' khách">' +
        '<span>' + d.getDate() + '</span><span class="so-khach">' + (dangO || '') + '</span>' +
        '<span class="cham">' + (coVao ? '<i class="v"></i>' : '') + (coRa ? '<i class="r"></i>' : '') + '</span></button>';
    }
    return '<div class="dau-thang"><button class="nut-nho" data-thang="-1" aria-label="Tháng trước">‹</button>' +
      '<h2>' + tenThang(thangChon) + '</h2><button class="nut-nho" data-thang="1" aria-label="Tháng sau">›</button></div>' +
      '<div class="luoi">' + o + '</div>' +
      '<div class="chu-thich"><span>Số = khách ở đêm đó</span><span><i style="background:var(--vao)"></i>check-in</span>' +
      '<span><i style="background:var(--ra)"></i>check-out</span></div>' +
      '<p class="phu" style="margin:0 2px">Bấm vào một ngày để xem chi tiết.</p>';
  }

  function veTim() {
    return '<input class="o-tim" id="o-tim" type="search" placeholder="Tên khách, retreat, nơi ở…" value="' + esc(tuKhoa) + '">' +
      '<div id="kq-tim">' + ketQuaTim() + '</div>';
  }
  function boDau(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
  function ketQuaTim() {
    const q = boDau(tuKhoa.trim());
    if (!q) return '<p class="trong">Gõ để tìm trong toàn bộ booking (cả cũ và mới).</p>';
    const ds = duLieu.dong.filter((k) => boDau([k.ten, k.retreat, k.noiO, k.ghiChu, k.status].join(' ')).includes(q))
      .sort((a, b) => (b.vao || '').localeCompare(a.vao || ''));
    return '<p class="phu" style="margin:4px 2px 10px">' + ds.length + ' kết quả</p>' + danhSach(ds, '', true, 'Không thấy.');
  }

  function ve() {
    if (!duLieu) return;
    document.querySelectorAll('.thanh-duoi button').forEach((b) => b.classList.toggle('dang-chon', b.dataset.man === man));
    const nd = $('#noi-dung');
    nd.innerHTML = man === 'ngay' ? veNgay() : man === 'sap-toi' ? veSapToi() : man === 'lich' ? veLich() : veTim();

    if (man === 'ngay') {
      nd.querySelector('[data-lui]').onclick = () => { ngayChon = congNgay(ngayChon, -1); ve(); };
      nd.querySelector('[data-toi]').onclick = () => { ngayChon = congNgay(ngayChon, 1); ve(); };
      const hn = nd.querySelector('[data-hom-nay]'); if (hn) hn.onclick = () => { ngayChon = homNay(); ve(); };
      nd.querySelector('#o-ngay').onchange = (e) => { if (e.target.value) { ngayChon = e.target.value; ve(); } };
    } else if (man === 'lich') {
      nd.querySelectorAll('[data-thang]').forEach((b) => b.onclick = () => {
        const [y, m] = thangChon.split('-').map(Number);
        thangChon = iso(new Date(y, m - 1 + Number(b.dataset.thang), 1)).slice(0, 7); ve();
      });
      nd.querySelectorAll('[data-ngay]').forEach((b) => b.onclick = () => { ngayChon = b.dataset.ngay; man = 'ngay'; ve(); window.scrollTo(0, 0); });
    } else if (man === 'tim') {
      const o = nd.querySelector('#o-tim');
      o.oninput = () => { tuKhoa = o.value; nd.querySelector('#kq-tim').innerHTML = ketQuaTim(); };
    }
  }

  // ---------- Demo ----------
  function duLieuDemo() {
    const h = homNay();
    const mau = [
      [-6, 3, '4Y-New', 'SPA - LÚA', 'Anna Beispiel', 1, ''],
      [-2, 3, '4Y-New', 'SPA - TRƯỚC', 'Ben & Clara', 2, 'Đón sân bay 10:30'],
      [-1, 4, '4Y-New + 1ET', 'NAIA MỚI', 'David Demo', 1, ''],
      [0, 3, '4Y-New', 'SPA - LÚA', 'Emma Test', 1, 'Ăn chay'],
      [0, 5, '1ET + 4Y.N', 'SPA - TRƯỚC', 'Frank Mẫu', 2, ''],
      [2, 3, '3Y', 'NAIA MỚI', 'Grace Sample (HUỶ)', 1, ''],
      [4, 3, '4Y-New', 'SPA - LÚA', 'Hana Ví Dụ', 1, 'Đưa sân bay chiều về'],
      [9, 4, '4Y-New + 1ET', 'SPA - TRƯỚC', 'Ivan Thử', 1, ''],
      [16, 3, '4Y-New', 'SPA - LÚA', 'Julia Giả', 3, 'Nhóm 3 người'],
      [26, 3, '4Y-New', 'NAIA MỚI', 'Kai Demo', 1, ''],
    ];
    const ds = mau.map((m, i) => {
      const vao = congNgay(h, m[0]), ra = congNgay(vao, m[1]);
      return { hang: i + 2, status: m[0] < 0 ? 'on going' : 'Upcoming', vao, ra, vaoChu: vao, raChu: ra,
        retreat: m[2], noiO: m[3], ten: m[4], pax: String(m[5]), ghiChu: m[6] };
    });
    ds.push({ hang: 99, status: 'Upcoming', vao: '', ra: congNgay(h, 40), vaoChu: '24-Oct-0206', raChu: '', retreat: '4Y-New', noiO: 'SPA', ten: 'Lena Lỗi Ngày', pax: '1', ghiChu: '' });
    return ds;
  }

  // ---------- Khởi động ----------
  async function batDau() {
    if (DEMO) $('#bao-demo').hidden = false;
    const pin = localStorage.getItem(KHOA_PIN);
    if (!DEMO && !pin) { $('#man-pin').hidden = false; return; }
    $('#app').hidden = false;
    const cu = !DEMO && localStorage.getItem(KHOA_DL);
    if (cu) { duLieu = JSON.parse(cu); caCu = true; veDau(); ve(); }
    if (await tai(pin || '', !!cu)) ve();
  }

  // Mở lại app sau một lúc → tự tải dữ liệu mới.
  let anLuc = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { anLuc = Date.now(); return; }
    if (duLieu && Date.now() - anLuc > 5 * 60 * 1000) {
      ngayChon = ngayChon < homNay() && man === 'ngay' ? homNay() : ngayChon;
      if (await tai(localStorage.getItem(KHOA_PIN) || '', true)) ve();
    }
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  batDau();
})();
