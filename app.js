/* Naia 4D Retreat — app Quản lý: lịch retreat, phòng, itinerary, chốt lịch thực tế. */
(function () {
  'use strict';

  const API = (window.NAIA_API_URL || '').trim();
  const DEMO = !API || /[?&]demo\b/.test(location.search);
  const KHOA_PIN = 'naia_pin';
  const KHOA_DL = 'naia_du_lieu';

  const $ = (s) => document.querySelector(s);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let duLieu = null;          // { capNhat, dong: [...] }
  let man = 'sap-toi';
  let ngayChon = homNay();   // ngày đang chọn trong Lịch tháng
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
  // Nhãn đếm ngược tới ngày s + lớp màu (gấp = hôm nay/mai, gan = ≤ 3 ngày).
  function demNguoc(s) {
    const n = soDem(homNay(), s);
    if (n < 0) return { chu: 'Đã qua', lop: 'qua' };
    if (n === 0) return { chu: 'Hôm nay', lop: 'gap' };
    if (n === 1) return { chu: 'Ngày mai', lop: 'gap' };
    if (n <= 3) return { chu: 'Còn ' + n + ' ngày', lop: 'gan' };
    return { chu: 'Còn ' + n + ' ngày', lop: '' };
  }

  // ---------- Dữ liệu ----------
  function laHuy(k) {
    return /HUỶ|HỦY|HUỲ/.test((k.ten || '') + ' ' + (k.ghiChu || '')) || /cancel|huỷ|hủy/i.test(k.status || '');
  }
  function soKhach(k) { const n = parseInt(k.pax, 10); return n > 0 ? n : 1; }
  // ---------- Phòng ----------
  // Phòng chỉ nhận 1 booking một lúc (Naia Spa House). Nơi khác (KA, NAIA MỚI…) có nhiều phòng → không báo trùng.
  const PHONG_DON = ['SPA - LÚA', 'SPA - TRƯỚC'];
  const NGAY_XEM_PHONG = 60;   // số ngày tới để tìm phòng trống

  // "SPA- LÚA " / "SPA-LÚA" → "SPA - LÚA"; "KA mỗi ng 1p riêng…" → "KA"; "KA-Deluxe" → "KA - DELUXE".
  function tenPhong(noiO) {
    let s = String(noiO || '').split('\n')[0].toUpperCase().replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim();
    if (/^KA\b/.test(s) && !/^KA - /.test(s)) s = 'KA';
    return s;
  }
  function chuaXepPhong(k) { return !k.phong || k.phong === 'SPA'; }

  function chuanHoa(ds) {
    return ds.map((k) => Object.assign({}, k, { huy: laHuy(k), phong: tenPhong(k.noiO) }));
  }
  function docBanLuu(s) { const d = JSON.parse(s); d.dong = chuanHoa(d.dong); return d; }
  function hopLe() { return duLieu ? duLieu.dong.filter((k) => k.vao && k.ra) : []; }
  function conHieuLuc() { const hn = homNay(); return hopLe().filter((k) => !k.huy && k.ra > hn); }

  // Các cặp booking cùng phòng đơn chồng đêm nhau (chỉ xét booking chưa kết thúc).
  function trungPhong() {
    const kq = [];
    PHONG_DON.forEach((p) => {
      const ds = conHieuLuc().filter((k) => k.phong === p).sort((a, b) => a.vao.localeCompare(b.vao));
      for (let i = 0; i < ds.length; i++) {
        for (let j = i + 1; j < ds.length && ds[j].vao < ds[i].ra; j++) kq.push({ phong: p, a: ds[i], b: ds[j] });
      }
    });
    return kq;
  }

  // Khoảng đêm còn trống của mỗi phòng đơn, từ hôm nay tới NGAY_XEM_PHONG ngày sau.
  function phongTrong() {
    const hn = homNay(), het = congNgay(hn, NGAY_XEM_PHONG);
    return PHONG_DON.map((p) => {
      const ds = conHieuLuc().filter((k) => k.phong === p).sort((a, b) => a.vao.localeCompare(b.vao));
      const trong = [];
      let tu = hn;
      ds.forEach((k) => {
        if (k.vao > tu) trong.push([tu, k.vao < het ? k.vao : het]);
        if (k.ra > tu) tu = k.ra;
      });
      if (tu < het) trong.push([tu, het]);
      return { phong: p, trong: trong.filter(([a, b]) => a < b && a < het) };
    });
  }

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
        kq = { ok: true, capNhat: new Date().toISOString(), dong: NaiaKetNoi.ganItinDemo(duLieuDemo()) };
      } else {
        const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'pin=' + encodeURIComponent(pin), { cache: 'no-store' });
        kq = await r.json();
      }
      if (!kq.ok) {
        if (kq.loi === 'sai_pin' || kq.loi === 'khoa' || kq.loi === 'sai_app') { thoat(kq.thongBao); return false; }
        throw new Error(kq.thongBao || 'Lỗi không rõ');
      }
      duLieu = { capNhat: kq.capNhat, dong: chuanHoa(kq.dong) };
      caCu = false;
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      $('#bao-loi').hidden = true;
      return true;
    } catch (e) {
      const cu = localStorage.getItem(KHOA_DL);
      if (cu && !duLieu) duLieu = docBanLuu(cu);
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

  $('#nut-bao-cao').addEventListener('click', () => { man = 'bao-cao'; thangBC = homNay().slice(0, 7); cotChon = ''; ve(); window.scrollTo(0, 0); });
  $('#nut-tai').addEventListener('click', async () => {
    if (await tai(localStorage.getItem(KHOA_PIN) || '', false)) ve();
  });

  document.querySelectorAll('.thanh-duoi button').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.man === 'itinerary') { location.href = 'itinerary/'; return; }
      man = b.dataset.man; ve(); window.scrollTo(0, 0);
    });
  });

  // Nút "Tạo itinerary" trên thẻ khách: chuyển thông tin booking sang app itinerary (qua sessionStorage, không qua URL).
  function thongTinBooking(k) {
    return { hang: k.hang, ma: k.ma || NaiaKetNoi.maBooking(k.vao, k.ten), ten: k.ten, pax: k.pax, vao: k.vao, ra: k.ra,
      retreat: k.retreat, noiO: k.noiO, ghiChu: k.ghiChu };
  }
  $('#noi-dung').addEventListener('click', async (e) => {
    const nutLich = e.target.closest('[data-lich]');
    if (nutLich && duLieu) {
      const kl = duLieu.dong.find((x) => String(x.hang) === nutLich.dataset.lich);
      if (!kl) return;
      sessionStorage.setItem('naia-lich-mo', JSON.stringify(Object.assign(thongTinBooking(kl), { itin: kl.itin || null, lich: kl.lich || 0 })));
      location.href = 'lich.html';
      return;
    }
    const nutTao = e.target.closest('[data-itin]'), nutMo = e.target.closest('[data-mo-itin]');
    const nut = nutTao || nutMo;
    if (!nut || !duLieu) return;
    const k = duLieu.dong.find((x) => String(x.hang) === (nutTao ? nut.dataset.itin : nut.dataset.moItin));
    if (!k) return;
    if (nutTao) {
      sessionStorage.setItem('naia-booking-moi', JSON.stringify(thongTinBooking(k)));
      location.href = 'itinerary/retreat.html';
      return;
    }
    // Mở itinerary đã lưu: tải từ Google rồi chuyển sang trang itinerary.
    const chuCu = nut.textContent;
    nut.disabled = true; nut.textContent = 'Đang tải…';
    try {
      const kq = await NaiaKetNoi.goi({ action: 'docItin', ma: (k.itin && k.itin.ma) || k.ma, hang: k.hang, vao: k.vao });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không tải được itinerary.');
      sessionStorage.setItem('naia-itin-mo', JSON.stringify({ booking: thongTinBooking(k), duLieu: kq.duLieu, capNhat: kq.capNhat }));
      location.href = 'itinerary/retreat.html';
    } catch (loi) {
      alert('Không mở được itinerary: ' + loi.message);
      nut.disabled = false; nut.textContent = chuCu;
    }
  });

  // ---------- Vẽ ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  const THU_DAI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function ngayDayDu(s) { const d = tuIso(s); return THU_DAI[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }

  function nhanPhu(k) {
    return (k.retreat ? '<span class="nhan">' + esc(k.retreat) + '</span>' : '') +
      (k.noiO ? '<span class="nhan nhan-o">' + esc(k.noiO) + '</span>' : '') +
      (k.huy ? '<span class="nhan nhan-huy">ĐÃ HUỶ</span>' : '');
  }

  // Thẻ đầy đủ: tên, khoảng ngày, retreat, nơi ở, ghi chú.
  function theKhach(k, loai, hienNgay) {
    const dem = k.vao && k.ra ? soDem(k.vao, k.ra) : null;
    return '<article class="the ' + (loai || '') + (k.huy ? ' huy' : '') + '">' +
      '<div class="hang1"><span class="ten">' + esc(k.ten || '(chưa có tên)') + '</span>' +
      '<span class="pax">' + soKhach(k) + ' khách</span></div>' +
      (hienNgay ? '<div class="khoang">' + ngayNgan(k.vao) + ' → ' + ngayNgan(k.ra) +
        (dem ? ' <span>· ' + dem + ' đêm</span>' : '') + '</div>' : '') +
      '<div class="chi-tiet">' + nhanPhu(k) + '</div>' +
      (k.ghiChu ? '<div class="ghi-chu">' + esc(k.ghiChu) + '</div>' : '') +
      oItin(k) + oLich(k) +
      '</article>';
  }

  // Trạng thái itinerary của booking chưa kết thúc: đã lưu → nút Mở; chưa → nút Tạo (cảnh báo nếu khách đến trong 7 ngày).
  function oItin(k) {
    if (k.huy || !k.vao || !k.ra || k.ra < homNay()) return '';
    if (k.itin) {
      return '<div class="itin co"><span>Có itinerary · lưu ' + esc(k.itin.capNhat) + '</span>' +
        '<button class="nut-itin" data-mo-itin="' + k.hang + '">Mở itinerary</button></div>';
    }
    const gan = k.vao >= homNay() && soDem(homNay(), k.vao) <= 7;   // khách đã đến thì không báo đỏ nữa
    return '<div class="itin' + (gan ? ' thieu' : '') + '"><span>' + (gan ? 'Chưa có itinerary' : 'Chưa có itinerary') + '</span>' +
      '<button class="nut-itin" data-itin="' + k.hang + '">Tạo itinerary</button></div>';
  }

  // Lịch thực tế (cho team vận hành): hiện từ 1 ngày trước khi khách đến tới lúc khách đi.
  function canChot(k) { const hn = homNay(); return !k.huy && k.vao && k.ra && k.vao <= congNgay(hn, 1) && k.ra >= hn; }
  function oLich(k) {
    if (!canChot(k)) return '';
    if (k.lich) {
      const td = NaiaLich.tienDo(k.viec);
      const qg = td.quaGio;
      return '<div class="itin co' + (qg.length ? ' thieu' : '') + '"><span>' +
        (td.tong ? 'Team đã làm ' + td.xong + '/' + td.tong + ' việc' + (qg.length ? ' · ' + qg.length + ' quá giờ' : '') : 'Đã chốt lịch · ' + k.lich + ' hoạt động') +
        (td.tong ? '<i class="tien-do"><i style="width:' + Math.round(100 * td.xong / td.tong) + '%"></i></i>' : '') + '</span>' +
        '<button class="nut-itin" data-lich="' + k.hang + '">Xem lịch</button></div>' +
        (qg.length ? '<ul class="ds-qua-gio">' + qg.map((x) => '<li><b>' + (x.ngay === homNay() ? '' : ngayNgan(x.ngay) + ' ') + esc(x.gio || '') + '</b>' +
          esc(NaiaLich.thongTinTeam(x.team).ten) + ' · ' + esc(x.hd) + '</li>').join('') + '</ul>' : '');
    }
    const den = k.vao <= homNay();
    return '<div class="itin' + (den ? ' thieu' : '') + '"><span>' + (den ? 'Chưa chốt lịch' : 'Chốt lịch khi khách check-in') + '</span>' +
      '<button class="nut-itin nut-chot" data-lich="' + k.hang + '">Chốt lịch</button></div>';
  }

  // Dòng gọn: cột ngày bên trái, tên + retreat bên phải.
  function dongGon(k, ghiNgay) {
    return '<div class="dong-gon' + (k.huy ? ' huy' : '') + '">' +
      '<div class="ngay-gon">' + (ghiNgay || (ngayNgan(k.vao) + '<small>→ ' + ngayNgan(k.ra) + '</small>')) + '</div>' +
      '<div class="giua"><b>' + esc(k.ten || '(chưa có tên)') + '</b>' +
      '<span>' + [k.retreat, k.noiO, soKhach(k) + ' khách'].filter(Boolean).map(esc).join(' · ') +
      (k.huy ? ' · ĐÃ HUỶ' : '') + '</span></div></div>';
  }

  function danhSach(ds, loai, hienNgay, rong) {
    if (!ds.length) return '<p class="trong">' + rong + '</p>';
    return ds.map((k) => theKhach(k, loai, hienNgay)).join('');
  }

  // Khung "Cần xử lý": mỗi việc 1 dòng (gap = đỏ, vua = vàng). diPhong: bấm để sang màn Phòng.
  function khungCanXuLy(viec) {
    if (!viec.length) return '';
    return '<section class="can-xu-ly"><h2>Cần xử lý <span>' + viec.length + '</span></h2>' +
      viec.map((v) => '<div class="cxl-dong ' + v.muc + '"' + (v.diPhong ? ' data-di-phong role="button" tabindex="0"' : '') + '>' +
        '<i></i><div><b>' + v.tieu + '</b>' + (v.chi ? '<span>' + v.chi + '</span>' : '') + '</div>' +
        (v.diPhong ? '<em aria-hidden="true">›</em>' : '') + '</div>').join('') + '</section>';
  }

  // ---------- Sắp tới ----------
  function veSapToi() {
    const hn = homNay(), mai = congNgay(hn, 1), tuan = congNgay(hn, 7);
    const ds = hopLe();
    const toi = ds.filter((k) => k.vao >= hn).sort((a, b) => a.vao.localeCompare(b.vao) || a.ten.localeCompare(b.ten));
    const dangO = ds.filter((k) => k.vao < hn && k.ra >= hn).sort((a, b) => a.ra.localeCompare(b.ra));
    const conLai = toi.filter((k) => !k.huy);

    const soTrung = trungPhong().length, soChuaXep = conHieuLuc().filter(chuaXepPhong).length;
    const thieuItin = hopLe().filter((k) => !k.huy && !k.itin && k.vao >= hn && k.vao <= tuan);
    const chuaChot = hopLe().filter((k) => canChot(k) && !k.lich && k.vao <= hn);
    const loiNgay = duLieu.dong.filter((k) => !(k.vao && k.ra) && !/finish/i.test(k.status || ''));
    const ten = (ds) => ds.map((k) => esc(k.ten)).join(', ');
    const viec = [];
    const quaGio = hopLe().filter((k) => canChot(k) && k.lich).map((k) => ({ k, n: NaiaLich.tienDo(k.viec).quaGio.length })).filter((x) => x.n);
    if (quaGio.length) {
      const n = quaGio.reduce((s, x) => s + x.n, 0);
      viec.push({ muc: 'gap', tieu: n + ' việc quá giờ, team chưa bấm "Đã làm"', chi: quaGio.map((x) => esc(x.k.ten) + ' (' + x.n + ')').join(', ') + ' · hỏi team đã làm chưa' });
    }
    if (soTrung) viec.push({ muc: 'gap', tieu: soTrung + ' chỗ trùng phòng', chi: 'Bấm để xem màn Phòng', diPhong: true });
    if (chuaChot.length) viec.push({ muc: 'gap', tieu: chuaChot.length + ' khách đã đến, chưa chốt lịch', chi: ten(chuaChot) + ' · team vận hành chưa thấy lịch' });
    if (thieuItin.length) viec.push({ muc: 'vua', tieu: thieuItin.length + ' booking 7 ngày tới chưa có itinerary', chi: ten(thieuItin) });
    if (soChuaXep) viec.push({ muc: 'vua', tieu: soChuaXep + ' booking chưa xếp phòng', chi: 'Chỉ ghi SPA, chưa rõ LÚA hay TRƯỚC', diPhong: true });
    if (loiNgay.length) viec.push({ muc: 'vua', tieu: loiNgay.length + ' dòng có ngày sai trong Sheet', chi: 'Hàng ' + loiNgay.map((k) => k.hang).join(', ') + ' · kiểm tra cột check-in/out' });
    let html = khungCanXuLy(viec) +
      '<div class="tong">' +
      '<div class="o-so vao"><b>' + tongKhach(toi.filter((k) => k.vao === mai)) + '</b><span>khách đến ngày mai</span></div>' +
      '<div class="o-so"><b>' + conLai.filter((k) => k.vao <= tuan).length + '</b><span>booking 7 ngày tới</span></div>' +
      '<div class="o-so o"><b>' + tongKhach(dangO) + '</b><span>khách đang ở</span></div></div>';

    // Khách đang ở: hiện đủ thẻ (để chốt / sửa lịch thực tế).
    if (dangO.length) {
      html += '<h2 class="nhom">Đang ở (' + tongKhach(dangO) + ' khách)</h2>' +
        dangO.map((k) => theKhach(k, 'o', true)).join('');
    }
    if (!toi.length) html += '<p class="trong">Chưa có booking sắp tới.</p>';
    let thang = '', ngay = '';
    toi.forEach((k) => {
      const ym = k.vao.slice(0, 7);
      if (ym !== thang) { thang = ym; html += '<h2 class="nhom">' + tenThang(ym) + '</h2>'; }
      if (k.vao !== ngay) {
        ngay = k.vao;
        const d = tuIso(ngay), dn = demNguoc(ngay);
        const khachNgay = tongKhach(toi.filter((x) => x.vao === ngay));
        html += '<div class="dau-ngay ' + dn.lop + '">' +
          '<div class="lich-nho"><b>' + d.getDate() + '</b><span>' + THU[d.getDay()] + '</span></div>' +
          '<div><div class="ten-ngay-dai">' + ngayDayDu(ngay) + '</div>' +
          '<div class="phu"><span class="dem-nguoc ' + dn.lop + '">' + dn.chu + '</span> · ' + khachNgay + ' khách đến</div></div></div>';
      }
      html += theKhach(k, 'vao', true);
    });

    return html;
  }

  // ---------- Báo cáo tháng (cho chủ doanh nghiệp) ----------
  let thangBC = homNay().slice(0, 7);
  let cotChon = '';   // ngày đang chọn trên biểu đồ "khách mỗi đêm"
  function soNgayThang(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
  function thangLech(ym, n) { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1)).slice(0, 7); }
  // Số đêm của booking k nằm trong khoảng [tu, den) (den = ngày sau đêm cuối).
  function demTrong(k, tu, den) {
    const a = k.vao > tu ? k.vao : tu, b = k.ra < den ? k.ra : den;
    return a < b ? soDem(a, b) : 0;
  }
  function soLieuThang(ym) {
    const tu = ym + '-01', den = congNgay(tu, soNgayThang(ym));
    const ds = hopLe();
    const den_ = ds.filter((k) => k.vao >= tu && k.vao < den);          // đến trong tháng (cả huỷ)
    const den1 = den_.filter((k) => !k.huy);
    const co = ds.filter((k) => !k.huy && demTrong(k, tu, den) > 0);   // có ít nhất 1 đêm trong tháng
    return {
      tu, den, den1, co,
      booking: den1.length,
      tuThangTruoc: co.filter((k) => k.vao < tu).length,
      khach: tongKhach(den1),
      demKhach: co.reduce((s, k) => s + demTrong(k, tu, den) * soKhach(k), 0),
      huy: den_.filter((k) => k.huy).length,
      tbDem: den1.length ? den1.reduce((s, k) => s + soDem(k.vao, k.ra), 0) / den1.length : 0,
      phong: PHONG_DON.map((p) => {
        const dem = co.filter((k) => k.phong === p).reduce((s, k) => s + demTrong(k, tu, den), 0);
        return { p, dem, tyLe: dem / soNgayThang(ym) };
      }),
    };
  }
  function soDoi(moi, cu, donVi) {
    const d = moi - cu;
    if (!cu && !moi) return '';
    if (d === 0) return '<small class="bc-doi">= tháng trước</small>';
    return '<small class="bc-doi">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + ' ' + donVi + ' so với tháng trước</small>';
  }
  function phanTram(x) { return Math.round(x * 100) + '%'; }

  function veBaoCao() {
    const s = soLieuThang(thangBC), tr = soLieuThang(thangLech(thangBC, -1));
    const hn = homNay(), soNgay = soNgayThang(thangBC);
    const congSuat = s.phong.reduce((a, p) => a + p.dem, 0) / (PHONG_DON.length * soNgay);
    const congSuatTr = tr.phong.reduce((a, p) => a + p.dem, 0) / (PHONG_DON.length * soNgayThang(thangLech(thangBC, -1)));
    let h = '<div class="dau-thang"><button class="nut-nho" data-bc="-1" aria-label="Tháng trước">‹</button>' +
      '<h2>Báo cáo ' + tenThang(thangBC).toLowerCase() + '</h2><button class="nut-nho" data-bc="1" aria-label="Tháng sau">›</button></div>';
    if (thangBC > hn.slice(0, 7)) h += '<p class="bao" style="margin:0 0 12px">Tháng sau: số liệu theo booking đã có tới hôm nay, còn có thể tăng.</p>';
    else if (thangBC === hn.slice(0, 7)) h += '<p class="phu" style="margin:-4px 2px 10px">Tính tới hôm nay ' + ngayNgan(hn) + ', gồm cả booking sắp đến trong tháng.</p>';

    // Ô số chính
    const o = (so, nhan, phu, lop) => '<div class="o-so bc-o' + (lop ? ' ' + lop : '') + '"><b>' + so + '</b><span>' + nhan + '</span>' + (phu || '') + '</div>';
    h += '<div class="bc-luoi">' +
      o(s.booking, 'retreat đến trong tháng', soDoi(s.booking, tr.booking, 'retreat') + (s.tuThangTruoc ? '<small class="bc-doi">+ ' + s.tuThangTruoc + ' đang ở từ tháng trước</small>' : ''), 'chinh') +
      o(s.khach, 'khách đến', soDoi(s.khach, tr.khach, 'khách')) +
      o(s.demKhach, 'đêm khách', soDoi(s.demKhach, tr.demKhach, 'đêm')) +
      o(phanTram(congSuat), 'công suất Spa House', '<small class="bc-doi">' + PHONG_DON.length + ' phòng · tháng trước ' + phanTram(congSuatTr) + '</small>') +
      o(s.tbDem ? s.tbDem.toFixed(1).replace('.', ',') : '–', 'đêm / retreat (trung bình)', '') +
      o(s.huy, 'booking huỷ', soDoi(s.huy, tr.huy, 'huỷ')) +
      '</div>';

    // Biểu đồ: khách ở mỗi đêm trong tháng
    const dem = [];
    let lon = 1;
    for (let i = 0; i < soNgay; i++) {
      const d = congNgay(s.tu, i);
      const n = s.co.filter((k) => k.vao <= d && d < k.ra).reduce((a, k) => a + soKhach(k), 0);
      dem.push({ d, n }); if (n > lon) lon = n;
    }
    const chon = dem.find((x) => x.d === cotChon) || dem.find((x) => x.d === hn) || null;
    h += '<h2 class="nhom">Khách ở mỗi đêm</h2><div class="bc-khung">' +
      '<p class="bc-chu" id="bc-chu">' + (chon ? ngayDayDu(chon.d) + ': <b>' + chon.n + ' khách</b>' : 'Bấm vào cột để xem số khách') + '</p>' +
      '<div class="bc-cot-ngay" role="img" aria-label="Số khách ở mỗi đêm trong tháng, cao nhất ' + lon + ' khách">' +
      dem.map((x) => '<button class="bc-cot' + (x.d === hn ? ' hom-nay' : '') + (chon && x.d === chon.d ? ' chon' : '') + '" data-bc-ngay="' + x.d + '" title="' + ngayNgan(x.d) + ': ' + x.n + ' khách" aria-label="' + ngayNgan(x.d) + ': ' + x.n + ' khách">' +
        '<i style="height:' + (x.n ? Math.max(4, Math.round(x.n / lon * 100)) : 0) + '%"></i></button>').join('') + '</div>' +
      '<div class="bc-truc"><span>1</span><span>' + Math.ceil(soNgay / 2) + '</span><span>' + soNgay + '</span></div>' +
      '<p class="phu" style="margin:6px 0 0">Cao nhất ' + lon + ' khách/đêm · cột viền = hôm nay</p></div>';

    // Biểu đồ: retreat đến theo tháng (6 tháng trước → 2 tháng sau)
    const thang = [];
    for (let i = -5; i <= 2; i++) { const ym = thangLech(thangBC, i); thang.push({ ym, n: soLieuThang(ym).booking }); }
    const lonT = Math.max(1, ...thang.map((x) => x.n));
    h += '<h2 class="nhom">Retreat đến theo tháng</h2><div class="bc-khung"><div class="bc-cot-thang">' +
      thang.map((x) => '<div class="bc-thang' + (x.ym === thangBC ? ' chon' : '') + (x.ym > hn.slice(0, 7) ? ' sau' : '') + '">' +
        '<div class="bc-vung"><i style="height:' + (x.n ? Math.max(4, Math.round(x.n / lonT * 100)) : 0) + '%"></i></div>' +
        '<b>' + x.n + '</b><span>' + (+x.ym.slice(5)) + '/' + x.ym.slice(2, 4) + '</span></div>').join('') +
      '</div><p class="phu" style="margin:6px 0 0">Cột nhạt = tháng sau (chưa đủ booking)</p></div>';

    // Theo loại retreat
    const loai = {};
    s.den1.forEach((k) => { const t = (k.retreat || '(không ghi)').replace(/\s+/g, ' ').trim().toUpperCase(); loai[t] = (loai[t] || 0) + 1; });
    const dsLoai = Object.entries(loai).sort((a, b) => b[1] - a[1]);
    const lonL = Math.max(1, ...dsLoai.map((x) => x[1]));
    h += '<h2 class="nhom">Theo loại retreat</h2><div class="bc-khung">' + (dsLoai.length ? dsLoai.map(([t, n]) =>
      '<div class="bc-ngang"><span class="bc-ten">' + esc(t) + '</span><span class="bc-thanh"><i style="width:' + Math.round(n / lonL * 100) + '%"></i></span><b>' + n + '</b></div>').join('')
      : '<p class="trong">Chưa có retreat nào đến trong tháng.</p>') + '</div>';

    // Phòng Spa House
    h += '<h2 class="nhom">Phòng Spa House</h2><div class="bc-khung">' + s.phong.map((p) =>
      '<div class="bc-ngang"><span class="bc-ten">' + esc(p.p) + '</span><span class="bc-thanh"><i style="width:' + Math.round(p.tyLe * 100) + '%"></i></span><b>' + phanTram(p.tyLe) + '</b></div>' +
      '<p class="phu" style="margin:-2px 0 8px">' + p.dem + '/' + soNgay + ' đêm có khách · trống ' + (soNgay - p.dem) + ' đêm</p>').join('') + '</div>';

    // Chuẩn bị & vận hành
    const toi = s.den1.filter((k) => k.vao >= hn), daDen = s.den1.filter((k) => k.vao <= hn);
    const coItin = toi.filter((k) => k.itin).length, daChot = daDen.filter((k) => k.lich).length;
    h += '<h2 class="nhom">Chuẩn bị</h2><div class="bc-khung"><table class="bc-bang"><tbody>' +
      '<tr><td>Retreat sắp đến có itinerary</td><td>' + (toi.length ? coItin + '/' + toi.length : '–') + '</td></tr>' +
      '<tr><td>Retreat đã đến đã chốt lịch thực tế</td><td>' + (daDen.length ? daChot + '/' + daDen.length : '–') + '</td></tr>' +
      '<tr><td>Booking chưa xếp phòng (chỉ ghi SPA)</td><td>' + s.den1.filter(chuaXepPhong).length + '</td></tr>' +
      '<tr><td>Trùng phòng</td><td>' + trungPhong().filter((x) => x.a.vao < s.den && x.b.ra > s.tu).length + '</td></tr>' +
      '</tbody></table></div>';
    h += '<p class="phu" style="margin:14px 2px">Doanh thu chưa có: app không lấy cột tiền từ Sheet. Booking huỷ không tính vào retreat, khách, đêm, công suất.</p>';
    return h;
  }

  // ---------- Lịch tháng ----------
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
      const dangO = tongKhach(ds.filter((k) => k.vao <= s && s < k.ra));
      const den = tongKhach(ds.filter((k) => k.vao === s));
      const di = ds.some((k) => k.ra === s);
      o += '<button class="ngay' + (d.getMonth() !== m - 1 ? ' ngoai' : '') + (s === hn ? ' hom-nay' : '') +
        (s === ngayChon ? ' dang-chon' : '') + (s < hn ? ' da-qua' : '') +
        (den ? ' co-den' : dangO ? ' co-khach' : '') + '" data-ngay="' + s + '" aria-label="' + ngayDai(s) + ': ' +
        den + ' khách đến, ' + dangO + ' khách ở">' +
        '<span class="so-ngay">' + d.getDate() + '</span>' +
        (den ? '<span class="den">+' + den + '</span>' : '<span class="den rong"></span>') +
        '<span class="day-duoi">' + (dangO ? '<span class="o-dem">' + dangO + '</span>' : '') +
        (di ? '<i class="di"></i>' : '') + '</span></button>';
    }

    // Chi tiết ngày đang chọn
    const t = theoNgay(ngayChon);
    const dn = demNguoc(ngayChon);
    const chiTiet = '<section class="chi-tiet-ngay" id="chi-tiet-ngay">' +
      '<div class="dau-ngay ' + dn.lop + '" style="margin-top:0"><div><div class="ten-ngay-dai">' + ngayDayDu(ngayChon) + '</div>' +
      '<div class="phu"><span class="dem-nguoc ' + dn.lop + '">' + dn.chu + '</span></div></div></div>' +
      '<h3 class="nhom-nho vao">Khách đến (' + tongKhach(t.vao) + ')</h3>' + danhSach(t.vao, 'vao', true, 'Không có khách đến.') +
      (t.o.length ? '<h3 class="nhom-nho o">Đang ở (' + tongKhach(t.o) + ')</h3>' + t.o.map((k) => dongGon(k)).join('') : '') +
      (t.ra.length ? '<h3 class="nhom-nho ra">Khách đi (' + tongKhach(t.ra) + ')</h3>' + t.ra.map((k) => dongGon(k)).join('') : '') +
      '</section>';

    // Mọi booking check-in trong tháng
    const trongThang = hopLe().filter((k) => k.vao.slice(0, 7) === thangChon)
      .sort((a, b) => a.vao.localeCompare(b.vao) || a.ten.localeCompare(b.ten));
    const dsThang = '<h2 class="nhom">Booking đến trong ' + tenThang(thangChon).toLowerCase() + ' (' + trongThang.filter((k) => !k.huy).length + ')</h2>' +
      (trongThang.length ? trongThang.map((k) => dongGon(k)).join('') : '<p class="trong">Không có booking.</p>');

    return '<div class="dau-thang"><button class="nut-nho" data-thang="-1" aria-label="Tháng trước">‹</button>' +
      '<h2>' + tenThang(thangChon) + '</h2><button class="nut-nho" data-thang="1" aria-label="Tháng sau">›</button></div>' +
      '<div class="luoi">' + o + '</div>' +
      '<div class="chu-thich"><span><b class="mau-den">+2</b> khách đến</span><span><b class="mau-o">3</b> khách ở đêm đó</span>' +
      '<span><i class="di"></i> có khách đi</span></div>' +
      chiTiet + dsThang;
  }

  // ---------- Phòng ----------
  const W = 36;              // độ rộng 1 ngày trên bảng phòng (px)
  const SO_NGAY_BANG = 42;   // số ngày hiện trên bảng
  let phongBatDau = null;    // ngày đầu bảng (null = hôm qua)
  let bookingChon = null;    // số hàng của booking đang bấm

  function vePhong() {
    const hn = homNay();
    const bd = phongBatDau || congNgay(hn, -1);
    const kt = congNgay(bd, SO_NGAY_BANG);
    const trung = trungPhong();
    const hangTrung = new Set(trung.flatMap((t) => [t.a.hang, t.b.hang]));
    const ds = hopLe().filter((k) => !k.huy && k.vao < kt && k.ra > bd);

    // Hàng: phòng đơn trước, rồi nơi khác, cuối cùng "Chưa xếp phòng".
    const khac = [...new Set(ds.map((k) => k.phong).filter((p) => !PHONG_DON.includes(p) && !chuaXepPhong({ phong: p })))].sort();
    const hang = PHONG_DON.map((p) => ({ ten: p, ds: ds.filter((k) => k.phong === p) }))
      .concat(khac.map((p) => ({ ten: p, ds: ds.filter((k) => k.phong === p) })));
    const chuaXep = ds.filter(chuaXepPhong);
    if (chuaXep.length) hang.push({ ten: 'Chưa xếp phòng', ds: chuaXep, canhBao: true });

    // Đầu bảng: ngày + thứ, tên tháng ở ngày 1 / cột đầu.
    let dau = '';
    for (let i = 0; i < SO_NGAY_BANG; i++) {
      const s = congNgay(bd, i), d = tuIso(s);
      dau += '<div class="bp-ngay' + (s === hn ? ' hom-nay' : '') + (d.getDay() === 0 || d.getDay() === 6 ? ' cuoi-tuan' : '') + '">' +
        (i === 0 || d.getDate() === 1 ? '<em>T' + (d.getMonth() + 1) + '</em>' : '') +
        '<b>' + d.getDate() + '</b><span>' + THU[d.getDay()] + '</span></div>';
    }
    const viTriHomNay = soDem(bd, hn);
    const vachHomNay = viTriHomNay >= 0 && viTriHomNay < SO_NGAY_BANG
      ? '<div class="bp-vach" style="left:' + (viTriHomNay * W) + 'px;width:' + W + 'px"></div>' : '';

    let than = '';
    hang.forEach((h) => {
      // Xếp làn: booking chồng nhau trong cùng hàng thì xuống làn dưới.
      const lan = [];
      const xep = h.ds.slice().sort((a, b) => a.vao.localeCompare(b.vao)).map((k) => {
        let l = lan.findIndex((cuoi) => cuoi <= k.vao);
        if (l < 0) { l = lan.length; lan.push(k.ra); } else lan[l] = k.ra;
        return { k, l };
      });
      const cao = Math.max(1, lan.length) * 32 + 8;
      let thanh = '';
      xep.forEach(({ k, l }) => {
        const trai = Math.max(0, (soDem(bd, k.vao) + 0.5) * W);
        const phai = Math.min(SO_NGAY_BANG * W, (soDem(bd, k.ra) + 0.5) * W);
        thanh += '<button class="bp-thanh' + (hangTrung.has(k.hang) ? ' trung' : '') + (k.hang === bookingChon ? ' chon' : '') +
          (k.ra <= hn ? ' qua' : '') + '" data-hang="' + k.hang + '" style="left:' + (trai + 1) + 'px;width:' + Math.max(8, phai - trai - 3) +
          'px;top:' + (4 + l * 32) + 'px" title="' + esc(k.ten) + ' ' + ngayNgan(k.vao) + ' → ' + ngayNgan(k.ra) + '">' +
          esc(k.ten) + '</button>';
      });
      than += '<div class="bp-hang' + (h.canhBao ? ' canh-bao' : '') + '" style="height:' + cao + 'px">' +
        '<div class="bp-ten">' + esc(h.ten) + '</div>' +
        '<div class="bp-vung" style="width:' + (SO_NGAY_BANG * W) + 'px">' + vachHomNay + thanh + '</div></div>';
    });

    const kChon = bookingChon != null ? duLieu.dong.find((k) => k.hang === bookingChon) : null;

    let html = '<div class="dau-thang"><button class="nut-nho" data-dich="-14" aria-label="Lùi 2 tuần">‹</button>' +
      '<div style="text-align:center"><h2>' + ngayNgan(bd) + ' – ' + ngayNgan(congNgay(kt, -1)) + '</h2>' +
      (phongBatDau ? '<button class="nut-lien" data-dich="0">Về hôm nay</button>' : '<span class="phu">Vuốt ngang để xem thêm</span>') + '</div>' +
      '<button class="nut-nho" data-dich="14" aria-label="Tới 2 tuần">›</button></div>' +
      '<div class="bang-phong"><div class="bp-luoi" style="width:' + (SO_NGAY_BANG * W + 92) + 'px">' +
      '<div class="bp-dau"><div class="bp-ten bp-goc">Phòng</div><div class="bp-cac-ngay">' + dau + '</div></div>' +
      than + '</div></div>' +
      '<div class="chu-thich"><span>Thanh = từ trưa ngày đến tới trưa ngày đi</span><span><i class="o-trung"></i> trùng phòng</span></div>' +
      (kChon ? '<div id="chi-tiet-phong">' + theKhach(kChon, 'vao', true) + '</div>' : '<p class="phu" style="margin:0 2px">Bấm vào thanh tên khách để xem chi tiết.</p>');

    // Trùng phòng
    if (trung.length) {
      html += '<h2 class="nhom canh-bao-chu">Trùng phòng (' + trung.length + ')</h2>' +
        trung.map((t) => '<div class="o-trung-phong"><b>' + esc(t.phong) + '</b>' +
          dongGon(t.a) + dongGon(t.b) + '</div>').join('');
    }

    // Chưa xếp phòng (booking SPA chưa ghi LÚA / TRƯỚC)
    const canXep = conHieuLuc().filter(chuaXepPhong).sort((a, b) => a.vao.localeCompare(b.vao));
    html += '<h2 class="nhom">Chưa xếp phòng (' + canXep.length + ')</h2>' +
      (canXep.length ? canXep.map((k) => dongGon(k)).join('') : '<p class="trong">Booking nào cũng đã có phòng.</p>');

    // Phòng trống
    html += '<h2 class="nhom">Phòng trống ' + NGAY_XEM_PHONG + ' ngày tới</h2>' +
      phongTrong().map((p) => '<div class="o-phong-trong"><b>' + esc(p.phong) + '</b>' +
        (p.trong.length ? p.trong.map(([a, b]) => '<span class="khoang-trong">' + ngayNgan(a) + ' → ' + ngayNgan(b) +
          ' <small>' + soDem(a, b) + ' đêm</small></span>').join('') : '<span class="phu">Kín hết</span>') + '</div>').join('') +
      '<p class="phu" style="margin:6px 2px 0">Ngày đi của khách trước = ngày đến được của khách sau.</p>';
    return html;
  }

  function ganPhong(nd) {
    nd.querySelectorAll('[data-dich]').forEach((b) => b.onclick = () => {
      const n = Number(b.dataset.dich);
      phongBatDau = n === 0 ? null : congNgay(phongBatDau || congNgay(homNay(), -1), n);
      ve();
    });
    nd.querySelectorAll('.bp-thanh').forEach((b) => b.onclick = () => {
      const h = Number(b.dataset.hang);
      bookingChon = bookingChon === h ? null : h;
      const cuon = nd.querySelector('.bang-phong').scrollLeft;
      ve();
      nd.querySelector('.bang-phong').scrollLeft = cuon;
      const ct = $('#chi-tiet-phong'); if (ct) ct.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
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
    nd.innerHTML = man === 'sap-toi' ? veSapToi() : man === 'lich' ? veLich() : man === 'phong' ? vePhong() : man === 'bao-cao' ? veBaoCao() : veTim();
    $('#nut-bao-cao').classList.toggle('dang-chon', man === 'bao-cao');
    if (man === 'phong') ganPhong(nd);

    nd.querySelectorAll('[data-di-phong]').forEach((b) => b.onclick = () => { man = 'phong'; ve(); window.scrollTo(0, 0); });
    if (man === 'lich') {
      nd.querySelectorAll('[data-thang]').forEach((b) => b.onclick = () => {
        const [y, m] = thangChon.split('-').map(Number);
        thangChon = iso(new Date(y, m - 1 + Number(b.dataset.thang), 1)).slice(0, 7);
        ngayChon = homNay().slice(0, 7) === thangChon ? homNay() : thangChon + '-01';
        ve();
      });
      nd.querySelectorAll('[data-ngay]').forEach((b) => b.onclick = () => {
        ngayChon = b.dataset.ngay;
        if (ngayChon.slice(0, 7) !== thangChon) thangChon = ngayChon.slice(0, 7);
        ve();
        $('#chi-tiet-ngay').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else if (man === 'bao-cao') {
      nd.querySelectorAll('[data-bc]').forEach((b) => b.onclick = () => { thangBC = thangLech(thangBC, Number(b.dataset.bc)); cotChon = ''; ve(); });
      nd.querySelectorAll('[data-bc-ngay]').forEach((b) => b.onclick = () => {
        cotChon = b.dataset.bcNgay;
        nd.querySelectorAll('.bc-cot').forEach((c) => c.classList.toggle('chon', c === b));
        $('#bc-chu').innerHTML = ngayDayDu(cotChon) + ': <b>' + esc(b.getAttribute('aria-label').split(': ')[1]) + '</b>';
      });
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
      [26, 3, '4Y-New', 'SPA', 'Kai Demo', 1, ''],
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
    if (cu) { duLieu = docBanLuu(cu); caCu = true; veDau(); ve(); }
    if (await tai(pin || '', !!cu)) ve();
  }

  // Mở lại app sau một lúc → tự tải dữ liệu mới.
  let anLuc = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { anLuc = Date.now(); return; }
    if (duLieu && Date.now() - anLuc > 5 * 60 * 1000) {
      if (await tai(localStorage.getItem(KHOA_PIN) || '', true)) ve();
    }
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  batDau();
})();
