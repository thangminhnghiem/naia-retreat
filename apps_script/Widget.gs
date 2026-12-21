// ---------- Widget iPhone "Cần xử lý" (21/12) ----------
// Widget (app Claude trên iPhone của Thắng) gọi GET /exec?widget=1, KHÔNG có PIN (widget không được chứa PIN).
// Vì vậy chỉ gửi SỐ ĐẾM từng loại việc, KHÔNG gửi tên khách, phòng, giờ hay tiền.
// Cùng quy tắc với khung "Cần xử lý" của app Quản lý (app.js veSapToi, mini.js viecCanXuLy), trừ "bình luận chưa xem"
// (mốc "đã xem" nằm trong máy, server không biết).
// Đặt file này CÙNG dự án Apps Script với Code.gs + Mini.gs. doGet (Code.gs) chuyển ?widget=1 sang widgetDoc_.

function widgetDoc_() {
  const hn = homNayIso_(), mai = congNgay_(hn, 1), tz = Session.getScriptTimeZone();
  const gioNay = Number(Utilities.formatDate(new Date(), tz, 'H'));
  const phutNay = gioNay * 60 + Number(Utilities.formatDate(new Date(), tz, 'm'));
  const phut = function (g) { const p = String(g || '').split(':'); return p.length === 2 ? +p[0] * 60 + +p[1] : null; };
  const ds = [];
  const them = function (muc, n, tieu, nhom) { if (n) ds.push({ muc: muc, n: n, tieu: tieu, nhom: nhom }); };

  // ----- Retreat -----
  const bang = docBangBooking_();
  if (bang.loi) return bang;
  const itin = mucLucItin_(), lich = demLich_();
  const bk = bang.ds.filter(function (x) { return x.vao && x.ra && !laHuy_(x); });
  // Việc quá giờ mà team chưa bấm "Đã làm" (giống NaiaLich.chuaXongQuaGio).
  const quaGio = function (v) {
    if (!v || v.team === 'khach' || v.team === 'ngoai' || v.tt === 'Huỷ' || v.tt === 'Không đến' || v.tt === 'Đã làm') return false;
    if (v.ngay < hn) return true;
    if (v.ngay > hn) return false;
    const bd = phut(v.gio), kt = phut(v.den);
    return bd != null && phutNay > (kt != null && kt > bd ? kt : bd + 60) + 15;
  };
  const dangO = bk.filter(function (x) { return x.vao <= mai && x.ra >= hn; });   // canChot
  them('gap', dangO.filter(function (x) { return lich.dem[x.ma]; })
    .reduce(function (s, x) { return s + (lich.viec[x.ma] || []).filter(quaGio).length; }, 0), 'việc quá giờ, team chưa bấm Đã làm', 'Retreat');

  // Đưa đón: chuyến qua giờ 60 phút chưa xong (7 ngày gần đây), chuyến 48 giờ tới chưa báo tài xế, khách đi mai chưa có xe tiễn.
  const xe = docDuaDon_(congNgay_(hn, -7), congNgay_(hn, 2));
  them('gap', xe.filter(function (x) {
    if (x.tt === 'Xong' || x.tt === 'Huỷ' || x.ngay > hn) return false;
    return x.ngay < hn || (phut(x.gio) != null && phutNay > phut(x.gio) + 60);
  }).length, 'chuyến xe qua giờ, chưa bấm xong', 'Retreat');
  const chuaBao = xe.filter(function (x) { return x.tt === 'Chưa báo' && x.ngay >= hn; });
  them(chuaBao.some(function (x) { return x.ngay <= mai; }) ? 'gap' : 'vua', chuaBao.length, 'chuyến xe 48 giờ tới chưa báo tài xế', 'Retreat');
  them('vua', bk.filter(function (k) {
    return k.ra === mai && !xe.some(function (x) { return x.loai === 'Tiễn' && (x.ma === k.ma || String(x.ma).indexOf('|' + k.ten) >= 0); });
  }).length, 'khách đi mai chưa có xe tiễn', 'Retreat');

  // Dọn phòng hôm nay.
  const luu = {};
  docDonPhong_(hn, hn).forEach(function (x) { luu[x.id] = x; });
  const dp = donPhongMai_(hn).map(function (x) { const l = luu[x.loai + '|' + x.ma + '|' + hn] || {}; return Object.assign(x, { xong: !!l.tt, kiem: l.kiem || '' }); });
  const phongGap = {};
  dp.forEach(function (x) { if (!x.xong && (x.gap || (x.loai === 'vao' && gioNay >= 11))) phongGap[String(x.phong || '?').trim().toUpperCase()] = 1; });
  them('gap', Object.keys(phongGap).length, 'phòng chưa dọn, khách sắp nhận phòng', 'Retreat');
  const phongKiem = {};
  let kiemGap = false;
  dp.forEach(function (x) {
    if (!x.xong || x.kiem === 'Đạt') return;
    phongKiem[String(x.phong || '?').trim().toUpperCase()] = 1;
    if (x.loai === 'vao' && gioNay >= 13) kiemGap = true;
  });
  them(kiemGap ? 'gap' : 'vua', Object.keys(phongKiem).length, 'phòng đã dọn, chờ Lễ tân kiểm tra', 'Retreat');
  // Dọn trong kỳ ở: từ ngày thứ 2 của retreat, Lễ tân chưa hỏi khách (từ 10h).
  if (gioNay >= 10) them('vua', bk.filter(function (k) {
    const l = luu['o|' + k.ma + '|' + hn];
    return k.vao < hn && k.ra > hn && !(l && (l.can || l.tt));
  }).length, 'phòng chưa hỏi khách có cần dọn', 'Retreat');

  them('gap', bk.filter(function (k) { return k.vao <= hn && k.ra >= hn && !lich.dem[k.ma]; }).length, 'khách đã đến, chưa chốt lịch', 'Retreat');
  if (gioNay >= 12) {
    const daHoi = {};
    docXacNhan_(mai, mai).forEach(function (x) { daHoi[x.ma] = 1; });
    them('vua', bk.filter(function (k) { return k.vao <= mai && k.ra >= mai && !daHoi[k.ma]; }).length, 'khách chưa hỏi lịch ngày mai', 'Retreat');
  }
  // Itinerary: từ 10 ngày trước ngày đến mà chưa "Đã gửi khách" (app.js hanItin).
  them('gap', bk.filter(function (k) {
    const co = itin.theoMa[k.ma] || itin.theoHang[k.hang + '|' + k.vao];
    return k.vao >= hn && !(co && co.daGui) && k.vao <= congNgay_(hn, 10);
  }).length, 'booking đến hạn gửi itinerary', 'Retreat');
  them('vua', bang.ds.filter(function (k) { return !(k.vao && k.ra) && !/finish/i.test(k.status || ''); }).length, 'dòng có ngày sai trong Sheet', 'Retreat');

  // ----- Mini-retreat -----
  try {
    miniSs_();
    const tu = congNgay_(hn, -30);
    const mBk = miniDocBk_().filter(function (b) { return b.ngay >= tu && b.tt !== 'Huỷ' && b.tt !== MINI_KD; });
    const mViec = miniDocViec_().filter(function (v) { return v.ngay >= tu; });
    const viecCua = function (ma) { return mViec.filter(function (v) { return v.ma === ma; }).sort(function (a, b) { return (a.gio || '').localeCompare(b.gio || ''); }); };
    const goi = {};
    miniDocGoi_().forEach(function (g) { goi[g.id] = g; });
    const dem = {};
    mBk.filter(function (b) { return b.ngay >= hn; }).forEach(function (b) { const k = b.goi + '#' + b.ngay; dem[k] = (dem[k] || 0) + (+b.pax || 1); });
    them('gap', Object.keys(dem).filter(function (k) { const g = goi[k.split('#')[0]]; return g && g.toiDa && dem[k] > g.toiDa; }).length, 'khung giờ vượt chỗ', 'Mini');
    const chuaDen = mBk.filter(function (b) {
      if (b.ngay !== hn || phut(b.bd) == null || phutNay < phut(b.bd) + 15) return false;
      const lt = viecCua(b.ma).filter(function (v) { return v.team === 'le_tan' && v.tt !== 'Huỷ'; });
      return lt.length && lt[0].tt !== 'Đã làm';
    });
    them('gap', chuaDen.length, 'khách quá giờ chưa đến', 'Mini');
    them('gap', mBk.filter(function (b) { return chuaDen.indexOf(b) < 0; })
      .reduce(function (s, b) { return s + viecCua(b.ma).filter(quaGio).length; }, 0), 'việc quá giờ, team chưa bấm Đã làm', 'Mini');
    them('gap', mBk.filter(function (b) {
      if (b.thanhToan !== 'Trả khi đến') return false;
      return b.ngay < hn || (b.ngay === hn && phut(b.kt) != null && phutNay >= phut(b.kt));
    }).length, 'booking trả khi đến chưa thu tiền', 'Mini');
    them('vua', mBk.filter(function (b) { return !b.thanhToan && b.ngay >= hn && b.ngay <= congNgay_(hn, 2); }).length, 'booking chưa ghi thanh toán', 'Mini');
  } catch (e) { console.log('Widget Mini: ' + e); }

  ds.sort(function (a, b) { return (a.muc === 'gap' ? 0 : 1) - (b.muc === 'gap' ? 0 : 1); });
  return { ok: true, capNhat: new Date().toISOString(), viec: ds };
}

// Chạy thử trong Apps Script (Run → thuWidget) để xem widget sẽ nhận gì.
function thuWidget() { console.log(JSON.stringify(widgetDoc_(), null, 1)); }
