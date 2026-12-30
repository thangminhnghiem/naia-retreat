/* Naia — Lịch theo ngày.
   Tất cả khách ở trong 1 ngày (mặc định: ngày mai).
   - App Vận hành (Lễ tân, van-hanh/ngay.html, 06/12): hỏi lịch từng khách từ hôm trước, sửa nếu khách đổi
     (giờ, món ăn, đồ uống…), bấm "Đã hỏi khách". Team Spa / Bếp thấy ngay trong app Vận hành.
   - App Quản lý (ngay.html): chỉ xem + bình luận cho team (không sửa, không bấm "Đã hỏi"). */
(function () {
  'use strict';
  const L = window.NaiaLich, K = window.NaiaKetNoi;
  const $ = (s) => document.querySelector(s);
  const KHOA_TEN = 'naia_ten';
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const THU_DAI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  let ds = [];          // booking (từ app Quản lý, qua sessionStorage)
  let ngay = '';
  let dong = [];        // hoạt động trong ngày + dòng "Thông tin khách"
  let chot = {};        // mã booking → số dòng lịch thực tế (0 = chưa chốt)
  let xn = {};          // mã booking → { nguoi, luc } đã hỏi khách lịch của ngày này
  let bl = [], blMap = {};   // bình luận của team trong ngày
  // "Mới" = bình luận của team mới hơn mốc đã xem (app Quản lý / Owner lưu mốc trên máy).
  const MOC_BL = Number(sessionStorage.getItem('naia-bl-moc-cu') || localStorage.getItem('naia_bl_xem') || 0);
  const blLaMoi = (b) => b.boPhan !== 'quan_ly' && b.boPhan !== 'chu' && (Number(String(b.id || '').replace(/\D/g, '')) || 0) > MOC_BL;
  let dangSua = null, themMa = '';
  const theMo = new Set();   // 'ngày|mã' của thẻ khách đang mở (giữ khi vẽ lại)
  let bepMo = false;
  let dpLuu = null;     // trạng thái dọn phòng đã lưu của ngày này (null = Code.gs cũ chưa gửi)
  let dpMo = null;      // khung Dọn phòng đang mở? (null = theo mặc định: mở khi xem ngày đã qua)
  let khoaPin = '';   // có = mở từ app Vận hành (PIN Vận hành, Lễ tân làm việc); trống = app Quản lý (chỉ xem + bình luận)
  const laVh = () => !!khoaPin;
  const goi = (lenh) => K.goi(khoaPin ? Object.assign({}, lenh, { khoaPin, boPhan: 'le_tan' }) : lenh);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function tuIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function tenNgay(s) { const d = tuIso(s); return THU[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); }
  function soDem(a, b) { return Math.round((tuIso(b) - tuIso(a)) / 86400000); }
  function goiNgay(d) {
    const h = L.homNay();
    return d === h ? 'Hôm nay' : d === L.congNgay(h, 1) ? 'Ngày mai' : d === L.congNgay(h, -1) ? 'Hôm qua' : '';
  }
  function layTen(batBuoc) {
    let ten = localStorage.getItem(KHOA_TEN) || '';
    if (!ten && batBuoc) {
      ten = '';   // hỏi tên: dùng layTenBatBuoc() (hộp hỏi của app, chờ được)
    }
    return ten;
  }
  async function layTenBatBuoc() {
    let ten = layTen(false);
    if (!ten) {
      ten = ((await NaiaHoi.nhap('Tên của bạn (ghi vào lịch sử sửa, VD: Lan lễ tân):', '', { autocomplete: 'name' })) || '').trim().slice(0, 40);
      if (ten) localStorage.setItem(KHOA_TEN, ten);
    }
    return ten;
  }
  function baoLoi(chu) { $('#bao-loi').textContent = chu; $('#bao-loi').hidden = !chu; }
  const sapGio = (a, b) => (a.gio || '99').localeCompare(b.gio || '99') || String(a.khach).localeCompare(String(b.khach));

  // ---------- Khách trong ngày ----------
  // Booking đang ở ngày d (tính cả ngày check-out: còn ăn sáng, spa…) + booking có hoạt động trong ngày.
  function khachNgay() {
    const m = {};
    ds.filter((k) => !k.huy && k.vao <= ngay && k.ra >= ngay).forEach((k) => { m[k.ma] = k; });
    dong.forEach((x) => { if (!m[x.ma]) m[x.ma] = { ma: x.ma, ten: x.khach, noiO: x.phong, pax: x.pax, vao: '', ra: '' }; });
    return Object.values(m).sort((a, b) => (a.noiO || '~').localeCompare(b.noiO || '~') || String(a.ten).localeCompare(String(b.ten)));
  }
  function thongTin(ma) { return dong.find((x) => x.ma === ma && x.team === 'khach'); }
  function viecCua(ma) { return dong.filter((x) => x.ma === ma && x.team !== 'khach').sort(sapGio); }
  // Dòng thông tin khách liên quan tới team (Bếp: ăn uống + Remark Bếp; Spa: sức khoẻ + Remark Spa).
  function luuY(ma, team) {
    const t = thongTin(ma);
    if (!t || !t.ghiChu) return '';
    return L.luuYTeam(t.ghiChu, team).split('\n').filter(Boolean).join(' · ');
  }

  // ---------- Tải ----------
  async function tai() {
    const nut = $('#nut-tai');
    nut.classList.add('dang-quay'); baoLoi('');
    // Hiện ngay bản đã tải lần trước (lưu trên máy), rồi tải bản mới ở phía sau → không phải chờ màn trắng.
    const khoaNho = 'naia-ngay-nho-' + (khoaPin || 'ql') + '-' + ngay, ngayTai = ngay;
    const dung = (kq) => {
      dong = kq.dong || []; chot = kq.chot || {};
      xn = {}; (kq.xacNhan || []).forEach((x) => { xn[x.ma] = x; });
      bl = kq.binhLuan || [];
      dpLuu = Array.isArray(kq.donPhong) ? kq.donPhong : null;
      ve();
    };
    try { const cu = JSON.parse(localStorage.getItem(khoaNho) || 'null'); if (cu && !dong.length) dung(cu); } catch (e) { /* bỏ qua */ }
    try {
      const ma = ds.filter((k) => !k.huy && k.vao <= ngay && k.ra >= ngay).map((k) => k.ma);
      const kq = await goi({ action: 'docNgay', ngay, ma });
      if (!kq.ok) throw new Error(kq.thongBao || 'Lỗi không rõ');
      if (ngayTai !== ngay) return;   // đã chuyển sang ngày khác trong lúc chờ
      try { localStorage.setItem(khoaNho, JSON.stringify(kq)); } catch (e) { /* đầy bộ nhớ thì thôi */ }
      dung(kq);
    } catch (e) {
      baoLoi('Không tải được: ' + e.message + (navigator.onLine ? '' : ' (mất mạng)'));
    } finally { nut.classList.remove('dang-quay'); }
  }

  // ---------- Vẽ ----------
  function ve() {
    const kh = khachNgay();
    const d = tuIso(ngay), g = goiNgay(ngay);
    $('#phu-de').textContent = (g ? g + ' · ' : '') + THU_DAI[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear();
    const daHoi = kh.filter((k) => xn[k.ma]).length, chuaChot = kh.filter((k) => !chot[k.ma]).length;
    const soNguoi = kh.reduce((s, k) => s + (parseInt(k.pax, 10) || 1), 0);

    let h = '<div class="chon-ngay"><button class="nut-nho" data-dich="-1" aria-label="Ngày trước">' + NaiaIc.trai + '</button>' +
      [['Hôm qua', -1], ['Hôm nay', 0], ['Ngày mai', 1]].map(([t, i]) => { const v = L.congNgay(L.homNay(), i); return '<button class="nut-ngay' + (v === ngay ? ' dang-chon' : '') + '" data-ngay="' + v + '">' + t + '</button>'; }).join('') +
      '<button class="nut-nho" data-dich="1" aria-label="Ngày sau">' + NaiaIc.phai + '</button>' +
      // Lịch chọn ngày bất kỳ (ô date trong suốt phủ lên nút 📅)
      '<label class="nut-nho chon-lich" aria-label="Chọn ngày khác"><svg class="ve sf" width="18" height="18" fill="currentColor" viewBox="0 0 56 56" aria-hidden="true"><path fill="currentColor" d="M11.992 49.574h32.016c4.899 0 7.36-2.437 7.36-7.265V13.69c0-4.828-2.461-7.265-7.36-7.265H11.992c-4.875 0-7.36 2.414-7.36 7.265v28.62c0 4.851 2.485 7.265 7.36 7.265m-.328-3.773c-2.086 0-3.258-1.102-3.258-3.282V20.419c0-2.156 1.172-3.281 3.258-3.281h32.649c2.085 0 3.28 1.125 3.28 3.281V42.52c0 2.18-1.195 3.28-3.28 3.28Zm11.742-20.25h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.281-1.078-1.102-1.078h-1.383c-.82 0-1.078.258-1.078 1.078v1.383c0 .82.258 1.055 1.078 1.055m7.805 0h1.36c.843 0 1.101-.235 1.101-1.055v-1.383c0-.82-.258-1.078-1.102-1.078h-1.359c-.82 0-1.101.258-1.101 1.078v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.078-1.102-1.078h-1.383c-.82 0-1.101.258-1.101 1.078v1.383c0 .82.281 1.055 1.101 1.055m-23.367 7.664h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.281-1.054-1.102-1.054h-1.383c-.82 0-1.078.234-1.078 1.054v1.383c0 .82.258 1.055 1.078 1.055m7.805 0h1.36c.843 0 1.101-.235 1.101-1.055v-1.383c0-.82-.258-1.054-1.102-1.054h-1.359c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.055 1.101 1.055m7.781 0h1.383c.82 0 1.102-.235 1.102-1.055v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.281 1.055 1.101 1.055m-23.367 7.687h1.383c.82 0 1.102-.258 1.102-1.078v-1.383c0-.82-.282-1.054-1.102-1.054h-1.383c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.078 1.101 1.078m7.781 0h1.383c.82 0 1.102-.258 1.102-1.078v-1.383c0-.82-.281-1.054-1.102-1.054h-1.383c-.82 0-1.078.234-1.078 1.054v1.383c0 .82.258 1.078 1.078 1.078m7.805 0h1.36c.843 0 1.101-.258 1.101-1.078v-1.383c0-.82-.258-1.054-1.102-1.054h-1.359c-.82 0-1.101.234-1.101 1.054v1.383c0 .82.28 1.078 1.101 1.078"/></svg>' +
      '<input type="date" id="o-chon-ngay" value="' + ngay + '"></label></div>';
    const qua = ngay < L.homNay();
    if (qua) h += '<p class="bao-ngay-qua ic-gio">Ngày đã qua · xem lại việc đã làm, dọn phòng, bình luận của ngày này</p>';

    h += '<p class="tong-gon"><b>' + kh.length + '</b> booking · <b>' + soNguoi + '</b> khách · đã hỏi <b class="' + (daHoi === kh.length ? 'mau-vao' : '') + '">' + daHoi + '/' + kh.length + '</b>' +
      (chuaChot ? ' · <b class="canh-bao-chu">' + chuaChot + '</b> chưa chốt lịch' : '') + '</p>';

    if (!kh.length) return void ($('#noi-dung').innerHTML = h + '<p class="trong">Không có khách nào ở ngày này.</p>');
    const dp = veDonPhong(qua);
    if (qua) h += dp;   // ngày đã qua: dọn phòng lên đầu (hay xem lại nhất)

    h += laVh() ? '<details class="huong-dan-gon"><summary>Cách làm</summary><p class="chu-mo">Hỏi lịch từng khách từ <b>hôm trước</b> (giờ spa, món ăn, đồ uống, có ra ngoài không…). ' +
      'Bấm tên khách để mở lịch → sửa nếu khách đổi → bấm <b>Đã hỏi khách</b>. Team Spa, Bếp thấy ngay trong app.</p></details>'
      : '<p class="chu-mo" style="margin:0 0 16px">Lễ tân hỏi lịch khách và bấm "Đã hỏi" trên app <b>Naia Vận hành</b>. Ở đây chỉ xem; bấm vào hoạt động để <b>bình luận</b> cho team.</p>';
    const trung = L.trungGioVang(dong);
    blMap = L.blTheoViec(bl);
    kh.forEach((k) => { h += theKhach(k, trung); });
    h += veBep(kh);
    if (!qua) h += dp;
    $('#noi-dung').innerHTML = h;
  }

  function theKhach(k, trung) {
    const tt = thongTin(k.ma), viec = viecCua(k.ma), x = xn[k.ma];
    const nhan = [];
    if (k.vao && k.ra) {
      nhan.push('Ngày ' + (soDem(k.vao, ngay) + 1) + '/' + (soDem(k.vao, k.ra) + 1));
      if (k.vao === ngay) nhan.push('<b class="mau-vao">Check-in</b>');
      if (k.ra === ngay) nhan.push('<b class="mau-ra">Check-out</b>');
    }
    const conViec = viec.filter((v) => v.tt !== 'Huỷ');
    const chuaMon = conViec.filter((v) => v.team === 'bep' && !v.an && L.buaAn(v.hd)).length;
    const soTrung = conViec.filter((v) => trung[v.id]).length;
    const chuaTL = {}; bl.filter(blLaMoi).forEach((b) => { chuaTL[b.idViec] = 1; });
    const blChua = viec.filter((v) => chuaTL[v.id]).length;
    const tom = !chot[k.ma] ? '<span class="cg gap">Chưa chốt lịch</span>'
      : '<span class="cg">' + conViec.length + ' hoạt động</span>' +
        (chuaMon ? '<span class="cg vua">' + chuaMon + ' bữa chưa hỏi món</span>' : '') +
        (soTrung ? '<span class="cg gap">' + soTrung + ' trùng giờ</span>' : '') +
        (blChua ? '<span class="cg vua ic-bl">' + blChua + ' bình luận mới</span>' : '');
    let h = '<details class="o-khung khach-ngay' + (x ? ' da-hoi' : '') + '" data-khach="' + esc(k.ma) + '"' + (theMo.has(ngay + '|' + k.ma) ? ' open' : '') + '><summary>' +
      '<div class="dau-khach"><div><h3>' + esc(k.ten) + '</h3><p class="chu-mo">' +
      [esc(k.noiO || '?'), esc(k.pax || 1) + ' khách'].concat(nhan).join(' · ') + '</p></div>' +
      (x ? '<span class="chip xong">Đã hỏi</span>' : '<span class="chip doi">Chưa hỏi</span>') + '</div>' +
      '<div class="chip-gon">' + tom + '</div></summary><div class="mo-rong">';
    if (tt && tt.ghiChu) h += laVh() ? '<button class="tt-khach" data-sua="' + esc(tt.id) + '">' + esc(tt.ghiChu) + '<em>sửa</em></button>' : '<div class="tt-khach">' + esc(tt.ghiChu) + '</div>';
    else if (tt && laVh()) h += '<button class="tt-khach trong-tt" data-sua="' + esc(tt.id) + '">' + NaiaIc.them + 'Ghi ăn uống, dị ứng, sức khoẻ…</button>';

    if (!chot[k.ma]) {
      return h + '<div class="itin thieu"><span>Chưa chốt lịch thực tế</span>' +
        '<small class="chu-mo">' + (laVh() ? 'Chốt ở mục "Chốt lịch khách" (màn Hôm nay)' : 'Lễ tân chốt trên app Vận hành') + '</small></div></div></details>';
    }
    h += viec.length ? viec.map((v) => dongHd(v, trung)).join('') : '<p class="trong" style="margin:8px 0">Chưa có hoạt động ngày này.</p>';
    if (!laVh()) return h + (x ? '<p class="chu-mo" style="margin:8px 0 0">' + NaiaIc.dung + 'Lễ tân đã hỏi khách · ' + esc(x.nguoi || '?') + ' ' + esc(String(x.luc || '').slice(-5)) + '</p>'
      : '<p class="chu-mo" style="margin:8px 0 0">Lễ tân chưa hỏi khách lịch ngày này.</p>') + '</div></details>';
    h += '<div class="hang-nut"><button class="nut-chinh" data-them="' + esc(k.ma) + '">' + NaiaIc.them + 'Thêm hoạt động</button></div>';
    h += x
      ? '<button class="nut-hoi da" data-hoi="' + esc(k.ma) + '">' + NaiaIc.dung + 'Đã hỏi khách · ' + esc(x.nguoi || '?') + ' ' + esc(String(x.luc || '').slice(-5)) + '<small>bấm để bỏ</small></button>'
      : '<button class="nut-phu nut-hoi" data-hoi="' + esc(k.ma) + '">Đã hỏi khách · lịch ' + esc(tenNgay(ngay)) + ' đúng</button>';
    return h + '</div></details>';
  }

  function dongHd(x, trung) {
    const lop = (x.tt === 'Huỷ' ? ' huy' : x.tt === 'Đã làm' ? ' xong' : '') + (x.team === 'ngoai' ? ' ngoai' : '');
    const t = L.thongTinTeam(x.team), v = trung[x.id];
    return '<button class="hd' + lop + '" data-sua="' + esc(x.id) + '">' +
      '<span class="gio">' + esc(x.gio || '—') + (x.den ? '<small>–' + esc(x.den) + '</small>' : '') + '</span><span class="noi">' +
      '<span class="ten-hd">' + esc(x.hd) + '</span>' +
      '<span class="phu-hd"><span class="chip team-' + t.id + '">' + t.ten + '</span>' +
      (x.tt === 'Đã làm' ? '<span class="chip xong">Đã làm</span>' : '') + (x.tt === 'Huỷ' ? '<span class="chip huy">ĐÃ HUỶ</span>' : '') +
      (x.team === 'bep' && x.tt !== 'Huỷ' && !x.an && L.buaAn(x.hd) ? '<span class="chip doi">chưa hỏi món</span>' : '') + '</span>' +
      (x.an ? '<span class="mon"><i>Món</i>' + esc(x.an) + '</span>' : '') +
      (x.uong ? '<span class="mon"><i>Uống</i>' + esc(x.uong) + '</span>' : '') +
      (x.lieuTrinh ? '<span class="mon"><i>Liệu trình</i>' + esc(x.lieuTrinh) + '</span>' : '') +
      (x.dau ? '<span class="mon"><i>Dầu</i>' + esc(x.dau) + '</span>' : '') +
      (v ? '<span class="trung-vang">Trùng giờ khách vắng: ' + esc(v.hd) + ' ' + esc(L.khungGio(v)) + '</span>' : '') +
      (x.ghiChu ? '<span class="ghi">' + esc(x.ghiChu) + '</span>' : '') +
      (blMap[x.id] ? (function (ds) { const c = ds[ds.length - 1]; const chua = ds.some(blLaMoi);
        return '<span class="bl-cuoi ic-bl' + (chua ? ' chua' : ' tra-loi') + '">' + (ds.length > 1 ? ds.length + ' · ' : '') + '<b>' + esc(c.nguoi) + ' (' + esc(L.BO_PHAN_BL[c.boPhan] || '') + ')</b> ' + esc(c.noiDung) +
          (chua ? ' · <i>mới</i>' : '') + '</span>'; })(blMap[x.id]) : '') +
      (x.thayDoi ? '<span class="doi-moi">Đã đổi: ' + esc(x.thayDoi) + ' · ' + esc(x.suaBoi || '?') + ' ' + esc(x.suaLuc) + '</span>' : '') +
      '</span></button>';
  }

  // Bếp: theo bữa, mỗi khách: số suất, món, đồ uống, dị ứng.
  function nhomBep() {
    const nhom = { 'Sáng': [], 'Trưa': [], 'Tối': [], 'Khác': [] };
    dong.filter((x) => x.team === 'bep' && x.tt !== 'Huỷ').sort(sapGio).forEach((x) => { nhom[L.buaAn(x.hd) || 'Khác'].push(x); });
    return nhom;
  }
  const TEN_BUA = { 'Sáng': 'Bữa sáng', 'Trưa': 'Bữa trưa', 'Tối': 'Bữa tối', 'Khác': 'Đồ uống / ăn nhẹ khác' };
  function veBep() {
    const nhom = nhomBep();
    const coBua = Object.keys(nhom).filter((b) => nhom[b].length);
    if (!coBua.length) return '';
    const suat = coBua.filter((b) => b !== 'Khác').reduce((s, b) => s + nhom[b].reduce((t, x) => t + (parseInt(x.pax, 10) || 1), 0), 0);
    const chuaMon = coBua.reduce((s, b) => s + nhom[b].filter((x) => !x.an).length, 0);
    let h = '<details class="nhom-gon"' + (bepMo ? ' open' : '') + ' data-bep><summary><b>Bếp · ăn uống</b><span>' + suat + ' suất' +
      (chuaMon ? ' · <em class="canh-bao-chu">' + chuaMon + ' chưa hỏi món</em>' : '') + '</span></summary>';
    coBua.forEach((b) => {
      const tong = nhom[b].reduce((s, x) => s + (parseInt(x.pax, 10) || 1), 0);
      h += '<div class="o-khung bep"><div class="dau-bua"><b>' + TEN_BUA[b] + '</b><span>' + tong + ' suất</span></div><ul>' +
        nhom[b].map((x) => {
          const an = luuY(x.ma, 'bep');
          return '<li><b>' + esc(x.gio || '--:--') + ' ' + esc(x.khach) + '</b> (' + esc(x.pax || 1) + ')' + (b === 'Khác' ? ' · ' + esc(x.hd) : '') +
            (x.an ? '<span class="mon"><i>Món</i>' + esc(x.an) + '</span>' : '<span class="mon thieu"><i>Món</i>chưa hỏi</span>') +
            (x.uong ? '<span class="mon"><i>Uống</i>' + esc(x.uong) + '</span>' : '') +
            (an ? '<span class="mon canh"><i>Lưu ý</i>' + esc(an.replace(/^Ăn uống:\s*/i, '')) + '</span>' : '') + '</li>';
        }).join('') + '</ul></div>';
    });
    return h + '</details>';
  }

  // Dọn phòng của ngày đang xem (Housekeeping + Lễ tân kiểm). Chỉ xem.
  function veDonPhong(qua) {
    const bk = ds.filter((k) => !k.huy).map((k) => ({ ma: k.ma, ten: k.ten, phong: k.noiO, pax: k.pax, vao: k.vao, ra: k.ra }));
    const viec = L.viecDonPhong(bk, dpLuu || [], ngay, []);
    if (!viec.length) return '';
    const mo = dpMo === null ? qua : dpMo;
    const can = viec.filter((x) => x.loai !== 'o' || x.can === 'Cần dọn');
    const xong = can.filter((x) => x.xong && (x.loai === 'o' || x.kiem === 'Đạt')).length;
    const gio = (s) => (/(\d{1,2}:\d{2})\s*$/.exec(s || '') || [])[1] || '';
    const tt = (x) => {
      if (!dpLuu) return ['', '…'];
      if (x.kiem === 'Dọn lại' && !x.xong) return ['gap', 'Lễ tân yêu cầu dọn lại'];
      if (x.xong) {
        const don = 'Đã dọn' + (gio(x.xongLuc) ? ' ' + gio(x.xongLuc) : '') + (x.nguoi ? ' · ' + x.nguoi : '');
        if (x.loai === 'o') return ['ok', don];
        return x.kiem === 'Đạt' ? ['ok', don + ' · kiểm Đạt'] : ['vua', don + ' · chưa kiểm'];
      }
      if (x.loai === 'o') return x.can === 'Không cần' ? ['', 'Khách không cần dọn'] : x.can === 'Cần dọn' ? [qua ? 'gap' : 'vua', 'Khách cần dọn · chưa dọn'] : ['', 'Chưa hỏi khách'];
      return [qua ? 'gap' : 'vua', 'Chưa dọn'];
    };
    let h = '<details class="nhom-gon"' + (mo ? ' open' : '') + ' data-dp><summary><b>Housekeeping · dọn phòng</b><span>' +
      (dpLuu ? xong + '/' + can.length + ' xong' : viec.length + ' phòng') + '</span></summary>';
    if (!dpLuu) h += '<p class="chu-mo" style="margin:4px 0 8px">Chưa đọc được trạng thái dọn phòng: cần dán Code.gs mới vào Sheet Retreat (Deploy → New version).</p>';
    h += '<section class="dp-ds">' + viec.map((x) => {
      const [lop, chu] = tt(x);
      return '<div class="dp-dong ' + lop + '"><b class="dp-phong">' + esc(x.phong || '—') + '</b><div class="dp-giua"><b>' + esc(x.khach) + '</b><span>' +
        esc(L.LOAI_DON[x.loai]) + (x.gap ? ' · <i>đổi khách</i>' : '') + '</span>' +
        (x.ghiChu ? '<small class="chu-mo">' + esc(x.ghiChu) + '</small>' : '') + '</div><em>' + esc(chu) + '</em></div>';
    }).join('') + '</section>';
    return h + '</details>';
  }

  // ---------- Bấm ----------
  function doiNgay(d) { if (!d || d === ngay) return; ngay = d; sessionStorage.setItem('naia-ngay-chon', d); dong = []; chot = {}; xn = {}; bl = []; dpLuu = null; dpMo = null; ve(); tai(); }
  $('#noi-dung').addEventListener('change', (e) => {
    if (e.target.id === 'o-chon-ngay' && /^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) doiNgay(e.target.value);
  });
  $('#noi-dung').addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches) return;
    if (d.matches('details[data-khach]')) { const id = ngay + '|' + d.dataset.khach; if (d.open) theMo.add(id); else theMo.delete(id); }
    else if (d.matches('details[data-bep]')) bepMo = d.open;
    else if (d.matches('details[data-dp]')) dpMo = d.open;
  }, true);
  $('#noi-dung').addEventListener('click', async (e) => {
    const t = e.target;
    const dich = t.closest('[data-dich]');
    if (dich) return doiNgay(L.congNgay(ngay, +dich.dataset.dich));
    const nn = t.closest('[data-ngay]');
    if (nn) return doiNgay(nn.dataset.ngay);
    const c = t.closest('[data-chot]');
    if (c) {
      const k = ds.find((b) => b.ma === c.dataset.chot);
      if (!k) return;
      sessionStorage.setItem('naia-lich-mo', JSON.stringify(k));
      sessionStorage.setItem('naia-lich-ve', 'ngay.html');
      location.href = 'lich.html';
      return;
    }
    const hoi = t.closest('[data-hoi]');
    if (hoi && laVh()) return hoiKhach(hoi);
    const th = t.closest('[data-them]');
    if (th && laVh()) return moHop(null, th.dataset.them);
    const s = t.closest('[data-sua]');
    if (s) { const x = dong.find((y) => y.id === s.dataset.sua); if (x && (laVh() || x.team !== 'khach')) moHop(x); }
  });

  // Bình luận của team trong hộp sửa: lễ tân đọc và trả lời ngay.
  function veBl(x) {
    const v = $('#vung-bl');
    v.hidden = !x || x.team === 'khach';
    if (v.hidden) return;
    const ds = blMap[x.id] || [];
    const chua = ds.some(blLaMoi);
    $('#bl-tom').innerHTML = ds.length ? '<span class="ic-bl" aria-hidden="true"></span>Bình luận của team (' + ds.length + ')' + (chua ? ' · <b class="canh-bao-chu">mới</b>' : '') : '<span class="ic-bl" aria-hidden="true"></span>Nhắn team (bình luận)';
    v.open = chua || false;
    $('#bl-ds').innerHTML = ds.map((b) => '<div class="bl-mot ' + (b.boPhan === 'quan_ly' ? 'cua-minh' : '') + '"><div class="bl-ai"><b>' + esc(b.nguoi) + '</b> · ' +
      esc(L.BO_PHAN_BL[b.boPhan] || '') + ' · ' + esc(String(b.luc || '').slice(-5)) + '</div>' + esc(b.noiDung) + '</div>').join('');
    $('#bl-noi-dung').value = ''; $('#bl-loi').textContent = '';
  }
  $('#bl-gui').addEventListener('click', async () => {
    const noiDung = $('#bl-noi-dung').value.trim();
    if (!noiDung) { $('#bl-loi').textContent = 'Chưa ghi nội dung.'; return; }
    const nguoi = await layTenBatBuoc();
    if (!nguoi) return;
    const nut = $('#bl-gui'); nut.disabled = true; nut.textContent = 'Đang gửi…';
    try {
      const kq = await goi({ action: 'binhLuan', idViec: dangSua.id, noiDung, nguoi });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không gửi được.');
      bl.push(kq.binhLuan); blMap = L.blTheoViec(bl);
      veBl(dangSua); $('#vung-bl').open = true; ve();
    } catch (loi) { $('#bl-loi').textContent = 'Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'); }
    nut.disabled = false; nut.textContent = 'Gửi bình luận';
  });

  async function hoiKhach(nut) {
    const ma = nut.dataset.hoi, k = khachNgay().find((b) => b.ma === ma);
    const xong = !xn[ma];
    if (!xong && !(await NaiaHoi.hoi('Bỏ đánh dấu "Đã hỏi khách" của ' + (k ? k.ten : '') + '?', { nut: 'Bỏ đánh dấu' }))) return;
    const nguoi = await layTenBatBuoc();
    if (!nguoi) return;
    nut.disabled = true; nut.textContent = 'Đang lưu…';
    try {
      const kq = await goi({ action: 'xacNhanNgay', ma, ngay, xong, khach: k ? k.ten : '', nguoi });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      if (kq.xacNhan) { xn[ma] = kq.xacNhan; theMo.delete(ngay + '|' + ma); } else delete xn[ma];
    } catch (loi) { NaiaHoi.bao('Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)')); }
    ve();
  }

  // ---------- Hộp sửa / thêm ----------
  const hop = $('#hop');
  $('#f-team').innerHTML = L.TEAM.map((t) => '<option value="' + t.id + '">' + t.ten + (t.rieng ? ' (giáo viên yoga dạy, Lễ tân bấm Đã làm)' : t.chung ? ' (lịch riêng của khách, Lễ tân xem)' : '') + '</option>').join('');
  $('#f-hd').addEventListener('input', () => { if (!dangSua) { $('#f-team').value = L.teamCua($('#f-hd').value); hienAn(); } });
  $('#f-team').addEventListener('change', hienAn);
  function hienAn() { $('#vung-an').hidden = $('#f-team').value !== 'bep'; $('#vung-spa').hidden = $('#f-team').value !== 'spa'; }
  function cacNgayCua(ma) {
    const k = ds.find((b) => b.ma === ma), kq = [];
    if (k && k.vao && k.ra) for (let d = k.vao; d <= k.ra && kq.length < 30; d = L.congNgay(d, 1)) kq.push(d);
    if (!kq.includes(ngay)) kq.push(ngay);
    return kq.sort();
  }

  function moHop(x, ma) {
    dangSua = x || null; themMa = x ? x.ma : ma;
    const laKhach = x && x.team === 'khach';
    const k = khachNgay().find((b) => b.ma === themMa);
    $('#hop-khach').textContent = k ? k.ten + ' · ' + (k.noiO || '') : '';
    $('#vung-hd').hidden = laKhach;
    $('#nhan-ghi-chu').textContent = laKhach ? 'Thông tin khách (ăn uống, dị ứng, sức khoẻ, yêu cầu…)' : 'Ghi chú cho team';
    $('#f-ghi').placeholder = laKhach ? 'Ăn uống: ăn chay, dị ứng đậu phộng\nSức khoẻ: đau lưng, massage lực nhẹ' : 'VD: khách muốn lực nhẹ';
    $('#hop-tieu-de').textContent = laKhach ? 'Thông tin khách' : x ? 'Sửa hoạt động' : 'Thêm hoạt động';
    $('#f-ngay').innerHTML = cacNgayCua(themMa).map((d) => '<option value="' + d + '">' + tenNgay(d) + '</option>').join('');
    $('#f-ngay').value = x && !laKhach ? x.ngay : ngay;
    $('#f-gio').value = x ? (x.gio || '') : '';
    $('#f-den').value = x ? (x.den || '') : '';
    $('#f-hd').value = x ? x.hd : '';
    $('#f-team').value = x && !laKhach ? x.team : 'le_tan';
    $('#f-an').value = x ? (x.an || '') : '';
    $('#f-uong').value = x ? (x.uong || '') : '';
    $('#f-lieu').value = x ? (x.lieuTrinh || '') : '';
    $('#f-dau').value = x ? (x.dau || '') : '';
    hienAn();
    $('#f-ghi').value = x ? (x.ghiChu || '') : '';
    $('#f-ghi').rows = laKhach ? 5 : 2;
    const nutHuy = $('#nut-huy-hd');
    nutHuy.hidden = !x || laKhach;
    if (x) nutHuy.textContent = x.tt === 'Huỷ' ? 'Khôi phục hoạt động' : 'Huỷ hoạt động';
    $('#loi-hop').textContent = '';
    $('#nut-luu').disabled = false; $('#nut-luu').textContent = x ? 'Lưu thay đổi' : 'Thêm';
    hop.showModal();
    // Bữa ăn: con trỏ vào ô Món luôn (việc hay làm nhất khi hỏi khách).
    if (x && x.team === 'bep' && laVh()) setTimeout(() => $('#f-an').focus(), 50);
    veBl(x);
    if (x && x.team === 'spa' && laVh()) setTimeout(() => $('#f-lieu').focus(), 50);
    if (!laVh()) {   // app Quản lý: chỉ bình luận
      $('#hop-tieu-de').textContent = 'Bình luận cho team';
      $('#hop-khach').textContent = (k ? k.ten + ' · ' : '') + (x.gio ? x.gio + ' ' : '') + x.hd;
      ['#vung-hd', '#nut-luu', '#nut-huy-hd', '#ghi-chu-team', '#ghi-chu-luu-y'].forEach((s) => { const e = $(s); if (e) e.hidden = true; });
      $('#vung-bl').open = true;
    }
  }
  $('#nut-dong').addEventListener('click', () => hop.close());
  hop.addEventListener('click', (e) => { if (e.target === hop) hop.close(); });

  async function gui(lenh, nut) {
    const nguoi = await layTenBatBuoc();
    if (!nguoi) { $('#loi-hop').textContent = 'Hãy ghi tên bạn trước.'; return; }
    const chu = nut.textContent;
    nut.disabled = true; nut.textContent = 'Đang lưu…'; $('#loi-hop').textContent = '';
    try {
      const kq = await goi(Object.assign({ nguoi }, lenh));
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      const x = kq.dong, i = dong.findIndex((d) => d.id === x.id);
      const giu = x.team === 'khach' || x.ngay === ngay;   // dời sang ngày khác → bỏ khỏi màn này
      if (i >= 0) { if (giu) dong[i] = x; else dong.splice(i, 1); } else if (giu) dong.push(x);
      hop.close(); ve();
    } catch (e) {
      $('#loi-hop').textContent = 'Lỗi: ' + e.message + (navigator.onLine ? '' : ' (mất mạng)');
      nut.disabled = false; nut.textContent = chu;
    }
  }

  $('#form-hd').addEventListener('submit', (e) => {
    e.preventDefault();
    const nut = $('#nut-luu');
    const bep = $('#f-team').value === 'bep', spa = $('#f-team').value === 'spa';
    const moi = { ngay: $('#f-ngay').value, gio: $('#f-gio').value, den: $('#f-den').value, hd: $('#f-hd').value.trim(), team: $('#f-team').value,
      an: bep ? $('#f-an').value.trim() : (dangSua ? dangSua.an || '' : ''), uong: bep ? $('#f-uong').value.trim() : (dangSua ? dangSua.uong || '' : ''),
      lieuTrinh: spa ? $('#f-lieu').value.trim() : (dangSua ? dangSua.lieuTrinh || '' : ''),
      dau: spa ? $('#f-dau').value.trim() : (dangSua ? dangSua.dau || '' : ''), ghiChu: $('#f-ghi').value.trim() };
    if (dangSua && dangSua.team === 'khach') return gui({ action: 'suaLich', id: dangSua.id, sua: { ghiChu: moi.ghiChu } }, nut);
    if (!moi.hd) { $('#loi-hop').textContent = 'Chưa ghi tên hoạt động.'; return; }
    if (moi.den && (!moi.gio || moi.den <= moi.gio)) { $('#loi-hop').textContent = '"Đến giờ" phải sau "Từ giờ".'; return; }
    if (moi.team === 'ngoai' && !(moi.gio && moi.den)) { $('#loi-hop').textContent = 'Khách ra ngoài: ghi cả "Từ giờ" và "Đến giờ" để team biết khách vắng lúc nào.'; return; }
    if (!dangSua) return gui({ action: 'themLich', ma: themMa, hd: moi }, nut);
    const sua = {};
    ['ngay', 'gio', 'den', 'hd', 'team', 'an', 'uong', 'lieuTrinh', 'dau', 'ghiChu'].forEach((k) => { if (moi[k] !== (dangSua[k] || '')) sua[k] = moi[k]; });
    if (!Object.keys(sua).length) { hop.close(); return; }
    gui({ action: 'suaLich', id: dangSua.id, sua }, nut);
  });

  $('#nut-huy-hd').addEventListener('click', async (e) => {
    const nutHuy = e.currentTarget;
    if (!dangSua) return;
    const huy = dangSua.tt !== 'Huỷ';
    if (huy && !(await NaiaHoi.hoi('Huỷ "' + dangSua.hd + '" của ' + dangSua.khach + '? Team sẽ thấy hoạt động này bị gạch.', { nut: 'Huỷ hoạt động', huy: 'Giữ lại', nguy: true }))) return;
    gui({ action: 'suaLich', id: dangSua.id, sua: { tt: huy ? 'Huỷ' : 'Chưa làm' } }, nutHuy);
  });
  $('#nut-tai').addEventListener('click', tai);
  // Thanh dưới: giống app Quản lý; các màn khác nằm ở trang chính.
  document.querySelectorAll('.thanh-duoi button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.man === 'ngay') { window.scrollTo(0, 0); return; }
    location.href = b.dataset.man === 'sap-toi' ? './' : './?man=' + b.dataset.man;
  }));

  // ---------- Bắt đầu ----------
  if (K.DEMO) $('#bao-demo').hidden = false;
  let goc = null;
  try { goc = JSON.parse(sessionStorage.getItem('naia-ds-ngay') || 'null'); } catch (e) { goc = null; }
  if (!goc || !Array.isArray(goc.ds)) {
    $('#noi-dung').innerHTML = '<p class="trong">' + (location.pathname.includes('/van-hanh/') ? 'Mở trang này từ app Vận hành (Lễ tân): mục <b>Hỏi lịch ngày mai</b>.' : 'Mở trang này từ app Quản lý: nút <b>Theo ngày</b> ở thanh dưới.') + '</p>';
    $('#nut-tai').hidden = true;
    return;
  }
  ds = goc.ds; khoaPin = goc.khoaPin || '';
  ngay = sessionStorage.getItem('naia-ngay-chon') || goc.ngay || L.congNgay(L.homNay(), 1);
  ve();
  tai();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
