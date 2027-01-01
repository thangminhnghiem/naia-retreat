/* Naia Mini-retreat (gói theo khung giờ, không lưu trú) — dùng chung cho app Quản lý và app Vận hành.
   Dữ liệu ở Google Sheet riêng "Naia Mini-retreat", đọc / ghi qua cùng Apps Script (apps_script/Mini.gs, lệnh mini*).
   Chế độ DEMO: giả lập trong localStorage (naia_demo_mini). App KHÔNG bao giờ nhận hay hiện giá / thành tiền.
   Cần ket_noi.js nạp trước. */
(function () {
  'use strict';
  const K = window.NaiaKetNoi, L = window.NaiaLich;
  const DEMO = K.DEMO;
  const KHOA_DEMO = 'naia_demo_mini';
  const KHOA_BL_XEM = 'naia_mini_bl_xem';   // bình luận Mini-retreat đã xem tới (id lớn nhất)
  const NGUON = ['Website', 'OTA', 'Walk-in'];
  // Thanh toán (Thang 20/12): chỉ trạng thái, không số tiền. 'Đã thu tại Naia' = Lễ tân bấm Đã thu.
  const TRA_TRUOC = 'Đã trả trước', TRA_SAU = 'Trả khi đến', DA_THU = 'Đã thu tại Naia';
  // Khách đặt mà không đến (Thang 20/12): Lễ tân bấm sau giờ bắt đầu gói.
  const KD = 'Không đến';
  const phutNay = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const phut = (g) => { const p = String(g || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : null; };
  // Đã tới giờ bắt đầu gói (nút "Khách không đến" chỉ hiện từ lúc này).
  function toiGio(b) { return b.ngay < hn() || (b.ngay === hn() && (phut(b.bd) == null || phutNay() >= phut(b.bd))); }
  // Chip thanh toán cho thẻ / chi tiết booking.
  function chipTt(b) {
    if (b.tt === 'Huỷ' || b.tt === KD) return '';
    if (b.thanhToan === TRA_TRUOC) return '<span class="cg ok">Đã trả trước</span>';
    if (b.thanhToan === DA_THU) return '<span class="cg ok">Đã thu</span>';
    if (b.thanhToan === TRA_SAU) return '<span class="cg vua">Trả khi đến</span>';
    return '<span class="cg gap">Chưa ghi thanh toán</span>';
  }
  // Đã qua giờ kết thúc mà khách trả khi đến vẫn chưa thu.
  function chuaThu(b) {
    if (b.tt === 'Huỷ' || b.tt === KD || b.thanhToan !== TRA_SAU) return false;
    if (b.ngay < hn()) return true;
    if (b.ngay > hn() || !b.kt) return false;
    const d = new Date(), p = b.kt.split(':');
    return d.getHours() * 60 + d.getMinutes() >= +p[0] * 60 + +p[1];
  }
  const TEN_TEAM = { le_tan: 'Lễ tân', bep: 'Bếp', spa: 'Spa', yoga: 'Lễ tân bấm' };
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const THU_DAI = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const $ = (s, r) => (r || document).querySelector(s);
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  const hn = () => L.homNay();
  function tuIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function ngayDayDu(s) { const d = tuIso(s); return THU_DAI[d.getDay()] + ', ' + d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function ngayNgan(s) { const d = tuIso(s); return THU[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); }
  function bayGio() { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }

  // ---------- DEMO ----------
  // Gói ví dụ theo ảnh bảng giá Thắng gửi 20/12 (không có giá: app không bao giờ có giá).
  const G = (nhom, toiDa, ten, bd, kt, dv) => ({ id: nhom + '|' + ten + '|' + bd, nhom, toiDa, ten, bd, kt, ban: true,
    dv: dv.map(([gio, den, t, team]) => ({ gio, den, ten: t, team })) });
  const GOI_MAU = [
    G('Spa + Yoga', 3, 'Breakfast + Yoga + Spa', '08:00', '13:00', [['08:00', '', 'Welcome', 'le_tan'], ['08:30', '09:30', 'Yoga', 'yoga'], ['09:30', '10:30', 'Coffee + breakfast', 'bep'], ['10:30', '13:00', "Naia Spa 60'", 'spa']]),
    G('Spa + Yoga', 3, 'Yoga + Lunch + Spa', '10:00', '14:00', [['10:00', '', 'Welcome', 'le_tan'], ['10:30', '11:30', 'Yoga', 'yoga'], ['11:30', '12:30', 'Lunch', 'bep'], ['12:30', '14:00', "Naia Spa 60'", 'spa']]),
    G('Spa + Yoga', 3, 'Spa + Yoga + Dinner', '15:00', '21:00', [['14:00', '', 'Welcome', 'le_tan'], ['14:30', '16:00', "Naia Spa 60'", 'spa'], ['16:30', '17:30', 'Yoga', 'yoga'], ['17:30', '19:00', 'Dinner', 'bep']]),
    G('Yoga + Sound', 12, 'Yoga + breakfast + Sound', '08:00', '12:30', [['08:00', '', 'Welcome', 'le_tan'], ['08:30', '09:30', 'Yoga', 'yoga'], ['09:30', '11:00', 'Coffee + Breakfast', 'bep'], ['12:00', '13:00', 'Sound healing', 'yoga']]),
    G('Yoga + Sound', 12, 'Yoga + breakfast + Sound', '08:30', '13:00', [['10:00', '', 'Welcome', 'le_tan'], ['10:30', '11:30', 'Yoga', 'yoga'], ['12:00', '13:00', 'Sound healing', 'yoga'], ['13:00', '14:30', 'Lunch', 'bep']]),
    G('Yoga + Sound', 12, 'Sunset Yoga + breakfast + Sound', '16:00', '20:30', [['16:00', '', 'Welcome', 'le_tan'], ['16:30', '17:30', 'Yoga', 'yoga'], ['18:00', '19:00', 'Sound/Yin', 'yoga'], ['19:00', '20:30', 'Dinner', 'bep']]),
    G('Sound healing / Yoga + Food', 12, 'Yoga + breakfast + Sound', '08:00', '11:00', [['08:00', '', 'Welcome', 'le_tan'], ['08:30', '09:30', 'Yoga', 'yoga'], ['09:30', '11:00', 'Coffee + Breakfast', 'bep']]),
    G('Sound healing / Yoga + Food', 12, 'Yoga + breakfast + Sound', '11:30', '13:30', [['11:30', '', 'Welcome', 'le_tan'], ['12:00', '13:00', 'Sound healing', 'yoga'], ['13:00', '14:30', 'Lunch', 'bep']]),
    G('Sound healing / Yoga + Food', 12, 'Sunset Yoga + breakfast + Sound', '16:00', '20:30', [['16:00', '', 'Welcome', 'le_tan'], ['16:30', '17:30', 'Yoga', 'yoga'], ['18:00', '19:00', 'Dinner', 'bep']]),
  ];
  function taoViec(bk, goi) {
    return goi.dv.map((d, i) => ({ id: bk.ma + '-' + (i + 1), ma: bk.ma, khach: bk.ten, pax: bk.pax, ngay: bk.ngay, gio: d.gio, den: d.den, hd: d.ten, team: d.team,
      tt: 'Chưa làm', xongLuc: '', nguoiXong: '', an: '', uong: '', lieuTrinh: '', dau: '' }));
  }
  function khoDemo() {
    try { const k = JSON.parse(localStorage.getItem(KHOA_DEMO) || 'null'); if (k && k.ngayTao === hn()) return k; } catch (e) { /* tạo lại */ }
    const h = hn(), c = (n) => L.congNgay(h, n);
    const k = { ngayTao: h, goi: GOI_MAU, booking: [], viec: [], binhLuan: [] };
    const them = (ngay, gi, ten, pax, nguon, rm) => {
      const goi = GOI_MAU[gi];
      const ma = 'MR-' + ngay.slice(2).replace(/-/g, '') + '-' + String(k.booking.filter((b) => b.ngay === ngay).length + 1).padStart(2, '0');
      const bk = Object.assign({ ma, ngay, goi: goi.id, nhom: goi.nhom, tenGoi: goi.ten, bd: goi.bd, kt: goi.kt, ten, pax, nguon, rmSpa: '', rmBep: '', rmLt: '', ghiChu: '',
        tt: 'Sắp tới', nguoi: 'Thắng', luc: '', thanhToan: nguon === 'Walk-in' ? TRA_SAU : TRA_TRUOC, ghiThu: '' }, rm || {});
      k.booking.push(bk); k.viec.push(...taoViec(bk, goi));
      return bk;
    };
    them(h, 0, 'Sophie Martin', 1, 'Website', { rmSpa: 'Lực nhẹ, tránh vùng vai trái' });
    them(h, 0, 'Hiro Tanaka', 1, 'OTA');
    const nhom = them(h, 4, 'Nhóm Yoga Đà Nẵng', 5, 'Walk-in', { anUong: '2 khách ăn chay thuần', sucKhoe: '1 khách đau lưng dưới' });
    them(c(1), 5, 'Emily Brown', 1, 'Website', { sucKhoe: 'Mang thai 5 tháng', anUong: 'Dị ứng đậu phộng' });
    them(c(2), 0, 'Mai Nguyễn', 2, 'Walk-in', { rmBep: '1 khách ăn chay' });
    k.booking[1].thanhToan = TRA_SAU;   // Hiro (OTA) trả khi đến, để thấy nút Đã thu
    them(c(2), 0, 'Lukas Weber', 2, 'OTA');
    them(c(5), 1, 'Julia Giả', 1, 'Website', { rmLt: 'Đến sớm 15 phút' });
    // Hôm nay: việc đã qua giờ coi như đã làm, trừ Welcome của nhóm (để thấy "quá giờ").
    const bay = new Date(), phut = bay.getHours() * 60 + bay.getMinutes();
    k.viec.forEach((x) => {
      if (x.ngay !== h) return;
      const p = (x.den || x.gio).split(':');
      if (+p[0] * 60 + +p[1] + 20 < phut && !(x.ma === nhom.ma && x.hd === 'Welcome')) { x.tt = 'Đã làm'; x.xongLuc = h.split('-').reverse().join('/') + ' ' + (x.den || x.gio); }
    });
    const v = k.viec.find((x) => x.ma === nhom.ma && /breakfast|lunch/i.test(x.hd));
    if (v) k.binhLuan.push({ id: 'MBL' + Date.now(), luc: bayGio(), ngay: h, ma: nhom.ma, khach: nhom.ten, idViec: v.id, viec: v.gio + ' ' + v.hd, team: 'bep', boPhan: 'bep', nguoi: 'Linh', noiDung: '2 khách ăn chay thuần, đổi trứng sang đậu hũ nhé?' });
    localStorage.setItem(KHOA_DEMO, JSON.stringify(k));
    return k;
  }
  function luuDemo(k) { localStorage.setItem(KHOA_DEMO, JSON.stringify(k)); }
  function demo(lenh) {
    const k = khoDemo();
    if (lenh.action === 'miniDoc') return Object.assign({ ok: true, capNhat: new Date().toISOString(), homNay: hn() }, JSON.parse(JSON.stringify(k)));
    if (lenh.action === 'miniLuu') {
      const v = lenh.booking || {}, goi = k.goi.find((g) => g.id === v.goi);
      if (!goi) return { ok: false, thongBao: 'Không tìm thấy gói này.' };
      const cu = v.ma ? k.booking.find((b) => b.ma === v.ma) : null;
      const ma = cu ? cu.ma : 'MR-' + v.ngay.slice(2).replace(/-/g, '') + '-' + String(k.booking.filter((b) => b.ngay === v.ngay).length + 1).padStart(2, '0');
      const x = Object.assign({}, cu || { nguoi: lenh.nguoi || '', luc: bayGio() }, { ma, ngay: v.ngay, goi: goi.id, nhom: goi.nhom, tenGoi: goi.ten, bd: goi.bd, kt: goi.kt,
        ten: v.ten, pax: +v.pax, nguon: v.nguon, rmSpa: v.rmSpa || '', rmBep: v.rmBep || '', rmLt: v.rmLt || '', ghiChu: v.ghiChu || '', anUong: v.anUong || '', sucKhoe: v.sucKhoe || '', tt: cu && cu.tt !== 'Huỷ' && cu.ngay === v.ngay ? cu.tt : 'Sắp tới',
        thanhToan: v.thanhToan, ghiThu: v.thanhToan !== DA_THU ? '' : cu && cu.thanhToan === DA_THU ? cu.ghiThu : bayGio() + ' · ' + (lenh.nguoi || '') });
      if (![TRA_TRUOC, TRA_SAU, DA_THU].includes(v.thanhToan)) return { ok: false, thongBao: 'Chọn thanh toán: Đã trả trước hoặc Trả khi đến.' };
      if (cu) Object.assign(cu, x); else k.booking.push(x);
      const doi = !cu || cu.ngay !== v.ngay || cu.goi !== goi.id || !k.viec.some((d) => d.ma === ma && d.tt !== 'Huỷ');
      if (doi) { k.viec = k.viec.filter((d) => d.ma !== ma).concat(taoViec(x, goi)); }
      else k.viec.forEach((d) => { if (d.ma === ma) { d.khach = x.ten; d.pax = x.pax; } });
      luuDemo(k); return { ok: true, booking: x };
    }
    if (lenh.action === 'miniHuy') {
      const b = k.booking.find((d) => d.ma === lenh.ma); if (!b) return { ok: false, thongBao: 'Không tìm thấy booking.' };
      b.tt = 'Huỷ'; k.viec.forEach((d) => { if (d.ma === b.ma) d.tt = 'Huỷ'; }); luuDemo(k); return { ok: true };
    }
    if (lenh.action === 'miniKhongDen') {
      const b = k.booking.find((d) => d.ma === lenh.ma); if (!b) return { ok: false, thongBao: 'Không tìm thấy booking.' };
      if (lenh.khongDen && !toiGio(b)) return { ok: false, thongBao: 'Chưa tới giờ bắt đầu ' + b.bd + '.' };
      const vs = k.viec.filter((d) => d.ma === b.ma);
      if (lenh.khongDen) { b.tt = KD; vs.forEach((d) => { if (d.tt === 'Chưa làm') { d.tt = KD; d.xongLuc = bayGio(); d.nguoiXong = lenh.nguoi || ''; } }); }
      else { vs.forEach((d) => { if (d.tt === KD) { d.tt = 'Chưa làm'; d.xongLuc = ''; d.nguoiXong = ''; } }); b.tt = b.ngay < hn() ? 'Done' : toiGio(b) ? 'Đang diễn ra' : 'Sắp tới'; }
      luuDemo(k); return { ok: true, booking: b, viec: vs };
    }
    if (lenh.action === 'miniSuaKhach') {
      const b = k.booking.find((d) => d.ma === lenh.ma); if (!b) return { ok: false, thongBao: 'Không tìm thấy booking.' };
      const pax = parseInt(lenh.pax, 10); if (!(pax >= 1 && pax <= 99)) return { ok: false, thongBao: 'Số khách từ 1 đến 99.' };
      b.pax = pax; const vs = k.viec.filter((d) => d.ma === b.ma); vs.forEach((d) => { d.pax = pax; });
      luuDemo(k); return { ok: true, booking: b, viec: vs };
    }
    if (lenh.action === 'miniThu') {
      const b = k.booking.find((d) => d.ma === lenh.ma); if (!b) return { ok: false, thongBao: 'Không tìm thấy booking.' };
      if (b.thanhToan === TRA_TRUOC) return { ok: false, thongBao: 'Khách đã trả trước, không cần thu.' };
      b.thanhToan = lenh.thu ? DA_THU : TRA_SAU; b.ghiThu = lenh.thu ? bayGio() + ' · ' + (lenh.nguoi || 'Lễ tân') : '';
      luuDemo(k); return { ok: true, booking: b };
    }
    if (lenh.action === 'miniXong' || lenh.action === 'miniSuaViec') {
      const x = k.viec.find((d) => d.id === lenh.id); if (!x) return { ok: false, thongBao: 'Không tìm thấy việc.' };
      if (x.tt === KD) return { ok: false, thongBao: 'Khách không đến: bấm "Khách đã đến" trước.' };
      if (lenh.action === 'miniXong') { x.tt = lenh.xong ? 'Đã làm' : 'Chưa làm'; x.xongLuc = lenh.xong ? bayGio() : ''; x.nguoiXong = lenh.xong ? lenh.nguoi || '' : ''; }
      else {
        if ('gio' in lenh) {
          if (!/^\d{2}:\d{2}$/.test(lenh.gio || '') || (lenh.den && !/^\d{2}:\d{2}$/.test(lenh.den))) return { ok: false, thongBao: 'Giờ không hợp lệ (vd 09:30).' };
          if (lenh.den && lenh.den <= lenh.gio) return { ok: false, thongBao: 'Giờ kết thúc phải sau giờ bắt đầu.' };
          if (lenh.gio !== x.gio || (lenh.den || '') !== x.den) { x.gio = lenh.gio; x.den = lenh.den || ''; x.suaGio = 'x'; }
        }
        ['an', 'uong', 'lieuTrinh', 'dau'].forEach((f) => { if (f in lenh) x[f] = String(lenh[f] || ''); });
      }
      luuDemo(k); return { ok: true, viec: x };
    }
    if (lenh.action === 'miniBl') {
      const v = k.viec.find((d) => d.id === lenh.idViec); if (!v) return { ok: false, thongBao: 'Không tìm thấy việc.' };
      const x = { id: 'MBL' + Date.now(), luc: bayGio(), ngay: v.ngay, ma: v.ma, khach: v.khach, idViec: v.id, viec: (v.gio ? v.gio + ' ' : '') + v.hd, team: v.team,
        boPhan: lenh.boPhan || 'quan_ly', nguoi: lenh.nguoi, noiDung: lenh.noiDung };
      k.binhLuan.push(x); luuDemo(k); return { ok: true, binhLuan: x };
    }
    if (lenh.action === 'miniBaoCao') {
      const tk = {};
      k.viec.filter((x) => x.ngay.slice(0, 7) === lenh.thang && x.ngay <= hn() && x.tt !== 'Huỷ').forEach((x) => {
        const t = tk[x.team] = tk[x.team] || { tong: 0, xong: 0 }; t.tong++; if (x.tt === 'Đã làm') t.xong++;
      });
      return { ok: true, thang: lenh.thang, homNay: hn(), goi: k.goi, booking: k.booking.map((b) => Object.assign({}, b)), viec: tk };
    }
    return { ok: false, thongBao: 'Lệnh không hợp lệ.' };
  }
  async function goi(lenh) {
    if (DEMO) { await new Promise((r) => setTimeout(r, 150)); return demo(lenh); }
    return K.goi(lenh);
  }

  // ---------- Tính toán chung ----------
  function goiCua(dl, id) { return (dl.goi || []).find((g) => g.id === id); }
  function conHieuLuc(dl) { return (dl.booking || []).filter((b) => b.tt !== 'Huỷ' && b.tt !== KD); }
  // Hôm nay đã quá giờ bắt đầu 15 phút mà Welcome (việc Lễ tân đầu tiên) chưa Đã làm → có thể khách không đến.
  function chuaDen(dl, b) {
    if (b.ngay !== hn() || b.tt === 'Huỷ' || b.tt === KD || phut(b.bd) == null || phutNay() < phut(b.bd) + 15) return false;
    const lt = viecCua(dl, b.ma).filter((x) => x.team === 'le_tan' && x.tt !== 'Huỷ');
    return !!lt.length && lt[0].tt !== 'Đã làm';
  }
  function daDat(dl, goiId, ngay, boMa) { return conHieuLuc(dl).filter((b) => b.goi === goiId && b.ngay === ngay && b.ma !== boMa).reduce((s, b) => s + (+b.pax || 1), 0); }
  // Khung giờ (gói + ngày) vượt số khách tối đa, từ hôm nay.
  function vuotCho(dl) {
    const m = {};
    conHieuLuc(dl).filter((b) => b.ngay >= hn()).forEach((b) => { const k = b.goi + '#' + b.ngay; (m[k] = m[k] || []).push(b); });
    return Object.keys(m).map((k) => {
      const bks = m[k], g = goiCua(dl, bks[0].goi), da = bks.reduce((s, b) => s + (+b.pax || 1), 0);
      return g && g.toiDa && da > g.toiDa ? { g, ngay: bks[0].ngay, da, bks } : null;
    }).filter(Boolean).sort((a, b) => a.ngay.localeCompare(b.ngay));
  }
  function viecCua(dl, ma) { return (dl.viec || []).filter((x) => x.ma === ma).sort((a, b) => (a.gio || '').localeCompare(b.gio || '')); }
  function tienDo(dl, ma) { return L.tienDo(viecCua(dl, ma)); }
  const TEAM_NV = { spa: 1, bep: 1, le_tan: 1 };
  function mocBl() { return localStorage.getItem(KHOA_BL_XEM) || ''; }
  function blMoi(dl) { return (dl.binhLuan || []).filter((x) => TEAM_NV[x.boPhan] && x.id > mocBl() && x.ngay >= L.congNgay(hn(), -1)); }
  function viecCanXuLy(dl) {
    if (!dl) return [];
    const ds = [];
    vuotCho(dl).forEach((v) => ds.push({ muc: 'gap', tieu: 'Khung ' + v.g.bd + '–' + v.g.kt + ' ngày ' + ngayNgan(v.ngay) + ' vượt chỗ (' + v.da + '/' + v.g.toiDa + ' khách)',
      chi: esc(v.g.nhom + ' · ' + v.bks.map((b) => b.ten + ' (' + b.pax + ')').join(', ')) + ' · đổi gói hoặc ngày', ma: v.bks[0].ma }));
    const den = conHieuLuc(dl).filter((b) => chuaDen(dl, b));
    den.forEach((b) => ds.push({ muc: 'gap', tieu: 'Khách chưa đến? ' + b.ten + ' (' + b.bd + ')', chi: 'Quá giờ bắt đầu 15 phút, Lễ tân chưa bấm Welcome · hỏi Lễ tân, khách không đến thì bấm "Khách không đến"', ma: b.ma }));
    const qua = conHieuLuc(dl).filter((b) => !den.includes(b)).map((b) => ({ b, q: tienDo(dl, b.ma).quaGio })).filter((x) => x.q.length);
    if (qua.length) {
      const n = qua.reduce((s, x) => s + x.q.length, 0);
      ds.push({ muc: 'gap', tieu: n + ' việc quá giờ, team chưa bấm "Đã làm"', chi: esc(qua.map((x) => x.b.ten + ' · ' + x.q.map((v) => v.hd + ' ' + v.gio + ' (' + (TEN_TEAM[v.team] === 'Lễ tân bấm' ? 'Lễ tân' : TEN_TEAM[v.team]) + ')').join(', ')).join(' / ')), ma: qua[0].b.ma });
    }
    const thu = conHieuLuc(dl).filter(chuaThu);
    if (thu.length) ds.push({ muc: 'gap', tieu: thu.length + ' booking trả khi đến chưa thu tiền', chi: esc(thu.map((b) => b.ten + ' · ' + ngayNgan(b.ngay) + ' ' + b.bd).join(' / ')) + ' · nhắc Lễ tân bấm "Đã thu"', ma: thu[0].ma });
    const chuaGhi = conHieuLuc(dl).filter((b) => !b.thanhToan && b.ngay >= hn() && b.ngay <= L.congNgay(hn(), 2));
    if (chuaGhi.length) ds.push({ muc: 'vua', tieu: chuaGhi.length + ' booking chưa ghi thanh toán', chi: esc(chuaGhi.map((b) => b.ten + ' · ' + ngayNgan(b.ngay)).join(' / ')) + ' · Lễ tân chưa biết có cần thu không', ma: chuaGhi[0].ma });
    const bl = blMoi(dl);
    if (bl.length) ds.push({ muc: 'vua', tieu: bl.length + ' bình luận mới của team (chưa xem)', chi: esc(bl.map((x) => L.BO_PHAN_BL[x.boPhan] + ' · ' + x.khach + ': ' + x.noiDung).join(' / ')), ma: bl[bl.length - 1].ma });
    return ds;
  }

  // ---------- App Quản lý ----------
  let dl = null, loi = '', dangTai = false, veLai = () => {};
  async function taiQl() {
    dangTai = true;
    try {
      const kq = await goi({ action: 'miniDoc' });
      if (!kq.ok) { loi = kq.loi === 'chua_noi' ? 'chua_noi' : (kq.thongBao || 'Không tải được Mini-retreat.'); if (kq.loi === 'chua_noi') dl = null; }
      else if (!kq.goi) loi = 'cu';   // Apps Script cũ, chưa có Mini.gs
      else { dl = kq; loi = ''; }
    } catch (e) { loi = 'Không tải được Mini-retreat: ' + e.message; }
    dangTai = false;
    return !!dl;
  }
  function soCanXuLy() { return viecCanXuLy(dl).length; }

  function dongCxl(v) {
    return '<div class="cxl-dong ' + v.muc + '"' + (v.ma ? ' data-mr-mo="' + esc(v.ma) + '" role="button" tabindex="0"' : '') + '><i></i><div><b>' + esc(v.tieu) + '</b><span>' + v.chi + '</span></div>' +
      (v.ma ? '<em aria-hidden="true">' + NaiaIc.phai + '</em>' : '') + '</div>';
  }
  // Đã kết thúc (khách có đến): được phát voucher.
  function daXongMr(b) { return b.tt !== 'Huỷ' && b.tt !== KD && (b.tt === 'Done' || b.ngay < hn() || (b.ngay === hn() && phut(b.kt) != null && phutNay() >= phut(b.kt))); }
  function moVoucher(ma) {
    const b = (dl.booking || []).find((x) => x.ma === ma);
    if (b) window.NaiaVc.mo({ ma: b.ma, ten: b.ten, loai: 'MR', pax: +b.pax || 1, tu: b.ngay, den: b.ngay });
  }
  function theBk(b, hienGoi) {
    const td = tienDo(dl, b.ma), huy = b.tt === 'Huỷ' || b.tt === KD;
    const vuot = !huy && b.ngay >= hn() ? vuotCho(dl).find((v) => v.bks.includes(b)) : null;
    const chip = (b.tt === KD ? '<span class="cg gap">Khách không đến</span>' : huy ? '<span class="cg gap">Đã huỷ</span>' : '') +
      (vuot ? '<span class="cg gap">Vượt chỗ ' + vuot.da + '/' + vuot.g.toiDa + '</span>' : '') +
      (!huy && td.quaGio.length ? '<span class="cg gap">' + td.quaGio.length + ' việc quá giờ</span>' : '') +
      (!huy && b.ngay <= hn() && td.tong ? '<span class="cg ok">Team làm ' + td.xong + '/' + td.tong + '</span>' : '') +
      (chuaThu(b) ? '<span class="cg gap">Chưa thu tiền</span>' : b.ngay >= L.congNgay(hn(), -1) ? chipTt(b) : '') +
      (!huy && (b.anUong || b.sucKhoe) ? '<span class="cg vua">Lưu ý ' + [b.anUong && 'ăn uống', b.sucKhoe && 'sức khoẻ'].filter(Boolean).join(' · ') + '</span>' : '');
    return '<button type="button" class="the gon mr-the' + (huy ? ' huy' : '') + '" data-mr-mo="' + esc(b.ma) + '"><div class="hang1">' + NaiaUI.avt(b.ten) +
      '<span class="ten">' + esc(b.ten) + '</span><span class="pax">' + (+b.pax || 1) + ' khách</span></div>' +
      '<div class="mr-phu">' + (hienGoi ? '<b>' + esc(b.bd + '–' + b.kt) + '</b> ' + esc(b.tenGoi) + ' · ' : '') + esc(b.nguon || '') + '</div>' + (chip ? '<div class="chip-gon">' + chip + '</div>' : '') + '</button>';
  }
  function dauNgay(ngay, ds) {
    const d = tuIso(ngay), con = Math.round((d - tuIso(hn())) / 86400000);
    const khach = ds.filter((b) => b.tt !== 'Huỷ' && b.tt !== KD).reduce((s, b) => s + (+b.pax || 1), 0);
    return '<div class="dau-ngay"><div class="lich-nho"><b>' + d.getDate() + '</b><span>' + THU[d.getDay()] + '</span></div><div><div class="ten-ngay-dai">' + ngayDayDu(ngay) + '</div>' +
      '<div class="phu"><span class="dem-nguoc">' + (con === 1 ? 'Ngày mai' : con > 1 ? 'Còn ' + con + ' ngày' : con === -1 ? 'Hôm qua' : -con + ' ngày trước') + '</span> · ' +
      ds.length + ' booking · ' + khach + ' khách</div></div></div>';
  }
  function htmlQl() {
    if (!dl) {
      if (loi === 'chua_noi') return '<div class="o-khung mr-trong"><h3>Chưa nối file Mini-retreat</h3><p>Mở Apps Script của file Retreat, dán ID file "Naia Mini-retreat" vào dòng <b>MINI_ID_MOI</b> trong tệp Mini rồi chạy <b>datFileMini</b>. Xem HUONG_DAN.md.</p></div>';
      if (loi === 'cu') return '<div class="o-khung mr-trong"><h3>Apps Script chưa có phần Mini-retreat</h3><p>Dán Code.gs mới và thêm tệp Mini.gs vào Apps Script, rồi Triển khai → Phiên bản mới.</p></div>';
      if (loi) return '<p class="bao bao-loi">' + esc(loi) + '</p>';
      return NaiaUI.khungTai();
    }
    const h = hn();
    const cxl = viecCanXuLy(dl);
    const bks = dl.booking || [];
    const homNay = bks.filter((b) => b.ngay === h);
    const toi = bks.filter((b) => b.ngay > h).sort((a, b) => a.ngay.localeCompare(b.ngay) || a.bd.localeCompare(b.bd) || a.ten.localeCompare(b.ten));
    const qua = bks.filter((b) => b.ngay < h && b.ngay >= L.congNgay(h, -7)).sort((a, b) => b.ngay.localeCompare(a.ngay));
    const tuan = toi.filter((b) => b.tt !== 'Huỷ' && b.ngay <= L.congNgay(h, 7));
    const viecHn = homNay.filter((b) => b.tt !== 'Huỷ' && b.tt !== KD).reduce((t, b) => { const x = tienDo(dl, b.ma); t.x += x.xong; t.n += x.tong; return t; }, { x: 0, n: 0 });
    let html = loi ? '<p class="bao bao-loi">' + esc(loi) + ' Đang hiện bản tải trước.</p>' : '';
    if (cxl.length) html += '<section class="can-xu-ly"><h2>Cần xử lý <span>' + cxl.length + '</span></h2>' + cxl.map(dongCxl).join('') + '</section>';
    html += '<p class="tong-gon"><b>' + conHieuLuc({ booking: homNay }).length + '</b> booking hôm nay · <b>' +
      conHieuLuc({ booking: homNay }).reduce((s, b) => s + (+b.pax || 1), 0) + '</b> khách · <b>' + tuan.length + '</b> booking 7 ngày tới</p>';
    html += '<div class="dau-nhom"><h2 class="nhom">Hôm nay</h2>' + (viecHn.n ? '<span class="dp-dem">' + NaiaUI.vong(viecHn.x, viecHn.n, 22) + viecHn.x + '/' + viecHn.n + ' việc xong</span>' : '') + '</div>';
    if (!homNay.length) html += '<p class="trong">Hôm nay không có booking Mini-retreat.</p>';
    const theoGoi = {};
    homNay.forEach((b) => { (theoGoi[b.goi] = theoGoi[b.goi] || []).push(b); });
    Object.keys(theoGoi).sort((a, b) => theoGoi[a][0].bd.localeCompare(theoGoi[b][0].bd)).forEach((id) => {
      const ds = theoGoi[id], g = goiCua(dl, id) || { nhom: ds[0].nhom, ten: ds[0].tenGoi, bd: ds[0].bd, kt: ds[0].kt, toiDa: 0 };
      const da = daDat(dl, id, h), lop = g.toiDa && da > g.toiDa ? 'gap' : g.toiDa && da === g.toiDa ? 'vua' : 'ok';
      html += '<div class="mr-khung"><div><b>' + esc(g.bd + ' – ' + g.kt) + '</b><span class="ph">' + esc(g.nhom + ' · ' + g.ten) + '</span></div>' +
        (g.toiDa ? '<span class="cg ' + lop + '">' + da + '/' + g.toiDa + ' khách</span>' : '') + '</div>' + ds.map((b) => theBk(b, false)).join('');
    });
    if (window.NaiaVc) html += window.NaiaVc.khung(bks.filter((b) => daXongMr(b) && b.ngay >= L.congNgay(h, -7)).sort((a, b) => b.ngay.localeCompare(a.ngay) || b.kt.localeCompare(a.kt))
      .map((b) => ({ ma: b.ma, ten: b.ten, loai: 'MR', phu: 'Xong ' + window.NaiaVc.veLuc(b.ngay) + ' · ' + b.tenGoi + ' · ' + (+b.pax || 1) + ' khách' })));
    html += '<h2 class="nhom">Sắp tới</h2>';
    if (!toi.length) html += '<p class="trong">Chưa có booking sắp tới. Bấm + ở trên để thêm.</p>';
    let ngay = '';
    toi.forEach((b) => {
      if (b.ngay !== ngay) { ngay = b.ngay; html += dauNgay(ngay, toi.filter((x) => x.ngay === ngay)); }
      html += theBk(b, true);
    });
    if (qua.length) html += '<details class="gap-lai mr-qua"><summary>7 ngày qua (' + qua.length + ' booking)</summary>' + qua.map((b) => theBk(b, true)).join('') + '</details>';
    return html;
  }
  function htmlGoi() {
    if (!dl) return htmlQl();
    const nhom = [];
    (dl.goi || []).forEach((g) => { let n = nhom.find((x) => x.ten === g.nhom); if (!n) nhom.push(n = { ten: g.nhom, ds: [] }); n.ds.push(g); });
    const h = hn();
    return '' +
      '<p class="mr-ghi">Gói, giờ và dịch vụ con sửa trong Google Sheet Mini-retreat, tab <b>Gói</b>. Sửa xong bấm tải lại ở trên.</p>' +
      (!nhom.length ? '<p class="trong">Tab Gói chưa có gói nào.</p>' : '') +
      nhom.map((n) => '<div class="mr-nhom"><span>' + esc(n.ten) + '</span><span>tối đa ' + (n.ds[0].toiDa || '?') + ' khách / khung</span></div>' +
        n.ds.map((g) => {
          const so = conHieuLuc(dl).filter((b) => b.goi === g.id && b.ngay >= h).length;
          return '<div class="the mr-goi-the' + (g.ban ? '' : ' huy') + '"><div class="hang1"><span class="ten">' + esc(g.ten) + '</span>' + (g.ban ? '' : '<span class="pax">Ngừng bán</span>') + '</div>' +
            '<div class="mr-gio"><b>' + esc(g.bd + ' – ' + g.kt) + '</b> <span>· ' + so + ' booking sắp tới</span></div>' + dsDv(g.dv) + '</div>';
        }).join('')).join('');
  }
  function dsDv(dv, viec) {
    return '<ul class="mr-dv">' + dv.map((d) => {
      const x = viec ? viec.find((v) => v.hd === d.ten && v.gio === d.gio) || d : d;
      const tt = !viec ? '' : x.tt === 'Đã làm' ? '<span class="x">' + NaiaIc.dung + '' + esc(String(x.xongLuc || '').slice(-5)) + '</span>'
        : x.tt === 'Huỷ' ? '<span class="x cho">Huỷ</span>' : L.chuaXongQuaGio(x) ? '<span class="x tre">Quá giờ</span>' : '<span class="x cho">Chưa làm</span>';
      return '<li><span class="g">' + esc(d.gio + (d.den ? '–' + d.den : '')) + '</span><span>' + esc(d.ten || d.hd) + '<br><span class="t">' + esc(TEN_TEAM[d.team] || '') + '</span></span>' + tt + '</li>';
    }).join('') + '</ul>';
  }

  // ---------- Hộp chi tiết booking ----------
  function hop(id, html) {
    let h = document.getElementById(id);
    if (!h) { h = document.createElement('dialog'); h.id = id; h.className = 'hop mr-hop'; document.body.append(h); }
    h.innerHTML = html;
    return h;
  }
  function moChiTiet(ma) {
    const b = (dl.booking || []).find((x) => x.ma === ma);
    if (!b) return;
    const viec = viecCua(dl, ma), td = L.tienDo(viec), huy = b.tt === 'Huỷ', kd = b.tt === KD;
    const bls = L.blTheoViec((dl.binhLuan || []).filter((x) => x.ma === ma));
    const sk = [['Ăn uống (Bếp)', b.anUong], ['Sức khoẻ (Spa, Yoga)', b.sucKhoe]].filter((r) => r[1]);
    const rm = [['Remark Spa', b.rmSpa], ['Remark Bếp', b.rmBep], ['Remark Lễ tân', b.rmLt], ['Ghi chú', b.ghiChu]].filter((r) => r[1]);
    // Bình luận mới của booking này = đã xem.
    const lon = (dl.binhLuan || []).filter((x) => x.ma === ma).map((x) => x.id).sort().pop();
    if (lon && lon > mocBl()) localStorage.setItem(KHOA_BL_XEM, lon);
    const h = hop('hop-mr-ct', '<form method="dialog"><div class="sheet-dau"><b>' + esc(b.ten) + '</b><button class="sheet-xong" type="submit">Xong</button></div>' +
      '<div class="chip-gon">' + (huy ? '<span class="cg gap">Đã huỷ</span>' : kd ? '<span class="cg gap">Khách không đến</span>' : td.tong ? '<span class="cg ok">Team làm ' + td.xong + '/' + td.tong + '</span>' : '') +
      (chuaThu(b) ? '<span class="cg gap">Chưa thu tiền</span>' : chipTt(b)) +
      '<span class="cg">' + esc(b.nguon) + '</span><span class="cg">' + (+b.pax || 1) + ' khách</span><span class="cg">' + esc(b.ma) + '</span></div>' +
      (kd ? '<div class="mr-thu-dong"><span>Lễ tân đã báo khách không đến, các việc còn lại đã dừng.</span><button type="button" class="mr-ghi-mon" data-mr-kd="0">Khách đã đến</button></div>'
        : !huy && toiGio(b) && b.ngay >= L.congNgay(hn(), -1) ? '<div class="mr-thu-dong"><span>Khách không đến?</span><button type="button" class="mr-ghi-mon mr-nut-thu" data-mr-kd="1">Khách không đến</button></div>' : '') +
      (!huy && !kd && (b.thanhToan === TRA_SAU || b.thanhToan === DA_THU) ? '<div class="mr-thu-dong"><span>' + (b.thanhToan === DA_THU ? 'Đã thu tại Naia' + (b.ghiThu ? ' · ' + esc(b.ghiThu) : '') : 'Khách trả khi đến, chưa thu') + '</span>' +
        '<button type="button" class="mr-ghi-mon" data-mr-thu="' + (b.thanhToan === DA_THU ? '0' : '1') + '">' + (b.thanhToan === DA_THU ? 'Bỏ đã thu' : 'Đã thu') + '</button></div>' : '') +
      '<p class="mr-ghi" style="margin:8px 0 0"><b class="mr-dam">' + esc(ngayDayDu(b.ngay) + ' · ' + b.bd + '–' + b.kt) + '</b><br>' + esc(b.nhom + ' · ' + b.tenGoi) + '</p>' +
      '<ul class="mr-dv">' + viec.map((x) => {
        const tt = x.tt === 'Đã làm' ? '<span class="x">' + NaiaIc.dung + '' + esc(String(x.xongLuc || '').slice(-5)) + '</span>' : x.tt === 'Huỷ' ? '<span class="x cho">Huỷ</span>' : x.tt === KD ? '<span class="x cho">Không đến</span>'
          : L.chuaXongQuaGio(x) ? '<span class="x tre">Quá giờ</span>' : '<span class="x cho">Chưa làm</span>';
        const mon = [x.an, x.uong, x.lieuTrinh, x.dau].filter(Boolean).join(' · ');
        const bl = bls[x.id] || [];
        return '<li><span class="g">' + esc(x.gio + (x.den ? '–' + x.den : '')) + '</span><span>' + esc(x.hd) + '<br><span class="t">' + esc(TEN_TEAM[x.team] || '') + (mon ? ' · ' + esc(mon) : '') + '</span>' +
          bl.map((c) => '<span class="mr-bl ic-bl"><b>' + esc(c.nguoi) + ' (' + esc(L.BO_PHAN_BL[c.boPhan] || '') + ')</b> ' + esc(c.noiDung) + '</span>').join('') + '</span>' +
          '<span class="mr-cot">' + tt + (huy ? '' : '<button type="button" class="nut-bl-tron mr-bl-nut" data-mr-bl="' + esc(x.id) + '" aria-label="Bình luận cho ' + esc(x.hd) + '">' +
          NaiaIc.bl + '</button>') + '</span></li>';
      }).join('') + '</ul>' +
      sk.map((r) => '<p class="mr-sk"><b>' + esc(r[0]) + ':</b> ' + esc(r[1]) + '</p>').join('') +
      rm.map((r) => '<p class="mr-rm"><b>' + esc(r[0]) + ':</b> ' + esc(r[1]) + '</p>').join('') +
      (window.NaiaVc && daXongMr(b) ? window.NaiaVc.dong({ ma: b.ma, ten: b.ten, loai: 'MR' }) : '') +
      '<p class="mr-ghi">Nhập bởi ' + esc(b.nguoi || '?') + (b.luc ? ' · ' + esc(b.luc) : '') + '</p>' +
      (huy ? '' : '<div class="hang-nut"><button type="button" class="nut-chinh" data-mr-huy>Huỷ booking</button><button type="button" class="nut-phu" data-mr-sua>Sửa booking</button></div>') +
      '</form>');
    h.querySelector('[data-voucher]')?.addEventListener('click', () => moVoucher(b.ma));
    h.querySelector('[data-mr-sua]')?.addEventListener('click', () => { h.close(); setTimeout(() => moBk(b), 300); });
    h.querySelector('[data-mr-huy]')?.addEventListener('click', async () => {
      if (!(await NaiaHoi.hoi('Huỷ booking ' + b.ten + ' (' + ngayNgan(b.ngay) + ' ' + b.bd + ')? Các team sẽ thấy việc bị huỷ.', { nut: 'Huỷ booking', huy: 'Không', nguy: true }))) return;
      try {
        const kq = await goi({ action: 'miniHuy', ma: b.ma });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không huỷ được.');
        b.tt = 'Huỷ'; viec.forEach((x) => { x.tt = 'Huỷ'; });
        h.close(); veLai();
      } catch (e) { NaiaHoi.bao(e.message); }
    });
    h.querySelector('[data-mr-kd]')?.addEventListener('click', async (e) => {
      const khongDen = e.currentTarget.dataset.mrKd === '1';
      if (khongDen && !(await NaiaHoi.hoi(b.ten + ' không đến? Các việc chưa làm sẽ dừng và Bếp / Spa nhận thông báo.', { nut: 'Khách không đến', huy: 'Không', nguy: true }))) return;
      try {
        const kq = await goi({ action: 'miniKhongDen', ma: b.ma, khongDen, nguoi: localStorage.getItem('naia_ten') || 'Quản lý' });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        Object.assign(b, kq.booking);
        (kq.viec || []).forEach((v) => { const x = (dl.viec || []).find((d) => d.id === v.id); if (x) Object.assign(x, v); });
        moChiTiet(ma); veLai();
      } catch (er) { NaiaHoi.bao(er.message); }
    });
    h.querySelector('[data-mr-thu]')?.addEventListener('click', async (e) => {
      const thu = e.currentTarget.dataset.mrThu === '1';
      if (!thu && !(await NaiaHoi.hoi('Bỏ đánh dấu đã thu tiền của ' + b.ten + '?', { nut: 'Bỏ đã thu' }))) return;
      try {
        const kq = await goi({ action: 'miniThu', ma: b.ma, thu, nguoi: localStorage.getItem('naia_ten') || 'Quản lý' });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        Object.assign(b, { thanhToan: kq.booking.thanhToan, ghiThu: kq.booking.ghiThu });
        moChiTiet(ma); veLai();
      } catch (er) { NaiaHoi.bao(er.message); }
    });
    h.querySelectorAll('[data-mr-bl]').forEach((n) => n.addEventListener('click', async () => {
      const x = viec.find((v) => v.id === n.dataset.mrBl);
      const noiDung = await NaiaHoi.nhap('Bình luận cho ' + x.hd + ' (' + x.gio + ')', '', { nut: 'Gửi' });
      if (!noiDung || !noiDung.trim()) return;
      let nguoi = localStorage.getItem('naia_ten') || '';
      if (!nguoi) { nguoi = ((await NaiaHoi.nhap('Tên bạn (để team biết ai viết)', '', { autocomplete: 'name' })) || '').trim(); if (!nguoi) return; localStorage.setItem('naia_ten', nguoi.slice(0, 40)); }
      try {
        const kq = await goi({ action: 'miniBl', idViec: x.id, noiDung: noiDung.trim(), nguoi });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không gửi được.');
        (dl.binhLuan = dl.binhLuan || []).push(kq.binhLuan);
        moChiTiet(ma);
      } catch (e) { NaiaHoi.bao(e.message); }
    }));
    if (!h.open) h.showModal();
  }

  // ---------- Hộp thêm / sửa booking ----------
  let dangSua = null;
  function moBk(b) {
    if (!dl) return;
    dangSua = b || null;
    const v = b || { ngay: L.congNgay(hn(), 1), pax: 1, nguon: 'Website', ten: '', rmSpa: '', rmBep: '', rmLt: '', ghiChu: '', goi: '', thanhToan: '', anUong: '', sucKhoe: '' };
    const goiY = (id, ds) => '<div class="mr-goi-y" data-cho="' + id + '">' + ds.map((t) => '<button type="button" data-them="' + esc(t) + '">' + esc(t) + '</button>').join('') + '</div>';
    const dsTt = v.thanhToan === DA_THU ? [TRA_TRUOC, TRA_SAU, DA_THU] : [TRA_TRUOC, TRA_SAU];
    const h = hop('hop-mr-bk', '<form id="f-mr-bk" novalidate><h3>' + (b ? 'Sửa booking ' + esc(b.ma) : 'Thêm booking Mini-retreat') + '</h3>' +
      '<label class="truong">Tên khách<input id="mr-ten" autocomplete="off" value="' + esc(v.ten) + '" required></label>' +
      '<div class="hai-cot"><label class="truong">Ngày<input id="mr-ngay" type="date" value="' + esc(v.ngay) + '" required></label>' +
      '<label class="truong">Số khách<input id="mr-pax" type="number" inputmode="numeric" min="1" max="99" value="' + esc(v.pax) + '"></label></div>' +
      '<div class="truong" id="mr-nhan-goi">Gói</div><div class="mr-goi" id="mr-goi" role="radiogroup" aria-labelledby="mr-nhan-goi"></div>' +
      '<p class="mr-bao" id="mr-bao" hidden></p>' +
      '<div class="truong" id="mr-nhan-nguon">Nguồn</div><div class="phan-doan" id="mr-nguon" role="radiogroup" aria-labelledby="mr-nhan-nguon">' +
      NGUON.map((n) => '<button type="button" role="radio" aria-checked="' + (n === v.nguon) + '" data-nguon="' + n + '" class="' + (n === v.nguon ? 'chon' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="truong" id="mr-nhan-tt">Thanh toán</div><div class="phan-doan" id="mr-tt" role="radiogroup" aria-labelledby="mr-nhan-tt">' +
      dsTt.map((n) => '<button type="button" role="radio" aria-checked="' + (n === v.thanhToan) + '" data-tt="' + n + '" class="' + (n === v.thanhToan ? 'chon' : '') + '">' + (n === DA_THU ? 'Đã thu' : n) + '</button>').join('') + '</div>' +
      '<label class="truong">Ăn uống · Bếp thấy<input id="mr-an-uong" value="' + esc(v.anUong || '') + '" placeholder="VD: ăn chay, dị ứng đậu phộng…" autocomplete="off"></label>' +
      goiY('mr-an-uong', ['Ăn chay', 'Thuần chay', 'Không gluten', 'Dị ứng hải sản', 'Dị ứng đậu phộng', 'Không sữa']) +
      '<label class="truong">Sức khoẻ · Spa, Yoga thấy<input id="mr-suc-khoe" value="' + esc(v.sucKhoe || '') + '" placeholder="VD: mang thai, đau lưng…" autocomplete="off"></label>' +
      goiY('mr-suc-khoe', ['Mang thai', 'Đau lưng', 'Chấn thương', 'Huyết áp cao', 'Dị ứng tinh dầu', 'Mới phẫu thuật']) +
      '<label class="truong">Remark Spa<input id="mr-rm-spa" value="' + esc(v.rmSpa) + '" placeholder="VD: lực nhẹ, thích dầu không mùi…"></label>' +
      '<label class="truong">Remark Bếp<input id="mr-rm-bep" value="' + esc(v.rmBep) + '" placeholder="VD: thêm trà gừng sau bữa…"></label>' +
      '<label class="truong">Remark Lễ tân<input id="mr-rm-lt" value="' + esc(v.rmLt) + '" placeholder="VD: đến sớm 15 phút…"></label>' +
      '<label class="truong">Ghi chú<textarea id="mr-ghi" rows="2">' + esc(v.ghiChu) + '</textarea></label>' +
      '<p class="loi-hop" id="mr-loi" role="alert"></p>' +
      '<div class="hang-nut"><button type="button" class="nut-chinh" data-mr-dong>Đóng</button><button type="submit" class="nut-phu" id="mr-luu">' + (b ? 'Lưu thay đổi' : 'Lưu booking') + '</button></div></form>');
    let goiChon = v.goi, nguon = v.nguon, thanhToan = dsTt.includes(v.thanhToan) ? v.thanhToan : '';
    const veGoi = () => {
      const ngay = $('#mr-ngay', h).value, pax = Math.max(1, parseInt($('#mr-pax', h).value, 10) || 1);
      const nhom = [];
      (dl.goi || []).filter((g) => g.ban || g.id === goiChon).forEach((g) => { let n = nhom.find((x) => x.ten === g.nhom); if (!n) nhom.push(n = { ten: g.nhom, ds: [] }); n.ds.push(g); });
      $('#mr-goi', h).innerHTML = nhom.map((n) => '<div class="mr-nhom"><span>' + esc(n.ten) + ' · tối đa ' + (n.ds[0].toiDa || '?') + '</span></div>' + n.ds.map((g) => {
        const con = g.toiDa ? g.toiDa - daDat(dl, g.id, ngay, b && b.ma) : 99;
        const lop = con <= 0 ? 'gap' : con < pax ? 'gap' : con <= 2 ? 'vua' : 'ok';
        const chon = g.id === goiChon;
        return '<button type="button" role="radio" aria-checked="' + chon + '" class="mr-lc' + (chon ? ' chon' : '') + (con <= 0 && !chon ? ' het' : '') + '" data-goi="' + esc(g.id) + '">' +
          '<span class="r" aria-hidden="true"></span><span><b>' + esc(g.bd + '–' + g.kt) + '</b> ' + esc(g.ten) + '</span>' +
          (g.toiDa ? '<span class="cg ' + lop + '">' + (con <= 0 ? 'Đầy' : 'Còn ' + con) + '</span>' : '') + '</button>' +
          (chon ? '<div class="mr-xem">' + g.dv.map((d) => '<b>' + esc(d.gio) + '</b> ' + esc(d.ten)).join(' · ') + '</div>' : '');
      }).join('')).join('') || '<p class="trong">Tab Gói chưa có gói nào đang bán.</p>';
      const g = goiCua(dl, goiChon), bao = $('#mr-bao', h);
      const con = g && g.toiDa ? g.toiDa - daDat(dl, g.id, ngay, b && b.ma) : 99;
      bao.hidden = !(g && con < pax);
      if (g && con < pax) bao.textContent = 'Khung ' + g.bd + '–' + g.kt + ' ngày ' + ngayNgan(ngay) + ' ' + (con <= 0 ? 'đã đầy' : 'chỉ còn ' + con + ' chỗ') + ', booking này ' + pax + ' khách. Vẫn lưu được, app sẽ báo ở Cần xử lý.';
    };
    veGoi();
    $('#mr-ngay', h).addEventListener('change', veGoi);
    $('#mr-pax', h).addEventListener('input', veGoi);
    $('#mr-goi', h).addEventListener('click', (e) => { const n = e.target.closest('[data-goi]'); if (n) { goiChon = n.dataset.goi; veGoi(); } });
    $('#mr-nguon', h).addEventListener('click', (e) => {
      const n = e.target.closest('[data-nguon]'); if (!n) return;
      nguon = n.dataset.nguon;
      h.querySelectorAll('[data-nguon]').forEach((x) => { x.classList.toggle('chon', x === n); x.setAttribute('aria-checked', x === n); });
    });
    h.querySelectorAll('.mr-goi-y').forEach((k) => k.addEventListener('click', (e) => {
      const n = e.target.closest('[data-them]'); if (!n) return;
      const o = $('#' + k.dataset.cho, h), cu = o.value.trim();
      if (!cu.toLowerCase().includes(n.dataset.them.toLowerCase())) o.value = cu ? cu + ', ' + n.dataset.them : n.dataset.them;
    }));
    $('#mr-tt', h).addEventListener('click', (e) => {
      const n = e.target.closest('[data-tt]'); if (!n) return;
      thanhToan = n.dataset.tt;
      h.querySelectorAll('[data-tt]').forEach((x) => { x.classList.toggle('chon', x === n); x.setAttribute('aria-checked', x === n); });
    });
    $('[data-mr-dong]', h).addEventListener('click', () => h.close());
    $('#f-mr-bk', h).addEventListener('submit', async (e) => {
      e.preventDefault();
      const loiO = $('#mr-loi', h);
      const bk = { ma: b ? b.ma : '', ten: $('#mr-ten', h).value.trim(), ngay: $('#mr-ngay', h).value, pax: parseInt($('#mr-pax', h).value, 10) || 0, goi: goiChon, nguon, thanhToan,
        anUong: $('#mr-an-uong', h).value.trim(), sucKhoe: $('#mr-suc-khoe', h).value.trim(),
        rmSpa: $('#mr-rm-spa', h).value.trim(), rmBep: $('#mr-rm-bep', h).value.trim(), rmLt: $('#mr-rm-lt', h).value.trim(), ghiChu: $('#mr-ghi', h).value.trim() };
      if (!bk.ten) { loiO.textContent = 'Ghi tên khách.'; $('#mr-ten', h).focus(); return; }
      if (!bk.ngay) { loiO.textContent = 'Chọn ngày.'; return; }
      if (bk.pax < 1 || bk.pax > 99) { loiO.textContent = 'Số khách từ 1 đến 99.'; return; }
      if (!bk.goi) { loiO.textContent = 'Chọn 1 gói.'; return; }
      if (!bk.thanhToan) { loiO.textContent = 'Chọn thanh toán: Đã trả trước hoặc Trả khi đến.'; return; }
      if (b && b.ngay === bk.ngay && b.goi === bk.goi ? false : b && viecCua(dl, b.ma).some((x) => x.tt === 'Đã làm')) {
        if (!(await NaiaHoi.hoi('Đổi ngày hoặc đổi gói sẽ tạo lại việc cho team, các dấu "Đã làm" của booking này sẽ mất. Tiếp tục?', { nut: 'Tiếp tục' }))) return;
      }
      let nguoi = localStorage.getItem('naia_ten') || '';
      if (!nguoi) { nguoi = ((await NaiaHoi.nhap('Tên bạn (ghi vào cột Người nhập)', '', { autocomplete: 'name' })) || '').trim(); if (!nguoi) return; localStorage.setItem('naia_ten', nguoi.slice(0, 40)); }
      const nut = $('#mr-luu', h); nut.disabled = true; nut.textContent = 'Đang lưu…'; loiO.textContent = '';
      try {
        const kq = await goi({ action: 'miniLuu', booking: bk, nguoi });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        h.close();
        await taiQl(); veLai();
      } catch (er) { loiO.textContent = er.message; nut.disabled = false; nut.textContent = b ? 'Lưu thay đổi' : 'Lưu booking'; }
    });
    h.showModal();
  }

  // Gắn sự kiện sau khi app Quản lý vẽ màn Mini-retreat.
  function ganQl(nd, ve) {
    veLai = ve;
    nd.querySelectorAll('[data-voucher]').forEach((n) => n.addEventListener('click', () => moVoucher(n.dataset.voucher)));
    nd.querySelectorAll('[data-mr-mo]').forEach((n) => {
      n.addEventListener('click', () => moChiTiet(n.dataset.mrMo));
      if (n.getAttribute('role') === 'button') n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); moChiTiet(n.dataset.mrMo); } });
    });
  }

  // ---------- App Vận hành ----------
  // Đổi dữ liệu Mini-retreat thành dòng giống "Lịch thực tế" của Retreat để van_hanh.js vẽ chung dòng thời gian.
  // Thêm 1 dòng team 'khach' / booking chứa Remark theo team (để nhãn đỏ dị ứng, khung Remark chạy như Retreat).
  // 1 việc Mini → 1 dòng giống Lịch thực tế. Việc "Không đến" hiện như việc huỷ (tt 'Huỷ' + khongDen) để van_hanh.js gom vào phần đã xong.
  // dau = việc đầu tiên của booking: mang dòng thanh toán + thông tin booking cho nút Khách không đến / Số khách (chỉ Lễ tân).
  function dongViec(x, b, dau) {
    return Object.assign({}, x, { phong: 'Mini-retreat', ghiChu: '', thayDoi: '', suaLuc: '', suaBoi: '', mini: true, nhom: b ? b.nhom : '', khung: b ? b.bd + '–' + b.kt : '',
      tt: x.tt === KD ? 'Huỷ' : x.tt, khongDen: x.tt === KD,
      ttoan: dau ? { ma: b.ma, tt: b.thanhToan || '', ghi: b.ghiThu || '' } : null,
      mrBk: dau ? { ma: b.ma, ten: b.ten, ngay: b.ngay, bd: b.bd, pax: +b.pax || 1, kd: b.tt === KD } : null });
  }
  function dongVh(d) {
    if (!d || !d.booking) return [];
    const bk = {}; d.booking.forEach((b) => { bk[b.ma] = b; });
    const dong = [];
    d.booking.forEach((b) => {
      // "Ăn uống:" → Bếp, "Sức khoẻ:" → Spa + lớp Yoga (NaiaLich.luuYTeam / canhBaoKhach), Lễ tân thấy hết.
      const tt = [b.anUong && 'Ăn uống: ' + b.anUong, b.sucKhoe && 'Sức khoẻ: ' + b.sucKhoe, b.rmSpa && 'Remark Spa: ' + b.rmSpa, b.rmBep && 'Remark Bếp: ' + b.rmBep, b.rmLt && 'Remark Lễ tân: ' + b.rmLt, b.ghiChu && 'Ghi chú: ' + b.ghiChu].filter(Boolean).join('\n');
      dong.push({ id: b.ma + '-k', ma: b.ma, khach: b.ten, pax: b.pax, phong: 'Mini-retreat', ngay: b.ngay, gio: '', hd: 'Thông tin khách', team: 'khach', tt: '', ghiChu: tt, mini: true });
    });
    // (xem dongViec) Dòng thanh toán (chỉ Lễ tân thấy) gắn vào việc đầu tiên của booking, ưu tiên việc của Lễ tân (Welcome).
    const dau = {};
    (d.viec || []).filter((x) => x.tt !== 'Huỷ' || (bk[x.ma] && bk[x.ma].tt === KD)).slice().sort((a, b) => (a.gio || '').localeCompare(b.gio || '')).forEach((x) => {
      const c = dau[x.ma];
      if (!c || (c.team !== 'le_tan' && x.team === 'le_tan')) dau[x.ma] = x;
    });
    (d.viec || []).forEach((x) => { const b = bk[x.ma]; dong.push(dongViec(x, b, b && dau[x.ma] === x)); });
    return dong;
  }
  async function taiVh(khoaPin) {
    try {
      const kq = await goi({ action: 'miniDoc', khoaPin });
      return kq && kq.ok && kq.goi ? kq : null;   // chưa nối file / Code.gs cũ: bỏ qua, app Vận hành chạy như cũ
    } catch (e) { return null; }
  }
  // Dòng thanh toán trên thẻ việc của Lễ tân (van_hanh.js gọi).
  function htmlThuVh(t) {
    if (!t) return '';
    if (t.tt === TRA_TRUOC) return '<div class="mr-tt ok">Khách đã trả trước</div>';
    if (t.tt === DA_THU) return '<button type="button" class="mr-tt ok" data-mr-thu-bo="' + esc(t.ma) + '" aria-label="Đã thu tiền. Bấm để bỏ">Đã thu tiền' + (t.ghi ? ' · ' + esc(t.ghi.replace(/^\d{2}\/\d{2}\/\d{4} /, '')) : '') + '</button>';
    if (t.tt === TRA_SAU) return '<div class="mr-tt can-thu">Thu tiền khi khách đến</div><button type="button" class="mr-ghi-mon mr-nut-thu" data-mr-thu="' + esc(t.ma) + '">Đã thu</button>';
    return '<div class="mr-tt chua">Chưa ghi thanh toán · hỏi Quản lý</div>';
  }
  // Nút của Lễ tân trên việc đầu tiên: Khách không đến (từ giờ bắt đầu) / Khách đã đến, Số khách.
  function htmlBkVh(m) {
    if (!m) return '';
    if (m.kd) return '<div class="mr-tt can-thu">Khách không đến</div><div class="mr-hang-nut"><button type="button" class="mr-ghi-mon" data-mr-kd-vh="' + esc(m.ma) + '" data-kd="0">Khách đã đến</button></div>';
    return '<div class="mr-hang-nut">' + (toiGio(m) ? '<button type="button" class="mr-ghi-mon mr-nut-thu" data-mr-kd-vh="' + esc(m.ma) + '" data-kd="1">Khách không đến</button>' : '') +
      '<button type="button" class="mr-ghi-mon" data-mr-pax="' + esc(m.ma) + '" aria-label="Sửa số khách, đang ' + m.pax + '">' + m.pax + ' khách · Sửa</button></div>';
  }
  // Thay các dòng Mini của 1 booking trong dữ liệu app Vận hành bằng kết quả mới (booking + viec từ Apps Script).
  function thayVh(dong, kq) {
    const ma = kq.booking.ma, cu = dong.filter((d) => d.mini && d.ma === ma && d.team !== 'khach');
    const moi = dongVh({ booking: [kq.booking], viec: kq.viec || [] }).filter((d) => d.team !== 'khach');
    return dong.filter((d) => !cu.includes(d)).concat(moi);
  }
  async function khongDenVh(m, khongDen, khoaPin, nguoi, xong) {
    if (khongDen && !(await NaiaHoi.hoi(m.ten + ' không đến? Các việc chưa làm sẽ dừng, Bếp / Spa nhận thông báo.', { nut: 'Khách không đến', huy: 'Không', nguy: true }))) return;
    try {
      const kq = await goi({ action: 'miniKhongDen', ma: m.ma, khongDen, nguoi, khoaPin });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      xong(kq);
    } catch (e) { NaiaHoi.bao('Lỗi: ' + e.message); }
  }
  async function paxVh(m, khoaPin, xong) {
    const t = await NaiaHoi.nhap('Số khách của ' + m.ten + ' (đang ' + m.pax + ')', String(m.pax), { inputmode: 'numeric', nut: 'Lưu' });
    if (t == null || !String(t).trim()) return;
    const pax = parseInt(t, 10);
    if (!(pax >= 1 && pax <= 99)) return NaiaHoi.bao('Số khách từ 1 đến 99.');
    if (pax === m.pax) return;
    try {
      const kq = await goi({ action: 'miniSuaKhach', ma: m.ma, pax, khoaPin });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      xong(kq);
    } catch (e) { NaiaHoi.bao('Lỗi: ' + e.message); }
  }
  // Hộp sửa giờ 1 việc (khách đến muộn). xong(viec) khi lưu.
  function moSuaGio(x, khoaPin, xong) {
    const h = hop('hop-mr-gio', '<form id="f-mr-gio"><h3>Sửa giờ: ' + esc(x.hd) + '</h3><p class="chu-mo" style="margin:0 0 8px">' + esc(x.khach + ' · ' + ngayNgan(x.ngay)) + '. Team ' + esc(L.thongTinTeam(x.team === 'yoga' ? 'le_tan' : x.team).ten) + ' nhận thông báo giờ mới.</p>' +
      '<div class="hai-cot"><label class="truong">Bắt đầu<input id="mr-gio" type="time" value="' + esc(x.gio) + '" required></label>' +
      '<label class="truong">Kết thúc<input id="mr-den" type="time" value="' + esc(x.den || '') + '"></label></div>' +
      '<p class="loi-hop" id="mr-gio-loi" role="alert"></p><div class="hang-nut"><button type="button" class="nut-chinh" data-mr-dong>Đóng</button><button type="submit" class="nut-phu" id="mr-gio-luu">Lưu giờ</button></div></form>');
    $('[data-mr-dong]', h).addEventListener('click', () => h.close());
    $('#f-mr-gio', h).addEventListener('submit', async (e) => {
      e.preventDefault();
      const gio = $('#mr-gio', h).value, den = $('#mr-den', h).value, loiO = $('#mr-gio-loi', h);
      if (!gio) { loiO.textContent = 'Chọn giờ bắt đầu.'; return; }
      if (den && den <= gio) { loiO.textContent = 'Giờ kết thúc phải sau giờ bắt đầu.'; return; }
      const nut = $('#mr-gio-luu', h); nut.disabled = true; nut.textContent = 'Đang lưu…';
      try {
        const kq = await goi({ action: 'miniSuaViec', id: x.id, gio, den, khoaPin });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        h.close(); xong(kq.viec);
      } catch (er) { loiO.textContent = er.message; nut.disabled = false; nut.textContent = 'Lưu giờ'; }
    });
    h.showModal();
  }
  // Lễ tân bấm Đã thu / bỏ. xong(booking) để cập nhật dữ liệu.
  async function thuVh(ma, thu, khoaPin, nguoi, xong) {
    if (!thu && !(await NaiaHoi.hoi('Bỏ đánh dấu đã thu tiền?', { nut: 'Bỏ đã thu' }))) return;
    try {
      const kq = await goi({ action: 'miniThu', ma, thu, nguoi, khoaPin });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      xong(kq.booking);
    } catch (e) { NaiaHoi.bao('Lỗi: ' + e.message); }
  }
  // Hộp ghi món (Bếp) / liệu trình (Spa) cho 1 việc Mini-retreat.
  function moSuaViec(x, khoaPin, xong) {
    const bep = x.team === 'bep';
    const o = (id, nhan, gt, goiY) => '<label class="truong">' + nhan + '<input id="' + id + '" value="' + esc(gt || '') + '" placeholder="' + goiY + '" autocomplete="off"></label>';
    const h = hop('hop-mr-sua', '<form id="f-mr-sua"><h3>' + esc((x.gio ? x.gio + ' ' : '') + x.hd) + '</h3><p class="chu-mo" style="margin:0 0 8px">' + esc(x.khach + ' · ' + x.pax + ' khách · ' + ngayNgan(x.ngay)) + '</p>' +
      (bep ? o('mr-an', 'Món ăn', x.an, 'VD: 2 Avocado toast…') + o('mr-uong', 'Đồ uống', x.uong, 'VD: 2 Cà phê muối…')
        : o('mr-lt', 'Liệu trình', x.lieuTrinh, 'VD: Naia Signature, lực nhẹ…') + o('mr-dau', 'Dầu massage', x.dau, 'VD: Green Scent…')) +
      '<p class="loi-hop" id="mr-sua-loi" role="alert"></p><div class="hang-nut"><button type="button" class="nut-chinh" data-mr-dong>Đóng</button><button type="submit" class="nut-phu" id="mr-sua-luu">Lưu</button></div></form>');
    $('[data-mr-dong]', h).addEventListener('click', () => h.close());
    $('#f-mr-sua', h).addEventListener('submit', async (e) => {
      e.preventDefault();
      const lenh = Object.assign({ action: 'miniSuaViec', id: x.id, khoaPin }, bep ? { an: $('#mr-an', h).value.trim(), uong: $('#mr-uong', h).value.trim() }
        : { lieuTrinh: $('#mr-lt', h).value.trim(), dau: $('#mr-dau', h).value.trim() });
      const nut = $('#mr-sua-luu', h); nut.disabled = true; nut.textContent = 'Đang lưu…';
      try {
        const kq = await goi(lenh);
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        h.close(); xong(kq.viec);
      } catch (er) { $('#mr-sua-loi', h).textContent = er.message; nut.disabled = false; nut.textContent = 'Lưu'; }
    });
    h.showModal();
    setTimeout(() => { const i = h.querySelector('input'); if (i) i.focus(); }, 60);
  }

  // ---------- Báo cáo tháng (app.js vẽ, veBaoCaoMini) ----------
  const bc = {};   // thang → { dl } | { loi } | { dang: true }
  // Trả bản đang có ({ dl } | { loi } | { dang }); tải lại khi chưa có hoặc cũ hơn 2 phút, xong thì gọi xong() để vẽ lại.
  function baoCao(thang, xong) {
    const c = bc[thang];
    if (c && (c.dang || Date.now() - c.luc < 120000)) return c;
    bc[thang] = Object.assign({}, c, { dang: true });
    goi({ action: 'miniBaoCao', thang }).then((kq) => {
      if (kq && kq.ok && kq.booking) bc[thang] = { dl: kq, luc: Date.now() };
      else bc[thang] = { loi: kq && kq.loi === 'chua_noi' ? 'chua_noi' : kq && kq.loi === 'sai_lenh' ? 'cu' : (kq && kq.thongBao) || 'Không tải được báo cáo.', luc: Date.now() };
    }).catch((e) => { bc[thang] = { loi: 'Không tải được báo cáo: ' + e.message, luc: Date.now() }; }).then(() => { if (xong) xong(); });
    return bc[thang];
  }

  window.NaiaMini = {
    moChiTiet,
    baoCao,
    goi, taiQl, htmlQl, htmlGoi, ganQl, moBk, soCanXuLy, coDuLieu: () => !!dl, dangTai: () => dangTai,
    taiVh, dongVh, moSuaViec, htmlThuVh, thuVh, htmlBkVh, khongDenVh, paxVh, thayVh, moSuaGio,
  };
})();
