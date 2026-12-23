/**
 * Naia F&B: báo cáo ngày / tuần / tháng cho chế độ Hương, chỉ ĐỌC. File thứ 3 trong CÙNG dự án Apps Script với Code.gs, Mini.gs.
 *
 * Dữ liệu nằm ở Google Sheet RIÊNG "Naia F&B" của app bán hàng. Script mở bằng ID lưu trong Script Properties (FNB_SHEET_ID).
 * Có số tiền → chỉ PIN Hương lấy được (kiểm tra trong doPost, Code.gs).
 *
 * Cài (1 lần, xem HUONG_DAN.md): tạo tệp tên "Fnb", dán file này, dán link Sheet vào FNB_ID_MOI, chạy datFileFnb(), xoá link, Triển khai phiên bản mới.
 *
 * TỆP TỰ TẠO từ repo naia-pos (test/build-fnb-gs.js). Muốn đổi cách tính thì sửa Code.gs bên đó rồi tạo lại, đừng sửa tay ở đây.
 */
const FNB_ID_MOI = '';   // dán link file Naia F&B vào đây, chạy datFileFnb(), rồi xoá đi
function datFileFnb() {
  const p = PropertiesService.getScriptProperties();
  const id = String(FNB_ID_MOI || '').trim().replace(/^.*\/d\/([\w-]+).*$/, '$1') || p.getProperty('FNB_SHEET_ID');
  if (!id) throw new Error('Dán link file Naia F&B vào dòng FNB_ID_MOI trước.');
  const ss = SpreadsheetApp.openById(id);   // báo lỗi ngay nếu sai ID / không có quyền
  if (!ss.getSheetByName('Đơn hàng')) throw new Error('File "' + ss.getName() + '" chưa có tab Đơn hàng. Cài app F&B (chạy caiDat) trước, hoặc kiểm tra lại link.');
  p.setProperty('FNB_SHEET_ID', id);
  Logger.log('Đã nối file ' + ss.getName() + '. Chỉ đọc, không ghi gì vào file này.');
}
function fnbSs_() {
  return nhoTrong_('fnb_ss', function () {
    const id = PropertiesService.getScriptProperties().getProperty('FNB_SHEET_ID');
    if (!id) throw new Error('chua_noi');
    return SpreadsheetApp.openById(id);
  });
}
// b = { kieu: 'day' | 'week' | 'month', ngay: 'yyyy-MM-dd' }. Theo ngày thì gửi kèm số của hôm trước để so sánh.
function fnbBaoCao_(b) {
  try { fnbSs_(); } catch (e) {
    return String(e.message) === 'chua_noi' ? { ok: false, loi: 'chua_noi', thongBao: 'Chưa nối file Naia F&B.' }
      : { ok: false, loi: 'khong_mo_duoc', thongBao: 'Không mở được file Naia F&B. Kiểm tra quyền xem file.' };
  }
  if (!fnbSs_().getSheetByName('Đơn hàng')) return { ok: false, loi: 'chua_cai', thongBao: 'App F&B chưa được cài.' };
  if (b.kieu === 'week' || b.kieu === 'month') return { ok: true, d: FNB_.ky({ kind: b.kieu, day: b.ngay }) };
  const d = FNB_.ngay({ day: b.ngay }), tr = FNB_.ngay({ day: FNB_.congNgay(d.day, -1) });
  delete d.orders;   // từng đơn có ghi chú tên khách, báo cáo không cần
  return { ok: true, d: d, truoc: { day: tr.day, total: tr.total, spendTotal: tr.spendTotal } };
}

// ---------- Chép nguyên từ Code.gs của Naia POS (bọc lại để không trùng tên hàm với Code.gs ở đây) ----------
const FNB_ = (function () {
const TZ = 'Asia/Ho_Chi_Minh';
const TABS = {
  orders: {
    name: 'Đơn hàng',
    head: ['Mã đơn', 'Ngày', 'Mở lúc', 'Thanh toán lúc', 'Ghi chú khách', 'Trạng thái', 'Tổng tiền', 'Hình thức',
      'Khách đưa', 'Lý do hủy', 'ID', 'Phiên bản', 'Dữ liệu món (đừng sửa)'],
    text: [1, 2, 3, 4, 5, 10, 11, 13]
  },
  spend: {
    name: 'Khoản chi',
    head: ['Ngày', 'Giờ nhập', 'Loại chi', 'Số tiền', 'Cách trả', 'Ghi chú', 'Trạng thái', 'Lý do hủy', 'ID'],
    text: [1, 2, 3, 6, 8, 9]
  },
  closes: {
    name: 'Chốt ngày',
    head: ['Ngày', 'Chốt lúc', 'Số đơn', 'Tổng thu', 'Thu tiền mặt', 'Thu chuyển khoản', 'Thu thẻ', 'Tổng chi', 'Chi tiền mặt',
      'Còn lại (thu trừ chi)', 'Tiền mặt đầu ngày', 'Tiền mặt phải có', 'Tiền mặt đếm được', 'Chênh lệch', 'Để lại cho ca sau', 'Cất đi', 'Đơn chưa thu', 'Ghi chú', 'ID', 'Đưa tiền cho'],
    text: [1, 2, 18, 19, 20]
  }
};
const PT = ['Tiền mặt', 'Chuyển khoản', 'Thẻ'];
const PT_CHI = ['Tiền mặt', 'Chuyển khoản'];
const MO = 'Đang mở', DA_TT = 'Đã thanh toán', DA_HUY = 'Đã hủy';
function baoCao_(p) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : homNay_();
  const all = docDon_();
  const don = all.filter(function (o) { return o.day === day && o.status !== MO; });
  const paid = don.filter(function (o) { return o.status === DA_TT; });
  const byMethod = {};
  PT.forEach(function (m) { byMethod[m] = 0; });
  const mon = {};
  let total = 0;
  paid.forEach(function (o) {
    total += o.total;
    byMethod[o.method] = (byMethod[o.method] || 0) + o.total;
    o.items.forEach(function (i) {
      const x = mon[i.name] || (mon[i.name] = { name: i.name, qty: 0, total: 0 });
      x.qty += i.qty;
      x.total += i.qty * i.price;
    });
  });
  const chi = docChi_().filter(function (c) { return c.day === day; });
  const chiTheo = {};
  PT_CHI.forEach(function (m) { chiTheo[m] = 0; });
  let tongChi = 0;
  chi.forEach(function (c) {
    if (c.status === DA_HUY) return;
    tongChi += c.amount;
    chiTheo[c.method] = (chiTheo[c.method] || 0) + c.amount;
  });
  const huy = don.filter(function (o) { return o.status === DA_HUY; });
  const cacChot = docChot_();
  const chot = cacChot.filter(function (c) { return c.day === day; }).pop() || null;
  // Tiền đầu ngày là tiền để lại ở lần chốt gần nhất của những ngày trước.
  const truoc = cacChot.reduce(function (m, c) { return c.day < day && (!m || c.day >= m.day) ? c : m; }, null);
  const nguoiNhan = []; // những người nhận gần đây, để lần sau chỉ cần chạm chọn
  cacChot.slice().reverse().forEach(function (c) {
    if (c.receiver && nguoiNhan.indexOf(c.receiver) < 0 && nguoiNhan.length < 6) nguoiNhan.push(c.receiver);
  });
  const quenChot = {};
  if (truoc) {
    all.forEach(function (o) { if (o.status === DA_TT && o.day > truoc.day && o.day < day) quenChot[o.day] = 1; });
    docChi_().forEach(function (c) { if (c.status !== DA_HUY && c.day > truoc.day && c.day < day) quenChot[c.day] = 1; });
  }
  return {
    close: chot, receivers: nguoiNhan,
    prevClose: truoc && { day: truoc.day, left: truoc.left }, unclosed: Object.keys(quenChot).sort(),
    // Có bán thêm, hủy đơn hoặc sửa khoản chi sau lúc chốt thì phiếu cũ không còn đúng.
    closeStale: !!chot && (chot.total !== total || chot.count !== paid.length || chot.cash !== byMethod[PT[0]] ||
      chot.spendTotal !== tongChi || chot.spendCash !== chiTheo[PT_CHI[0]]),
    voidCount: huy.length, voidTotal: huy.reduce(function (s, o) { return s + o.total; }, 0),
    spend: chi.reverse(), spendTotal: tongChi, spendByMethod: chiTheo, net: total - tongChi, today: homNay_(),
    day: day, total: total, count: paid.length, byMethod: byMethod,
    items: Object.keys(mon).map(function (k) { return mon[k]; }).sort(function (a, b) { return b.qty - a.qty; }),
    orders: don.reverse(),
    openCount: all.filter(function (o) { return o.status === MO; }).length
  };
}
function congNgay_(day, n) {
  const p = day.split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}
function khoangKy_(kind, day) {
  if (kind === 'month') {
    const dau = day.slice(0, 8) + '01';
    return { from: dau, to: congNgay_(congNgay_(dau, 31).slice(0, 8) + '01', -1) };
  }
  const p = day.split('-').map(Number);
  const dau = congNgay_(day, -((new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay() + 6) % 7));
  return { from: dau, to: congNgay_(dau, 6) };
}
function baoCaoKy_(p) {
  const nay = homNay_(), kind = p.kind === 'month' ? 'month' : 'week';
  let day = /^\d{4}-\d{2}-\d{2}$/.test(p.day || '') ? p.day : nay;
  if (day > nay) day = nay;
  const ky = khoangKy_(kind, day), truoc = khoangKy_(kind, congNgay_(ky.from, -1));
  // Kỳ chưa hết thì chỉ so với cùng số ngày của kỳ trước, nếu không kỳ này luôn trông như bị giảm.
  const dangChay = ky.to > nay;
  if (dangChay) {
    let het = truoc.from;
    for (let d = ky.from; d < nay && het < truoc.to; d = congNgay_(d, 1)) het = congNgay_(het, 1);
    truoc.to = het;
  }
  const don = docDon_(), chi = docChi_().filter(function (c) { return c.status !== DA_HUY; });
  const cong = function (k) {
    const trong = function (x) { return x.day >= k.from && x.day <= k.to; };
    const paid = don.filter(function (o) { return o.status === DA_TT && trong(o); }), tien = chi.filter(trong);
    const total = paid.reduce(function (s, o) { return s + o.total; }, 0);
    const spendTotal = tien.reduce(function (s, c) { return s + c.amount; }, 0);
    return { paid: paid, spend: tien, sum: { from: k.from, to: k.to, count: paid.length, total: total, spendTotal: spendTotal, net: total - spendTotal } };
  };
  const a = cong(ky), ngay = {}, byMethod = {}, chiTheo = {}, mon = {}, loai = {}, nhan = {};
  PT.forEach(function (m) { byMethod[m] = 0; });
  PT_CHI.forEach(function (m) { chiTheo[m] = 0; });
  for (let d = ky.from; d <= ky.to && d <= nay; d = congNgay_(d, 1)) ngay[d] = { day: d, count: 0, total: 0, spend: 0, close: null };
  a.paid.forEach(function (o) {
    ngay[o.day].count++;
    ngay[o.day].total += o.total;
    byMethod[o.method] = (byMethod[o.method] || 0) + o.total;
    o.items.forEach(function (i) {
      const x = mon[i.name] || (mon[i.name] = { name: i.name, qty: 0, total: 0 });
      x.qty += i.qty;
      x.total += i.qty * i.price;
    });
  });
  a.spend.forEach(function (c) {
    ngay[c.day].spend += c.amount;
    chiTheo[c.method] = (chiTheo[c.method] || 0) + c.amount;
    const x = loai[c.type] || (loai[c.type] = { name: c.type, count: 0, total: 0 });
    x.count++;
    x.total += c.amount;
  });
  // Một ngày có thể chốt lại nhiều lần, chỉ lần cuối được tính.
  docChot_().forEach(function (c) { if (ngay[c.day]) ngay[c.day].close = { diff: c.diff, out: c.out, receiver: c.receiver }; });
  const days = Object.keys(ngay).sort().map(function (k) { return ngay[k]; });
  days.forEach(function (d) {
    if (!d.close || !(d.close.out > 0)) return;
    const ten = d.close.receiver || 'Chưa ghi tên', x = nhan[ten] || (nhan[ten] = { name: ten, count: 0, total: 0 });
    x.count++;
    x.total += d.close.out;
  });
  const xep = function (o, k) { return Object.keys(o).map(function (n) { return o[n]; }).sort(function (x, y) { return y[k] - x[k] || y.total - x.total; }); };
  const huy = don.filter(function (o) { return o.status === DA_HUY && o.day >= ky.from && o.day <= ky.to; });
  return Object.assign({}, a.sum, {
    kind: kind, today: nay, running: dangChay, prev: cong(truoc).sum, byMethod: byMethod, spendByMethod: chiTheo,
    items: xep(mon, 'qty'), spendTypes: xep(loai, 'total'), receivers: xep(nhan, 'total'), days: days,
    voidCount: huy.length, voidTotal: huy.reduce(function (s, o) { return s + o.total; }, 0)
  });
}
function docChi_() {
  if (!fnbSs_().getSheetByName(TABS.spend.name)) return [];
  return docBang_(TABS.spend).map(function (r, i) {
    return {
      day: String(r[0]), time: String(r[1]), type: String(r[2]), amount: Number(r[3]) || 0, method: r[4],
      note: String(r[5]), status: r[6], reason: String(r[7]), id: String(r[8]), row: i + 2
    };
  }).filter(function (c) { return c.id; });
}
function docChot_() {
  if (!fnbSs_().getSheetByName(TABS.closes.name)) return [];
  return docBang_(TABS.closes).map(function (r) {
    return {
      day: String(r[0]), at: String(r[1]), count: Number(r[2]) || 0, total: Number(r[3]) || 0, cash: Number(r[4]) || 0,
      spendTotal: Number(r[7]) || 0, spendCash: Number(r[8]) || 0, float: Number(r[10]) || 0, due: Number(r[11]) || 0,
      counted: r[12] === '' ? null : Number(r[12]), diff: r[13] === '' ? null : Number(r[13]), left: Number(r[14]) || 0, out: Number(r[15]) || 0,
      openCount: Number(r[16]) || 0, note: String(r[17]), id: String(r[18]), receiver: String(r[19])
    };
  }).filter(function (c) { return c.id; });
}
function tab_(t) {
  const sh = fnbSs_().getSheetByName(t.name);
  if (!sh) throw loi_('CAIDAT', 'Thiếu tab “' + t.name + '”. Vào Apps Script, chạy lại hàm caiDat.');
  return sh;
}
function docBang_(t) {
  const sh = tab_(t);
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, t.head.length).getValues() : [];
}
function docDon_() {
  return docBang_(TABS.orders).map(function (r, i) {
    let items = [];
    try { items = JSON.parse(r[12]); } catch (e) { /* dòng bị sửa tay */ }
    return {
      no: String(r[0]), day: String(r[1]), openedAt: String(r[2]), paidAt: String(r[3]), label: String(r[4]),
      status: r[5], total: Number(r[6]) || 0, method: r[7], received: Number(r[8]) || 0, reason: String(r[9]),
      id: String(r[10]), ver: Number(r[11]) || 0, items: items, row: i + 2
    };
  }).filter(function (o) { return o.id; });
}
function loi_(code, msg) { const e = new Error(msg); e.code = code; return e; }
function bayGio_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function homNay_() { return bayGio_().slice(0, 10); }
return { ngay: baoCao_, ky: baoCaoKy_, congNgay: congNgay_ };
})();
