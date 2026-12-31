/* Naia Retreat — app Quản lý: lịch retreat, phòng, itinerary, chốt lịch thực tế. */
(function () {
  'use strict';

  const API = (window.NAIA_API_URL || '').trim();
  const DEMO = !API || /[?&]demo\b/.test(location.search);
  const KHOA_PIN = 'naia_pin';
  const KHOA_DL = 'naia_du_lieu';

  const $ = (s) => document.querySelector(s);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let duLieu = null;          // { capNhat, dong: [...] }
  // Mở từ trang Lịch theo ngày: ./?man=lich | them | dua-don
  let man = (/[?&]man=(lich|them|dua-don|chu|chu-rt|chu-ns|chu-bl|chu-viec|chu-them|viec|bl|mini-goi)(?![\w-])/.exec(location.search) || [0, 'sap-toi'])[1];
  if (/[?&]man=/.test(location.search)) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]man=[\w-]+/, '').replace(/^&/, '?'));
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

  // ---------- Giữ phòng ----------
  // Phòng dùng cho việc khác, không phải retreat (VD TTC). Không phải booking: không vào báo cáo, itinerary, dọn phòng.
  // null = Code.gs trên Sheet là bản cũ, chưa có phần Giữ phòng.
  const GIO_NHAN = '14:00', GIO_TRA = '12:00';   // giờ nhận / trả phòng của retreat
  function dsGiu() { return (duLieu && duLieu.giuPhong) || []; }
  // Đổi giờ giữ thành "đêm" như booking [vao, ra): giữ đến 14:00 ngày 21 → khách nhận phòng 14:00 ngày 21 được;
  // giữ từ trước 12:00 → khách đêm trước chưa kịp trả phòng, nên tính cả đêm trước.
  function demGiu(g) {
    return { vao: g.gioTu >= GIO_TRA ? g.tu : congNgay(g.tu, -1), ra: g.gioDen <= GIO_NHAN ? g.den : congNgay(g.den, 1) };
  }
  function bookingVuong(g) {
    const d = demGiu(g);
    return conHieuLuc().filter((k) => k.phong === g.phong && k.vao < d.ra && d.vao < k.ra).sort((a, b) => a.vao.localeCompare(b.vao));
  }
  function trungGiu() { return dsGiu().flatMap((g) => bookingVuong(g).map((k) => ({ phong: g.phong, g, k }))); }
  function khoangGiu(g) { return g.gioTu + ' ' + ngayNgan(g.tu) + ' → ' + g.gioDen + ' ' + ngayNgan(g.den); }

  // Khoảng đêm còn trống của mỗi phòng đơn, từ hôm nay tới NGAY_XEM_PHONG ngày sau.
  function phongTrong() {
    const hn = homNay(), het = congNgay(hn, NGAY_XEM_PHONG);
    return PHONG_DON.map((p) => {
      const ds = conHieuLuc().filter((k) => k.phong === p).concat(dsGiu().filter((g) => g.phong === p).map(demGiu))
        .sort((a, b) => a.vao.localeCompare(b.vao));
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
    // Mini-retreat (file Sheet riêng, mini.js) tải song song, xong thì vẽ lại nếu đang xem.
    if (window.NaiaMini) NaiaMini.taiQl().then(() => { if (duLieu && (man === 'sap-toi' || man === 'chu' || man === 'mini-goi')) ve(); });
    NaiaUI.hienKhungTai();
    try {
      let kq;
      if (DEMO) {
        kq = { ok: true, capNhat: new Date().toISOString(), dong: NaiaKetNoi.ganItinDemo(duLieuDemo()),
          duaDon: NaiaKetNoi.xeDemo(congNgay(homNay(), -7), congNgay(homNay(), 120)), xacNhan: NaiaKetNoi.xnDemo(homNay(), congNgay(homNay(), 2)),
          binhLuan: NaiaKetNoi.blDemo(congNgay(homNay(), -30), congNgay(homNay(), 2)), blTu: 30, vaiTro: 'chu' };
        kq.donPhong = (await NaiaKetNoi.goi({ action: 'docVanHanh', khoaPin: 'naia_pin_vh' })).donPhong || [];
        kq.nhacDp = NaiaKetNoi.nhacDemo(); kq.giuPhong = NaiaKetNoi.giuDemo();
      } else {
        const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'pin=' + encodeURIComponent(pin), { cache: 'no-store' });
        kq = await r.json();
      }
      if (!kq.ok) {
        if (kq.loi === 'sai_pin' || kq.loi === 'khoa' || kq.loi === 'sai_app') { thoat(kq.thongBao); return false; }
        throw new Error(kq.thongBao || 'Lỗi không rõ');
      }
      duLieu = { capNhat: kq.capNhat, dong: chuanHoa(kq.dong), duaDon: kq.duaDon || [], xacNhan: kq.xacNhan || [], binhLuan: kq.binhLuan || [], blTu: kq.blTu || (kq.vaiTro === 'chu' ? 30 : 0), donPhong: kq.donPhong || [], nhacDp: kq.nhacDp || {}, giuPhong: kq.giuPhong || null, vaiTro: kq.vaiTro || 'ql' };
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

  $('#nut-tim').addEventListener('click', () => { man = 'tim'; ve(); window.scrollTo(0, 0); const o = $('#o-tim'); if (o) o.focus(); });
  $('#nut-tai').addEventListener('click', async () => {
    if (window.NaiaFnb) NaiaFnb.lamMoi();
    if (await tai(localStorage.getItem(KHOA_PIN) || '', false)) ve();
  });

  $('#doi-che-do').addEventListener('click', (e) => {
    const b = e.target.closest('[data-che-do]'); if (!b) return;
    localStorage.setItem('naia_che_do', b.dataset.cheDo);
    man = b.dataset.cheDo === 'chu' ? 'chu' : 'sap-toi';
    ve(); window.scrollTo(0, 0);
  });
  document.querySelectorAll('.thanh-duoi button').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.man === 'ngay') { moNgay(congNgay(homNay(), 1)); return; }
      man = b.dataset.man === 'lich' && man === 'phong' ? 'phong' : b.dataset.man;
      ve(); window.scrollTo(0, 0);
    });
  });

  // Nút "Tạo itinerary" trên thẻ khách: chuyển thông tin booking sang app itinerary (qua sessionStorage, không qua URL).
  function thongTinBooking(k) {
    return { hang: k.hang, ma: k.ma || NaiaKetNoi.maBooking(k.vao, k.ten), ten: k.ten, pax: k.pax, vao: k.vao, ra: k.ra,
      retreat: k.retreat, noiO: k.noiO, ghiChu: k.ghiChu };
  }
  // ---------- Voucher cho khách đã về (31/12, Thang: gửi sau check-out / sau khi Mini-retreat kết thúc) ----------
  // Trang quan-ly/voucher/ nhận booking qua sessionStorage; tạo xong ghi mã vào localStorage 'naia-voucher-da' (chỉ trên máy này). Chỉ chế độ Quản lý.
  const NGAY_VC = 7;   // danh sách "Gửi voucher" giữ khách về trong 7 ngày
  let vuaBo = null;    // khách vừa bấm "Đã gửi": còn hiện 1 dòng Hoàn tác tới khi đổi màn
  const docMay = (khoa) => { try { return JSON.parse(localStorage.getItem(khoa) || '{}') || {}; } catch (e) { return {}; } };
  const chuanTen = (t) => boDau(t).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const NaiaVc = window.NaiaVc = {
    bat: () => !cheDoChu(),
    // b: { ma, ten, loai: 'R' | 'MR', mas: [mã các booking nối tiếp] } → voucher đã có: [{ code }] (code rỗng = tự đánh dấu "Đã gửi").
    da(b) {
      const kho = docMay('naia-voucher-da'), ds = [].concat(...(b.mas || [b.ma]).map((m) => kho[m] || []));
      if (ds.some((x) => x.code)) return ds.filter((x) => x.code);
      // Sổ voucher: khớp đủ họ tên + đúng loại. Tên chỉ có 1 chữ (VD "Kyra") dễ trùng người khác nên không tự nhận.
      const ten = chuanTen(b.ten), so = ten.includes(' ') ? (docMay('naia-voucher-so').ds || []).filter((x) => x.loai === b.loai && x.ten.includes(ten)) : [];
      return so.length ? so.map((x) => ({ code: x.code, so: 1 })) : ds;
    },
    danhDau(ma, gui) {
      const kho = docMay('naia-voucher-da');
      kho[ma] = (kho[ma] || []).filter((x) => x.code);
      if (gui) kho[ma].push({ code: '', luc: homNay() });
      if (!kho[ma].length) delete kho[ma];
      localStorage.setItem('naia-voucher-da', JSON.stringify(kho));
    },
    // Đọc sổ voucher (chỉ đọc, lệnh init của Apps Script voucher) bằng kết nối đã nhập ở trang Voucher; tối đa 10 phút 1 lần.
    async taiSo() {
      const kn = docMay('naiaVoucherMaker');
      if (!kn.url || !kn.key || NaiaVc.dangTai || Date.now() - (NaiaVc.lucTai || 0) < 600000) return;
      NaiaVc.dangTai = true; NaiaVc.lucTai = Date.now();
      try {
        const r = await fetch(kn.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'init', key: kn.key }) });
        const kq = await r.json();
        if (!kq.ok) return;
        const khach = {};
        (kq.guests || []).forEach((g) => { khach[g.id] = [[g.first, g.last], [g.last, g.first]].map((x) => chuanTen(x.filter(Boolean).join(' '))); });
        const loai = { 'Naia Retreat': 'R', 'Mini-Retreat Voucher': 'MR' };
        const ds = (kq.vouchers || []).filter((v) => loai[v.type] && khach[v.guest]).map((v) => ({ loai: loai[v.type], ten: khach[v.guest], code: v.code }));
        const cu = JSON.stringify(docMay('naia-voucher-so').ds || []);
        localStorage.setItem('naia-voucher-so', JSON.stringify({ ds }));
        if (JSON.stringify(ds) !== cu && man === 'sap-toi' && !document.querySelector('dialog[open], #noi-dung details.the[open]')) { const y = window.scrollY; ve(); window.scrollTo(0, y); }
      } catch (e) { /* mất mạng: dùng bản sổ đã nhớ */ } finally { NaiaVc.dangTai = false; }
    },
    mo(b) { if (b) sessionStorage.setItem('naia-voucher-moi', JSON.stringify(b)); else sessionStorage.removeItem('naia-voucher-moi'); location.href = 'voucher/'; },
    // ds: [{ ma, ten, loai, mas, phu }] → khung danh sách khách chưa có voucher
    khung(ds) {
      if (!NaiaVc.bat()) return '';
      const con = ds.filter((x) => !NaiaVc.da(x).length), bo = vuaBo && ds.find((x) => x.ma === vuaBo);
      if (con.length) NaiaVc.taiSo();
      if (!con.length && !bo) return '';
      const kn = docMay('naiaVoucherMaker');
      return '<h2 class="nhom">Gửi voucher (' + con.length + ')</h2><div class="o-khung vc-gui">' +
        ds.filter((x) => x === bo || con.includes(x)).map((x) => x === bo
          ? '<div class="itin"><span>Đã bỏ ' + esc(x.ten) + ' khỏi danh sách</span>' + NaiaVc.nutGui(x.ma, x.ten, false, 'Hoàn tác') + '</div>'
          : '<div class="itin"><span><b>' + esc(x.ten) + '</b>' + esc(x.phu) + '</span>' + NaiaVc.nutGui(x.ma, x.ten, true, 'Đã gửi') + NaiaVc.nut(x.ma, x.ten, 'Tạo') + '</div>').join('') +
        (con.length && !(kn.url && kn.key) ? '<p>Kết nối sổ ở Thêm → Voucher để app tự bỏ khách đã có voucher.</p>' : '') + '</div>';
    },
    nut: (ma, ten, chu) => '<button type="button" class="nut-itin vc-tao" data-voucher="' + esc(ma) + '" aria-label="' + esc((chu === 'Tạo' ? 'Tạo voucher' : chu) + ' cho ' + ten) + '">' + chu + '</button>',
    nutGui: (ma, ten, gui, chu) => '<button type="button" class="nut-itin" data-vc-gui="' + (gui ? 1 : 0) + '" data-ma="' + esc(ma) + '" aria-label="' + esc(chu + (gui ? ' voucher cho ' : ': ') + ten) + '">' + chu + '</button>',
    // Dòng trong chi tiết booking
    dong(b) {
      if (!NaiaVc.bat()) return '';
      const d = NaiaVc.da(b), ma = d.filter((x) => x.code);
      if (d.length && !ma.length) return '<div class="itin co"><span>Đã gửi voucher (tự đánh dấu)</span>' + NaiaVc.nutGui(b.ma, b.ten, false, 'Bỏ đánh dấu') + '</div>';
      return '<div class="itin' + (d.length ? ' co' : '') + '"><span>' + (ma.length ? (ma[0].so ? 'Có voucher trong sổ: ' : 'Đã tạo voucher ') + ma.map((x) => esc(x.code)).join(', ') : 'Chưa có voucher') + '</span>' +
        (d.length ? '' : NaiaVc.nutGui(b.ma, b.ten, true, 'Đã gửi')) + NaiaVc.nut(b.ma, b.ten, d.length ? 'Tạo thêm' : 'Tạo') + '</div>';
    },
    veLuc: (ngay) => { const n = soDem(ngay, homNay()); return n === 0 ? 'hôm nay' : n === 1 ? 'hôm qua' : ngayNgan(ngay); },
  };
  document.addEventListener('click', (e) => {
    const n = e.target.closest('[data-vc-gui]');
    if (!n) { if (vuaBo && e.target.closest('[data-man], .mr-seg button')) vuaBo = null; return; }
    const ma = n.dataset.ma, gui = n.dataset.vcGui === '1', trongHop = !!n.closest('dialog'), trongKhung = !!n.closest('.vc-gui');
    // Khách ở nối tiếp: dấu có thể nằm ở booking trước, bỏ thì bỏ hết.
    const k = duLieu && duLieu.dong.find((x) => x.vao && x.ra && maCua(x) === ma);
    (gui || !k ? [ma] : vcCua(k).mas).forEach((m) => NaiaVc.danhDau(m, gui));
    vuaBo = gui && trongKhung ? ma : null;
    const y = window.scrollY; ve(); window.scrollTo(0, y);
    if (trongHop) NaiaMini.moChiTiet(ma);
    const o = [...document.querySelectorAll((trongHop ? 'dialog[open] ' : trongKhung ? '.vc-gui ' : '#noi-dung ') + '[data-vc-gui]')].find((x) => x.dataset.ma === ma);
    if (o) o.focus({ preventScroll: true });
  }, true);
  // Khách ở nối tiếp (booking sau bắt đầu đúng ngày booking trước kết thúc) = 1 lần ở, chỉ phát voucher khi đi hẳn.
  const cungKhach = (a, b) => a !== b && !b.huy && chuanTen(a.ten) !== '' && chuanTen(a.ten) === chuanTen(b.ten);
  function oTiep(k) { return hopLe().some((x) => cungKhach(k, x) && x.vao === k.ra && x.ra > k.ra); }
  function vcCua(k) {
    const ds = [k];
    for (let t; ds.length < 20 && (t = hopLe().find((x) => cungKhach(ds[0], x) && x.ra === ds[0].vao && x.vao < x.ra)); ) ds.unshift(t);
    return { ma: maCua(k), ten: k.ten, loai: 'R', mas: ds.map(maCua), tu: ds[0].vao };
  }
  const maCua = (k) => k.ma || NaiaKetNoi.maBooking(k.vao, k.ten);
  function daCheckOut(k) {
    const hn = homNay();
    return !k.huy && !!k.vao && !!k.ra && (k.ra < hn || (k.ra === hn && new Date().toTimeString().slice(0, 5) >= NaiaLich.GIO_CHECK_OUT));
  }
  // Lịch theo ngày: chuyển danh sách booking (không gồm SĐT / email / tiền) sang ngay.html qua sessionStorage.
  function moNgay(d) {
    const tu = congNgay(homNay(), -120), den = congNgay(homNay(), 60);   // 10/12: lùi xem lại ngày cũ (tới 4 tháng)
    const ds = hopLe().filter((k) => !k.huy && k.ra >= tu && k.vao <= den)
      .map((k) => Object.assign(thongTinBooking(k), { itin: k.itin || null, lich: k.lich || 0 }));
    sessionStorage.setItem('naia-ds-ngay', JSON.stringify({ ngay: d, ds }));
    sessionStorage.removeItem('naia-ngay-chon');
    sessionStorage.setItem('naia-bl-moc-cu', String(mocXem()));
    location.href = 'ngay.html';
  }
  // Kiểu iOS: mở thẻ khách = bảng trượt từ dưới lên (sheet). Bấm nền tối, nút Xong hoặc vuốt xuống để đóng.
  function moSheet(d) {
    if (d.open) {
      document.querySelectorAll('#noi-dung details.the[open]').forEach((x) => { if (x !== d) x.open = false; });
      const mr = d.querySelector(':scope > .mo-rong');
      if (mr && !mr.querySelector(':scope > .sheet-dau')) {
        const ten = (d.querySelector('.ten') || {}).textContent || '';
        mr.insertAdjacentHTML('afterbegin', '<div class="sheet-dau"><i class="sheet-keo" aria-hidden="true"></i><b>' + esc(ten) + '</b><button type="button" class="sheet-xong" data-dong-sheet>Xong</button></div>');
      }
    }
    document.body.classList.toggle('co-sheet', !!document.querySelector('#noi-dung details.the[open]'));
  }
  $('#noi-dung').addEventListener('click', (e) => {
    const d = e.target.matches && e.target.matches('details.the[open]') ? e.target : e.target.closest('[data-dong-sheet]') && e.target.closest('details.the');
    if (d) { e.preventDefault(); e.stopImmediatePropagation(); d.open = false; }
  }, true);
  // Vuốt xuống trên đầu sheet để đóng
  let keoY = null, keoMr = null;
  $('#noi-dung').addEventListener('touchstart', (e) => {
    const dau = e.target.closest('.sheet-dau'); if (!dau) return;
    keoMr = dau.parentElement; keoY = e.touches[0].clientY; keoMr.style.transition = 'none';
  }, { passive: true });
  $('#noi-dung').addEventListener('touchmove', (e) => {
    if (keoY === null) return; const dy = Math.max(0, e.touches[0].clientY - keoY); keoMr.style.transform = 'translateY(' + dy + 'px)';
  }, { passive: true });
  $('#noi-dung').addEventListener('touchend', (e) => {
    if (keoY === null) return; const dy = e.changedTouches[0].clientY - keoY; const mr = keoMr; keoY = null; keoMr = null;
    mr.style.transition = ''; mr.style.transform = '';
    if (dy > 90) mr.parentElement.open = false;
  });
  $('#noi-dung').addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.matches && d.matches('details[data-the]')) {
      if (d.open) theMo.add(d.dataset.the); else theMo.delete(d.dataset.the);
      if (d.classList.contains('the')) moSheet(d);
    }
    else if (d.matches && d.matches('.cxl-them')) cxlMo = d.open;
  }, true);
  $('#noi-dung').addEventListener('click', async (e) => {
    const nutVc = e.target.closest('[data-voucher]');
    if (nutVc && duLieu) {
      const kv = duLieu.dong.find((x) => daCheckOut(x) && maCua(x) === nutVc.dataset.voucher);
      if (kv) NaiaVc.mo({ ma: maCua(kv), ten: kv.ten, loai: 'R', pax: soKhach(kv), tu: vcCua(kv).tu, den: kv.ra });
      return;   // Mini-retreat: mini.js tự bắt
    }
    const nutLich = e.target.closest('[data-lich]');
    if (nutLich && duLieu) {
      const kl = duLieu.dong.find((x) => String(x.hang) === nutLich.dataset.lich);
      if (!kl) return;
      // Chỉ xem: chốt / sửa lịch do Lễ tân làm trên app Vận hành.
      sessionStorage.setItem('naia-lich-mo', JSON.stringify(Object.assign(thongTinBooking(kl), { itin: kl.itin || null, lich: kl.lich || 0, chiXem: true })));
      sessionStorage.removeItem('naia-lich-ve');
      location.href = 'lich.html';
      return;
    }
    const nutGui = e.target.closest('[data-gui-itin]');
    if (nutGui && duLieu) {
      const k = duLieu.dong.find((x) => String(x.hang) === nutGui.dataset.guiItin);
      if (!k || !k.itin) return;
      nutGui.disabled = true;
      try {
        const kq = await NaiaKetNoi.goi({ action: 'guiItin', ma: k.itin.ma || k.ma, hang: k.hang, vao: k.vao, gui: nutGui.dataset.gui === '1', nguoi: localStorage.getItem('naia_ten') || '' });
        if (!kq.ok) throw new Error(kq.thongBao || 'Chưa lưu được');
        k.itin = Object.assign({}, k.itin, { daGui: kq.daGui || '' });
        if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
        theMo.add(String(k.hang));
        const y = window.scrollY; ve(); window.scrollTo(0, y);
      } catch (loi) { nutGui.disabled = false; NaiaHoi.bao(loi.message); }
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
      NaiaHoi.bao('Không mở được itinerary: ' + loi.message);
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

  // Thẻ khách gọn: chỉ tên, ngày, phòng + vài chip việc cần làm. Bấm vào mới mở chi tiết và các nút.
  const theMo = new Set();   // hàng đang mở (giữ khi vẽ lại)
  function tomTat(k) {
    if (k.huy) return [];
    const hn = homNay(), c = [];
    if (canChot(k) && k.lich) {
      const td = NaiaLich.tienDo(k.viec);
      if (td.quaGio.length) c.push(['gap', td.quaGio.length + ' việc quá giờ']);
      else if (td.tong) c.push(['ok', 'Team làm ' + td.xong + '/' + td.tong]);
    }
    if (canChot(k) && !k.lich && k.vao <= hn) c.push(['gap', 'Chưa chốt lịch']);
    if (k.ra >= congNgay(hn, -1)) {
      const xe = xeCua(k).filter((x) => x.tt !== 'Huỷ');
      if (xe.some((x) => xeQuaGio(x))) c.push(['gap', 'Xe qua giờ']);
      else if (xe.some((x) => x.tt === 'Chưa báo')) c.push(['vua', 'Chưa báo xe']);
      else if (!xe.length && NHAC_XE.test(k.ghiChu || '')) c.push(['vua', 'Chưa tạo xe']);
    }
    if (k.ra > hn && chuaXepPhong(k)) c.push(['vua', 'Chưa xếp phòng']);
    const hi = hanItin(k);
    if (hi && hi.denHan) c.push(['gap', k.itin ? 'Chưa gửi itinerary' : 'Chưa có itinerary']);
    return c;
  }
  function theKhach(k, loai, hienNgay, moSan) {
    const dem = k.vao && k.ra ? soDem(k.vao, k.ra) : null;
    const mo = moSan || theMo.has(String(k.hang));
    const chip = tomTat(k);
    const phu = [hienNgay ? ngayNgan(k.vao) + ' → ' + ngayNgan(k.ra) : '', dem ? dem + ' đêm' : '', k.noiO || ''].filter(Boolean);
    return '<details class="the gon ' + (loai || '') + (k.huy ? ' huy' : '') + '" data-the="' + k.hang + '"' + (mo ? ' open' : '') + '>' +
      '<summary><div class="hang1">' + NaiaUI.avt(k.ten) + '<span class="ten">' + esc(k.ten || '(chưa có tên)') + '</span>' +
      '<span class="pax">' + soKhach(k) + ' khách</span></div>' +
      '<div class="khoang">' + esc(phu.join(' · ')) + (k.huy ? ' · <b class="canh-bao-chu">ĐÃ HUỶ</b>' : '') + '</div>' +
      (chip.length ? '<div class="chip-gon">' + chip.map((x) => '<span class="cg ' + x[0] + '">' + esc(x[1]) + '</span>').join('') + '</div>' : '') +
      '</summary><div class="mo-rong">' +
      '<div class="chi-tiet">' + (k.retreat ? '<span class="nhan">' + esc(k.retreat) + '</span>' : '') + '</div>' +
      (k.ghiChu ? '<div class="ghi-chu">' + esc(k.ghiChu) + '</div>' : '') +
      oXe(k) + oItin(k) + oLich(k) + (daCheckOut(k) && !oTiep(k) ? NaiaVc.dong(vcCua(k)) : '') +
      '</div></details>';
  }

  // Itinerary phải gửi khách tối thiểu HAN_ITIN ngày trước ngày đến. App tự đếm: từ ngày đó mà chưa "Đã gửi khách" → Cần xử lý.
  const HAN_ITIN = 10;
  function hanItin(k) {   // null = không cần nhắc; { con: số ngày đến khi khách tới, han: ngày hạn gửi, tre: số ngày trễ hạn }
    const hn = homNay();
    if (k.huy || !k.vao || !k.ra || k.vao < hn || (k.itin && k.itin.daGui)) return null;
    const con = soDem(hn, k.vao), han = congNgay(k.vao, -HAN_ITIN);
    return { con, han, tre: Math.max(0, HAN_ITIN - con), denHan: con <= HAN_ITIN };
  }
  // Trạng thái itinerary của booking chưa kết thúc: đã lưu → nút Mở; chưa → nút Tạo (cảnh báo nếu khách đến trong 7 ngày).
  function oItin(k) {
    if (k.huy || !k.vao || !k.ra || k.ra < homNay()) return '';
    const h = hanItin(k);
    const dongHan = h ? '<div class="itin-han' + (h.denHan ? ' den-han' : '') + '">' + (h.tre ? 'Trễ hạn gửi khách ' + h.tre + ' ngày' : h.denHan ? 'Hôm nay là hạn gửi khách' :
      'Hạn gửi khách: ' + ngayNgan(h.han) + ' (còn ' + (h.con - HAN_ITIN) + ' ngày)') + ' · tối thiểu ' + HAN_ITIN + ' ngày trước khi đến</div>' : '';
    if (k.itin) {
      const gui = k.itin.daGui;
      return '<div class="itin co"><span>Có itinerary · lưu ' + esc(k.itin.capNhat) + '</span>' +
        '<button class="nut-itin" data-mo-itin="' + k.hang + '">Mở itinerary</button></div>' +
        '<div class="itin gui' + (gui ? ' da' : '') + '"><span>' + (gui ? NaiaIc.dung + 'Đã gửi khách ' + esc(gui) : 'Chưa gửi khách') + '</span>' +
        '<button class="nut-itin' + (gui ? ' phu' : '') + '" data-gui-itin="' + k.hang + '" data-gui="' + (gui ? '0' : '1') + '">' + (gui ? 'Bỏ đánh dấu' : 'Đã gửi khách') + '</button></div>' + dongHan;
    }
    return '<div class="itin' + (h && h.denHan ? ' thieu' : '') + '"><span>Chưa có itinerary</span>' +
      '<button class="nut-itin" data-itin="' + k.hang + '">Tạo itinerary</button></div>' + dongHan;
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
    // Từ 06/12 Lễ tân chốt lịch trên app Vận hành; app Quản lý chỉ xem trạng thái.
    return '<div class="itin' + (den ? ' thieu' : '') + '"><span>' + (den ? 'Chưa chốt lịch' : 'Chốt lịch khi khách check-in') +
      ' · Lễ tân chốt trên app Vận hành</span></div>';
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
    viec = viec.filter((v) => v.muc === 'gap').concat(viec.filter((v) => v.muc !== 'gap'));
    const dong = (v) => '<div class="cxl-dong ' + v.muc + '"' + (v.diPhong ? ' data-di-phong role="button" tabindex="0"' : v.diNgay ? ' data-di-ngay="' + v.diNgay + '"' + (v.xemBl ? ' data-xem-bl="' + v.xemBl + '"' : '') + ' role="button" tabindex="0"' : v.di ? ' data-di="' + v.di + '" role="button" tabindex="0"' : '') + '>' +
        '<i></i><div><b>' + v.tieu + '</b>' + (v.chi ? '<span>' + v.chi + '</span>' : '') + '</div>' +
        (v.diPhong || v.di || v.diNgay ? '<em aria-hidden="true">' + NaiaIc.phai + '</em>' : '') + '</div>';
    const dau = viec.slice(0, 3), sau = viec.slice(3);
    return '<section class="can-xu-ly"><h2>Cần xử lý <span>' + viec.length + '</span></h2>' + dau.map(dong).join('') +
      (sau.length ? '<details class="cxl-them"' + (cxlMo ? ' open' : '') + '><summary>Xem thêm ' + sau.length + ' việc</summary>' + sau.map(dong).join('') + '</details>' : '') +
      '</section>';
  }
  let cxlMo = false;

  // ---------- Dọn phòng hôm nay (Housekeeping bấm "Đã làm" trên app Vận hành) ----------
  function donPhongHn() {
    const bk = hopLe().filter((k) => !k.huy).map((k) => ({ ma: k.ma || NaiaKetNoi.maBooking(k.vao, k.ten), ten: k.ten, phong: k.noiO, pax: k.pax, vao: k.vao, ra: k.ra }));
    return NaiaLich.viecDonPhong(bk, duLieu.donPhong || [], homNay(), duLieu.duaDon);
  }
  // Trạng thái 1 phòng: [lớp, chữ]
  function ttDon(x) {
    const gioXong = (s) => (/(\d{1,2}:\d{2})\s*$/.exec(s || '') || [])[1] || '';
    if (x.xong && x.loai !== 'o') return x.kiem === 'Đạt' ? ['ok', 'Lễ tân đã kiểm' + (gioXong(x.kiemLuc) ? ' ' + gioXong(x.kiemLuc) : '')] : ['vua', 'Đã dọn · chờ Lễ tân kiểm'];
    if (x.xong) return ['ok', 'Đã dọn' + (gioXong(x.xongLuc) ? ' ' + gioXong(x.xongLuc) : '') + (x.nguoi ? ' · ' + x.nguoi : '')];
    if (x.kiem === 'Dọn lại') return ['gap', 'Lễ tân yêu cầu dọn lại'];
    if (x.loai === 'o') return x.can === 'Không cần' ? ['', 'Khách không cần dọn'] : x.can === 'Cần dọn' ? ['vua', 'Chưa dọn' + (x.gio ? ' ' + x.gio : '')] : ['vua', 'Chưa hỏi khách'];
    const gap = x.gap || (x.loai === 'vao' && new Date().getHours() >= 11);
    return [gap ? 'gap' : 'vua', 'Chưa dọn'];
  }
  // Phòng đổi khách trong ngày (khách cũ check-out, khách mới check-in cùng phòng): gộp 2 việc thành 1 dòng [ra, vao].
  function nhomDoiKhach(dp) {
    const kq = [], dung = new Set();
    dp.forEach((x) => {
      if (dung.has(x)) return;
      const ban = x.gap && x.loai !== 'o' ? dp.find((y) => y !== x && !dung.has(y) && y.gap && y.phong === x.phong && y.loai === (x.loai === 'ra' ? 'vao' : 'ra')) : null;
      dung.add(x);
      if (ban) { dung.add(ban); kq.push(x.loai === 'ra' ? [x, ban] : [ban, x]); } else kq.push([x]);
    });
    return kq;
  }
  const mucXong = (x) => !x.xong ? 0 : x.loai !== 'o' && x.kiem !== 'Đạt' ? 1 : 2;
  function khungDonPhong(dp) {
    // Báo trước 1 ngày: phòng sau check-out / trước check-in ngày mai
    const bkMai = hopLe().filter((k) => !k.huy).map((k) => ({ ma: k.ma || NaiaKetNoi.maBooking(k.vao, k.ten), ten: k.ten, phong: k.noiO, pax: k.pax, vao: k.vao, ra: k.ra }));
    const mai = NaiaLich.viecDonPhong(bkMai, duLieu.donPhong || [], congNgay(homNay(), 1), duLieu.duaDon).filter((x) => x.loai !== 'o');
    const khungMai = mai.length ? '<details class="dp-mai"><summary><b>Ngày mai: ' + mai.length + ' phòng cần dọn</b><span>' +
      (mai.some((x) => x.gap) ? mai.filter((x) => x.gap).length + ' phòng gấp · ' : '') + 'Housekeeping được báo lúc 17:00 hôm nay</span></summary><section class="dp-ds">' + mai.map((x) =>
        '<div class="dp-dong' + (x.gap ? ' gap' : '') + '"><b class="dp-phong">' + esc(x.phong || '—') + '</b><div class="dp-giua"><b>' + esc(x.khach) + '</b><span>' +
        esc(NaiaLich.LOAI_DON[x.loai]) + (x.gap ? ' · <i>gấp</i>' : '') + '</span></div><em>' + (x.loai === 'ra' ? 'Sau 12:00' : 'Trước 14:00') + '</em></div>').join('') + '</section></details>' : '';
    const xemCu = '<button type="button" class="dp-xem-cu" data-di-ngay="' + congNgay(homNay(), -1) + '">Xem lại hôm qua, ngày trước' + NaiaIc.phai + '</button>';
    if (!dp.length) return '<div class="dau-nhom"><h2 class="nhom">Dọn phòng</h2></div>' + khungMai + xemCu;
    // Xong = Housekeeping đã dọn và (phòng check-in / check-out) Lễ tân đã kiểm "Đạt".
    const can = dp.filter((x) => x.loai !== 'o' || x.can === 'Cần dọn'), xong = can.filter((x) => x.xong && (x.loai === 'o' || x.kiem === 'Đạt')).length;
    return '<div class="dau-nhom"><h2 class="nhom">Dọn phòng hôm nay</h2><span class="dp-dem">' + NaiaUI.vong(xong, can.length, 22) + xong + '/' + can.length + ' xong</span></div>' +
      '<section class="dp-ds">' + nhomDoiKhach(dp).map((g) => {
        const x = g.length > 1 ? g.slice().sort((p, q) => mucXong(p) - mucXong(q))[0] : g[0];   // phòng đổi khách: lấy trạng thái của việc chưa xong
        const [lop, chu] = ttDon(x);
        // Nhắc Housekeeping: phòng chưa dọn (trong kỳ ở thì chỉ khi khách đã nói "Cần dọn")
        const nhac = !x.xong && (x.loai !== 'o' || x.can === 'Cần dọn'), daNhac = g.map((y) => (duLieu.nhacDp || {})[y.id]).filter(Boolean).sort().pop();
        const giua = g.length > 1
          ? '<b>Đổi khách <i class="dp-gap">gấp</i></b><span class="dp-doi"><span><small>Đi:</small> ' + esc(g[0].khach) + '</span><span><small>Đến:</small> ' + esc(g[1].khach) + '</span></span>'
          : '<b>' + esc(x.khach) + '</b><span>' + esc(NaiaLich.LOAI_DON[x.loai]) + (x.gap ? ' · <i>gấp</i>' : '') + '</span>';
        return '<div class="dp-dong ' + lop + (g.length > 1 ? ' doi-khach' : '') + '"><b class="dp-phong">' + esc(x.phong || '—') + '</b><div class="dp-giua">' + giua +
          (daNhac ? '<small class="dp-da-nhac ic-chuong">Đã nhắc HK ' + esc(daNhac) + '</small>' : '') + '</div>' +
          '<div class="dp-phai"><em>' + esc(chu) + '</em>' +
          (nhac ? '<button type="button" class="dp-nhac' + (daNhac ? ' lai' : '') + '" data-nhac-dp="' + esc(x.id) + '" aria-label="Nhắc Housekeeping dọn phòng ' + esc(x.phong || '') + '">' + (daNhac ? 'Nhắc lại' : 'Nhắc HK') + '</button>' : '') +
          '</div></div>';
      }).join('') + '</section>' +
      (can.length > xong ? '<p class="dp-ghi">Phòng khách đến hôm nay mà chưa dọn: app tự nhắc Housekeeping lúc 12:00.</p>' : '') + khungMai + xemCu;
  }

  // ---------- Tổng quan (id màn vẫn là sap-toi) ----------
  function veSapToi() {
    const hn = homNay(), mai = congNgay(hn, 1), tuan = congNgay(hn, 7);
    const ds = hopLe();
    const toi = ds.filter((k) => k.vao >= hn).sort((a, b) => a.vao.localeCompare(b.vao) || a.ten.localeCompare(b.ten));
    const dangO = ds.filter((k) => k.vao < hn && k.ra >= hn).sort((a, b) => a.ra.localeCompare(b.ra));
    const conLai = toi.filter((k) => !k.huy);

    const soTrung = trungPhong().length + trungGiu().length, soChuaXep = conHieuLuc().filter(chuaXepPhong).length;
    const thieuItin = hopLe().map((k) => ({ k, h: hanItin(k) })).filter((x) => x.h && x.h.denHan).sort((a, b) => a.h.con - b.h.con);
    const chuaChot = hopLe().filter((k) => canChot(k) && !k.lich && k.vao <= hn);
    const loiNgay = duLieu.dong.filter((k) => !(k.vao && k.ra) && !/finish/i.test(k.status || ''));
    const ten = (ds) => ds.map((k) => esc(k.ten)).join(', ');
    const viec = [];
    const quaGio = hopLe().filter((k) => canChot(k) && k.lich).map((k) => ({ k, n: NaiaLich.tienDo(k.viec).quaGio.length })).filter((x) => x.n);
    if (quaGio.length) {
      const n = quaGio.reduce((s, x) => s + x.n, 0);
      viec.push({ muc: 'gap', tieu: n + ' việc quá giờ, team chưa bấm "Đã làm"', chi: quaGio.map((x) => esc(x.k.ten) + ' (' + x.n + ')').join(', ') + ' · hỏi team đã làm chưa' });
    }
    canhBaoXe().forEach((v) => viec.push(v));
    if (soTrung) viec.push({ muc: 'gap', tieu: soTrung + ' chỗ trùng phòng', chi: 'Bấm để xem màn Phòng', diPhong: true });
    // Dọn phòng: phòng khách đến hôm nay chưa dọn (từ 11h) hoặc phòng đổi khách trong ngày chưa dọn → đỏ; trong kỳ ở chưa hỏi khách (từ 10h) → vàng.
    const dp = donPhongHn(), gioNay = new Date().getHours();
    const dpGap = dp.filter((x) => !x.xong && x.loai !== 'o' && (x.gap || (x.loai === 'vao' && gioNay >= 11)));
    const dpPhong = {}; dpGap.forEach((x) => { const p = x.phong || '?'; if (!dpPhong[p]) dpPhong[p] = x.loai === 'ra' ? x.gap : x.khach; });
    const soPhong = Object.keys(dpPhong).length;
    if (soPhong) viec.push({ muc: 'gap', tieu: soPhong + ' phòng chưa dọn, khách sắp nhận phòng', chi: Object.keys(dpPhong).map((p) => esc(p) + ' (' + esc(dpPhong[p]) + ')').join(', ') + ' · nhắc Housekeeping' });
    const dpKiem = nhomDoiKhach(dp).map((g) => g[0]).filter((x) => x.loai !== 'o' && x.xong && x.kiem !== 'Đạt');   // phòng đổi khách tính 1
    if (dpKiem.length) viec.push({ muc: dpKiem.some((x) => x.loai === 'vao' && gioNay >= 13) ? 'gap' : 'vua', tieu: dpKiem.length + ' phòng đã dọn, chờ Lễ tân kiểm tra',
      chi: dpKiem.map((x) => esc(x.phong || '?') + ' (' + esc(x.khach) + ')').join(', ') + ' · Lễ tân bấm Đạt / Dọn lại trên app Vận hành' });
    const dpHoi = dp.filter((x) => x.loai === 'o' && !x.can && !x.xong);
    if (dpHoi.length && gioNay >= 10) viec.push({ muc: 'vua', tieu: dpHoi.length + ' phòng chưa hỏi khách có cần dọn', chi: dpHoi.map((x) => esc(x.khach)).join(', ') });
    if (chuaChot.length) viec.push({ muc: 'gap', tieu: chuaChot.length + ' khách đã đến, chưa chốt lịch', chi: ten(chuaChot) + ' · nhắc Lễ tân chốt trên app Vận hành' });
    // Lịch ngày mai: lễ tân hỏi khách từ hôm nay (giờ spa, món ăn, đồ uống…). Nhắc từ 12h trưa.
    const daHoiMai = {};
    ((duLieu && duLieu.xacNhan) || []).forEach((x) => { if (x.ngay === mai) daHoiMai[x.ma] = 1; });
    const chuaHoi = ds.filter((k) => !k.huy && k.vao <= mai && k.ra >= mai && !daHoiMai[k.ma || NaiaKetNoi.maBooking(k.vao, k.ten)]);
    // Bình luận của team (Spa / Bếp) chưa ai trả lời.
    const blChua = blMoi((duLieu.binhLuan || []).filter((x) => x.ngay >= congNgay(hn, -1)), mocXem()).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.id.localeCompare(b.id));
    if (blChua.length) viec.unshift({ muc: 'vua', tieu: blChua.length + ' bình luận mới của team (chưa xem)', xemBl: blChua.reduce((m, x) => Math.max(m, soBl(x)), 0),
      chi: blChua.map((x) => esc(NaiaLich.BO_PHAN_BL[x.boPhan] + ' · ' + x.khach + ': ' + x.noiDung)).join(' / '), di: 'bl' });
    if (chuaHoi.length && new Date().getHours() >= 12) viec.push({ muc: 'vua', tieu: chuaHoi.length + ' khách chưa hỏi lịch ngày mai', chi: ten(chuaHoi) + ' · nhắc Lễ tân hỏi trên app Vận hành', diNgay: mai });
    if (thieuItin.length) viec.push({ muc: 'gap', tieu: thieuItin.length + ' booking đến hạn gửi itinerary cho khách',
      chi: thieuItin.map((x) => esc(x.k.ten) + ' (' + (x.k.itin ? 'đã tạo, chưa gửi' : 'chưa tạo') + ' · ' + (x.h.tre ? 'trễ ' + x.h.tre + ' ngày' : 'hạn hôm nay') + ')').join(', ') + ' · cần gửi trước ' + HAN_ITIN + ' ngày' });
    if (soChuaXep) viec.push({ muc: 'vua', tieu: soChuaXep + ' booking chưa xếp phòng', chi: 'Chỉ ghi SPA, chưa rõ LÚA hay TRƯỚC', diPhong: true });
    if (loiNgay.length) viec.push({ muc: 'vua', tieu: loiNgay.length + ' dòng có ngày sai trong Sheet', chi: 'Hàng ' + loiNgay.map((k) => k.hang).join(', ') + ' · kiểm tra cột check-in/out' });
    let html = (window.NaiaViec ? window.NaiaViec.dongBaoAdmin() : '') + khungCanXuLy(viec) +
      '<p class="tong-gon"><b>' + tongKhach(dangO) + '</b> khách đang ở · <b>' + tongKhach(toi.filter((k) => k.vao === mai)) + '</b> đến mai · <b>' +
      conLai.filter((k) => k.vao <= tuan).length + '</b> booking 7 ngày tới</p>' + khungDonPhong(dp);

    // Khách đang ở: hiện đủ thẻ (để chốt / sửa lịch thực tế).
    if (dangO.length) {
      html += '<h2 class="nhom">Đang ở (' + tongKhach(dangO) + ' khách)</h2>' +
        dangO.map((k) => theKhach(k, 'o', true)).join('');
    }
    html += NaiaVc.khung(ds.filter((k) => daCheckOut(k) && k.ra >= congNgay(hn, -NGAY_VC) && !oTiep(k)).sort((a, b) => b.ra.localeCompare(a.ra))
      .map((k) => Object.assign(vcCua(k), { phu: 'Check-out ' + NaiaVc.veLuc(k.ra) + ' · ' + soKhach(k) + ' khách' })));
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
  // Viên so sánh với tháng trước: ▲ xanh khi tăng (đỏ nếu tăng là xấu, VD huỷ), ▼ ngược lại.
  function soDoi(moi, cu, thangTr, tangLaXau) {
    if (!cu && !moi) return '';
    const d = moi - cu;
    if (d === 0) return '<span class="bc-doi">= T' + thangTr + '</span>';
    const tot = (d > 0) !== !!tangLaXau;
    return '<span class="bc-doi ' + (tot ? 'tot' : 'xau') + '">' + (d > 0 ? NaiaIc.len : NaiaIc.xuong) + Math.abs(d) + ' so với T' + thangTr + '</span>';
  }
  function phanTram(x) { return Math.round(x * 100) + '%'; }
  // Vòng tròn tỉ lệ kiểu Apple (0..1), chữ ở giữa.
  function vongBC(tyLe, chu) {
    return '<span class="bc-vong" style="--p:' + Math.round(Math.min(1, tyLe) * 100) + '"><b>' + chu + '</b></span>';
  }

  // ---------- Báo cáo tháng Mini-retreat (20/12, Thang: "có báo cáo riêng") ----------
  // Dữ liệu từ lệnh miniBaoCao (mini.js baoCao). Không có tiền. Dùng chung khung bc-* và các nút ‹ › / cột của Báo cáo Retreat.
  const KHOA_BC_MINI = 'naia_bc_mini';
  function bcFnb() { return !!window.NaiaFnb && cheDoChu() && localStorage.getItem(KHOA_BC_MINI) === '2'; }   // có số tiền: chỉ chế độ Hương
  function bcMini() { return !!window.NaiaMini && localStorage.getItem(KHOA_BC_MINI) === '1'; }
  function segBc() {
    if (!window.NaiaMini) return '';
    const m = bcMini(), f = bcFnb();
    return '<div class="phan-doan mr-seg" role="group" aria-label="Loại báo cáo">' +
      '<button type="button" data-bc-mini="0" aria-pressed="' + !(m || f) + '"' + (m || f ? '' : ' class="chon"') + '>Retreat</button>' +
      '<button type="button" data-bc-mini="1" aria-pressed="' + m + '"' + (m ? ' class="chon"' : '') + '>Mini-retreat</button>' +
      (window.NaiaFnb && cheDoChu() ? '<button type="button" data-bc-mini="2" aria-pressed="' + f + '"' + (f ? ' class="chon"' : '') + '>F&amp;B</button>' : '') + '</div>';
  }
  function veBaoCaoMini() {
    const thTr = thangLech(thangBC, -1), soTr = +thTr.slice(5), hn = homNay(), soNgay = soNgayThang(thangBC);
    let h = '<div class="dau-thang"><button class="nut-nho" data-bc="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button>' +
      '<h2>Báo cáo ' + tenThang(thangBC).toLowerCase() + '</h2><button class="nut-nho" data-bc="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>';
    const c = NaiaMini.baoCao(thangBC, () => { if (man === 'bao-cao' && bcMini()) ve(); });
    if (!c.dl) {
      if (c.loi === 'chua_noi') return h + '<div class="o-khung mr-trong"><h3>Chưa nối file Mini-retreat</h3><p>Chạy datFileMini trong Apps Script (xem HUONG_DAN.md, mục Mini-retreat).</p></div>';
      if (c.loi === 'cu') return h + '<div class="o-khung mr-trong"><h3>Apps Script chưa có báo cáo Mini-retreat</h3><p>Dán Code.gs + Mini.gs mới rồi Triển khai → Phiên bản mới.</p></div>';
      if (c.loi) return h + '<p class="bao bao-loi">' + esc(c.loi) + '</p>';
      return h + NaiaUI.khungTai();
    }
    const dl = c.dl, bks = dl.booking || [];
    if (thangBC > hn.slice(0, 7)) h += '<p class="bc-ghi sau">Tháng sau: theo booking đã có tới hôm nay, còn có thể tăng.</p>';
    else if (thangBC === hn.slice(0, 7)) h += '<p class="bc-ghi">Tính tới hôm nay ' + ngayNgan(hn) + ', gồm cả booking sắp tới trong tháng.</p>';
    const so = (ym) => {
      // Khách không đến (20/12) đếm riêng, không tính vào khách thực tế.
      const ds = bks.filter((b) => b.ngay.slice(0, 7) === ym), co = ds.filter((b) => b.tt !== 'Huỷ' && b.tt !== 'Không đến');
      const kd = ds.filter((b) => b.tt === 'Không đến').length;
      return { ds, co, booking: co.length, khach: co.reduce((a, b) => a + (+b.pax || 1), 0), huy: ds.length - co.length - kd, kd };
    };
    const s = so(thangBC), tr = so(thTr);
    // Khung đầy: gói + ngày đạt số khách tối đa
    const goiTheoId = {}; (dl.goi || []).forEach((g) => { goiTheoId[g.id] = g; });
    const khung = {}; s.co.forEach((b) => { const k = b.goi + '#' + b.ngay; khung[k] = (khung[k] || 0) + (+b.pax || 1); });
    const day = Object.keys(khung).filter((k) => { const g = goiTheoId[k.split('#')[0]]; return g && g.toiDa && khung[k] >= g.toiDa; }).length;
    const tk = Object.values(dl.viec || {}).reduce((a, t) => ({ tong: a.tong + t.tong, xong: a.xong + t.xong }), { tong: 0, xong: 0 });
    h += '<section class="bc-khung bc-hero"><div class="bc-nhan">Booking Mini-retreat trong tháng</div>' +
      '<div class="bc-hero-dong"><b class="bc-so-lon">' + s.booking + '</b>' + soDoi(s.booking, tr.booking, soTr) + '</div>' +
      '<div class="bc-hero-phu"><span><b>' + (s.booking ? (s.khach / s.booking).toFixed(1).replace('.', ',') : '–') + '</b> khách / booking</span></div></section>';
    const o = (nhan, so2, phu, them) => '<div class="bc-khung bc-o"><div class="bc-nhan">' + nhan + '</div>' +
      '<div class="bc-o-dong"><b class="bc-so">' + so2 + '</b>' + (them || '') + '</div>' + (phu || '') + '</div>';
    h += '<div class="bc-luoi">' +
      o('Khách', s.khach, soDoi(s.khach, tr.khach, soTr)) +
      o('Huỷ · không đến', s.huy + s.kd, '<span class="bc-doi">' + s.huy + ' huỷ · ' + s.kd + ' không đến</span>') +
      o('Khung hết chỗ', day, '<span class="bc-doi">gói · ngày đủ khách</span>') +
      o('Team làm xong', tk.tong ? phanTram(tk.xong / tk.tong) : '–', '<span class="bc-doi">' + tk.xong + '/' + tk.tong + ' việc tới hôm nay</span>', tk.tong ? vongBC(tk.xong / tk.tong, '') : '') +
      '</div>';
    // Khách mỗi ngày
    const ngay = []; let lon = 0;
    const tu = thangBC + '-01';
    for (let i = 0; i < soNgay; i++) { const d = congNgay(tu, i), n = s.co.filter((b) => b.ngay === d).reduce((a, b) => a + (+b.pax || 1), 0); ngay.push({ d, n }); if (n > lon) lon = n; }
    const tran = Math.max(1, lon), chon = ngay.find((x) => x.d === cotChon) || ngay.find((x) => x.d === hn) || null;
    const tb = ngay.reduce((a, x) => a + x.n, 0) / soNgay;
    h += '<h3 class="bc-muc">Khách mỗi ngày</h3><section class="bc-khung">' +
      '<div class="bc-chon" id="bc-chu">' + (chon ? '<b class="bc-so">' + chon.n + '</b><span>khách · ' + ngayDayDu(chon.d) + '</span>'
        : '<b class="bc-so">' + tb.toFixed(1).replace('.', ',') + '</b><span>khách / ngày trung bình · bấm cột để xem từng ngày</span>') + '</div>' +
      '<div class="bc-bieu-do"><div class="bc-cot-ngay" role="group" aria-label="Số khách Mini-retreat mỗi ngày, cao nhất ' + lon + ' khách. Rê ngón tay ngang biểu đồ để xem từng ngày">' +
      ngay.map((x) => '<button class="bc-cot' + (x.d === hn ? ' hom-nay' : '') + (x.d > hn ? ' toi' : '') + (chon && x.d === chon.d ? ' chon' : '') + '" data-bc-ngay="' + x.d + '" data-n="' + x.n + '" aria-label="' + ngayNgan(x.d) + ': ' + x.n + ' khách">' +
        '<i style="height:' + (x.n ? Math.max(5, Math.round(x.n / tran * 100)) : 0) + '%"></i></button>').join('') + '</div>' +
      (lon ? '<span class="bc-dinh">' + lon + '</span>' : '') + '</div>' +
      '<div class="bc-truc">' + [1, 8, 15, 22, 29].map((n) => '<span style="left:' + ((n - 0.5) / soNgay * 100).toFixed(2) + '%">' + n + '</span>').join('') + '</div>' +
      '<p class="bc-chu-thich"><i class="cham"></i>hôm nay · cột nhạt = ngày sắp tới</p></section>';
    // Theo tháng (5 trước → 2 sau)
    const thang = []; for (let i = -5; i <= 2; i++) { const ym = thangLech(thangBC, i); thang.push({ ym, n: so(ym).booking }); }
    const lonT = Math.max(1, ...thang.map((x) => x.n));
    h += '<h3 class="bc-muc">Booking theo tháng</h3><section class="bc-khung"><div class="bc-cot-thang">' +
      thang.map((x) => '<button class="bc-thang' + (x.ym === thangBC ? ' chon' : '') + (x.ym > hn.slice(0, 7) ? ' sau' : '') + '" data-bc-thang="' + x.ym + '" aria-label="' + tenThang(x.ym) + ': ' + x.n + ' booking">' +
        '<b>' + x.n + '</b><span class="bc-vung"><i' + (x.n ? ' style="height:' + Math.max(6, Math.round(x.n / lonT * 100)) + '%"' : ' class="khong"') + '></i></span>' +
        '<span class="bc-ten-thang">T' + (+x.ym.slice(5)) + '</span></button>').join('') +
      '</div><p class="bc-chu-thich">Bấm cột để xem báo cáo tháng đó · cột nhạt = tháng sau</p></section>';
    // Theo gói / theo nguồn (số khách)
    const ngang = (tieu, ds, rong) => '<h3 class="bc-muc">' + tieu + '</h3><section class="bc-khung">' + (ds.length ? ds.map(([t, n, phu]) =>
      '<div class="bc-ngang"><div class="bc-ngang-dau"><span class="bc-ten">' + esc(t) + (phu ? ' <small class="mr-bc-phu">' + esc(phu) + '</small>' : '') + '</span><b>' + n + ' khách</b></div>' +
      '<span class="bc-thanh"><i style="width:' + Math.round(n / Math.max(1, ds[0][1]) * 100) + '%"></i></span></div>').join('') : '<p class="trong">' + rong + '</p>') + '</section>';
    const theoGoi = {}, theoNguon = {};
    s.co.forEach((b) => {
      const k = b.goi; theoGoi[k] = theoGoi[k] || [b.tenGoi, 0, (b.bd || '') + '–' + (b.kt || '') + ' · ' + b.nhom]; theoGoi[k][1] += +b.pax || 1;
      const n = b.nguon || '(không ghi)'; theoNguon[n] = (theoNguon[n] || 0) + (+b.pax || 1);
    });
    h += ngang('Theo gói', Object.values(theoGoi).sort((a, b) => b[1] - a[1]), 'Chưa có booking trong tháng.');
    h += ngang('Theo nguồn', Object.entries(theoNguon).sort((a, b) => b[1] - a[1]), 'Chưa có booking trong tháng.');
    return h;
  }

  function veBaoCao() {
    const thTr = thangLech(thangBC, -1), soTr = +thTr.slice(5);
    const s = soLieuThang(thangBC), tr = soLieuThang(thTr);
    const hn = homNay(), soNgay = soNgayThang(thangBC);
    const congSuat = s.phong.reduce((a, p) => a + p.dem, 0) / (PHONG_DON.length * soNgay);
    const congSuatTr = tr.phong.reduce((a, p) => a + p.dem, 0) / (PHONG_DON.length * soNgayThang(thTr));
    let h = '<div class="dau-thang"><button class="nut-nho" data-bc="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button>' +
      '<h2>Báo cáo ' + tenThang(thangBC).toLowerCase() + '</h2><button class="nut-nho" data-bc="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>';
    if (thangBC > hn.slice(0, 7)) h += '<p class="bc-ghi sau">Tháng sau: theo booking đã có tới hôm nay, còn có thể tăng.</p>';
    else if (thangBC === hn.slice(0, 7)) h += '<p class="bc-ghi">Tính tới hôm nay ' + ngayNgan(hn) + ', gồm cả booking sắp đến trong tháng.</p>';

    // Số chính: 1 thẻ lớn + 4 ô
    h += '<section class="bc-khung bc-hero"><div class="bc-nhan">Retreat đến trong tháng</div>' +
      '<div class="bc-hero-dong"><b class="bc-so-lon">' + s.booking + '</b>' + soDoi(s.booking, tr.booking, soTr) + '</div>' +
      '<div class="bc-hero-phu"><span><b>' + (s.tbDem ? s.tbDem.toFixed(1).replace('.', ',') : '–') + '</b> đêm / retreat</span>' +
      (s.tuThangTruoc ? '<span><b>+' + s.tuThangTruoc + '</b> đang ở từ T' + soTr + '</span>' : '') + '</div></section>';
    const o = (nhan, so, phu, them) => '<div class="bc-khung bc-o"><div class="bc-nhan">' + nhan + '</div>' +
      '<div class="bc-o-dong"><b class="bc-so">' + so + '</b>' + (them || '') + '</div>' + (phu || '') + '</div>';
    h += '<div class="bc-luoi">' +
      o('Khách đến', s.khach, soDoi(s.khach, tr.khach, soTr)) +
      o('Đêm khách', s.demKhach, soDoi(s.demKhach, tr.demKhach, soTr)) +
      o('Công suất', phanTram(congSuat), '<span class="bc-doi">' + PHONG_DON.length + ' phòng · T' + soTr + ' ' + phanTram(congSuatTr) + '</span>', vongBC(congSuat, '')) +
      o('Booking huỷ', s.huy, soDoi(s.huy, tr.huy, soTr, true)) +
      '</div>';

    // Biểu đồ: khách ở mỗi đêm trong tháng
    const dem = [];
    let lon = 0;
    for (let i = 0; i < soNgay; i++) {
      const d = congNgay(s.tu, i);
      const n = s.co.filter((k) => k.vao <= d && d < k.ra).reduce((a, k) => a + soKhach(k), 0);
      dem.push({ d, n }); if (n > lon) lon = n;
    }
    const tran = Math.max(1, lon);
    const chon = dem.find((x) => x.d === cotChon) || dem.find((x) => x.d === hn) || null;
    const tb = dem.reduce((a, x) => a + x.n, 0) / soNgay;
    h += '<h3 class="bc-muc">Khách ở mỗi đêm</h3><section class="bc-khung">' +
      '<div class="bc-chon" id="bc-chu">' + (chon
        ? '<b class="bc-so">' + chon.n + '</b><span>khách · ' + ngayDayDu(chon.d) + '</span>'
        : '<b class="bc-so">' + tb.toFixed(1).replace('.', ',') + '</b><span>khách / đêm trung bình · bấm cột để xem từng ngày</span>') + '</div>' +
      '<div class="bc-bieu-do"><div class="bc-cot-ngay" role="group" aria-label="Số khách ở mỗi đêm trong tháng, cao nhất ' + lon + ' khách. Rê ngón tay ngang biểu đồ để xem từng ngày">' +
      dem.map((x) => '<button class="bc-cot' + (x.d === hn ? ' hom-nay' : '') + (x.d > hn ? ' toi' : '') + (chon && x.d === chon.d ? ' chon' : '') + '" data-bc-ngay="' + x.d + '" data-n="' + x.n + '" aria-label="' + ngayNgan(x.d) + ': ' + x.n + ' khách">' +
        '<i style="height:' + (x.n ? Math.max(5, Math.round(x.n / tran * 100)) : 0) + '%"></i></button>').join('') + '</div>' +
      (lon ? '<span class="bc-dinh">' + lon + '</span>' : '') + '</div>' +
      '<div class="bc-truc">' + [1, 8, 15, 22, 29].map((n) => '<span style="left:' + ((n - 0.5) / soNgay * 100).toFixed(2) + '%">' + n + '</span>').join('') + '</div>' +
      '<p class="bc-chu-thich"><i class="cham"></i>hôm nay · cột nhạt = đêm sắp tới</p></section>';

    // Biểu đồ: retreat đến theo tháng (6 tháng trước → 2 tháng sau); bấm cột = xem tháng đó
    const thang = [];
    for (let i = -5; i <= 2; i++) { const ym = thangLech(thangBC, i); thang.push({ ym, n: soLieuThang(ym).booking }); }
    const lonT = Math.max(1, ...thang.map((x) => x.n));
    h += '<h3 class="bc-muc">Retreat đến theo tháng</h3><section class="bc-khung"><div class="bc-cot-thang">' +
      thang.map((x) => '<button class="bc-thang' + (x.ym === thangBC ? ' chon' : '') + (x.ym > hn.slice(0, 7) ? ' sau' : '') + '" data-bc-thang="' + x.ym + '" aria-label="' + tenThang(x.ym) + ': ' + x.n + ' retreat">' +
        '<b>' + x.n + '</b><span class="bc-vung"><i' + (x.n ? ' style="height:' + Math.max(6, Math.round(x.n / lonT * 100)) + '%"' : ' class="khong"') + '></i></span>' +
        '<span class="bc-ten-thang">T' + (+x.ym.slice(5)) + '</span></button>').join('') +
      '</div><p class="bc-chu-thich">Bấm cột để xem báo cáo tháng đó · cột nhạt = tháng sau</p></section>';

    // Theo loại retreat
    const loai = {};
    s.den1.forEach((k) => { const t = (k.retreat || '(không ghi)').replace(/\s+/g, ' ').trim().toUpperCase(); loai[t] = (loai[t] || 0) + 1; });
    const dsLoai = Object.entries(loai).sort((a, b) => b[1] - a[1]);
    const lonL = Math.max(1, ...dsLoai.map((x) => x[1]));
    h += '<h3 class="bc-muc">Theo loại retreat</h3><section class="bc-khung">' + (dsLoai.length ? dsLoai.map(([t, n]) =>
      '<div class="bc-ngang"><div class="bc-ngang-dau"><span class="bc-ten">' + esc(t) + '</span><b>' + n + '</b></div>' +
      '<span class="bc-thanh"><i style="width:' + Math.round(n / lonL * 100) + '%"></i></span></div>').join('')
      : '<p class="trong">Chưa có retreat nào đến trong tháng.</p>') + '</section>';

    // Phòng Spa House: mỗi phòng 1 vòng tròn
    h += '<h3 class="bc-muc">Phòng Spa House</h3><section class="bc-khung bc-phong">' + s.phong.map((p) =>
      '<div class="bc-phong-o">' + vongBC(p.tyLe, phanTram(p.tyLe)) +
      '<b>' + esc(p.p.replace(/^SPA\s*-\s*/i, '')) + '</b><span>' + p.dem + '/' + soNgay + ' đêm có khách</span><span>trống ' + (soNgay - p.dem) + ' đêm</span></div>').join('') + '</section>';

    // Chuẩn bị: dấu ✓ xanh khi ổn, ! khi còn thiếu
    const toi = s.den1.filter((k) => k.vao >= hn), daDen = s.den1.filter((k) => k.vao <= hn);
    const coItin = toi.filter((k) => k.itin).length, daChot = daDen.filter((k) => k.lich).length;
    const chuaXep = s.den1.filter(chuaXepPhong).length;
    const trung = trungPhong().filter((x) => x.a.vao < s.den && x.b.ra > s.tu).length +
      trungGiu().filter((x) => x.k.vao < s.den && x.k.ra > s.tu && x.g.tu < s.den && x.g.den >= s.tu).length;
    const dong = (ten, so, tt) => '<div class="bc-dong ' + tt + '"><i aria-hidden="true">' + (tt === 'on' ? NaiaIc.dung : tt === 'khong' ? '–' : '!') + '</i><span>' + ten + '</span><b>' + so + '</b></div>';
    h += '<h3 class="bc-muc">Chuẩn bị</h3><section class="bc-khung bc-ds">' +
      dong('Retreat sắp đến có itinerary', toi.length ? coItin + '/' + toi.length : '–', !toi.length ? 'khong' : coItin === toi.length ? 'on' : 'thieu') +
      dong('Retreat đã đến đã chốt lịch thực tế', daDen.length ? daChot + '/' + daDen.length : '–', !daDen.length ? 'khong' : daChot === daDen.length ? 'on' : 'thieu') +
      dong('Booking chưa xếp phòng (chỉ ghi SPA)', chuaXep, chuaXep ? 'thieu' : 'on') +
      dong('Trùng phòng', trung, trung ? 'gap' : 'on') +
      '</section>';
    h += '<p class="bc-ghi cuoi">Doanh thu chưa có: app không lấy cột tiền từ Sheet. Booking huỷ không tính vào retreat, khách, đêm, công suất.</p>';
    return h;
  }

  // ---------- Lịch tháng ----------
  function phanDoanLich() {
    return '<div class="phan-doan lich-con"><button data-man-con="lich"' + (man === 'lich' ? ' class="chon"' : '') + '>Tháng</button>' +
      '<button data-man-con="phong"' + (man === 'phong' ? ' class="chon"' : '') + '>Phòng</button></div>';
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
      const dangO = tongKhach(ds.filter((k) => k.vao <= s && s < k.ra));
      const den = ds.filter((k) => k.vao === s).length; // số retreat đến, không phải số người
      const di = ds.some((k) => k.ra === s);
      o += '<button class="ngay' + (d.getMonth() !== m - 1 ? ' ngoai' : '') + (s === hn ? ' hom-nay' : '') +
        (s === ngayChon ? ' dang-chon' : '') + (s < hn ? ' da-qua' : '') +
        (den ? ' co-den' : dangO ? ' co-khach' : '') + '" data-ngay="' + s + '" aria-label="' + ngayDai(s) + ': ' +
        den + ' retreat đến, ' + dangO + ' khách ở">' +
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
    // Booking đã đi / đã huỷ: gập lại (bấm mới xem) để màn hình chỉ còn khách đang ở và sắp đến.
    const hnL = homNay(), conHan = trongThang.filter((k) => !k.huy && k.ra >= hnL), cuThang = trongThang.filter((k) => k.huy || k.ra < hnL);
    const dsThang = '<h2 class="nhom">Booking đến trong ' + tenThang(thangChon).toLowerCase() + ' (' + trongThang.filter((k) => !k.huy).length + ')</h2>' +
      (!trongThang.length ? '<p class="trong">Không có booking.</p>' : (conHan.length ? conHan.map((k) => dongGon(k)).join('') : '<p class="trong">Không còn booking sắp tới trong tháng này.</p>') +
        (cuThang.length ? '<details class="gap-lai"><summary>Đã đi · đã huỷ (' + cuThang.length + ')</summary>' + cuThang.map((k) => dongGon(k)).join('') + '</details>' : ''));

    return '<div class="dau-thang"><button class="nut-nho" data-thang="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button>' +
      '<h2>' + tenThang(thangChon) + '</h2><button class="nut-nho" data-thang="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>' +
      '<div class="luoi">' + o + '</div>' +
      '<div class="chu-thich"><span><i class="mau-ngay"></i>có retreat</span><span><b class="mau-den">+1</b> retreat đến</span><span><b class="mau-o">3</b> khách ở đêm đó</span>' +
      '<span><i class="di"></i> có khách đi</span></div>' +
      chiTiet + dsThang;
  }

  // ---------- Phòng ----------
  const W = 36;              // độ rộng 1 ngày trên bảng phòng (px)
  // Bảng phòng theo từng tháng (dùng chung tháng với màn Tháng: thangChon).
  let bookingChon = null;    // số hàng của booking đang bấm
  // Vị trí 1 mốc giờ trên bảng, tính theo ngày. 12:00–14:00 = giữa ô, khớp chỗ thanh booking bắt đầu / kết thúc.
  function viTriGio(ngay, gio, bd) {
    const [h, m] = gio.split(':').map(Number);
    return soDem(bd, ngay) + (gio >= GIO_TRA && gio <= GIO_NHAN ? 0.5 : (h + m / 60) / 24);
  }

  function vePhong() {
    const hn = homNay();
    const bd = thangChon + '-01';
    const kt = thangLech(thangChon, 1) + '-01';
    const SO_NGAY_BANG = soDem(bd, kt);
    const trung = trungPhong();
    const vuong = trungGiu();
    const hangTrung = new Set(trung.flatMap((t) => [t.a.hang, t.b.hang]).concat(vuong.map((t) => t.k.hang)));
    const ds = hopLe().filter((k) => !k.huy && k.vao < kt && k.ra > bd);

    // Hàng: phòng đơn trước, rồi nơi khác, cuối cùng "Chưa xếp phòng".
    const khac = [...new Set(ds.map((k) => k.phong).filter((p) => !PHONG_DON.includes(p) && !chuaXepPhong({ phong: p })))].sort();
    const hang = PHONG_DON.map((p) => ({ ten: p, ds: ds.filter((k) => k.phong === p), giu: dsGiu().filter((g) => g.phong === p && g.tu < kt && g.den >= bd) }))
      .concat(khac.map((p) => ({ ten: p, ds: ds.filter((k) => k.phong === p) })));
    const chuaXep = ds.filter(chuaXepPhong);
    if (chuaXep.length) hang.push({ ten: 'Chưa xếp phòng', ds: chuaXep, canhBao: true });

    // Đầu bảng: ngày + thứ, tên tháng ở ngày 1 / cột đầu.
    let dau = '';
    for (let i = 0; i < SO_NGAY_BANG; i++) {
      const s = congNgay(bd, i), d = tuIso(s);
      dau += '<div class="bp-ngay' + (s === hn ? ' hom-nay' : '') + (d.getDay() === 0 || d.getDay() === 6 ? ' cuoi-tuan' : '') + '">' +
        '<b>' + d.getDate() + '</b><span>' + THU[d.getDay()] + '</span></div>';
    }
    const viTriHomNay = soDem(bd, hn);
    const vachHomNay = viTriHomNay >= 0 && viTriHomNay < SO_NGAY_BANG
      ? '<div class="bp-vach" style="left:' + (viTriHomNay * W) + 'px;width:' + W + 'px"></div>' : '';

    let than = '';
    hang.forEach((h) => {
      // Xếp làn: booking chồng nhau trong cùng hàng thì xuống làn dưới.
      const lan = [];
      const xep = h.ds.concat((h.giu || []).map((g) => Object.assign({ giu: g }, demGiu(g)))).sort((a, b) => a.vao.localeCompare(b.vao)).map((k) => {
        let l = lan.findIndex((cuoi) => cuoi <= k.vao);
        if (l < 0) { l = lan.length; lan.push(k.ra); } else lan[l] = k.ra;
        return { k, l };
      });
      const cao = Math.max(1, lan.length) * 32 + 8;
      let thanh = '';
      xep.forEach(({ k, l }) => {
        if (k.giu) {
          const g = k.giu, x1 = Math.max(0, viTriGio(g.tu, g.gioTu, bd) * W), x2 = Math.min(SO_NGAY_BANG * W, viTriGio(g.den, g.gioDen, bd) * W);
          thanh += '<button class="bp-giu' + (g.den < hn ? ' qua' : '') + '" data-giu="' + esc(g.id) + '" style="left:' + (x1 + 1) + 'px;width:' + Math.max(8, x2 - x1 - 3) +
            'px;top:' + (4 + l * 32) + 'px" title="' + esc('Giữ phòng: ' + g.lyDo + ' ' + khoangGiu(g)) + '" aria-label="' + esc('Giữ phòng ' + g.phong + ': ' + g.lyDo + ', ' + khoangGiu(g)) + '">' +
            '<span class="giu-chu">' + IC_KHOA + '<span>' + esc(g.lyDo) + '</span></span></button>';
          return;
        }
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

    const [nam, thg] = thangChon.split('-').map(Number);
    let html = '<div class="dau-thang"><button class="nut-nho" data-phong-thang="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button>' +
      '<div style="text-align:center"><h2>Tháng ' + thg + '/' + nam + '</h2>' +
      (thangChon !== hn.slice(0, 7) ? '<button class="nut-lien" data-phong-thang="0">Về tháng này</button>' : '<span class="phu">Vuốt ngang để xem cả tháng</span>') + '</div>' +
      '<button class="nut-nho" data-phong-thang="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>' +
      '<div class="bang-phong"><div class="bp-luoi" style="width:' + (SO_NGAY_BANG * W + 92) + 'px">' +
      '<div class="bp-dau"><div class="bp-ten bp-goc">Phòng</div><div class="bp-cac-ngay">' + dau + '</div></div>' +
      than + '</div></div>' +
      '<div class="chu-thich"><span>Thanh = từ trưa ngày đến tới trưa ngày đi</span><span><i class="o-trung"></i> trùng phòng</span><span><i class="o-giu"></i> giữ phòng</span></div>' +
      '<button type="button" class="nut-phu nut-giu" data-giu-them>' + IC_KHOA + 'Giữ phòng</button>' +
      (kChon ? '<div id="chi-tiet-phong">' + theKhach(kChon, 'vao', true, true) + '</div>' : '<p class="phu" style="margin:0 0">Bấm vào thanh tên khách để xem chi tiết.</p>');

    // Trùng phòng
    if (trung.length + vuong.length) {
      html += '<h2 class="nhom canh-bao-chu">Trùng phòng (' + (trung.length + vuong.length) + ')</h2>' +
        vuong.map((t) => '<div class="o-trung-phong"><b>' + esc(t.phong) + ' · đang giữ phòng</b>' + dongGiu(t.g) + dongGon(t.k) + '</div>').join('') +
        trung.map((t) => '<div class="o-trung-phong"><b>' + esc(t.phong) + '</b>' +
          dongGon(t.a) + dongGon(t.b) + '</div>').join('');
    }

    // Phòng đang / sắp giữ cho việc khác
    const giuToi = dsGiu().filter((g) => g.den >= hn).sort((a, b) => a.tu.localeCompare(b.tu));
    if (giuToi.length) html += '<h2 class="nhom">Giữ phòng (' + giuToi.length + ')</h2>' + giuToi.map((g) => dongGiu(g, true)).join('');

    // Chưa xếp phòng (booking SPA chưa ghi LÚA / TRƯỚC)
    const canXep = conHieuLuc().filter(chuaXepPhong).sort((a, b) => a.vao.localeCompare(b.vao));
    html += '<h2 class="nhom">Chưa xếp phòng (' + canXep.length + ')</h2>' +
      (canXep.length ? canXep.map((k) => dongGon(k)).join('') : '<p class="trong">Booking nào cũng đã có phòng.</p>');

    // Phòng trống
    html += '<h2 class="nhom">Phòng trống ' + NGAY_XEM_PHONG + ' ngày tới</h2>' +
      phongTrong().map((p) => '<div class="o-phong-trong"><b>' + esc(p.phong) + '</b>' +
        (p.trong.length ? p.trong.map(([a, b]) => '<span class="khoang-trong">' + ngayNgan(a) + ' → ' + ngayNgan(b) +
          ' <small>' + soDem(a, b) + ' đêm</small></span>').join('') : '<span class="phu">Kín hết</span>') + '</div>').join('') +
      '<p class="phu" style="margin:8px 0 0">Ngày đi của khách trước = ngày đến được của khách sau.</p>';
    return html;
  }

  const IC_KHOA = NaiaIc.khoa.replace('sf ', 'sf ic-khoa ');
  // 1 lượt giữ phòng dạng dòng gọn (bấm để sửa / bỏ).
  function dongGiu(g, ghiPhong) {
    return '<button type="button" class="dong-gon dong-giu" data-giu="' + esc(g.id) + '"><span class="ngay-gon">' + ngayNgan(g.tu) + '<small>→ ' + ngayNgan(g.den) + '</small></span>' +
      '<span class="giua"><b>' + esc(g.lyDo) + '</b><span>' + (ghiPhong ? esc(g.phong) + ' · ' : '') + khoangGiu(g) + '</span></span><span class="giu-sua">Sửa</span></button>';
  }

  // Hộp thêm / sửa / bỏ giữ phòng
  let giuDangSua = null;
  function docFormGiu() {
    return { id: giuDangSua ? giuDangSua.id : '', phong: $('#g-phong').value, tu: $('#g-tu').value, gioTu: $('#g-gio-tu').value, den: $('#g-den').value, gioDen: $('#g-gio-den').value, lyDo: $('#g-ly-do').value.trim() };
  }
  function xemTruocGiu() {   // báo ngay trong hộp: phòng trống lại lúc nào, vướng booking nào
    const g = docFormGiu(), o = $('#g-xem');
    const du = g.tu && g.den && g.gioTu && g.gioDen && g.tu + g.gioTu < g.den + g.gioDen;
    const v = du ? bookingVuong(g) : [];
    o.classList.toggle('vuong', !!v.length);
    o.textContent = !du ? '' : v.length ? 'Trùng với booking: ' + v.map((k) => k.ten + ' (' + ngayNgan(k.vao) + ' → ' + ngayNgan(k.ra) + ')').join(', ') + '. Vẫn lưu được, app sẽ báo trùng phòng.'
      : 'Phòng trống lại từ ' + g.gioDen + ' ngày ' + ngayNgan(g.den) + '. Khách nhận phòng được từ ngày ' + ngayNgan(demGiu(g).ra) + '.';
  }
  function moHopGiu(g) {
    if (!duLieu.giuPhong) {
      NaiaHoi.bao(caCu ? 'Đang hiện bản lưu cũ. Bấm nút tải lại ở góc trên rồi thử lại.' : 'Chưa dùng được Giữ phòng: Apps Script của Sheet Retreat còn là bản cũ. Dán Code.gs mới rồi triển khai Phiên bản mới.'); return;
    }
    giuDangSua = g || null;
    const hn = homNay(), dau = thangChon > hn.slice(0, 7) ? thangChon + '-01' : hn;
    $('#g-phong').innerHTML = PHONG_DON.map((p) => '<option>' + esc(p) + '</option>').join('');
    $('#g-phong').value = g ? g.phong : PHONG_DON[0];
    $('#g-tu').value = g ? g.tu : dau; $('#g-gio-tu').value = g ? g.gioTu : GIO_NHAN;
    $('#g-den').value = g ? g.den : congNgay(dau, 1); $('#g-gio-den').value = g ? g.gioDen : GIO_TRA;
    $('#g-ly-do').value = g ? g.lyDo : '';
    $('#g-nguoi').value = localStorage.getItem('naia_ten') || '';
    $('#giu-tieu-de').textContent = g ? 'Sửa giữ phòng' : 'Giữ phòng';
    $('#nut-bo-giu').hidden = !g;
    $('#loi-giu').textContent = '';
    xemTruocGiu();
    $('#hop-giu').showModal();
  }
  async function guiGiu(lenh) {
    const nguoi = $('#g-nguoi').value.trim().slice(0, 40);
    if (nguoi) localStorage.setItem('naia_ten', nguoi);
    const kq = await NaiaKetNoi.goi(Object.assign({ action: 'luuGiu', nguoi }, lenh));
    if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được. Thử lại.');
    duLieu.giuPhong = dsGiu().filter((x) => x.id !== kq.giu.id).concat(kq.bo ? [] : [kq.giu]);
    if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
    if (!kq.bo) thangChon = kq.giu.tu <= homNay() && kq.giu.den >= homNay() ? homNay().slice(0, 7) : kq.giu.tu.slice(0, 7);   // mở đúng tháng vừa giữ
    $('#hop-giu').close(); ve();
  }
  $('#form-giu').addEventListener('input', () => { $('#loi-giu').textContent = ''; xemTruocGiu(); });
  $('#g-tu').addEventListener('change', () => { if ($('#g-tu').value > $('#g-den').value) { $('#g-den').value = $('#g-tu').value ? congNgay($('#g-tu').value, 1) : ''; xemTruocGiu(); } });
  document.querySelector('[data-dong-giu]').addEventListener('click', () => $('#hop-giu').close());
  $('#form-giu').addEventListener('submit', async (e) => {
    e.preventDefault();
    const g = docFormGiu();
    const loi = (chu, o) => { $('#loi-giu').textContent = chu; $(o).focus(); };
    if (g.tu + g.gioTu >= g.den + g.gioDen) return loi('Lúc trả phòng phải sau lúc bắt đầu giữ.', '#g-den');
    if (!g.lyDo) return loi('Ghi lý do giữ phòng.', '#g-ly-do');
    if (!$('#g-nguoi').value.trim()) return loi('Ghi tên bạn để team biết ai giữ phòng.', '#g-nguoi');
    const nut = $('#nut-luu-giu'); nut.disabled = $('#nut-bo-giu').disabled = true; nut.textContent = 'Đang lưu…';
    $('#loi-giu').textContent = '';
    try { await guiGiu({ giu: g }); } catch (x) { $('#loi-giu').textContent = x.message; }
    finally { nut.disabled = $('#nut-bo-giu').disabled = false; nut.textContent = 'Lưu'; }
  });
  $('#nut-bo-giu').addEventListener('click', async () => {
    const g = giuDangSua; if (!g) return;
    if (!await NaiaHoi.hoi('Bỏ giữ phòng ' + g.phong + ' (' + g.lyDo + ', ' + khoangGiu(g) + ')?', { nut: 'Bỏ giữ phòng', huy: 'Không', nguy: true })) return;
    const nut = $('#nut-bo-giu'); nut.disabled = $('#nut-luu-giu').disabled = true;
    try { await guiGiu({ giu: { id: g.id }, bo: true }); } catch (x) { $('#loi-giu').textContent = x.message; }
    finally { nut.disabled = $('#nut-luu-giu').disabled = false; }
  });

  function ganPhong(nd) {
    nd.querySelector('[data-giu-them]').onclick = () => moHopGiu();
    nd.querySelectorAll('[data-giu]').forEach((b) => b.onclick = () => { const g = dsGiu().find((x) => x.id === b.dataset.giu); if (g) moHopGiu(g); });
    nd.querySelectorAll('[data-phong-thang]').forEach((b) => b.onclick = () => {
      const n = Number(b.dataset.phongThang);
      thangChon = n === 0 ? homNay().slice(0, 7) : thangLech(thangChon, n);
      ngayChon = homNay().slice(0, 7) === thangChon ? homNay() : thangChon + '-01';
      ve();
    });
    // Tháng này: cuộn bảng để thấy từ hôm qua
    const hn = homNay(), bang = nd.querySelector('.bang-phong');
    if (bang && hn.slice(0, 7) === thangChon) bang.scrollLeft = Math.max(0, (Number(hn.slice(8)) - 2) * W);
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
    // Chuyến xe (7 ngày qua → 4 tháng tới) khớp tên khách / tài xế / chuyến bay.
    const xe = dsXe().filter((x) => boDau([x.khach, x.taiXe, x.chuyenBay, x.diem].join(' ')).includes(q)).sort(sapXepXe);
    return '<p class="phu" style="margin:4px 0 8px">' + ds.length + ' kết quả</p>' + danhSach(ds, '', true, 'Không thấy.') +
      (xe.length ? '<h2 class="nhom">Chuyến xe (' + xe.length + ')</h2>' + xe.map(theXe).join('') : '');
  }

  // ---------- Mini-retreat (mini.js) ----------
  // Tổng quan có nút chọn Retreat | Mini-retreat (nhớ trên máy). Số đỏ = số mục Cần xử lý của bên đang không xem.
  const KHOA_XEM_MINI = 'naia_xem_mini';
  function xemMini() { return localStorage.getItem(KHOA_XEM_MINI) === '1'; }
  function segMini() {
    const m = xemMini(), so = NaiaMini.soCanXuLy();
    return '<div class="phan-doan mr-seg" role="group" aria-label="Loại booking">' +
      '<button type="button" data-xem-mini="0" aria-pressed="' + !m + '"' + (m ? '' : ' class="chon"') + '>Retreat</button>' +
      '<button type="button" data-xem-mini="1" aria-pressed="' + m + '"' + (m ? ' class="chon"' : '') + '>Mini-retreat' +
      (!m && so ? ' <span class="mr-so" aria-label="' + so + ' việc cần xử lý">' + so + '</span>' : '') + '</button></div>';
  }
  $('#nut-them-mr').addEventListener('click', () => { if (window.NaiaMini) NaiaMini.moBk(); });

  const TEN_MAN = { 'sap-toi': 'Tổng quan', lich: 'Lịch', phong: 'Lịch', viec: 'PA', bl: 'Bình luận', them: 'Thêm', 'dua-don': 'Đưa đón', 'mini-goi': 'Gói Mini-retreat', 'bao-cao': 'Báo cáo', tim: 'Tìm',
    chu: 'Today', 'chu-viec': 'Việc', 'chu-them': 'Thêm', 'chu-ns': 'Nhân sự', 'chu-bl': 'Bình luận' };
  function ve() {
    if (!duLieu) return;
    document.body.classList.remove('co-sheet');
    const chuMode = cheDoChu();
    if (man === 'chu-rt') man = 'chu';   // màn Retreat đã gộp vào Today (06/12)
    if (chuMode && man === 'bl') man = 'chu-bl';   // màn Bình luận: Owner 'chu-bl', Quản lý 'bl' (19/12)
    if (!chuMode && man === 'chu-bl') man = 'bl';
    if (chuMode && !MAN_CHU.includes(man) && man !== 'tim') man = 'chu';
    if (!chuMode && /^chu/.test(man)) man = 'sap-toi';
    document.body.classList.toggle('che-do-chu', chuMode);
    const laTabBl = man === 'chu-bl' || man === 'bl';
    if (laTabBl && !blDangXem) { vaoTabBl(); blDangXem = true; }
    if (!laTabBl) blDangXem = false;
    $('#doi-che-do').hidden = !laChu();
    $('#doi-che-do').querySelectorAll('button').forEach((b) => b.classList.toggle('chon', (b.dataset.cheDo === 'chu') === chuMode));
    $('#nav-ql').hidden = chuMode; $('#nav-chu').hidden = !chuMode;
    const tab = chuMode && (man === 'chu-ns' || man === 'chu-bl') ? 'chu-them' : chuMode && man !== 'phong' ? man : man === 'phong' ? 'lich' : man === 'bao-cao' || man === 'dua-don' || man === 'mini-goi' ? 'them' : man;
    const mini = !!window.NaiaMini && (chuMode ? man === 'chu' : man === 'sap-toi') && xemMini();
    $('#nut-them-mr').hidden = !(mini && NaiaMini.coDuLieu());
    document.querySelectorAll('.thanh-duoi button').forEach((b) => b.classList.toggle('dang-chon', b.dataset.man === tab));
    $('#nut-tim').classList.toggle('dang-chon', man === 'tim');
    // 30/12: tiêu đề lớn = tên màn đang xem (trước đó màn nào cũng ghi "Naia Retreat")
    $('.dau h1').textContent = TEN_MAN[man] || 'Naia Retreat';
    const nd = $('#noi-dung');
    nd.innerHTML = man === 'sap-toi' ? (chuMode || !window.NaiaMini ? veSapToi() : segMini() + (mini ? NaiaMini.htmlQl() : veSapToi()))
      : man === 'mini-goi' ? (window.NaiaMini ? NaiaMini.htmlGoi() : '') : man === 'lich' ? phanDoanLich() + veLich() : man === 'phong' ? phanDoanLich() + vePhong()
      : man === 'dua-don' ? veDuaDon() : man === 'them' ? veThem() : man === 'chu-them' ? veThemChu() : man === 'bao-cao' ? segBc() + (bcFnb() ? NaiaFnb.html() : bcMini() ? veBaoCaoMini() : veBaoCao())
      : man === 'chu' ? (window.NaiaMini ? segMini() + (mini ? NaiaMini.htmlQl() : veChu()) : veChu()) : man === 'chu-rt' ? veChuRetreat() : man === 'chu-bl' || man === 'bl' ? veChuBl() : man === 'chu-ns' ? window.NaiaNhanSu.html() : man === 'viec' ? window.NaiaViec.manQl() : man === 'chu-viec' ? window.NaiaViec.manKpi() : veTim();
    if (man === 'chu-ns') window.NaiaNhanSu.gan(nd, ve);
    if (window.NaiaMini && (mini || man === 'mini-goi')) NaiaMini.ganQl(nd, ve);
    nd.querySelectorAll('[data-xem-mini]').forEach((b) => b.onclick = () => {
      localStorage.setItem(KHOA_XEM_MINI, b.dataset.xemMini); ve();
    });
    nd.querySelectorAll('[data-bc-mini]').forEach((b) => b.onclick = () => {
      localStorage.setItem(KHOA_BC_MINI, b.dataset.bcMini); cotChon = ''; ve();
    });
    if (window.NaiaViec && nd.querySelector('[data-viec]')) window.NaiaViec.gan(nd, ve);
    nd.querySelectorAll('[data-vc-di]').forEach((b) => b.onclick = () => { man = 'viec'; ve(); window.scrollTo(0, 0); });
    nd.querySelectorAll('[data-kp-di]').forEach((b) => b.onclick = () => { man = 'chu-viec'; ve(); window.scrollTo(0, 0); });
    soViec(); soBlNav();
    const soThem = $('#so-chu-them');   // chế độ Hương: Nhân sự + Bình luận nằm trong Thêm (21/12) → số đỏ cộng dồn
    if (soThem) { const k = chuMode ? soNsChu() + soBlChu() : 0; soThem.hidden = !k; soThem.textContent = k > 9 ? '9+' : k; }
    if (man === 'phong') ganPhong(nd);
    nd.querySelectorAll('[data-man-con]').forEach((b) => b.onclick = () => { man = b.dataset.manCon; ve(); });
    nd.querySelectorAll('[data-di]').forEach((b) => b.onclick = () => { man = b.dataset.di; ve(); window.scrollTo(0, 0); });

    nd.querySelectorAll('[data-di-phong]').forEach((b) => b.onclick = () => { man = 'phong'; ve(); window.scrollTo(0, 0); });
    nd.querySelectorAll('[data-di-ngay]').forEach((b) => b.onclick = () => {
      moNgay(b.dataset.diNgay);
      // Bấm dòng "bình luận mới" = đã xem (trang Theo ngày vẫn gắn nhãn "mới" cho lần mở này)
      if (b.dataset.xemBl) localStorage.setItem(KHOA_BL_XEM, String(Math.max(Number(b.dataset.xemBl), mocXem())));
    });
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
    } else if (man === 'bao-cao' && bcFnb()) {
      NaiaFnb.gan(nd, () => { if (man === 'bao-cao' && bcFnb()) ve(); });
    } else if (man === 'bao-cao') {
      nd.querySelectorAll('[data-bc]').forEach((b) => b.onclick = () => { thangBC = thangLech(thangBC, Number(b.dataset.bc)); cotChon = ''; ve(); });
      const chonCot = (b) => {
        if (!b || b.dataset.bcNgay === cotChon) return;
        cotChon = b.dataset.bcNgay;
        nd.querySelectorAll('.bc-cot').forEach((c) => c.classList.toggle('chon', c === b));
        $('#bc-chu').innerHTML = '<b class="bc-so">' + Number(b.dataset.n) + '</b><span>khách · ' + ngayDayDu(cotChon) + '</span>';
      };
      nd.querySelectorAll('[data-bc-ngay]').forEach((b) => b.onclick = () => chonCot(b));
      // Cột chỉ rộng ~10px nên khó bấm trúng: rê ngón tay ngang biểu đồ để chọn ngày gần nhất (như app Sức khoẻ).
      const khung = nd.querySelector('.bc-cot-ngay');
      if (khung) {
        const cotTai = (x) => {
          const cot = [...khung.querySelectorAll('.bc-cot')]; if (!cot.length) return null;
          const r = khung.getBoundingClientRect();
          const i = Math.floor((x - r.left) / r.width * cot.length);
          return cot[Math.max(0, Math.min(cot.length - 1, i))];
        };
        let dangRe = false;
        khung.addEventListener('pointerdown', (e) => { dangRe = true; chonCot(cotTai(e.clientX)); });
        khung.addEventListener('pointermove', (e) => { if (dangRe) chonCot(cotTai(e.clientX)); });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => khung.addEventListener(t, () => { dangRe = false; }));
      }
      nd.querySelectorAll('[data-bc-thang]').forEach((b) => b.onclick = () => {
        if (b.dataset.bcThang === thangBC) return;
        thangBC = b.dataset.bcThang; cotChon = ''; ve(); window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    } else if (man === 'tim') {
      const o = nd.querySelector('#o-tim');
      o.oninput = () => { tuKhoa = o.value; nd.querySelector('#kq-tim').innerHTML = ketQuaTim(); };
    }
  }

  // ---------- Chế độ Owner (PIN Owner) ----------
  function laChu() { return !!duLieu && duLieu.vaiTro === 'chu'; }
  // Chế độ Owner / Quản lý (chỉ máy mở bằng PIN Owner mới chọn được), nhớ trên máy.
  const MAN_CHU = ['chu', 'chu-rt', 'lich', 'phong', 'chu-ns', 'chu-bl', 'chu-viec', 'chu-them', 'bao-cao'];
  function cheDoChu() { return laChu() && localStorage.getItem('naia_che_do') !== 'ql'; }
  let blLoc = 'moi';   // lọc bình luận: moi (chưa xem) | tat-ca | spa | bep | le_tan
  // "Chưa xem": bình luận (không phải của Owner) mới hơn mốc đã xem, lưu trên máy. Mở tab Bình luận = đã xem.
  const KHOA_BL_XEM = 'naia_bl_xem';
  const soBl = (x) => Number(String(x.id || '').replace(/\D/g, '')) || 0;
  const mocXem = () => Number(localStorage.getItem(KHOA_BL_XEM) || 0);
  let blMocCu = 0, blDangXem = false;
  const blCuaMinh = () => (cheDoChu() ? 'chu' : 'quan_ly');
  function blMoi(ds, moc) { const minh = blCuaMinh(); return ds.filter((x) => x.boPhan !== minh && soBl(x) > moc); }
  // Số đỏ trên tab Bình luận (chế độ Quản lý): bình luận chưa xem.
  function soBlNav() {
    const el = $('#so-bl'); if (!el || !duLieu) return;
    const k = man === 'bl' ? 0 : new Set(blMoi(duLieu.binhLuan || [], mocXem()).map((x) => x.idViec)).size;   // đếm theo hoạt động, khớp ô "chưa xem"
    el.hidden = !k; el.textContent = k > 9 ? '9+' : k;
  }
  function vaoTabBl() {
    const bl = (duLieu && duLieu.binhLuan) || [];
    blMocCu = mocXem();
    blLoc = blMoi(bl, blMocCu).length ? 'moi' : 'tat-ca';
    const lon = bl.reduce((m, x) => Math.max(m, soBl(x)), blMocCu);
    localStorage.setItem(KHOA_BL_XEM, String(lon));
  }
  const VAN_DE = ['Khách đến muộn', 'Khách không đến', 'Khách muốn đổi giờ', 'Hết dầu', 'Hết nguyên liệu', 'Khách không ăn', 'Khách muốn đổi món', 'Khách khen'];
  function soLieuChu() {
    const hn = homNay(), mai = congNgay(hn, 1), L = NaiaLich;
    const ds = hopLe().filter((k) => !k.huy);
    const dangO = ds.filter((k) => k.vao <= hn && k.ra > hn), den = ds.filter((k) => k.vao === hn), di = ds.filter((k) => k.ra === hn);
    const chay = ds.filter((k) => k.vao <= hn && k.ra >= hn).sort((a, b) => a.vao.localeCompare(b.vao));
    const viecHn = chay.flatMap((k) => (k.viec || []).filter((x) => x.ngay === hn && L.canDanhDau(x)));
    const bl = duLieu.binhLuan || [], blChua = blMoi(bl, mocXem());
    const daHoiMai = {}; (duLieu.xacNhan || []).forEach((x) => { if (x.ngay === mai) daHoiMai[x.ma] = 1; });
    const blChuaMa = {}; blChua.forEach((x) => { blChuaMa[x.ma] = (blChuaMa[x.ma] || 0) + 1; });
    return { hn, mai, L, dangO, den, di, chay, viecHn, bl, blChua, daHoiMai, blChuaMa,
      xong: viecHn.filter((x) => x.tt === 'Đã làm').length,
      quaGio: chay.reduce((n, k) => n + (k.lich ? L.tienDo(k.viec).quaGio.length : 0), 0),
      xeChua: dsXe().filter((x) => x.tt === 'Chưa báo' && x.ngay >= hn && x.ngay <= congNgay(hn, 2)).length,
      chuaChot: chay.filter((k) => canChot(k) && !k.lich).length };
  }
  function theRtChu(k, n) {
    const { hn, mai, L, daHoiMai, blChuaMa } = n;
    let h = '';
      const td = k.lich ? L.tienDo(k.viec) : null;
      const tong = soDem(k.vao, k.ra) + 1, thu = soDem(k.vao, hn) + 1;
      const ma = k.ma || NaiaKetNoi.maBooking(k.vao, k.ten);
      const c = [];
      if (k.vao === hn) c.push(['ok', 'Check-in hôm nay']);
      if (k.ra === hn) c.push(['', 'Check-out hôm nay']);
      if (!k.lich) c.push(['gap', 'Chưa chốt lịch']);
      if (td && td.quaGio.length) c.push(['gap', td.quaGio.length + ' việc quá giờ']);
      if (blChuaMa[ma]) c.push(['vua ic-bl', blChuaMa[ma] + ' bình luận mới']);
      if (k.ra > mai && !daHoiMai[ma] && new Date().getHours() >= 12) c.push(['vua', 'Chưa hỏi lịch mai']);
      if (xeCua(k).some((x) => x.tt === 'Chưa báo' && x.ngay <= congNgay(hn, 2))) c.push(['vua', 'Xe chưa báo']);
      const viec = (k.viec || []).filter((x) => x.ngay === hn && x.tt !== 'Huỷ').sort((a, b) => (a.gio || '99').localeCompare(b.gio || '99'));
      h += '<details class="the gon chu-rt" data-the="rt|' + esc(k.ma || NaiaKetNoi.maBooking(k.vao, k.ten)) + '"' + (theMo.has('rt|' + (k.ma || NaiaKetNoi.maBooking(k.vao, k.ten))) ? ' open' : '') + '><summary><div class="hang1">' + NaiaUI.avt(k.ten) + '<span class="ten">' + esc(k.ten) + '</span><span class="pax">Ngày ' + thu + '/' + tong + NaiaUI.chamNgay(thu, tong) + '</span></div>' +
        '<div class="khoang">' + esc([k.noiO, soKhach(k) + ' khách', k.retreat].filter(Boolean).join(' · ')) + '</div>' +
        (td && td.tong ? '<div class="tien-do-chu"><i style="width:' + Math.round(100 * td.xong / td.tong) + '%"></i></div><div class="chu-mo" style="font-size:var(--c-nho);margin-top:4px">Team đã làm ' + td.xong + '/' + td.tong + ' việc tới giờ</div>' : '') +
        (c.length ? '<div class="chip-gon">' + c.map((x) => '<span class="cg ' + x[0] + '">' + esc(x[1]) + '</span>').join('') + '</div>' : '') +
        '</summary><div class="mo-rong">' +
        (viec.length ? '<ul class="viec-chu">' + viec.map((x) => {
          const qg = L.chuaXongQuaGio(x);
          return '<li class="' + (x.tt === 'Đã làm' ? 'xong' : qg ? 'tre' : '') + '"><b>' + esc(x.gio || '—') + '</b><span>' + esc(x.hd) + ' <small>' + esc(L.thongTinTeam(x.team).ten) + '</small></span><em>' +
            (x.tt === 'Đã làm' ? NaiaIc.dung : qg ? 'trễ' : L.canDanhDau(x) ? '·' : '') + '</em></li>'; }).join('') + '</ul>' : '<p class="chu-mo">Hôm nay không có hoạt động.</p>') +
        '<div class="hang-nut"><button class="nut-phu" data-chu-ngay="' + hn + '">Mở lịch theo ngày</button></div>' +
        '</div></details>';
    return { h, van: c.some((x) => x[0] === 'gap' || x[0] === 'vua') };
  }

  // Chế độ Owner · Hôm nay: ô số liệu + retreat cần để ý
  function veChu() {
    const n = soLieuChu(), { hn, dangO, den, di, viecHn, xong, quaGio, blChua, xeChua, chuaChot, chay } = n;
    const o = (so, chu, lop, di) => '<button class="o-chu' + (lop ? ' ' + lop : '') + '"' + (di ? ' data-chu-di="' + di + '"' : '') + '><b>' + so + '</b><span>' + chu + '</span></button>';
    let h = (window.NaiaViec ? window.NaiaViec.khungOwner() : '') + '<h2 class="nhom" style="margin-top:4px">Hôm nay</h2>' +
      '<button class="vong-hero" data-chu-di="chu-rt">' + NaiaUI.vong(xong, viecHn.length, 76) +
      '<span class="vh-chu"><b>' + xong + '<small>/' + viecHn.length + '</small></b><span>việc team đã làm hôm nay</span>' +
      (quaGio ? '<em>' + quaGio + ' việc quá giờ</em>' : '<em class="ok">Không có việc quá giờ</em>') + '</span></button>' +
      '<div class="luoi-chu">' +
      o(tongKhach(dangO.concat(di)), 'khách đang ở', '', 'chu-rt') +
      o(tongKhach(den) + ' / ' + tongKhach(di), 'khách đến / đi', '', 'chu-rt') +
      o(blChua.length, 'bình luận chưa xem', blChua.length ? 'vua' : 'ok', 'chu-bl') +
      o(xeChua + chuaChot, 'xe chưa báo / lịch chưa chốt', xeChua + chuaChot ? 'vua' : 'ok', 'chu-rt') + '</div>';
    h += khungTeamChu(n) + khung7Ngay();
    // 06/12: gộp màn Retreat vào Today. Retreat cần để ý lên đầu, rồi các retreat ổn. Lọc nhanh: chuLoc.
    const cac = chay.map((k) => Object.assign(theRtChu(k, n), { k }));
    const LOC = [['tat-ca', 'Tất cả', () => true], ['de-y', 'Cần để ý', (x) => x.van], ['vao', 'Check-in', (x) => x.k.vao === hn], ['ra', 'Check-out', (x) => x.k.ra === hn]];
    const loc = LOC.find((l) => l[0] === chuLoc) || LOC[0];
    const the = cac.filter(loc[2]), can = the.filter((x) => x.van), on = the.filter((x) => !x.van);
    h += '<div class="dau-nhom" id="ds-rt"><h2 class="nhom">Retreat đang chạy (' + chay.length + ')</h2>' + (cac.some((x) => x.van) ? '<span class="dem-de-y">' + cac.filter((x) => x.van).length + ' cần để ý</span>' : '') + '</div>';
    if (!chay.length) return h + '<p class="trong">Hôm nay không có khách.</p>';
    h += '<div class="loc-bl loc-rt">' + LOC.map((l) => '<button data-chu-loc="' + l[0] + '"' + (l === loc ? ' class="chon"' : '') + '>' + l[1] + ' (' + cac.filter(l[2]).length + ')</button>').join('') + '</div>';
    if (!the.length) return h + '<p class="trong">Không có retreat nào.</p>';
    if (!cac.some((x) => x.van) && loc[0] === 'tat-ca') h += '<p class="bao bao-ok" style="margin:0 0 16px">' + NaiaIc.dung + 'Mọi việc hôm nay đang ổn.</p>';
    return h + can.map((x) => x.h).join('') + (can.length && on.length ? '<h3 class="nhom-phu">Đang ổn (' + on.length + ')</h3>' : '') + on.map((x) => x.h).join('');
  }
  let chuLoc = 'tat-ca', moTeamChu = false, mo7Ngay = false;
  document.addEventListener('toggle', (e) => { const d = e.target; if (d.matches && d.matches('details[data-mo]')) { if (d.dataset.mo === 'team') moTeamChu = d.open; else mo7Ngay = d.open; } }, true);
  // Owner Today: tiến độ từng team hôm nay (Spa, Bếp, Lễ tân theo lịch; Housekeeping theo phòng) + dọn phòng gọn.
  function khungTeamChu(n) {
    const L = NaiaLich, dong = (ten, xong, tong, phu, tre) => '<div class="team-dong"><div class="team-dau"><b>' + ten + '</b><span>' + xong + '/' + tong +
      (tre ? ' · <em>' + tre + ' trễ</em>' : '') + '</span></div><i class="tien-do-chu"><i style="width:' + (tong ? Math.round(100 * xong / tong) : 0) + '%"></i></i>' + (phu ? '<small>' + phu + '</small>' : '') + '</div>';
    let h = '';
    const tom = [];   // dòng tóm tắt: team đang trễ / chưa xong
    [['spa', 'Spa'], ['bep', 'Bếp'], ['yoga', 'Yoga'], ['le_tan', 'Lễ tân']].forEach(([t, ten]) => {
      const ds = n.viecHn.filter((x) => x.team === t && x.tt !== 'Huỷ');
      if (!ds.length) return;
      const tre = ds.filter((x) => L.chuaXongQuaGio(x)).length;
      if (tre) tom.push('<em>' + ten + ' trễ ' + tre + '</em>');
      h += dong(ten, ds.filter((x) => x.tt === 'Đã làm').length, ds.length, '', tre);
    });
    // Housekeeping: phòng đổi khách tính 1; xong = đã dọn và (check-in/out) Lễ tân kiểm Đạt.
    const phong = nhomDoiKhach(donPhongHn()).map((g) => g.slice().sort((p, q) => mucXong(p) - mucXong(q))[0] && Object.assign({}, g.slice().sort((p, q) => mucXong(p) - mucXong(q))[0], { doi: g.length > 1 }))
      .filter((x) => x.loai !== 'o' || x.can === 'Cần dọn');
    if (phong.length) {
      const xong = phong.filter((x) => mucXong(x) === 2).length, doi = phong.filter((x) => x.doi && !x.xong).length;
      const choKiem = phong.filter((x) => x.loai !== 'o' && x.xong && x.kiem !== 'Đạt').length, lai = phong.filter((x) => x.kiem === 'Dọn lại' && !x.xong).length;
      const phu = [phong.length - xong - choKiem ? (phong.length - xong - choKiem) + ' phòng chưa dọn' : '', doi ? doi + ' đổi khách gấp' : '', choKiem ? choKiem + ' chờ Lễ tân kiểm' : '', lai ? lai + ' phải dọn lại' : '']
        .filter(Boolean).join(' · ') || 'Đã dọn và Lễ tân kiểm xong';
      h += dong('Housekeeping · phòng', xong, phong.length, phu, 0);
      if (xong < phong.length) tom.push((doi ? '<em>' : '') + 'phòng ' + xong + '/' + phong.length + (doi ? ' · đổi khách gấp</em>' : ''));
    }
    return h ? '<details class="gon-chu"' + (moTeamChu ? ' open' : '') + ' data-mo="team"><summary><b>Team hôm nay</b><span>' + (tom.join(' · ') || 'Đang đúng tiến độ') + '</span></summary><div class="team-chu">' + h + '</div></details>' : '';
  }
  // Owner Today: 7 ngày tới cần chuẩn bị gì.
  function khung7Ngay() {
    const hn = homNay(), tuan = congNgay(hn, 7);
    const den = hopLe().filter((k) => !k.huy && k.vao > hn && k.vao <= tuan).sort((a, b) => a.vao.localeCompare(b.vao));
    const chuaXep = den.filter(chuaXepPhong), itin = hopLe().filter((k) => { const x = hanItin(k); return x && x.denHan; });
    const dong = (so, chu, chiTiet, lop) => '<div class="tuan-dong' + (lop ? ' ' + lop : '') + '"><b>' + so + '</b><div><span>' + chu + '</span>' + (chiTiet ? '<small>' + chiTiet + '</small>' : '') + '</div></div>';
    const tom = [tongKhach(den) + ' khách đến', chuaXep.length ? '<em class="vua">' + chuaXep.length + ' chưa xếp phòng</em>' : '', itin.length ? '<em>' + itin.length + ' itinerary chưa gửi</em>' : ''].filter(Boolean).join(' · ');
    return '<details class="gon-chu"' + (mo7Ngay ? ' open' : '') + ' data-mo="tuan"><summary><b>7 ngày tới</b><span>' + tom + '</span></summary><div class="tuan-chu">' +
      dong(tongKhach(den), 'khách đến (' + den.length + ' booking)', den.slice(0, 6).map((k) => esc(k.ten) + ' ' + ngayNgan(k.vao)).join(' · ') + (den.length > 6 ? ' …' : '')) +
      dong(chuaXep.length, 'booking chưa xếp phòng', chuaXep.map((k) => esc(k.ten)).join(', '), chuaXep.length ? 'vua' : 'ok') +
      dong(itin.length, 'itinerary đến hạn gửi, chưa gửi', itin.map((k) => esc(k.ten)).join(', '), itin.length ? 'gap' : 'ok') + '</div></details>';
  }
  // Chế độ Owner · Retreat đang chạy
  function veChuRetreat() {
    const n = soLieuChu();
    return '<h2 class="nhom" style="margin-top:4px">Retreat đang chạy (' + n.chay.length + ')</h2>' +
      (n.chay.length ? n.chay.map((k) => theRtChu(k, n).h).join('') : '<p class="trong">Hôm nay không có khách.</p>');
  }
  // Màn Bình luận (Owner 'chu-bl' + Quản lý 'bl', 19/12): mọi bình luận của team 30 ngày, gom theo hoạt động,
  // lọc Chưa xem / Chưa trả lời / theo team, trả lời ngay tại chỗ (lệnh binhLuan), Hay gặp = vấn đề lặp lại.
  const TEAM_NV = { spa: 1, bep: 1, le_tan: 1, hk: 1 };
  function veChuBl() {
    const { hn, L, bl } = soLieuChu();
    const chuMode = cheDoChu();
    const blChua = blMoi(bl, blMocCu), moiId = {}; blChua.forEach((x) => { moiId[x.id] = 1; });
    let h = '';
    const tu = congNgay(hn, -30), ds30 = bl.filter((x) => x.ngay >= tu);
    const theoViec = L.blTheoViec(ds30), chuaId = {}; blChua.forEach((x) => { chuaId[x.idViec] = 1; });
    const tatCa = Object.keys(theoViec).map((id) => theoViec[id]);
    const chuaTL = (c) => !!TEAM_NV[c[c.length - 1].boPhan];   // lời cuối do team viết = chưa ai trả lời
    const LOC = [['moi', 'Chưa xem', (c) => chuaId[c[0].idViec]], ['chua-tl', 'Chưa trả lời', chuaTL], ['tat-ca', 'Tất cả', () => true]]
      .concat([['spa', 'Spa'], ['bep', 'Bếp'], ['le_tan', 'Lễ tân'], ['hk', 'Housekeeping']].map((t) => [t[0], t[1], (c) => c.some((b) => b.boPhan === t[0]) || c[0].team === t[0]]));
    const loc = LOC.find((l) => l[0] === blLoc) || LOC[2];
    const chuoi = tatCa.filter(loc[2]).sort((a, b) => b[b.length - 1].id.localeCompare(a[a.length - 1].id));
    const nv = ds30.filter((x) => TEAM_NV[x.boPhan]);
    const lap = VAN_DE.map((v) => [v, nv.filter((x) => x.noiDung.toLowerCase().includes(v.toLowerCase())).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]);
    const soTL = tatCa.filter(chuaTL).length, soMoi = tatCa.filter(LOC[0][2]).length;   // đếm theo hoạt động (1 chuỗi = 1)
    h += '<p class="chu-mo" style="margin:0 0 8px">30 ngày gần đây, gom theo hoạt động.</p>' +
      '<div class="luoi-chu bl-tong"><button class="o-chu ' + (soMoi ? 'vua' : 'ok') + '" data-bl-loc="moi"><b>' + soMoi + '</b><span>chưa xem</span></button>' +
      '<button class="o-chu ' + (soTL ? 'vua' : 'ok') + '" data-bl-loc="chua-tl"><b>' + soTL + '</b><span>chưa ai trả lời</span></button>' +
      '<button class="o-chu" data-bl-loc="tat-ca"><b>' + tatCa.length + '</b><span>tất cả</span></button></div>' +
      (!duLieu.blTu ? '<p class="bao" style="margin:0 0 16px">Đang chỉ thấy bình luận từ hôm qua. Dán Code.gs mới vào Sheet (Deploy → New version) để xem đủ 30 ngày.</p>' : '') +
      (lap.length ? '<div class="o-khung lap-lai"><b>Hay gặp</b><div class="chip-gon">' + lap.map((x) => '<span class="cg' + (/khen/i.test(x[0]) ? ' ok' : x[1] >= 2 ? ' vua' : '') + '">' + esc(x[0]) + ' ×' + x[1] + '</span>').join('') + '</div></div>' : '') +
      '<div class="loc-bl">' + LOC.map((l) => '<button data-bl-loc="' + l[0] + '"' + (l === loc ? ' class="chon"' : '') + '>' + l[1] + ' (' + tatCa.filter(l[2]).length + ')</button>').join('') + '</div>';
    if (!chuoi.length) h += '<p class="trong">' + (loc[0] === 'moi' ? NaiaIc.dung + 'Đã xem hết bình luận.' : loc[0] === 'chua-tl' ? NaiaIc.dung + 'Bình luận nào cũng đã có người trả lời.' : 'Chưa có bình luận.') + '</p>';
    // Chuỗi bình luận của việc quá 7 ngày (đã xem hết) gập lại; chưa xem thì luôn hiện.
    const moc7 = congNgay(hn, -7);
    const theChuoi = (c) => {
      const d = c[0], chua = chuaId[d.idViec], cuoi = c[c.length - 1];
      return '<div class="o-khung chuoi-bl' + (chua ? ' chua' : '') + '"><div class="dau-chuoi"><b>' + esc(d.khach) + '</b> · ' + esc(ngayNgan(d.ngay)) + ' ' + esc(d.viec) +
        ' <span class="chip team-' + esc(d.team) + '">' + esc(L.thongTinTeam(d.team).ten) + '</span>' + (chuaTL(c) ? ' <span class="cg vua">Chưa trả lời</span>' : '') + '</div>' +
        c.map((b) => '<div class="bl-mot ' + (b.boPhan === 'quan_ly' || b.boPhan === 'chu' ? 'cua-minh' : '') + '"><div class="bl-ai">' + (moiId[b.id] ? '<span class="nhan-moi">Mới</span> ' : '') + '<b>' + esc(b.nguoi) + '</b>' + (L.BO_PHAN_BL[b.boPhan] && L.BO_PHAN_BL[b.boPhan] !== b.nguoi ? ' · ' + esc(L.BO_PHAN_BL[b.boPhan]) : '') + ' · ' + esc(b.luc) + '</div>' + esc(b.noiDung) + '</div>').join('') +
        '<div class="bl-hang-nut"><button class="nut-lien" data-bl-tl="' + esc(cuoi.idViec) + '">Trả lời</button>' +
        (d.ngay >= moc7 && !/^CU/.test(d.ma) ? '<button class="nut-lien" data-chu-ngay="' + d.ngay + '">Mở ngày này' + NaiaIc.phai + '</button>' : '') + '</div></div>';
    };
    const ganDay = chuoi.filter((c) => chuaId[c[0].idViec] || c[c.length - 1].ngay >= moc7), cuHon = chuoi.filter((c) => !ganDay.includes(c));
    h += ganDay.slice(0, 40).map(theChuoi).join('');
    if (cuHon.length) h += '<details class="gap-lai"><summary>Cũ hơn 7 ngày (' + cuHon.length + ')</summary>' + cuHon.slice(0, 40).map(theChuoi).join('') + '</details>';
    return h;
  }
  // Trả lời 1 chuỗi bình luận ngay ở màn Bình luận (team của việc + Lễ tân nhận thông báo như khi bình luận ở Theo ngày).
  function moTraLoiBl(idViec) {
    const ds = (duLieu.binhLuan || []).filter((x) => x.idViec === idViec).sort((a, b) => a.id.localeCompare(b.id));
    if (!ds.length) return;
    const d = ds[0];
    let hop = $('#hop-tl-bl');
    if (!hop) {
      document.body.insertAdjacentHTML('beforeend', '<dialog id="hop-tl-bl" class="hop"><form method="dialog"><h3 id="tl-tieu"></h3><p id="tl-phu" class="chu-mo"></p>' +
        '<div id="tl-ds" class="bl-ds"></div><label class="truong">Trả lời team<textarea id="tl-noi-dung" maxlength="500" placeholder="VD: OK, em báo Lễ tân dời sang 16:30 nhé."></textarea></label>' +
        '<p id="tl-loi" class="loi-hop" role="alert"></p><button type="button" class="nut-phu" id="tl-gui" style="width:100%">Gửi trả lời</button>' +
        '<div class="hang-nut"><button type="button" class="nut-chinh" id="tl-dong">Đóng</button></div></form></dialog>');
      hop = $('#hop-tl-bl');
      $('#tl-dong').addEventListener('click', () => hop.close());
      hop.addEventListener('click', (e) => { if (e.target === hop) hop.close(); });
      $('#tl-gui').addEventListener('click', async () => {
        const noiDung = $('#tl-noi-dung').value.trim();
        if (!noiDung) { $('#tl-loi').textContent = 'Chưa ghi nội dung.'; return; }
        let nguoi = localStorage.getItem('naia_ten') || '';
        if (!nguoi) { nguoi = ((await NaiaHoi.nhap('Tên của bạn (hiện cho team thấy ai trả lời):', '', { autocomplete: 'name' })) || '').trim().slice(0, 40); if (!nguoi) return; localStorage.setItem('naia_ten', nguoi); }
        const nut = $('#tl-gui'); nut.disabled = true; nut.textContent = 'Đang gửi…';
        try {
          const kq = await NaiaKetNoi.goi({ action: 'binhLuan', idViec: hop.dataset.id, noiDung, nguoi });
          if (!kq.ok) throw new Error(kq.thongBao || 'Không gửi được.');
          duLieu.binhLuan.push(kq.binhLuan);
          if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
          hop.close(); const y = window.scrollY; ve(); window.scrollTo(0, y);
        } catch (loi) { $('#tl-loi').textContent = 'Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'); }
        nut.disabled = false; nut.textContent = 'Gửi trả lời';
      });
    }
    hop.dataset.id = idViec;
    $('#tl-tieu').textContent = d.khach + ' · ' + d.viec;
    $('#tl-phu').textContent = ngayNgan(d.ngay) + ' · team ' + NaiaLich.thongTinTeam(d.team).ten + ' nhận thông báo (Lễ tân cũng thấy)';
    $('#tl-ds').innerHTML = ds.map((b) => '<div class="bl-mot ' + (b.boPhan === 'quan_ly' || b.boPhan === 'chu' ? 'cua-minh' : '') + '"><div class="bl-ai"><b>' + esc(b.nguoi) + '</b> · ' +
      esc(NaiaLich.BO_PHAN_BL[b.boPhan] || '') + ' · ' + esc(b.luc) + '</div>' + esc(b.noiDung) + '</div>').join('');
    $('#tl-noi-dung').value = ''; $('#tl-loi').textContent = '';
    hop.showModal();
  }

  // Số đỏ trên menu "Việc Owner": việc Owner giao chưa nhận + lời Owner trả lời chưa xem.
  function soViec() {
    const el = $('#so-viec'); if (!el || !window.NaiaViec) return;
    if (man === 'viec' && !cheDoChu()) window.NaiaViec.daXem();
    const k = cheDoChu() ? 0 : window.NaiaViec.soChuaXem() + window.NaiaViec.soKpi();
    el.hidden = !k; el.textContent = k > 9 ? '9+' : k;
    const ek = $('#so-kpi');   // tab Việc của Hương: việc chờ xác nhận / chờ duyệt / xin dời hạn / quá hạn
    if (ek) { const n = cheDoChu() ? window.NaiaViec.soKpi() : 0; ek.hidden = !n; ek.textContent = n > 9 ? '9+' : n; }
  }
  window.addEventListener('naia-viec', soViec);
  // Quay lại từ trang Voucher bằng nút Back của máy: vẽ lại để khách vừa phát voucher rời danh sách.
  window.addEventListener('pageshow', (e) => { if (e.persisted && duLieu && !document.querySelector('dialog[open]')) ve(); });

  // ---------- Thêm ----------
  const ICON_THEM = { // icon kiểu SF Symbols (Framework7 Icons, MIT, qua better-icons/Iconify)
    'chu-ns': '<path fill="currentColor" d="M38.446 29.232c4.786 0 8.686-4.263 8.686-9.45c0-5.128-3.88-9.19-8.686-9.19c-4.766 0-8.687 4.122-8.687 9.23c.02 5.167 3.921 9.41 8.687 9.41m-23.164.442c4.142 0 7.54-3.72 7.54-8.284c0-4.464-3.358-8.063-7.54-8.063c-4.142 0-7.56 3.66-7.54 8.103c.02 4.545 3.398 8.244 7.54 8.244m23.164-3.478c-2.936 0-5.45-2.815-5.45-6.374c0-3.5 2.474-6.193 5.45-6.193c2.996 0 5.449 2.654 5.449 6.152c0 3.56-2.473 6.415-5.449 6.415m-23.164.482c-2.453 0-4.544-2.352-4.544-5.248c0-2.835 2.07-5.107 4.544-5.107c2.533 0 4.564 2.232 4.564 5.067c0 2.936-2.091 5.288-4.564 5.288M4.102 48.113h15.785c-.966-.543-1.71-1.75-1.569-2.976H3.6c-.402 0-.603-.16-.603-.543c0-4.986 5.69-9.651 12.266-9.651c2.533 0 4.805.603 6.756 1.749a10.5 10.5 0 0 1 2.272-2.131c-2.594-1.71-5.71-2.594-9.028-2.594C6.837 31.967 0 38.079 0 44.775c0 2.232 1.367 3.338 4.102 3.338m21.716 0h25.256c3.337 0 4.926-1.005 4.926-3.217c0-5.268-6.656-12.89-17.554-12.89c-10.919 0-17.574 7.622-17.574 12.89c0 2.212 1.588 3.217 4.946 3.217m-.965-3.036c-.523 0-.744-.14-.744-.563c0-3.298 5.107-9.47 14.337-9.47c9.21 0 14.316 6.172 14.316 9.47c0 .422-.2.563-.724.563Z"/>',
    'chu-bl': '<path fill="currentColor" d="M19.504 43.53a8.5 8.5 0 0 1 4.611-.288a28 28 0 0 0 3.885.273c12.462 0 22.281-8.24 22.281-17.977S40.461 7.562 28 7.562c-12.463 0-22.281 8.24-22.281 17.976c0 5.027 2.605 9.786 7.173 13.19a39 39 0 0 0 1.007.703c-.02-.013.055.037-.047-.024l.19.113l.178.131c1.822 1.342 2.692 3.139 2.814 5.098c.978-.543 1.917-1.03 2.47-1.22M2.17 25.56C2.17 13.59 13.733 3.885 28 3.885c14.265 0 25.83 9.704 25.83 21.673c0 11.971-11.565 21.676-25.83 21.676c-1.549 0-3.063-.115-4.537-.333l-.009-.002c-3.489-.832-4.966 3.048-12.917 5.06c-1.633.414-1.83.002-.579-1.325c2.264-2.396 4.446-6.302 2.178-7.972c-.07-.04-.944-.644-1.277-.888c-5.33-3.97-8.689-9.767-8.689-16.216"/>',
    'dua-don': '<path fill="currentColor" d="M3.379 49.738h2.766c1.734 0 3.093-1.336 3.093-3.07v-3.937c5.204.328 12.727.562 18.75.562c6.047 0 13.57-.234 18.774-.562v3.937c0 1.734 1.336 3.07 3.093 3.07h2.766c1.758 0 3.117-1.336 3.117-3.07V33.145c0-3.938-.797-6.165-2.976-8.977l-1.969-2.555c-.867-4.218-2.414-8.648-3.234-10.382c-1.243-2.649-3.68-4.22-6.797-4.641c-1.57-.188-6.703-.328-12.774-.328c-6.046 0-11.18.164-12.75.328c-3.117.375-5.554 1.992-6.796 4.64c-.82 1.735-2.368 6.165-3.235 10.383l-1.969 2.555C1.058 26.981.262 29.207.262 33.145v13.523c0 1.734 1.36 3.07 3.117 3.07m6.563-30.07c.562-2.578 1.687-5.93 2.46-7.29c.633-1.1 1.313-1.57 2.579-1.733c1.78-.258 5.765-.399 13.007-.399c7.266 0 11.25.094 13.032.399c1.242.187 1.921.632 2.578 1.734c.797 1.336 1.851 4.71 2.46 7.289c.212.867-.14 1.195-1.054 1.125c-3.89-.234-8.531-.492-17.016-.492c-8.46 0-13.101.258-16.992.492c-.914.07-1.242-.258-1.055-1.125m.96 17.555c-2.226 0-3.89-1.688-3.89-3.891c0-2.227 1.664-3.89 3.89-3.89s3.891 1.663 3.891 3.89c0 2.203-1.664 3.89-3.89 3.89m34.196 0c-2.227 0-3.89-1.688-3.89-3.891c0-2.227 1.663-3.89 3.89-3.89c2.203 0 3.89 1.663 3.89 3.89c0 2.203-1.687 3.89-3.89 3.89m-23.32-1.078c-1.641 0-2.79-1.172-2.79-2.813c0-1.664 1.149-2.812 2.79-2.812h12.445c1.64 0 2.789 1.148 2.789 2.812c0 1.64-1.149 2.813-2.79 2.813Z"/>',
    'itinerary': '<path fill="currentColor" d="M15.555 53.125h24.89c4.852 0 7.266-2.461 7.266-7.336V24.508c0-3.024-.328-4.336-2.203-6.258L32.57 5.102c-1.78-1.829-3.234-2.227-5.882-2.227H15.555c-4.828 0-7.266 2.484-7.266 7.36v35.554c0 4.898 2.438 7.336 7.266 7.336m.187-3.773c-2.414 0-3.68-1.29-3.68-3.633V10.305c0-2.32 1.266-3.657 3.704-3.657h10.406v13.618c0 2.953 1.5 4.406 4.406 4.406h13.36v21.047c0 2.343-1.243 3.633-3.68 3.633ZM31 21.132c-.914 0-1.29-.374-1.29-1.312V7.375l13.5 13.758Zm5.625 9.985h-17.79c-.843 0-1.452.633-1.452 1.43c0 .82.61 1.453 1.453 1.453h17.789a1.43 1.43 0 0 0 1.453-1.453c0-.797-.633-1.43-1.453-1.43m0 8.18h-17.79c-.843 0-1.452.656-1.452 1.476c0 .797.61 1.407 1.453 1.407h17.789c.82 0 1.453-.61 1.453-1.407c0-.82-.633-1.476-1.453-1.476"/>',
    'voucher': '<path fill="currentColor" d="M49 12a4 4 0 0 1 4 4v4.45a3.2 3.2 0 0 1-1.767 2.86l-.183.085a5.001 5.001 0 0 0-.154 9.142l.2.088A3.08 3.08 0 0 1 53 35.469V40a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-4.263c0-1.302.725-2.489 1.869-3.087l.184-.09a5.001 5.001 0 0 0 .19-9.03l-.2-.095A3.46 3.46 0 0 1 3 20.28V16a4 4 0 0 1 4-4zm-.038 3.45H7.038a1 1 0 0 0-1 1v3.117A9.41 9.41 0 0 1 11.267 28a9.41 9.41 0 0 1-5.23 8.433v3.117a1 1 0 0 0 1 1h41.925a1 1 0 0 0 1-1v-3.117A9.41 9.41 0 0 1 44.733 28a9.41 9.41 0 0 1 5.23-8.433V16.45a1 1 0 0 0-1-1M39 33a3 3 0 1 1 0 6a3 3 0 0 1 0-6m0-8a3 3 0 1 1 0 6a3 3 0 0 1 0-6m0-8a3 3 0 1 1 0 6a3 3 0 0 1 0-6"/>',
    'bao-cao': '<path fill="currentColor" d="M44.849 49.456h5.95c3.438 0 5.201-1.653 5.201-4.914V13.07c0-3.262-1.763-4.937-5.2-4.937h-5.951c-3.438 0-5.201 1.675-5.201 4.937v31.47c0 3.263 1.762 4.915 5.2 4.915m.595-3.328c-1.697 0-2.292-.572-2.292-2.225V13.71c0-1.675.595-2.248 2.292-2.248h4.782c1.675 0 2.27.573 2.27 2.248v30.193c0 1.653-.595 2.226-2.27 2.226Zm-20.43 3.328h5.95c3.438 0 5.224-1.653 5.224-4.914V19.506c0-3.262-1.786-4.937-5.224-4.937h-5.95c-3.438 0-5.18 1.675-5.18 4.937v25.036c0 3.261 1.742 4.914 5.18 4.914m.595-3.328c-1.675 0-2.27-.572-2.27-2.225V20.145c0-1.675.595-2.248 2.27-2.248h4.782c1.697 0 2.292.573 2.292 2.248v23.758c0 1.653-.595 2.226-2.292 2.226ZM5.2 49.457h5.95c3.439 0 5.202-1.653 5.202-4.914V25.919c0-3.262-1.763-4.937-5.202-4.937H5.2c-3.437 0-5.2 1.675-5.2 4.938v18.623c0 3.261 1.763 4.914 5.201 4.914m.595-3.328c-1.697 0-2.292-.572-2.292-2.225V26.558c0-1.675.595-2.248 2.292-2.248h4.783c1.675 0 2.27.573 2.27 2.248v17.345c0 1.653-.595 2.226-2.27 2.226Z"/>',
    'tim': '<path fill="currentColor" d="M23.957 41.77a18.02 18.02 0 0 0 10.477-3.376l11.109 11.11a2.66 2.66 0 0 0 1.898.773c1.524 0 2.625-1.172 2.625-2.672c0-.703-.234-1.359-.75-1.874L38.277 34.668c2.32-3.047 3.703-6.82 3.703-10.922c0-9.914-8.109-18.023-18.023-18.023c-9.937 0-18.023 8.109-18.023 18.023S14.02 41.77 23.957 41.77m0-3.891c-7.758 0-14.133-6.398-14.133-14.133S16.2 9.613 23.957 9.613c7.734 0 14.133 6.399 14.133 14.133c0 7.735-6.399 14.133-14.133 14.133"/>',
    'chu': '<path fill="currentColor" d="M11.969 52.293c.96.727 2.18.469 3.633-.586L28 42.613l12.422 9.094c1.453 1.055 2.648 1.313 3.633.586c.96-.727 1.172-1.922.586-3.633l-4.899-14.578l12.516-9c1.453-1.031 2.039-2.11 1.664-3.281c-.375-1.125-1.477-1.688-3.281-1.664l-15.352.093l-4.664-14.648C30.063 3.848 29.22 2.981 28 2.981c-1.195 0-2.039.867-2.602 2.601L20.734 20.23l-15.351-.093c-1.805-.024-2.906.539-3.281 1.664c-.399 1.172.21 2.25 1.664 3.281l12.515 9l-4.898 14.578c-.586 1.711-.375 2.906.586 3.633m3.375-4.64c-.047-.047-.024-.071 0-.212l4.664-13.406c.305-.914.14-1.64-.68-2.203L7.656 23.77c-.117-.07-.14-.118-.117-.188s.07-.07.211-.07l14.18.258c.96.023 1.57-.375 1.875-1.336l4.055-13.57c.046-.141.093-.188.14-.188c.07 0 .117.047.14.187l4.079 13.57c.281.962.914 1.36 1.875 1.337l14.18-.258c.14 0 .187 0 .21.07c.024.07-.023.117-.117.188l-11.672 8.062c-.82.563-1.007 1.29-.68 2.203l4.665 13.406c.023.141.047.164 0 .211c-.047.07-.117.024-.211-.047l-11.274-8.601c-.75-.586-1.617-.586-2.367 0l-11.273 8.602c-.094.07-.164.117-.211.046"/>',
    'viec': '<path fill="currentColor" d="M15.64 2.875h11.133c2.55 0 3.993.37 5.686 2.03l.197.196L45.594 18.25c1.81 1.856 2.178 3.143 2.201 5.951l.002 21.588c0 4.777-2.319 7.237-6.978 7.333l-.288.003h-24.89c-4.732 0-7.168-2.341-7.263-7.045l-.003-.291V10.234c0-4.777 2.34-7.259 6.979-7.356zm10.618 3.773H15.85c-2.358 0-3.62 1.252-3.699 3.435l-.004.222v35.414c0 2.268 1.186 3.548 3.45 3.628l.23.005h24.516c2.358 0 3.598-1.208 3.675-3.41l.004-.223V24.672h-13.36c-2.822 0-4.319-1.371-4.402-4.157l-.003-.25zm12.328 23.134a2 2 0 0 1 0 2.828L25 46.196a2 2 0 0 1-2.828 0l-6.586-6.586a2 2 0 0 1 2.828-2.828l3.758 3.757l1.349 1.293L25 40.539l10.757-10.757a2 2 0 0 1 2.829 0m-8.79-22.407V19.82c0 .883.333 1.267 1.134 1.309l.156.004h12.21z"/>',
    'mini-goi': '<path fill="currentColor" d="M14.453 16.398h27.094c-.258-2.39-1.71-3.773-4.336-3.773H18.789c-2.625 0-4.078 1.383-4.336 3.773m-4.172 6.211h35.438c-.422-2.484-1.758-3.89-4.547-3.89H14.828c-2.79 0-4.125 1.406-4.547 3.89m.844 26.766h33.75c4.828 0 7.266-2.437 7.266-7.219V31.97c0-4.782-2.438-7.22-7.266-7.22h-33.75c-4.851 0-7.266 2.415-7.266 7.22v10.187c0 4.805 2.415 7.219 7.266 7.219m.07-3.773c-2.32 0-3.562-1.243-3.562-3.633V32.18c0-2.391 1.242-3.633 3.562-3.633h33.61c2.297 0 3.586 1.242 3.586 3.633v9.789c0 2.39-1.29 3.633-3.586 3.633Z"/>',
    'doi-pin': '<path fill="currentColor" d="M28 4.094c-6.54 0-12.516 4.664-12.516 14.25v5.32c-2.718.375-4.078 2.133-4.078 5.461v17.227c0 3.82 1.758 5.554 5.274 5.554h22.64c3.516 0 5.274-1.734 5.274-5.554V29.125c0-3.328-1.36-5.086-4.078-5.46v-5.321c0-9.586-5.977-14.25-12.516-14.25m-8.742 13.734c0-6.539 3.89-10.125 8.742-10.125c4.828 0 8.742 3.586 8.742 10.125v5.742H19.258Zm19.945 9.281c1.102 0 1.617.47 1.617 1.758v17.719c0 1.312-.515 1.805-1.617 1.805H16.797c-1.078 0-1.617-.493-1.617-1.805V28.867c0-1.289.539-1.758 1.617-1.758Z"/>',
  };
  // Thêm của chế độ Hương (21/12, Thang: thanh dưới chỉ Today · Lịch · Việc · Báo cáo · Thêm).
  function soNsChu() { return window.NaiaNhanSu ? window.NaiaNhanSu.soCho() : 0; }
  function soBlChu() { return duLieu && man !== 'chu-bl' ? new Set(blMoi(duLieu.binhLuan || [], mocXem()).map((x) => x.idViec)).size : 0; }
  function veThemChu() {
    const so = (n) => n ? '<i class="so-dong">' + (n > 9 ? '9+' : n) + '</i>' : '';
    const muc = (id, ten, phu, n) => '<button class="dong-them" data-them="' + id + '"><i class="icon-them"><svg class="ve sf" viewBox="0 0 56 56" aria-hidden="true">' + ICON_THEM[id] + '</svg></i>' +
      '<b>' + ten + so(n) + '</b><span>' + phu + '</span><em aria-hidden="true">' + NaiaIc.phai + '</em></button>';
    return '' +
      '<div class="khung-them">' +
      muc('chu-ns', 'Nhân sự', 'Lịch làm, duyệt nghỉ phép / đổi ca, gửi thông báo', soNsChu()) +
      muc('chu-bl', 'Bình luận', 'Bình luận của team 30 ngày, trả lời', soBlChu()) +
      '</div>' +
      '<div class="khung-them" style="margin-top:16px">' +
      muc('doi-pin', 'Đổi PIN / Đăng xuất', 'Thoát để nhập PIN khác', 0) +
      '</div>';
  }
  function veThem() {
    const muc = (id, ten, phu) => '<button class="dong-them" data-them="' + id + '"><i class="icon-them"><svg class="ve sf" viewBox="0 0 56 56" aria-hidden="true">' + ICON_THEM[id] + '</svg></i>' +
      '<b>' + ten + '</b><span>' + phu + '</span><em aria-hidden="true">' + NaiaIc.phai + '</em></button>';
    return '' +
      '<div class="khung-them">' +
      muc('dua-don', 'Đưa đón', 'Xe sân bay, tin Zalo cho tài xế, Đã đón / Đã tiễn') +
      muc('itinerary', 'Itinerary', 'Tạo lịch trình gửi khách, xuất PNG / PDF') +
      muc('voucher', 'Voucher', 'Tạo voucher gửi khách, ghi vào sổ') +
      muc('bao-cao', 'Báo cáo tháng', 'Số booking, số khách, công suất phòng') +
      (window.NaiaMini ? muc('mini-goi', 'Gói Mini-retreat', 'Khung giờ, dịch vụ con, số khách tối đa') : '') +
      '</div>' +
      '<div class="khung-them" style="margin-top:16px">' +
      muc('doi-pin', 'Đổi PIN / Đăng xuất', 'Thoát để nhập PIN khác, VD PIN Hương') +
      '</div>';
  }

  // ---------- Đưa đón ----------
  const TAI_XE_MAC_DINH = 'anh Hiệu';
  const NHAC_XE = /sân bay|san bay|airport|đưa đón|đón|tiễn|pick ?up|transfer/i;
  function dsXe() { return (duLieu && duLieu.duaDon) || []; }
  function xeCua(k) { return dsXe().filter((x) => NaiaLich.xeKhop(k, x)); }
  function bookingCua(x) { return hopLe().find((k) => NaiaLich.xeKhop(k, x)); }
  function gioPhut(g) { const p = String(g || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : null; }
  // Chuyến đã qua giờ hơn 60 phút mà lễ tân chưa bấm "Đã đón / Đã tiễn".
  function xeQuaGio(x) {
    if (x.tt === 'Xong' || x.tt === 'Huỷ') return false;
    const hn = homNay();
    if (x.ngay < hn) return true;
    if (x.ngay > hn || gioPhut(x.gio) == null) return false;
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes() > gioPhut(x.gio) + 60;
  }
  function sapXepXe(a, b) { return (a.ngay + (a.gio || '99')).localeCompare(b.ngay + (b.gio || '99')); }
  // Khách đi ngày mai mà chưa có chuyến tiễn (kể cả chuyến "Huỷ / khách tự đi" = đã hỏi rồi).
  function chuaCoXeTien() {
    const mai = congNgay(homNay(), 1);
    return hopLe().filter((k) => !k.huy && k.ra === mai && !xeCua(k).some((x) => x.loai === 'Tiễn'));
  }
  function canhBaoXe() {
    const hn = homNay(), v = [];
    const qua = dsXe().filter(xeQuaGio);
    if (qua.length) v.push({ muc: 'gap', tieu: qua.length + ' chuyến xe qua giờ, lễ tân chưa bấm xong', chi: qua.map((x) => esc(x.loai + ' ' + x.khach)).join(', '), di: 'dua-don' });
    const chuaBao = dsXe().filter((x) => x.tt === 'Chưa báo' && x.ngay >= hn && x.ngay <= congNgay(hn, 2));
    if (chuaBao.length) v.push({ muc: chuaBao.some((x) => x.ngay <= congNgay(hn, 1)) ? 'gap' : 'vua', tieu: chuaBao.length + ' chuyến xe 48 giờ tới chưa báo tài xế',
      chi: chuaBao.map((x) => esc(x.loai + ' ' + x.khach + ' ' + ngayNgan(x.ngay))).join(', '), di: 'dua-don' });
    const tien = chuaCoXeTien();
    if (tien.length) v.push({ muc: 'vua', tieu: tien.length + ' khách đi ngày mai chưa có xe tiễn', chi: tien.map((k) => esc(k.ten)).join(', ') + ' · hỏi khách có cần xe', di: 'dua-don' });
    return v;
  }
  function trangThaiXe(x) {
    if (x.tt === 'Xong') return '<span class="chip xong">' + (x.loai === 'Tiễn' ? 'Đã tiễn' : 'Đã đón') + (x.xongLuc ? ' ' + esc(x.xongLuc.slice(-5)) : '') + '</span>';
    if (x.tt === 'Huỷ') return '<span class="chip huy">Huỷ / khách tự đi</span>';
    if (xeQuaGio(x)) return '<span class="chip qua-gio">Qua giờ, chưa bấm xong</span>';
    if (x.tt === 'Chưa báo') return '<span class="chip chua-bao">Chưa báo tài xế</span>';
    return '<span class="chip">Đã báo ' + esc(x.taiXe || 'tài xế') + '</span>';
  }
  // 1 dòng gọn trên thẻ khách.
  function oXe(k) {
    if (k.huy || !k.vao || !k.ra || k.ra < congNgay(homNay(), -1)) return '';
    const ds = xeCua(k).sort(sapXepXe);
    if (!ds.length && !NHAC_XE.test(k.ghiChu || '')) return '';
    const chu = ds.length
      ? ds.map((x) => '<span class="xe-gon' + (x.tt === 'Huỷ' ? ' huy' : xeQuaGio(x) || x.tt === 'Chưa báo' ? ' thieu' : '') + '">' + x.loai + ' ' + ngayNgan(x.ngay) + (x.gio ? ' ' + x.gio : '') +
          ' · ' + (x.tt === 'Xong' ? 'xong' : x.tt === 'Huỷ' ? 'tự đi' : x.tt === 'Chưa báo' ? 'chưa báo xe' : 'đã báo xe') + '</span>').join('')
      : '<span class="xe-gon thieu">Remark có nhắc đưa đón · chưa tạo chuyến</span>';
    return '<div class="itin xe"><span>' + chu + '</span><button class="nut-itin" data-xe-them="' + k.hang + '">Thêm xe</button></div>';
  }
  function theXe(x) {
    const k = bookingCua(x);
    const tu = x.loai === 'Tiễn' ? 'Naia' : (x.diem || '?'), den = x.loai === 'Tiễn' ? (x.diem || '?') : 'Naia';
    const chiTiet = [x.chuyenBay, (x.soKhach || (k ? soKhach(k) : '')) && (x.soKhach || soKhach(k)) + ' khách', x.hanhLy, x.xe].filter(Boolean).map(esc).join(' · ');
    const xong = x.tt === 'Xong' || x.tt === 'Huỷ';
    return '<article class="the-xe' + (xong ? ' xong' : '') + (xeQuaGio(x) ? ' qua' : '') + '">' +
      '<div class="xe-gio"><b>' + esc(x.gio || '--:--') + '</b><span>' + x.loai + '</span></div>' +
      '<div class="xe-noi"><div class="xe-ten">' + esc(x.khach) + '</div>' +
      '<div class="xe-tuyen">' + esc(tu) + ' → ' + esc(den) + '</div>' +
      (chiTiet ? '<div class="xe-phu">' + chiTiet + '</div>' : '') +
      (x.ghiChu ? '<div class="xe-phu">' + esc(x.ghiChu) + '</div>' : '') +
      '<div class="xe-trang-thai">' + trangThaiXe(x) + (x.taiXe && x.tt !== 'Đã báo' ? '<span class="xe-phu">' + esc(x.taiXe) + '</span>' : '') + '</div>' +
      '<div class="hang-nut xe-nut">' + (xeQuaGio(x) ? '<button class="nut-itin nut-chot" data-xe-xong="' + esc(x.id) + '">Đã xong</button>' : '') +
      (xong ? '' : '<button class="nut-itin' + (x.tt === 'Chưa báo' ? ' nut-chot' : '') + '" data-xe-copy="' + esc(x.id) + '">' + (x.tt === 'Chưa báo' ? 'Copy tin cho tài xế' : 'Copy lại tin') + '</button>') +
      '<button class="nut-itin" data-xe-sua="' + esc(x.id) + '">Sửa</button></div></div></article>';
  }
  function veDuaDon() {
    const hn = homNay();
    let h = '<button class="nut-phu nut-ca-dong" data-xe-them="">' + NaiaIc.them + 'Thêm chuyến</button>';
    const tien = chuaCoXeTien();
    if (tien.length) {
      h += '<section class="can-xu-ly"><h2>Đi ngày mai, chưa có xe tiễn <span>' + tien.length + '</span></h2>' +
        tien.map((k) => '<div class="cxl-dong"><i></i><div><b>' + esc(k.ten) + '</b><span>' + [k.noiO, soKhach(k) + ' khách'].filter(Boolean).map(esc).join(' · ') + '</span></div>' +
          '<button class="nut-itin" data-xe-tu-di="' + k.hang + '">Tự đi</button><button class="nut-itin nut-chot" data-xe-them="' + k.hang + '" data-loai="Tiễn">Thêm xe</button></div>').join('') + '</section>';
    }
    const sap = dsXe().filter((x) => x.ngay >= hn || xeQuaGio(x)).sort(sapXepXe);
    if (!sap.length) h += '<p class="trong">Chưa có chuyến nào sắp tới. Bấm "Thêm chuyến", hoặc "Thêm xe" trên thẻ khách.</p>';
    let ngay = '';
    sap.forEach((x) => {
      if (x.ngay !== ngay) {
        ngay = x.ngay;
        const dn = demNguoc(ngay);
        h += '<h2 class="nhom">' + ngayDayDu(ngay) + ' · <span class="dem-nguoc ' + dn.lop + '">' + dn.chu + '</span></h2>';
      }
      h += theXe(x);
    });
    const cu = dsXe().filter((x) => x.ngay < hn && !xeQuaGio(x)).sort(sapXepXe).reverse();
    if (cu.length) h += '<details class="gap-lai"><summary>7 ngày qua (' + cu.length + ')</summary>' + cu.map(theXe).join('') + '</details>';
    return h;
  }

  // Tin nhắn Zalo cho tài xế.
  function tinTaiXe(x) {
    const k = bookingCua(x);
    const tu = x.loai === 'Tiễn' ? 'Naia' : (x.diem || '?'), den = x.loai === 'Tiễn' ? (x.diem || '?') : 'Naia';
    return ['Chào ' + (x.taiXe || 'anh') + ', Naia nhờ ' + (x.taiXe || 'anh') + ' chuyến xe:',
      (x.loai === 'Tiễn' ? 'TIỄN' : 'ĐÓN') + ' · ' + ngayDayDu(x.ngay) + (x.gio ? ' · ' + x.gio : ''),
      'Khách: ' + x.khach + ' (' + (x.soKhach || (k ? soKhach(k) : 1)) + ' khách)',
      x.chuyenBay ? 'Chuyến bay: ' + x.chuyenBay : '',
      'Đi: ' + tu + ' → ' + den,
      x.hanhLy ? 'Hành lý: ' + x.hanhLy : '',
      x.xe ? 'Xe: ' + x.xe : '',
      x.ghiChu ? 'Ghi chú: ' + x.ghiChu : '',
      'Cảm ơn ' + (x.taiXe || 'anh') + '!'].filter(Boolean).join('\n');
  }
  async function chepChu(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) {
      const t = document.createElement('textarea'); t.value = s; document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    }
  }
  async function luuXe(xe) {
    const kq = await NaiaKetNoi.goi({ action: 'luuXe', xe, nguoi: localStorage.getItem('naia_ten') || '' });
    if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
    const ds = dsXe().filter((x) => x.id !== kq.xe.id);
    ds.push(kq.xe);
    duLieu.duaDon = ds;
    return kq.xe;
  }

  // Hộp thêm / sửa chuyến
  let xeDangSua = null, loaiXe = 'Đón';
  function chonLoai(l) {
    loaiXe = l;
    document.querySelectorAll('#hop-xe [data-loai]').forEach((b) => b.classList.toggle('chon', b.dataset.loai === l));
    $('#nhan-diem').firstChild.textContent = l === 'Tiễn' ? 'Đưa tới' : 'Đón tại';
  }
  function moHopXe(x, k, loai) {
    xeDangSua = x || null;
    const ds = hopLe().filter((b) => !b.huy && b.ra >= congNgay(homNay(), -1)).sort((a, b) => a.vao.localeCompare(b.vao));
    if (k && !ds.includes(k)) ds.unshift(k);
    $('#x-khach').innerHTML = ds.map((b) => '<option value="' + b.hang + '">' + esc(b.ten) + ' · ' + ngayNgan(b.vao) + '→' + ngayNgan(b.ra) + '</option>').join('');
    if (x) { const b = bookingCua(x); if (b) $('#x-khach').value = b.hang; }
    else if (k) $('#x-khach').value = k.hang;
    $('#x-khach').disabled = !!x;
    const b = x ? bookingCua(x) : k || duLieu.dong.find((d) => String(d.hang) === $('#x-khach').value);
    const l = x ? x.loai : loai || (b && b.vao < homNay() ? 'Tiễn' : 'Đón');
    chonLoai(l);
    $('#x-ngay').value = x ? x.ngay : b ? (l === 'Tiễn' ? b.ra : b.vao) : homNay();
    $('#x-gio').value = x ? x.gio : '';
    $('#x-chuyen-bay').value = x ? x.chuyenBay : '';
    $('#x-so-khach').value = x ? x.soKhach : b ? soKhach(b) : '';
    $('#x-diem').value = x ? x.diem : 'Sân bay Đà Nẵng';
    $('#x-xe').value = x && x.xe ? x.xe : (b && soKhach(b) > 3 ? '7 chỗ' : '4 chỗ');
    $('#x-tai-xe').value = x ? x.taiXe : TAI_XE_MAC_DINH;
    $('#x-hanh-ly').value = x ? x.hanhLy : '';
    $('#x-ghi-chu').value = x ? x.ghiChu : '';
    $('#x-tt').value = x ? x.tt : 'Chưa báo';
    $('#x-nguoi').value = localStorage.getItem('naia_ten') || '';
    $('#xe-tieu-de').textContent = x ? 'Sửa chuyến' : 'Thêm chuyến';
    $('#loi-xe').textContent = '';
    $('#hop-xe').showModal();
  }
  document.querySelectorAll('#hop-xe [data-loai]').forEach((b) => b.addEventListener('click', () => {
    chonLoai(b.dataset.loai);
    const k = duLieu && duLieu.dong.find((d) => String(d.hang) === $('#x-khach').value);
    if (k && !xeDangSua) $('#x-ngay').value = b.dataset.loai === 'Tiễn' ? k.ra : k.vao;
  }));
  $('#x-khach').addEventListener('change', () => {
    const k = duLieu.dong.find((d) => String(d.hang) === $('#x-khach').value);
    if (k) { $('#x-ngay').value = loaiXe === 'Tiễn' ? k.ra : k.vao; $('#x-so-khach').value = soKhach(k); }
  });
  document.querySelector('[data-dong-xe]').addEventListener('click', () => $('#hop-xe').close());
  $('#form-xe').addEventListener('submit', async (e) => {
    e.preventDefault();
    const ten = $('#x-nguoi').value.trim();
    if (!ten) { $('#loi-xe').textContent = 'Ghi tên bạn để team biết ai tạo chuyến.'; return; }
    localStorage.setItem('naia_ten', ten.slice(0, 40));
    const k = duLieu.dong.find((d) => String(d.hang) === $('#x-khach').value);
    if (!k && !xeDangSua) { $('#loi-xe').textContent = 'Chọn khách.'; return; }
    const xe = {
      id: xeDangSua ? xeDangSua.id : '', ma: xeDangSua ? xeDangSua.ma : (k.ma || NaiaKetNoi.maBooking(k.vao, k.ten)), khach: xeDangSua ? xeDangSua.khach : k.ten,
      loai: loaiXe, ngay: $('#x-ngay').value, gio: $('#x-gio').value, chuyenBay: $('#x-chuyen-bay').value.trim(), diem: $('#x-diem').value.trim(),
      soKhach: $('#x-so-khach').value.trim(), hanhLy: $('#x-hanh-ly').value.trim(), xe: $('#x-xe').value, taiXe: $('#x-tai-xe').value.trim(),
      ghiChu: $('#x-ghi-chu').value.trim(), tt: $('#x-tt').value,
    };
    if (!xe.ngay) { $('#loi-xe').textContent = 'Chọn ngày.'; return; }
    const nut = $('#nut-luu-xe'); nut.disabled = true; nut.textContent = 'Đang lưu…';
    try { await luuXe(xe); $('#hop-xe').close(); ve(); }
    catch (loi) { $('#loi-xe').textContent = loi.message; }
    finally { nut.disabled = false; nut.textContent = 'Lưu'; }
  });
  $('#noi-dung').addEventListener('click', async (e) => {
    const them = e.target.closest('[data-them]');
    if (them) {
      const id = them.dataset.them;
      if (id === 'voucher') { NaiaVc.mo(null); return; }
      if (id === 'itinerary') { location.href = 'itinerary/'; return; }
      if (id === 'doi-pin') { localStorage.removeItem('naia_che_do'); man = 'sap-toi'; thoat('Nhập PIN để vào lại (PIN Hương sẽ mở thêm chế độ Hương).'); return; }
      if (id === 'bao-cao') { thangBC = homNay().slice(0, 7); cotChon = ''; }
      man = id; ve(); window.scrollTo(0, 0); return;
    }
    const nhacDp = e.target.closest('[data-nhac-dp]');
    if (nhacDp) {
      const x = donPhongHn().find((v) => v.id === nhacDp.dataset.nhacDp);
      if (!x) return;
      nhacDp.disabled = true; nhacDp.textContent = 'Đang gửi…';
      try {
        const kq = await NaiaKetNoi.goi({ action: 'nhacDonPhong', viec: { id: x.id, khach: x.khach, phong: x.phong }, nguoi: localStorage.getItem('naia_ten') || '' });
        if (!kq.ok) throw new Error(kq.thongBao || 'Chưa gửi được');
        duLieu.nhacDp = Object.assign({}, duLieu.nhacDp, { [x.id]: kq.luc });
        if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
        const y = window.scrollY; ve(); window.scrollTo(0, y);
      } catch (loi) { nhacDp.disabled = false; nhacDp.textContent = 'Nhắc HK'; NaiaHoi.bao(loi.message); }
      return;
    }
    const cd = e.target.closest('[data-chu-di]');
    if (cd) {
      if (cd.dataset.chuDi === 'chu-rt') { const ds = $('#ds-rt'); if (ds) ds.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      man = cd.dataset.chuDi; ve(); window.scrollTo(0, 0); return;
    }
    const cn = e.target.closest('[data-chu-ngay]');
    if (cn) { moNgay(cn.dataset.chuNgay); return; }
    const cl = e.target.closest('[data-chu-loc]');
    if (cl) { chuLoc = cl.dataset.chuLoc; const y = window.scrollY; ve(); window.scrollTo(0, y); return; }
    const btl = e.target.closest('[data-bl-tl]');
    if (btl) { moTraLoiBl(btl.dataset.blTl); return; }
    const bloc = e.target.closest('[data-bl-loc]');
    if (bloc) { blLoc = bloc.dataset.blLoc; const y = window.scrollY; ve(); window.scrollTo(0, y); return; }
    const nThem = e.target.closest('[data-xe-them]');
    if (nThem) {
      const k = nThem.dataset.xeThem ? duLieu.dong.find((d) => String(d.hang) === nThem.dataset.xeThem) : null;
      moHopXe(null, k, nThem.dataset.loai); return;
    }
    const nSua = e.target.closest('[data-xe-sua]');
    if (nSua) { moHopXe(dsXe().find((x) => x.id === nSua.dataset.xeSua)); return; }
    const nTuDi = e.target.closest('[data-xe-tu-di]');
    if (nTuDi) {
      const k = duLieu.dong.find((d) => String(d.hang) === nTuDi.dataset.xeTuDi);
      if (!k) return;
      nTuDi.disabled = true;
      try {
        await luuXe({ ma: k.ma || NaiaKetNoi.maBooking(k.vao, k.ten), khach: k.ten, loai: 'Tiễn', ngay: k.ra, gio: '', chuyenBay: '', diem: '', soKhach: String(soKhach(k)),
          hanhLy: '', xe: '', taiXe: '', ghiChu: 'Khách tự đi, không cần xe', tt: 'Huỷ' });
        ve();
      } catch (loi) { NaiaHoi.bao(loi.message); nTuDi.disabled = false; }
      return;
    }
    const nXong = e.target.closest('[data-xe-xong]');
    if (nXong) {
      const x = dsXe().find((d) => d.id === nXong.dataset.xeXong);
      if (!x) return;
      nXong.disabled = true;
      try { const kq = await NaiaKetNoi.goi({ action: 'xongXe', id: x.id, xong: true }); if (!kq.ok) throw new Error(kq.thongBao); Object.assign(x, kq.xe); ve(); }
      catch (loi) { NaiaHoi.bao(loi.message || 'Không lưu được.'); nXong.disabled = false; }
      return;
    }
    const nCopy = e.target.closest('[data-xe-copy]');
    if (nCopy) {
      const x = dsXe().find((d) => d.id === nCopy.dataset.xeCopy);
      if (!x) return;
      const ok = await chepChu(tinTaiXe(x));
      nCopy.textContent = ok ? 'Đã copy, dán vào Zalo' : 'Không copy được';
      if (ok && x.tt === 'Chưa báo') {
        try { await luuXe(Object.assign({}, x, { tt: 'Đã báo' })); } catch (loi) { /* vẫn copy được, lần sau bấm lại */ }
        setTimeout(ve, 1200);
      }
    }
  });

  // ---------- Demo ----------
  function duLieuDemo() {
    const h = homNay();
    const ds = NaiaKetNoi.bookingDemo();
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
    navigator.serviceWorker.register('../sw.js').catch(() => {});
  }
  batDau();
})();
