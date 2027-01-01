/**
 * Naia Retreat — Apps Script trả lịch retreat cho app điện thoại.
 *
 * Cách dùng (xem HUONG_DAN.md):
 *   1. Mở Google Sheet → Tiện ích mở rộng (Extensions) → Apps Script.
 *   2. Dán toàn bộ file này vào Code.gs, bấm Lưu.
 *   3. Chạy hàm datPin() một lần (sửa mã PIN ở dòng MA_PIN_MOI trước).
 *   4. Triển khai (Deploy) → Ứng dụng web, "Thực thi với tư cách: Tôi",
 *      "Người có quyền truy cập: Bất kỳ ai". Chép URL vào config.js của app.
 *
 * Script CHỈ gửi các cột lịch: Status, Check in, Check out, Retreat, Nơi ở,
 * Guest name, Pax, Remark. Không gửi email, số điện thoại, tiền.
 * Itinerary: lưu / mở qua doPost, lưu ở tab "Itinerary" (tự tạo), mỗi booking 1 dòng.
 * Lịch thực tế: tab "Lịch thực tế" (tự tạo), mỗi hoạt động 1 dòng. App Quản lý chốt / sửa,
 * app Vận hành chỉ xem + đánh dấu "Đã làm".
 * Lịch theo ngày: lễ tân hỏi lịch khách từ hôm trước, bấm "Đã hỏi khách" → tab "Xác nhận lịch" (tự tạo).
 * Bữa ăn có thêm cột "Món ăn", "Đồ uống" (cho team Bếp); việc Spa có cột "Liệu trình", "Dầu massage" (không bắt buộc).
 * Đưa đón: tab "Đưa đón" (tự tạo), mỗi chuyến xe 1 dòng. App Quản lý tạo / sửa, lễ tân bấm "Đã đón / Đã tiễn".
 * Giữ phòng: tab "Giữ phòng" (tự tạo), phòng Spa House dùng cho việc khác (không phải retreat). App Quản lý tạo / sửa / bỏ.
 * 2 mã PIN: PIN Quản lý (datPin) và PIN Vận hành (datPinVanHanh). PIN Vận hành KHÔNG mở được app Quản lý.
 * Thông báo điện thoại (app Vận hành): qua Firebase Cloud Messaging. Khoá Firebase để trong
 * Script Properties (FCM_SA), KHÔNG dán vào code. Bật bằng hàm batThongBao() — xem HUONG_DAN.md.
 * Số điện thoại / email lỡ ghi trong tên khách hoặc Remark sẽ bị xoá trước khi gửi.
 */

// Tab booking chính. Đọc tab đầu tiên tìm thấy trong danh sách (tab đã đổi tên "4D Retreat" → "Retreat").
const TEN_TAB_BOOKING = ['Retreat', '4D Retreat'];
function tabBooking_() {
  const ss = SpreadsheetApp.getActive();
  for (let i = 0; i < TEN_TAB_BOOKING.length; i++) {
    const t = ss.getSheetByName(TEN_TAB_BOOKING[i]);
    if (t) return t;
  }
  return null;
}

// Sửa mã PIN ở đây rồi chạy hàm datPin() (Quản lý) / datPinVanHanh() (Vận hành) một lần.
// Sau đó có thể đổi lại thành '000000' để mã không nằm trong code.
const MA_PIN_MOI = '000000';
const MA_PIN_VAN_HANH = '000000';
const MA_PIN_CHU = '000000';      // PIN Owner: mở app Quản lý + chế độ Owner. Chạy datPinChu().

// Tên cột trong hàng tiêu đề (so khớp không phân biệt hoa thường, bỏ xuống dòng).
const COT = {
  status: 'status',
  checkIn: 'check in',
  checkOut: 'check out',
  retreat: 'retreat',
  noiO: 'nơi ở',
  ten: 'guest name',
  pax: 'pax',
  ghiChu: 'remark',
};

const SAI_TOI_DA = 10;        // sai PIN quá 10 lần ...
const KHOA_GIAY = 15 * 60;    // ... thì khoá 15 phút

function datPin() {
  if (!/^\d{4,8}$/.test(MA_PIN_MOI) || MA_PIN_MOI === '000000') {
    throw new Error('Hãy sửa MA_PIN_MOI thành 4–8 chữ số (khác 000000) rồi chạy lại.');
  }
  if (MA_PIN_MOI === PropertiesService.getScriptProperties().getProperty('PIN_VH')) {
    throw new Error('PIN Quản lý phải khác PIN Vận hành.');
  }
  PropertiesService.getScriptProperties().setProperty('PIN', MA_PIN_MOI);
  Logger.log('Đã lưu PIN Quản lý mới.');
}

function datPinVanHanh() {
  if (!/^\d{4,8}$/.test(MA_PIN_VAN_HANH) || MA_PIN_VAN_HANH === '000000') {
    throw new Error('Hãy sửa MA_PIN_VAN_HANH thành 4–8 chữ số (khác 000000) rồi chạy lại.');
  }
  if (MA_PIN_VAN_HANH === PropertiesService.getScriptProperties().getProperty('PIN')) {
    throw new Error('PIN Vận hành phải khác PIN Quản lý.');
  }
  PropertiesService.getScriptProperties().setProperty('PIN_VH', MA_PIN_VAN_HANH);
  Logger.log('Đã lưu PIN Vận hành mới.');
}

function datPinChu() {
  if (!/^\d{4,8}$/.test(MA_PIN_CHU) || MA_PIN_CHU === '000000') {
    throw new Error('Hãy sửa MA_PIN_CHU thành 4–8 chữ số (khác 000000) rồi chạy lại.');
  }
  const p = PropertiesService.getScriptProperties();
  if (MA_PIN_CHU === p.getProperty('PIN') || MA_PIN_CHU === p.getProperty('PIN_VH')) {
    throw new Error('PIN Hương phải khác PIN Quản lý và PIN Vận hành.');
  }
  p.setProperty('PIN_CHU', MA_PIN_CHU);
  Logger.log('Đã lưu PIN Hương mới.');
}

function doGet(e) {
  const pin = String((e && e.parameter && e.parameter.pin) || '');
  return traJson_(xuLy_(pin));
}

// ---------- Tăng tốc (08/12) ----------
// 1) Trong 1 lần gọi: mỗi tab lớn (Retreat, Lịch thực tế, Itinerary) chỉ đọc 1 lần (NHO_).
// 2) Giữa các lần gọi: nhớ tạm kết quả đọc (CacheService) GIAY_NHO giây. Có ai sửa qua app (mọi lệnh không phải "đọc")
//    hoặc sửa tay trên Sheet (onEdit) → đổi "phiên bản" → bản nhớ cũ bỏ đi, lần sau đọc lại Sheet.
const GIAY_NHO = 45;
const LENH_DOC = { docVanHanh: 1, docItin: 1, docLich: 1, docNgay: 1, miniDoc: 1, miniBaoCao: 1, fnbBaoCao: 1 };
let NHO_ = {};
function nhoTrong_(khoa, fn) { if (!(khoa in NHO_)) NHO_[khoa] = fn(); return NHO_[khoa]; }
function phienBanNho_() {
  const c = CacheService.getScriptCache();
  let v = c.get('nho_v');
  if (!v) { v = String(Date.now()); c.put('nho_v', v, 21600); }
  return v;
}
function doiPhienBanNho_() {
  NHO_ = {};
  try { CacheService.getScriptCache().put('nho_v', String(Date.now()), 21600); } catch (x) { /* bỏ qua */ }
}
// Lấy bản nhớ tạm (chia nhiều mảnh vì mỗi ô nhớ tối đa 100 KB), không có thì gọi fn() rồi nhớ lại.
function nhoTam_(ten, fn) {
  const c = CacheService.getScriptCache(), goc = 'nho_' + ten + '_' + phienBanNho_();
  try {
    const dau = c.get(goc);
    if (dau) {
      const n = +dau, khoa = [];
      for (let i = 0; i < n; i++) khoa.push(goc + '_' + i);
      const m = c.getAll(khoa);
      if (khoa.every(function (k) { return m[k] != null; })) return JSON.parse(khoa.map(function (k) { return m[k]; }).join(''));
    }
  } catch (x) { /* đọc lại từ Sheet */ }
  const kq = fn();
  if (kq && kq.ok) {
    try {
      const chu = JSON.stringify(kq), co = 30000, manh = {};   // 30.000 ký tự ≤ 90 KB kể cả chữ có dấu
      const n = Math.ceil(chu.length / co);
      if (n <= 30) {
        for (let i = 0; i < n; i++) manh[goc + '_' + i] = chu.slice(i * co, (i + 1) * co);
        c.putAll(manh, GIAY_NHO);
        c.put(goc, String(n), GIAY_NHO);
      }
    } catch (x) { /* không nhớ được thì thôi */ }
  }
  return kq;
}

// POST (body JSON, Content-Type text/plain): { pin, action: 'luuItin' | 'docItin', ... }
function doPost(e) {
  let b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { b = {}; }
  const v = vaiTro_(String(b.pin || ''));
  if (v.loi) return traJson_(v);
  // Chốt / sửa lịch thực tế: từ 06/12 Lễ tân làm trên app Vận hành → cả 2 PIN dùng được.
  // Mini-retreat (20/12): file Mini.gs, dữ liệu ở Google Sheet riêng (MINI_SHEET_ID).
  const LENH_QL = { luuItin: luuItin_, luuXe: luuXe_, luuGiu: luuGiu_, miniLuu: miniLuu_, miniHuy: miniHuy_, miniBaoCao: miniBaoCao_,
    docNgay: docNgay_, xacNhanNgay: xacNhanNgay_, nhacDonPhong: nhacDonPhong_, guiItin: guiItin_ };
  const LENH_VH = { docVanHanh: docVanHanh_, danhDau: danhDau_, xongXe: xongXe_, dangKyThietBi: function (x) { return dangKyThietBi_(x, v.vaiTro); }, huyThietBi: huyThietBi_,
    binhLuan: function (x) { return binhLuan_(x, v.vaiTro); }, donPhong: donPhong_,
    docItin: docItin_, chotLich: chotLich_, docLich: docLich_, suaLich: suaLich_, themLich: themLich_,
    miniXong: miniXong_, miniThu: miniThu_, miniKhongDen: miniKhongDen_, miniSuaKhach: miniSuaKhach_, miniSuaViec: miniSuaViec_, miniBl: function (x) { return miniBl_(x, v.vaiTro); },
    docNgay: docNgay_, xacNhanNgay: xacNhanNgay_ };   // 06/12: Lễ tân hỏi lịch ngày mai trên app Vận hành
  if (!LENH_DOC[b.action] && (LENH_VH[b.action] || LENH_QL[b.action])) doiPhienBanNho_();   // lệnh sửa: bỏ bản nhớ cũ (trước + sau)
  // Báo cáo F&B (23/12): file Fnb.gs, chỉ đọc. Có số tiền nên chỉ PIN Hương.
  if (b.action === 'fnbBaoCao') return traJson_(v.vaiTro === 'chu' ? fnbBaoCao_(b) : { ok: false, loi: 'sai_quyen', thongBao: 'Chỉ mã PIN Hương xem được báo cáo F&B.' });
  if (b.action === 'docVanHanh') return traJson_(nhoTam_('vh', docVanHanh_));
  if (b.action === 'miniDoc') return traJson_(nhoTam_('mini_' + (v.vaiTro === 'vh' ? 'vh' : 'ql'), function () { return miniDoc_(v.vaiTro); }));
  // Lịch theo ngày: nhớ 45 giây theo ngày + danh sách booking (bỏ nhớ khi có lệnh sửa, như các lệnh đọc khác).
  if (b.action === 'docNgay') return traJson_(nhoTam_('ng_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(b.ngay) + '|' + (b.ma || []).join(','))).slice(0, 16), function () { return docNgay_(b); }));
  if (LENH_VH[b.action]) return traJson_(ketThucSua_(b.action, LENH_VH[b.action](b)));   // cả 2 PIN dùng được
  if (LENH_QL[b.action]) {
    if (v.vaiTro !== 'ql' && v.vaiTro !== 'chu') return traJson_({ ok: false, loi: 'sai_quyen', thongBao: 'Mã PIN Vận hành không làm được việc này.' });
    return traJson_(ketThucSua_(b.action, LENH_QL[b.action](b)));
  }
  return traJson_({ ok: false, loi: 'sai_lenh', thongBao: 'Lệnh không hợp lệ.' });
}

// Trả { vaiTro: 'ql' | 'vh' | 'chu' } nếu đúng PIN, không thì object lỗi. 'chu' = Quản lý + chế độ Owner.
function vaiTro_(pin) {
  const cache = CacheService.getScriptCache();
  const soSai = Number(cache.get('so_sai') || 0);
  if (soSai >= SAI_TOI_DA) {
    return { ok: false, loi: 'khoa', thongBao: 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.' };
  }
  const p = PropertiesService.getScriptProperties();
  const pinQl = p.getProperty('PIN'), pinVh = p.getProperty('PIN_VH'), pinChu = p.getProperty('PIN_CHU');
  if (!pinQl && !pinVh) {
    return { ok: false, loi: 'chua_dat_pin', thongBao: 'Chưa đặt PIN: chạy hàm datPin() trong Apps Script.' };
  }
  if (pin && pin === pinChu) { cache.remove('so_sai'); return { vaiTro: 'chu' }; }
  if (pin && pin === pinQl) { cache.remove('so_sai'); return { vaiTro: 'ql' }; }
  if (pin && pin === pinVh) { cache.remove('so_sai'); return { vaiTro: 'vh' }; }
  cache.put('so_sai', String(soSai + 1), KHOA_GIAY);
  return { ok: false, loi: 'sai_pin', thongBao: 'Sai mã PIN.' };
}

// (bản cũ, giữ cho tương thích) Trả null nếu đúng PIN Quản lý.
function kiemTraPin_(pin) {
  const cache = CacheService.getScriptCache();
  const soSai = Number(cache.get('so_sai') || 0);
  if (soSai >= SAI_TOI_DA) {
    return { ok: false, loi: 'khoa', thongBao: 'Nhập sai quá nhiều lần. Thử lại sau 15 phút.' };
  }
  const pinDung = PropertiesService.getScriptProperties().getProperty('PIN');
  if (!pinDung) {
    return { ok: false, loi: 'chua_dat_pin', thongBao: 'Chưa đặt PIN: chạy hàm datPin() trong Apps Script.' };
  }
  if (pin !== pinDung) {
    cache.put('so_sai', String(soSai + 1), KHOA_GIAY);
    return { ok: false, loi: 'sai_pin', thongBao: 'Sai mã PIN.' };
  }
  cache.remove('so_sai');
  return null;
}

function ketThucSua_(lenh, kq) { if (!LENH_DOC[lenh]) doiPhienBanNho_(); return kq; }

function xuLy_(pin) {
  const v = vaiTro_(pin);
  if (v.loi) return v;
  if (v.vaiTro !== 'ql' && v.vaiTro !== 'chu') return { ok: false, loi: 'sai_app', thongBao: 'Mã PIN này dùng cho app Naia Vận hành.' };
  return nhoTam_('ql_' + v.vaiTro, function () { return xuLyDoc_(v); });
}
function xuLyDoc_(v) {

  const bang = docBangBooking_();
  if (bang.loi) return bang;
  const itin = mucLucItin_();   // itinerary đã lưu (chỉ mã + thời gian, không gửi nội dung)
  const lich = demLich_();      // số hoạt động lịch thực tế đã chốt, theo mã booking
  const homQua = congNgay_(homNayIso_(), -1);
  const dong = bang.ds.map(function (x) {
    const co = itin.theoMa[x.ma] || itin.theoHang[x.hang + '|' + x.vao];
    return Object.assign(x, {
      itin: co ? { ma: co.ma, capNhat: co.capNhat, daGui: co.daGui } : null,
      lich: lich.dem[x.ma] || 0,
      viec: x.ra && x.ra >= homQua ? (lich.viec[x.ma] || []) : [],   // chỉ booking chưa đi (đỡ nặng)
    });
  });
  // Đưa đón: 7 ngày trước → 4 tháng tới.
  return { ok: true, capNhat: new Date().toISOString(), dong: dong, duaDon: docDuaDon_(congNgay_(homNayIso_(), -7), congNgay_(homNayIso_(), 120)),
    xacNhan: docXacNhan_(homNayIso_(), congNgay_(homNayIso_(), 2)), binhLuan: docBinhLuan_(congNgay_(homNayIso_(), -30), congNgay_(homNayIso_(), 2)), blTu: 30,   // 19/12: cả Quản lý cũng xem bình luận 30 ngày (màn Bình luận)
    donPhong: docDonPhong_(homQua, congNgay_(homNayIso_(), 2)), nhacDp: docNhacDp_(), giuPhong: docGiu_(), vaiTro: v.vaiTro };   // trạng thái dọn phòng (Housekeeping) cho app Quản lý
}

// Đọc tab booking ("Retreat") → { ds:[{hang, ma, status, vao, ra, vaoChu, raChu, retreat, noiO, ten, pax, ghiChu}] } hoặc object lỗi.
function docBangBooking_() { return nhoTrong_('booking', docBangBookingGoc_); }
function docBangBookingGoc_() {
  const tab = tabBooking_();
  if (!tab) return { ok: false, loi: 'khong_co_tab', thongBao: 'Không thấy tab "Retreat".' };
  const vung = tab.getDataRange();
  const giaTri = vung.getValues();
  const hienThi = vung.getDisplayValues();
  if (giaTri.length < 2) return { ds: [] };
  const tieuDe = giaTri[0].map(function (t) {
    return String(t).replace(/\s+/g, ' ').trim().toLowerCase();
  });
  const viTri = {};
  Object.keys(COT).forEach(function (k) { viTri[k] = tieuDe.indexOf(COT[k]); });
  if (viTri.checkIn < 0 || viTri.ten < 0) {
    return { ok: false, loi: 'sai_tieu_de', thongBao: 'Không thấy cột "Check in" hoặc "Guest name" ở hàng 1.' };
  }
  const tz = Session.getScriptTimeZone();
  const ds = [];
  for (let r = 1; r < giaTri.length; r++) {
    const lay = function (k) { return viTri[k] < 0 ? '' : giaTri[r][viTri[k]]; };
    const layChu = function (k) { return viTri[k] < 0 ? '' : String(hienThi[r][viTri[k]]).trim(); };
    const ten = sach_(layChu('ten'));
    const vao = ngay_(lay('checkIn'), layChu('checkIn'), tz);
    if (!ten && !vao.chu) continue; // hàng trống
    const ra = ngay_(lay('checkOut'), layChu('checkOut'), tz);
    ds.push({
      hang: r + 1, ma: maBooking_(vao.iso, ten), status: layChu('status'), vao: vao.iso, ra: ra.iso, vaoChu: vao.chu, raChu: ra.chu,
      retreat: layChu('retreat'), noiO: layChu('noiO'), ten: ten, pax: layChu('pax'), ghiChu: sach_(layChu('ghiChu')),
    });
  }
  return { ds: ds };
}
function laHuy_(x) { return /HUỶ|HỦY|HUỲ/.test(x.ten + ' ' + x.ghiChu) || /cancel|huỷ|hủy/i.test(x.status); }
// Booking có ở Naia trong khoảng [tu, den] (cho Housekeeping): chỉ mã, tên, phòng, số khách, ngày — không remark, không tiền.
function docBookingVh_(tu, den) {
  const bang = docBangBooking_();
  if (bang.loi) return [];
  return bang.ds.filter(function (x) { return x.vao && x.ra && x.ra >= tu && x.vao <= den && !laHuy_(x); })
    .map(function (x) { return { ma: x.ma, ten: x.ten, phong: x.noiO, pax: x.pax, vao: x.vao, ra: x.ra }; });
}

// ---------- Housekeeping: tab "Dọn phòng" ----------
// Việc dọn phòng KHÔNG lưu sẵn: app tự tính từ booking (trước check-in, sau check-out, trong kỳ ở).
// Tab chỉ lưu trạng thái: lễ tân hỏi khách có cần dọn không (trong kỳ ở), đã dọn chưa.
// ID = loại|mã booking|ngày, loại: vao (trước check-in) | ra (sau check-out) | o (trong kỳ ở).
const TEN_TAB_DP = 'Dọn phòng';
const TIEU_DE_DP = ['ID', 'Ngày', 'Loại', 'Mã booking', 'Khách', 'Phòng', 'Khách cần dọn?', 'Giờ dọn', 'Lễ tân hỏi', 'Hỏi lúc', 'Trạng thái', 'Xong lúc', 'Người dọn', 'Ghi chú',
  'Lễ tân kiểm tra', 'Kiểm lúc', 'Người kiểm'];   // 06/12: Lễ tân kiểm lại phòng sau check-out / trước check-in (Đạt | Dọn lại)
const SO_COT_DP = TIEU_DE_DP.length;
const TEN_LOAI_DP = { vao: 'Trước check-in', ra: 'Sau check-out', o: 'Trong kỳ ở' };
function docTatCaDp_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_DP);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, SO_COT_DP).getDisplayValues().map(function (d, i) {
    return { so: i + 2, id: d[0], ngay: d[1], loai: d[2], ma: d[3], khach: d[4], phong: d[5], can: d[6], gio: d[7], hoiBoi: d[8], hoiLuc: d[9],
      tt: d[10], xongLuc: d[11], nguoi: d[12], ghiChu: d[13], kiem: d[14], kiemLuc: d[15], kiemBoi: d[16] };
  }).filter(function (x) { return x.id; });
}
function docDonPhong_(tu, den) {
  return docTatCaDp_().filter(function (x) { return x.ngay >= tu && x.ngay <= den; }).map(sachLich_);
}
// b = { viec:{ id, khach, phong }, sua:{ can?: 'Cần dọn'|'Không cần'|'', gio?, xong?: true|false, ghiChu? }, nguoi }
function donPhong_(b) {
  const v = b.viec || {}, sua = b.sua || {};
  const m = /^(vao|ra|o)\|(.+)\|(\d{4}-\d{2}-\d{2})$/.exec(String(v.id || ''));
  if (!m) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Việc dọn phòng không hợp lệ.' };
  if (sua.can !== undefined && ['Cần dọn', 'Không cần', ''].indexOf(sua.can) < 0) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Sai lựa chọn.' };
  if (sua.gio !== undefined && !gioHopLe_(String(sua.gio))) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Giờ không hợp lệ.' };
  if (sua.kiem !== undefined && (m[1] === 'o' || ['Đạt', 'Dọn lại', ''].indexOf(sua.kiem) < 0)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Sai lựa chọn kiểm tra.' };
  let baoHk = '';
  const kq = voiKhoa_(function () {
    const ss = SpreadsheetApp.getActive();
    let t = ss.getSheetByName(TEN_TAB_DP);
    if (!t) {
      t = ss.insertSheet(TEN_TAB_DP);
      t.getRange(1, 1, 1, SO_COT_DP).setValues([TIEU_DE_DP]).setFontWeight('bold');
      t.setFrozenRows(1);
    }
    let x = docTatCaDp_().filter(function (d) { return d.id === v.id; })[0];
    if (!x) x = { so: t.getLastRow() + 1, id: v.id, ngay: m[3], loai: TEN_LOAI_DP[m[1]], ma: m[2], can: '', gio: '', hoiBoi: '', hoiLuc: '', tt: '', xongLuc: '', nguoi: '', ghiChu: '', kiem: '', kiemLuc: '', kiemBoi: '' };
    if (!t.getRange(1, 15).getValue()) t.getRange(1, 15, 1, 3).setValues([TIEU_DE_DP.slice(14)]).setFontWeight('bold');
    x.khach = chu_(v.khach, 120); x.phong = chu_(v.phong, 60);
    const nguoi = chu_(b.nguoi, 40);
    if (sua.can !== undefined) { x.can = sua.can; x.hoiBoi = sua.can ? nguoi : ''; x.hoiLuc = sua.can ? bayGio_() : ''; }
    if (sua.gio !== undefined) x.gio = String(sua.gio);
    if (sua.ghiChu !== undefined) x.ghiChu = chu_(sua.ghiChu, 300);
    if (sua.xong !== undefined) {
      x.tt = sua.xong ? 'Đã dọn' : ''; x.xongLuc = sua.xong ? bayGio_() : ''; x.nguoi = sua.xong ? nguoi : '';
      x.kiem = ''; x.kiemLuc = ''; x.kiemBoi = '';   // dọn (lại) xong → chờ Lễ tân kiểm lần nữa
    }
    if (sua.kiem !== undefined) {
      if (sua.kiem === 'Đạt' && !x.tt) return { ok: false, loi: 'chua_don', thongBao: 'Housekeeping chưa bấm Đã dọn phòng này.' };
      x.kiem = sua.kiem; x.kiemLuc = sua.kiem ? bayGio_() : ''; x.kiemBoi = sua.kiem ? nguoi : '';
      if (sua.kiem === 'Dọn lại') {   // trả việc lại cho Housekeeping
        x.tt = ''; x.xongLuc = '';
        baoHk = '🔁 Lễ tân ' + (nguoi || '') + ' yêu cầu dọn lại phòng ' + (x.phong || '?') + ' (' + TEN_LOAI_DP[m[1]].toLowerCase() + ', ' + x.khach + ')' + (x.ghiChu ? ': ' + x.ghiChu : '');
      }
    }
    t.getRange(x.so, 1, 1, SO_COT_DP).setNumberFormat('@').setValues([[x.id, x.ngay, x.loai, x.ma, x.khach, x.phong, x.can, x.gio, x.hoiBoi, x.hoiLuc, x.tt, x.xongLuc, x.nguoi, x.ghiChu, x.kiem, x.kiemLuc, x.kiemBoi]]);
    return { ok: true, donPhong: sachLich_(x) };
  });
  if (kq.ok && baoHk && PropertiesService.getScriptProperties().getProperty('FCM_SA')) guiTin_([{ team: 'hk', chu: baoHk }], 'Dọn lại phòng');
  return kq;
}

// ---------- Itinerary (tab "Itinerary": mỗi booking 1 dòng) ----------
const TEN_TAB_ITIN = 'Itinerary';
const TIEU_DE_ITIN = ['Mã booking', 'Hàng booking', 'Tên khách', 'Check in', 'Check out', 'Cập nhật', 'Dữ liệu itinerary (JSON, đừng sửa tay)', 'Đã gửi khách'];
const DAI_TOI_DA = 45000; // 1 ô Google Sheet chứa tối đa 50.000 ký tự

// Mã nối itinerary với booking: ngày đến + tên khách (không phụ thuộc số hàng, vì hàng có thể bị chèn/xếp lại).
function maBooking_(vao, ten) {
  return vao + '|' + String(ten || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
}

function tabItin_() {
  const ss = SpreadsheetApp.getActive();
  let t = ss.getSheetByName(TEN_TAB_ITIN);
  if (!t) {
    t = ss.insertSheet(TEN_TAB_ITIN);
    t.getRange(1, 1, 1, TIEU_DE_ITIN.length).setValues([TIEU_DE_ITIN]).setFontWeight('bold');
    t.setFrozenRows(1);
    t.setColumnWidth(7, 300);
  }
  return t;
}

function mucLucItin_() { return nhoTrong_('itin', mucLucItinGoc_); }
function mucLucItinGoc_() {
  const kq = { theoMa: {}, theoHang: {} };
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_ITIN);
  if (!t || t.getLastRow() < 2) return kq;
  const v = t.getRange(2, 1, t.getLastRow() - 1, 8).getDisplayValues();
  v.forEach(function (d) {
    if (!d[0]) return;
    const muc = { ma: d[0], capNhat: d[5], daGui: d[7] };
    kq.theoMa[d[0]] = muc;
    kq.theoHang[d[1] + '|' + d[3]] = muc;
  });
  return kq;
}

// Tìm dòng của itinerary: theo mã, không thấy thì theo (hàng booking + ngày đến).
function timDongItin_(t, ma, hang, vao) {
  if (t.getLastRow() < 2) return 0;
  const v = t.getRange(2, 1, t.getLastRow() - 1, 4).getDisplayValues();
  for (let i = 0; i < v.length; i++) if (v[i][0] === ma) return i + 2;
  for (let i = 0; i < v.length; i++) if (String(v[i][1]) === String(hang) && v[i][3] === vao) return i + 2;
  return 0;
}

function luuItin_(b) {
  const bk = b.booking || {};
  if (!bk.ma || !bk.vao) return { ok: false, loi: 'thieu_booking', thongBao: 'Itinerary này chưa gắn với booking.' };
  const duLieu = String(b.duLieu || '');
  if (duLieu.length > DAI_TOI_DA) return { ok: false, loi: 'qua_dai', thongBao: 'Itinerary quá dài để lưu (' + duLieu.length + ' ký tự).' };
  const khoa = LockService.getScriptLock();
  khoa.waitLock(10000);
  try {
    const t = tabItin_();
    const luc = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm');
    const hang = [bk.ma, String(bk.hang || ''), String(bk.ten || ''), bk.vao, String(bk.ra || ''), luc, duLieu];
    const so = timDongItin_(t, bk.ma, bk.hang, bk.vao) || t.getLastRow() + 1;
    t.getRange(so, 1, 1, hang.length).setNumberFormat('@').setValues([hang]);
    return { ok: true, capNhat: luc };
  } finally {
    khoa.releaseLock();
  }
}

// Đánh dấu itinerary đã gửi khách (cột 8). Hạn: tối thiểu 10 ngày trước ngày đến (app tự đếm, báo Cần xử lý).
// b = { ma, hang, vao, gui: true|false, nguoi }
function guiItin_(b) {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_ITIN);
  const so = t ? timDongItin_(t, String(b.ma || ''), b.hang, String(b.vao || '')) : 0;
  if (!so) return { ok: false, loi: 'khong_co', thongBao: 'Chưa có itinerary của booking này. Tạo itinerary trước.' };
  if (!t.getRange(1, 8).getValue()) t.getRange(1, 8).setValue(TIEU_DE_ITIN[7]).setFontWeight('bold');
  const nguoi = chu_(b.nguoi, 40);
  const daGui = b.gui ? Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy') + (nguoi ? ' · ' + nguoi : '') : '';
  t.getRange(so, 8).setNumberFormat('@').setValue(daGui);
  return { ok: true, daGui: daGui };
}

function docItin_(b) {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_ITIN);
  if (!t) return { ok: false, loi: 'khong_co', thongBao: 'Chưa có itinerary nào.' };
  const so = timDongItin_(t, String(b.ma || ''), b.hang, String(b.vao || ''));
  if (!so) return { ok: false, loi: 'khong_co', thongBao: 'Không tìm thấy itinerary của booking này.' };
  const d = t.getRange(so, 1, 1, 7).getDisplayValues()[0];
  return { ok: true, capNhat: d[5], duLieu: d[6] };
}

// ---------- Lịch thực tế (tab "Lịch thực tế": mỗi hoạt động 1 dòng) ----------
const TEN_TAB_LICH = 'Lịch thực tế';
const TIEU_DE_LICH = ['ID', 'Mã booking', 'Khách', 'Phòng', 'Số khách', 'Ngày', 'Giờ', 'Hoạt động', 'Team',
  'Trạng thái', 'Ghi chú', 'Thay đổi', 'Sửa bởi', 'Sửa lúc', 'Đã làm lúc', 'Đến giờ', 'Món ăn', 'Đồ uống', 'Liệu trình', 'Dầu massage'];
const SO_COT_LICH = TIEU_DE_LICH.length;
const TEAM_HOP_LE = { spa: 1, yoga: 1, bep: 1, le_tan: 1, hk: 1, ngoai: 1, khach: 1 };   // hk = Housekeeping   // khach = dòng "Thông tin khách"
// ngoai = lịch riêng của khách (đi phố cổ, ra ngoài…): chỉ Lễ tân thấy (Spa/Bếp chỉ xem việc của team mình), không có "Đã làm", đổi thì báo Lễ tân.
const TEAM_CHUNG = { ngoai: 1 };
// Yoga: lớp theo lịch tháng, giáo viên yoga riêng phụ trách → chỉ để xem, không thông báo, không đăng ký máy.
const TEAM_RIENG = { yoga: 1 };
const TT_HOP_LE = { 'Chưa làm': 1, 'Đã làm': 1, 'Huỷ': 1 };

function tabLich_() {
  const ss = SpreadsheetApp.getActive();
  let t = ss.getSheetByName(TEN_TAB_LICH);
  if (!t) {
    t = ss.insertSheet(TEN_TAB_LICH);
    t.getRange(1, 1, 1, SO_COT_LICH).setValues([TIEU_DE_LICH]).setFontWeight('bold');
    t.setFrozenRows(1);
  } else {
    // Tab tạo từ bản cũ (ít cột hơn) → thêm tiêu đề các cột mới ("Đến giờ", "Món ăn", "Đồ uống").
    const dau = t.getRange(1, 1, 1, SO_COT_LICH).getDisplayValues()[0];
    dau.forEach(function (v, i) { if (!v) t.getRange(1, i + 1).setValue(TIEU_DE_LICH[i]).setFontWeight('bold'); });
  }
  return t;
}

function docTatCaLich_() { return nhoTrong_('lich', docTatCaLichGoc_).slice(); }
function docTatCaLichGoc_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_LICH);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, SO_COT_LICH).getDisplayValues().map(function (d, i) {
    return {
      so: i + 2, id: d[0], ma: d[1], khach: d[2], phong: d[3], pax: d[4], ngay: d[5], gio: d[6], hd: d[7],
      team: d[8], tt: d[9], ghiChu: d[10], thayDoi: d[11], suaBoi: d[12], suaLuc: d[13], xongLuc: d[14], den: d[15],
      an: d[16], uong: d[17], lieuTrinh: d[18], dau: d[19],
    };
  }).filter(function (x) { return x.id; });
}

// Đếm hoạt động lịch thực tế theo mã booking + danh sách việc (để app Quản lý biết việc nào team đã / chưa "Đã làm").
// Chỉ gửi giờ, tên hoạt động, team, trạng thái — không gửi ghi chú.
function demLich_() { return nhoTrong_('demLich', demLichGoc_); }
function demLichGoc_() {
  const dem = {}, viec = {};
  docTatCaLich_().forEach(function (x) {
    if (x.team === 'khach') return;
    dem[x.ma] = (dem[x.ma] || 0) + 1;
    (viec[x.ma] = viec[x.ma] || []).push({ ngay: x.ngay, gio: x.gio, den: x.den, hd: chu_(x.hd, 80), team: x.team, tt: x.tt, xongLuc: x.xongLuc });
  });
  return { dem: dem, viec: viec };
}

function sachLich_(x) { const o = Object.assign({}, x); delete o.so; return o; }
function bayGio_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'); }
function homNayIso_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'); }
function chu_(s, dai) { return sach_(String(s == null ? '' : s)).slice(0, dai || 300); }
function ngayHopLe_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function gioHopLe_(s) { return s === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s)); }

function hangLich_(x) {
  return [x.id, x.ma, x.khach, x.phong, x.pax, x.ngay, x.gio, x.hd, x.team, x.tt, x.ghiChu, x.thayDoi, x.suaBoi, x.suaLuc, x.xongLuc, x.den || '', x.an || '', x.uong || '', x.lieuTrinh || '', x.dau || ''];
}

function ghiDong_(t, so, x) { t.getRange(so, 1, 1, SO_COT_LICH).setNumberFormat('@').setValues([hangLich_(x)]); }

function idMoi_(ds, n) {
  let lon = 0;
  ds.forEach(function (x) { const m = /^H(\d+)$/.exec(x.id); if (m) lon = Math.max(lon, +m[1]); });
  const kq = [];
  for (let i = 1; i <= n; i++) kq.push('H' + ('00000' + (lon + i)).slice(-5));
  return kq;
}

function voiKhoa_(fn) {
  const khoa = LockService.getScriptLock();
  khoa.waitLock(10000);
  NHO_ = {};   // đang sửa: đọc lại Sheet thật, không dùng bản đã đọc trước khi khoá
  try { return fn(); } finally { NHO_ = {}; khoa.releaseLock(); }
}

// Chốt lịch lúc khách check-in: chép itinerary thành từng hoạt động.
// b = { booking:{ma,ten,phong,pax}, hoatDong:[{ngay,gio,hd,team,ghiChu}], thongTin, nguoi, ghiDe }
function chotLich_(b) {
  const bk = b.booking || {};
  if (!bk.ma) return { ok: false, loi: 'thieu_booking', thongBao: 'Thiếu booking.' };
  const ds = Array.isArray(b.hoatDong) ? b.hoatDong.slice(0, 200) : [];
  if (!ds.length) return { ok: false, loi: 'trong', thongBao: 'Lịch chưa có hoạt động nào.' };
  for (let i = 0; i < ds.length; i++) {
    if (!ngayHopLe_(ds[i].ngay) || !gioHopLe_(ds[i].gio || '') || !gioHopLe_(ds[i].den || '')) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Ngày / giờ không hợp lệ ở hoạt động ' + (i + 1) + '.' };
  }
  return voiKhoa_(function () {
    const t = tabLich_();
    const tatCa = docTatCaLich_();
    const cu = tatCa.filter(function (x) { return x.ma === bk.ma; });
    if (cu.length && !b.ghiDe) return { ok: false, loi: 'da_chot', thongBao: 'Booking này đã chốt lịch rồi.', soDong: cu.length };
    // Ghi đè: xoá các dòng cũ (từ dưới lên để số hàng không lệch).
    cu.map(function (x) { return x.so; }).sort(function (a, c) { return c - a; }).forEach(function (so) { t.deleteRow(so); });
    const conLai = tatCa.filter(function (x) { return x.ma !== bk.ma; });
    const luc = bayGio_(), nguoi = chu_(b.nguoi, 40);
    const ids = idMoi_(conLai, ds.length + 1);
    const chung = { ma: bk.ma, khach: chu_(bk.ten, 80), phong: chu_(bk.phong, 40), pax: chu_(bk.pax, 10) };
    const moi = [Object.assign({}, chung, { id: ids[0], ngay: ds[0].ngay, gio: '', hd: 'Thông tin khách', team: 'khach', tt: '',
      ghiChu: chu_(b.thongTin, 1000), thayDoi: '', suaBoi: nguoi, suaLuc: luc, xongLuc: '', den: '', an: '', uong: '', lieuTrinh: '', dau: '' })];
    ds.forEach(function (h, i) {
      moi.push(Object.assign({}, chung, { id: ids[i + 1], ngay: h.ngay, gio: h.gio || '', hd: chu_(h.hd, 200),
        team: TEAM_HOP_LE[h.team] && h.team !== 'khach' ? h.team : 'le_tan', tt: 'Chưa làm', ghiChu: chu_(h.ghiChu, 300),
        thayDoi: '', suaBoi: nguoi, suaLuc: luc, xongLuc: '', den: h.den || '', an: chu_(h.an, 300), uong: chu_(h.uong, 200), lieuTrinh: chu_(h.lieuTrinh, 300), dau: chu_(h.dau, 100) }));
    });
    const dau = t.getLastRow() + 1;
    t.getRange(dau, 1, moi.length, SO_COT_LICH).setNumberFormat('@').setValues(moi.map(hangLich_));
    return { ok: true, capNhat: luc, dong: moi };
  });
}

function docLich_(b) {
  const ma = String(b.ma || '');
  return { ok: true, dong: docTatCaLich_().filter(function (x) { return x.ma === ma; }).map(sachLich_),
    binhLuan: docTatCaBl_().filter(function (x) { return x.ma === ma; }).map(function (x) { const o = Object.assign({}, x); delete o.may; return o; }) };
}

// Sửa 1 hoạt động. b = { id, sua:{ngay,gio,den,hd,team,tt,ghiChu,an,uong,lieuTrinh,dau}, nguoi }
function suaLich_(b) {
  const sua = b.sua || {};
  if (sua.ngay !== undefined && !ngayHopLe_(sua.ngay)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Ngày không hợp lệ.' };
  if (sua.gio !== undefined && !gioHopLe_(sua.gio)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Giờ không hợp lệ.' };
  if (sua.den !== undefined && !gioHopLe_(sua.den)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Giờ kết thúc không hợp lệ.' };
  if (sua.tt !== undefined && sua.tt !== 'Chưa làm' && sua.tt !== 'Huỷ') return { ok: false, loi: 'sai_du_lieu', thongBao: 'Trạng thái không hợp lệ.' };
  if (sua.team !== undefined && (!TEAM_HOP_LE[sua.team] || sua.team === 'khach')) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Team không hợp lệ.' };
  return voiKhoa_(function () {
    const x = docTatCaLich_().filter(function (d) { return d.id === String(b.id || ''); })[0];
    if (!x) return { ok: false, loi: 'khong_co', thongBao: 'Không tìm thấy hoạt động (có thể đã bị xoá).' };
    const mo = [];
    if (sua.ngay !== undefined && sua.ngay !== x.ngay) { mo.push('Đổi ngày ' + ngayNgan_(x.ngay) + ' → ' + ngayNgan_(sua.ngay)); x.ngay = sua.ngay; }
    if (sua.gio !== undefined && sua.gio !== x.gio) { mo.push('Dời giờ ' + (x.gio || '?') + ' → ' + (sua.gio || '?')); x.gio = sua.gio; }
    if (sua.den !== undefined && sua.den !== x.den) { mo.push(sua.den ? 'Kết thúc ' + sua.den : 'Bỏ giờ kết thúc'); x.den = sua.den; }
    if (sua.hd !== undefined && chu_(sua.hd, 200) !== x.hd) { mo.push('Đổi: ' + x.hd + ' → ' + chu_(sua.hd, 200)); x.hd = chu_(sua.hd, 200); }
    if (sua.team !== undefined && sua.team !== x.team && x.team !== 'khach') { mo.push('Chuyển team'); x.team = sua.team; }
    if (sua.tt !== undefined && sua.tt !== x.tt && x.team !== 'khach') {
      mo.push(sua.tt === 'Huỷ' ? 'Huỷ' : 'Khôi phục');
      x.tt = sua.tt; x.xongLuc = '';
    }
    if (sua.an !== undefined && chu_(sua.an, 300) !== x.an && x.team !== 'khach') { x.an = chu_(sua.an, 300); mo.push(x.an ? 'Món: ' + x.an : 'Bỏ món'); }
    if (sua.uong !== undefined && chu_(sua.uong, 200) !== x.uong && x.team !== 'khach') { x.uong = chu_(sua.uong, 200); mo.push(x.uong ? 'Đồ uống: ' + x.uong : 'Bỏ đồ uống'); }
    if (sua.lieuTrinh !== undefined && chu_(sua.lieuTrinh, 300) !== x.lieuTrinh && x.team !== 'khach') { x.lieuTrinh = chu_(sua.lieuTrinh, 300); mo.push(x.lieuTrinh ? 'Liệu trình: ' + x.lieuTrinh : 'Bỏ liệu trình'); }
    if (sua.dau !== undefined && chu_(sua.dau, 100) !== x.dau && x.team !== 'khach') { x.dau = chu_(sua.dau, 100); mo.push(x.dau ? 'Dầu: ' + x.dau : 'Bỏ dầu massage'); }
    if (sua.ghiChu !== undefined && chu_(sua.ghiChu, 1000) !== x.ghiChu) { mo.push('Sửa ghi chú'); x.ghiChu = chu_(sua.ghiChu, x.team === 'khach' ? 1000 : 300); }
    if (!mo.length) return { ok: true, dong: sachLich_(x), khongDoi: true };
    x.thayDoi = mo.join(' · ').slice(0, 300);
    x.suaBoi = chu_(b.nguoi, 40);
    x.suaLuc = bayGio_();
    ghiDong_(SpreadsheetApp.getActive().getSheetByName(TEN_TAB_LICH), x.so, x);
    return { ok: true, dong: sachLich_(x) };
  });
}

// Thêm 1 hoạt động. b = { ma, hd:{ngay,gio,hd,team,ghiChu}, nguoi }
function themLich_(b) {
  const h = b.hd || {};
  if (!ngayHopLe_(h.ngay) || !gioHopLe_(h.gio || '') || !gioHopLe_(h.den || '')) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Ngày / giờ không hợp lệ.' };
  if (!chu_(h.hd)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Chưa ghi tên hoạt động.' };
  return voiKhoa_(function () {
    const tatCa = docTatCaLich_();
    const goc = tatCa.filter(function (x) { return x.ma === String(b.ma || ''); })[0];
    if (!goc) return { ok: false, loi: 'chua_chot', thongBao: 'Booking này chưa chốt lịch.' };
    const x = { id: idMoi_(tatCa, 1)[0], ma: goc.ma, khach: goc.khach, phong: goc.phong, pax: goc.pax, ngay: h.ngay, gio: h.gio || '',
      hd: chu_(h.hd, 200), team: TEAM_HOP_LE[h.team] && h.team !== 'khach' ? h.team : 'le_tan', tt: 'Chưa làm',
      ghiChu: chu_(h.ghiChu, 300), thayDoi: 'Thêm mới', suaBoi: chu_(b.nguoi, 40), suaLuc: bayGio_(), xongLuc: '', den: h.den || '',
      an: chu_(h.an, 300), uong: chu_(h.uong, 200), lieuTrinh: chu_(h.lieuTrinh, 300), dau: chu_(h.dau, 100) };
    const t = tabLich_();
    ghiDong_(t, t.getLastRow() + 1, x);
    return { ok: true, dong: x };
  });
}

// App Vận hành: hoạt động từ 7 ngày trước (31/12, trước đó chỉ hôm qua: để team bấm bù "Đã làm") tới 7 ngày tới (+ dòng "Thông tin khách" của các booking đó).
function docVanHanh_() {
  const hom = homNayIso_();
  const tu = congNgay_(hom, -7), den = congNgay_(hom, 7);
  const tatCa = docTatCaLich_();
  const coMa = {};
  tatCa.forEach(function (x) { if (x.team !== 'khach' && x.ngay >= tu && x.ngay <= den) coMa[x.ma] = 1; });
  return {
    ok: true, capNhat: bayGio_(), homNay: hom, duaDon: docDuaDon_(tu, den), xacNhan: docXacNhan_(tu, den), binhLuan: docBinhLuan_(tu, den),
    booking: docBookingVh_(tu, den), donPhong: docDonPhong_(tu, den), chotLich: docChotLich_(hom),
    dong: tatCa.filter(function (x) { return coMa[x.ma] && (x.team === 'khach' || (x.ngay >= tu && x.ngay <= den)); }).map(sachLich_),
  };
}

// Lễ tân (app Vận hành) chốt lịch: booking đã đến / đến mai, chưa đi. Gửi thêm ghi chú booking (để tách Remark theo team) + itinerary đã lưu.
function docChotLich_(hom) {
  const bang = docBangBooking_();
  if (bang.loi) return [];
  const mai = congNgay_(hom, 1), itin = mucLucItin_(), lich = demLich_();
  return bang.ds.filter(function (x) { return x.vao && x.ra && x.vao <= mai && x.ra >= hom && !laHuy_(x); }).map(function (x) {
    const co = itin.theoMa[x.ma] || itin.theoHang[x.hang + '|' + x.vao];
    return { hang: x.hang, ma: x.ma, ten: x.ten, pax: x.pax, vao: x.vao, ra: x.ra, retreat: x.retreat, noiO: x.noiO, ghiChu: x.ghiChu,
      itin: co ? { ma: co.ma, capNhat: co.capNhat } : null, lich: lich.dem[x.ma] || 0 };
  });
}

// ---------- Lịch theo ngày (app Quản lý: lễ tân hỏi lịch khách từ hôm trước) ----------
// b = { ngay, ma:[mã booking đang ở ngày đó] } → hoạt động trong ngày + thông tin khách + booking nào đã chốt + xác nhận.
function docNgay_(b) {
  const d = String(b.ngay || '');
  if (!ngayHopLe_(d)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Ngày không hợp lệ.' };
  const can = {};
  (Array.isArray(b.ma) ? b.ma.slice(0, 100) : []).forEach(function (m) { can[String(m)] = 1; });
  const tatCa = docTatCaLich_(), chot = {};
  tatCa.forEach(function (x) { if (x.team !== 'khach' && x.ngay === d) can[x.ma] = 1; });
  tatCa.forEach(function (x) { if (can[x.ma]) chot[x.ma] = (chot[x.ma] || 0) + 1; });
  return {
    ok: true, ngay: d, chot: chot, xacNhan: docXacNhan_(d, d), binhLuan: docBinhLuan_(d, d),
    donPhong: docDonPhong_(d, d),   // 10/12: xem lại dọn phòng của ngày bất kỳ (cả ngày đã qua)
    dong: tatCa.filter(function (x) { return can[x.ma] && (x.team === 'khach' || x.ngay === d); }).map(sachLich_),
  };
}

// Tab "Xác nhận lịch": lễ tân đã hỏi khách lịch của 1 ngày (mỗi khách mỗi ngày 1 dòng).
const TEN_TAB_XN = 'Xác nhận lịch';
const TIEU_DE_XN = ['Ngày', 'Mã booking', 'Khách', 'Người xác nhận', 'Lúc'];
function docXacNhan_(tu, den) {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_XN);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, TIEU_DE_XN.length).getDisplayValues()
    .map(function (d) { return { ngay: d[0], ma: d[1], khach: d[2], nguoi: d[3], luc: d[4] }; })
    .filter(function (x) { return x.ma && x.ngay >= tu && x.ngay <= den; });
}
// b = { ma, khach, ngay, xong (true = đã hỏi khách, false = bỏ), nguoi }
function xacNhanNgay_(b) {
  const d = String(b.ngay || ''), ma = String(b.ma || '');
  if (!ngayHopLe_(d) || !ma) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Thiếu ngày hoặc booking.' };
  return voiKhoa_(function () {
    const ss = SpreadsheetApp.getActive();
    let t = ss.getSheetByName(TEN_TAB_XN);
    if (!t) {
      t = ss.insertSheet(TEN_TAB_XN);
      t.getRange(1, 1, 1, TIEU_DE_XN.length).setValues([TIEU_DE_XN]).setFontWeight('bold');
      t.setFrozenRows(1);
    }
    const v = t.getLastRow() > 1 ? t.getRange(2, 1, t.getLastRow() - 1, 2).getDisplayValues() : [];
    for (let i = v.length - 1; i >= 0; i--) if (v[i][0] === d && v[i][1] === ma) t.deleteRow(i + 2);
    if (!b.xong) return { ok: true, xacNhan: null };
    const x = { ngay: d, ma: ma, khach: chu_(b.khach, 80), nguoi: chu_(b.nguoi, 40), luc: bayGio_() };
    t.getRange(t.getLastRow() + 1, 1, 1, TIEU_DE_XN.length).setNumberFormat('@').setValues([[x.ngay, x.ma, x.khach, x.nguoi, x.luc]]);
    return { ok: true, xacNhan: x };
  });
}

// ---------- Bình luận (tab "Bình luận": mỗi bình luận 1 dòng, gắn với 1 hoạt động) ----------
// Team (app Vận hành) báo lại: khách đến muộn, hết dầu…; lễ tân / quản lý trả lời ngay dưới. Chỉ chữ, không ảnh.
const TEN_TAB_BL = 'Bình luận';
const TIEU_DE_BL = ['ID', 'Lúc', 'Ngày việc', 'Mã booking', 'Khách', 'ID việc', 'Việc', 'Team việc', 'Bộ phận viết', 'Người viết', 'Nội dung', 'Máy (mã ẩn, đừng sửa)'];
const BO_PHAN_BL = { spa: 'Spa', bep: 'Bếp', le_tan: 'Lễ tân', hk: 'Housekeeping', quan_ly: 'Quản lý', chu: 'Hương' };
function docTatCaBl_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_BL);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, TIEU_DE_BL.length).getDisplayValues().map(function (d) {
    return { id: d[0], luc: d[1], ngay: d[2], ma: d[3], khach: d[4], idViec: d[5], viec: d[6], team: d[7], boPhan: d[8], nguoi: d[9], noiDung: d[10], may: d[11] };
  }).filter(function (x) { return x.id; });
}
// Bình luận của việc trong ngày tu → den (không gửi mã máy).
function docBinhLuan_(tu, den) {
  return docTatCaBl_().filter(function (x) { return x.ngay >= tu && x.ngay <= den; })
    .map(function (x) { const o = Object.assign({}, x); delete o.may; return o; });
}
function maMay_(token) {
  if (!token || token === 'demo') return '';
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(token))).slice(0, 16);
}
// b = { idViec, noiDung, nguoi, boPhan, token }. PIN Vận hành: bộ phận spa/bep/le_tan; PIN Quản lý: quan_ly.
function binhLuan_(b, vaiTro) {
  const noiDung = chu_(b.noiDung, 500), nguoi = chu_(b.nguoi, 40);
  const boPhan = vaiTro === 'chu' ? 'chu' : vaiTro === 'ql' ? 'quan_ly' : String(b.boPhan || '');
  if (!noiDung) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Chưa ghi nội dung.' };
  if (!nguoi) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Chưa ghi tên người viết.' };
  if (!BO_PHAN_BL[boPhan] || (vaiTro === 'vh' && (boPhan === 'quan_ly' || boPhan === 'chu'))) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Bộ phận không hợp lệ.' };
  const v = docTatCaLich_().filter(function (d) { return d.id === String(b.idViec || '') && d.team !== 'khach'; })[0];
  if (!v) return { ok: false, loi: 'khong_co', thongBao: 'Không tìm thấy hoạt động.' };
  return voiKhoa_(function () {
    const ss = SpreadsheetApp.getActive();
    let t = ss.getSheetByName(TEN_TAB_BL);
    if (!t) {
      t = ss.insertSheet(TEN_TAB_BL);
      t.getRange(1, 1, 1, TIEU_DE_BL.length).setValues([TIEU_DE_BL]).setFontWeight('bold');
      t.setFrozenRows(1);
    }
    Utilities.sleep(2);   // ID theo mili giây: 2 bình luận không trùng ID
    const x = { id: 'BL' + Date.now(), luc: bayGio_(), ngay: v.ngay, ma: v.ma, khach: v.khach, idViec: v.id,
      viec: chu_((v.gio ? v.gio + ' ' : '') + v.hd, 120), team: v.team, boPhan: boPhan, nguoi: nguoi, noiDung: noiDung };
    t.getRange(t.getLastRow() + 1, 1, 1, TIEU_DE_BL.length).setNumberFormat('@')
      .setValues([[x.id, x.luc, x.ngay, x.ma, x.khach, x.idViec, x.viec, x.team, x.boPhan, x.nguoi, x.noiDung, maMay_(b.token)]]);
    return { ok: true, binhLuan: x };
  });
}

// ---------- Đưa đón (tab "Đưa đón": mỗi chuyến xe 1 dòng) ----------
// App Quản lý tạo / sửa chuyến; lễ tân (app Vận hành) bấm "Đã đón / Đã tiễn". Không lưu số điện thoại.
const TEN_TAB_XE = 'Đưa đón';
const TIEU_DE_XE = ['ID', 'Mã booking', 'Khách', 'Đón/Tiễn', 'Ngày', 'Giờ', 'Chuyến bay', 'Điểm', 'Số khách', 'Hành lý', 'Xe',
  'Tài xế', 'Ghi chú', 'Trạng thái', 'Sửa bởi', 'Sửa lúc', 'Xong lúc'];
const SO_COT_XE = TIEU_DE_XE.length;
const TT_XE = { 'Chưa báo': 1, 'Đã báo': 1, 'Xong': 1, 'Huỷ': 1 };

function tabXe_() {
  const ss = SpreadsheetApp.getActive();
  let t = ss.getSheetByName(TEN_TAB_XE);
  if (!t) {
    t = ss.insertSheet(TEN_TAB_XE);
    t.getRange(1, 1, 1, SO_COT_XE).setValues([TIEU_DE_XE]).setFontWeight('bold');
    t.setFrozenRows(1);
  }
  return t;
}
function docTatCaXe_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_XE);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, SO_COT_XE).getDisplayValues().map(function (d, i) {
    return { so: i + 2, id: d[0], ma: d[1], khach: d[2], loai: d[3], ngay: d[4], gio: d[5], chuyenBay: d[6], diem: d[7], soKhach: d[8],
      hanhLy: d[9], xe: d[10], taiXe: d[11], ghiChu: d[12], tt: d[13], suaBoi: d[14], suaLuc: d[15], xongLuc: d[16] };
  }).filter(function (x) { return x.id; });
}
function ghiXe_(t, so, x) {
  t.getRange(so, 1, 1, SO_COT_XE).setNumberFormat('@').setValues([[x.id, x.ma, x.khach, x.loai, x.ngay, x.gio, x.chuyenBay, x.diem,
    x.soKhach, x.hanhLy, x.xe, x.taiXe, x.ghiChu, x.tt, x.suaBoi, x.suaLuc, x.xongLuc]]);
}
function docDuaDon_(tu, den) {
  return docTatCaXe_().filter(function (x) { return x.ngay >= tu && x.ngay <= den; }).map(sachLich_);
}

// Tạo (không có id) hoặc sửa 1 chuyến. b = { xe:{ id?, ma, khach, loai, ngay, gio, chuyenBay, diem, soKhach, hanhLy, xe, taiXe, ghiChu, tt }, nguoi }
function luuXe_(b) {
  const v = b.xe || {};
  const loai = v.loai === 'Tiễn' ? 'Tiễn' : 'Đón';
  if (!ngayHopLe_(v.ngay)) return { ok: false, thongBao: 'Ngày không hợp lệ.' };
  if (!gioHopLe_(String(v.gio || ''))) return { ok: false, thongBao: 'Giờ không hợp lệ.' };
  const tt = TT_XE[v.tt] ? v.tt : 'Chưa báo';
  return voiKhoa_(function () {
    const t = tabXe_();
    const ds = docTatCaXe_();
    let x = v.id ? ds.filter(function (d) { return d.id === String(v.id); })[0] : null;
    if (v.id && !x) return { ok: false, thongBao: 'Không tìm thấy chuyến xe.' };
    if (!x) {
      let lon = 0;
      ds.forEach(function (d) { const m = /^X(\d+)$/.exec(d.id); if (m) lon = Math.max(lon, +m[1]); });
      x = { so: t.getLastRow() + 1, id: 'X' + ('00000' + (lon + 1)).slice(-5), xongLuc: '' };
    }
    Object.assign(x, {
      ma: String(v.ma || '').slice(0, 80), khach: chu_(v.khach, 120), loai: loai, ngay: v.ngay, gio: String(v.gio || ''),
      chuyenBay: chu_(v.chuyenBay, 30), diem: chu_(v.diem, 100), soKhach: chu_(v.soKhach, 5), hanhLy: chu_(v.hanhLy, 60),
      xe: chu_(v.xe, 40), taiXe: chu_(v.taiXe, 60), ghiChu: chu_(v.ghiChu, 300), tt: tt,
      suaBoi: chu_(b.nguoi, 40), suaLuc: bayGio_(),
    });
    if (tt !== 'Xong') x.xongLuc = '';
    ghiXe_(t, x.so, x);
    return { ok: true, xe: sachLich_(x) };
  });
}

// ---------- Giữ phòng (tab "Giữ phòng": mỗi lượt giữ 1 dòng) ----------
// Phòng Spa House dùng cho việc khác, không phải retreat (VD "TTC"): không phải booking nên không vào báo cáo, itinerary, dọn phòng.
// Bỏ giữ = Trạng thái "Đã bỏ" (không xoá dòng). Chỉ PIN Quản lý / Hương.
const TEN_TAB_GIU = 'Giữ phòng';
const TIEU_DE_GIU = ['ID', 'Phòng', 'Từ ngày', 'Từ giờ', 'Đến ngày', 'Đến giờ', 'Lý do', 'Trạng thái', 'Người sửa', 'Sửa lúc'];
const SO_COT_GIU = TIEU_DE_GIU.length;
const PHONG_GIU = ['SPA - LÚA', 'SPA - TRƯỚC'];   // giống PHONG_DON trong app.js

function docTatCaGiu_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_GIU);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, SO_COT_GIU).getDisplayValues().map(function (d, i) {
    return { so: i + 2, id: d[0], phong: d[1], tu: d[2], gioTu: d[3], den: d[4], gioDen: d[5], lyDo: d[6], tt: d[7], suaBoi: d[8], suaLuc: d[9] };
  }).filter(function (x) { return x.id; });
}
function docGiu_() {
  return docTatCaGiu_().filter(function (x) {
    return x.tt !== 'Đã bỏ' && ngayHopLe_(x.tu) && ngayHopLe_(x.den) && x.gioTu && x.gioDen && gioHopLe_(x.gioTu) && gioHopLe_(x.gioDen);
  }).map(sachLich_);
}

// Tạo (không có id), sửa hoặc bỏ 1 lượt giữ. b = { giu:{ id?, phong, tu, gioTu, den, gioDen, lyDo }, bo?:true, nguoi }
function luuGiu_(b) {
  const v = b.giu || {};
  const gioTu = String(v.gioTu || ''), gioDen = String(v.gioDen || ''), lyDo = chu_(v.lyDo, 80);
  if (!b.bo) {
    if (PHONG_GIU.indexOf(v.phong) < 0) return { ok: false, thongBao: 'Phòng không hợp lệ.' };
    if (!ngayHopLe_(v.tu) || !ngayHopLe_(v.den)) return { ok: false, thongBao: 'Ngày không hợp lệ.' };
    if (!gioTu || !gioDen || !gioHopLe_(gioTu) || !gioHopLe_(gioDen)) return { ok: false, thongBao: 'Giờ không hợp lệ.' };
    if (v.tu + gioTu >= v.den + gioDen) return { ok: false, thongBao: 'Lúc trả phòng phải sau lúc bắt đầu giữ.' };
    if (!lyDo) return { ok: false, thongBao: 'Ghi lý do giữ phòng.' };
  }
  const phongDoi = {};
  const kq = voiKhoa_(function () {
    const ss = SpreadsheetApp.getActive();
    const ds = docTatCaGiu_();
    let x = v.id ? ds.filter(function (d) { return d.id === String(v.id); })[0] : null;
    if ((v.id || b.bo) && !x) return { ok: false, thongBao: 'Không tìm thấy lượt giữ phòng này. Bấm tải lại rồi thử lại.' };
    if (!b.bo) {
      const trung = ds.filter(function (d) {
        return d.tt !== 'Đã bỏ' && d.id !== String(v.id || '') && d.phong === v.phong && d.tu + d.gioTu < v.den + gioDen && v.tu + gioTu < d.den + d.gioDen;
      })[0];
      if (trung) return { ok: false, thongBao: 'Phòng này đã giữ cho "' + trung.lyDo + '" từ ' + ngayNgan_(trung.tu) + ' đến ' + ngayNgan_(trung.den) + '.' };
    }
    let t = ss.getSheetByName(TEN_TAB_GIU);
    if (!t) {
      t = ss.insertSheet(TEN_TAB_GIU);
      t.getRange(1, 1, 1, SO_COT_GIU).setValues([TIEU_DE_GIU]).setFontWeight('bold');
      t.setFrozenRows(1);
    }
    if (!x) {
      let lon = 0;
      ds.forEach(function (d) { const m = /^G(\d+)$/.exec(d.id); if (m) lon = Math.max(lon, +m[1]); });
      x = { so: t.getLastRow() + 1, id: 'G' + ('00000' + (lon + 1)).slice(-5) };
    } else phongDoi[x.phong] = 1;
    if (!b.bo) Object.assign(x, { phong: v.phong, tu: v.tu, gioTu: gioTu, den: v.den, gioDen: gioDen, lyDo: lyDo });
    phongDoi[x.phong] = 1;
    Object.assign(x, { tt: b.bo ? 'Đã bỏ' : 'Đang giữ', suaBoi: chu_(b.nguoi, 40), suaLuc: bayGio_() });
    t.getRange(x.so, 1, 1, SO_COT_GIU).setNumberFormat('@')
      .setValues([[x.id, x.phong, x.tu, x.gioTu, x.den, x.gioDen, x.lyDo, x.tt, x.suaBoi, x.suaLuc]]);
    SpreadsheetApp.flush();
    return { ok: true, giu: sachLich_(x), bo: !!b.bo };
  });
  // Vẽ lại hàng của phòng vừa đổi ở tab "Naia Spa House"; lỗi vẽ không làm hỏng việc lưu.
  if (kq.ok) try { capNhatLichPhong(Object.keys(phongDoi)); } catch (x) { console.warn('Vẽ lịch phòng: ' + x); }
  return kq;
}

// Lễ tân bấm "Đã đón / Đã tiễn" (hoặc bỏ). b = { id, xong:true|false }
function xongXe_(b) {
  return voiKhoa_(function () {
    const x = docTatCaXe_().filter(function (d) { return d.id === String(b.id || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy chuyến xe.' };
    if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Chuyến này đã huỷ.' };
    x.tt = b.xong ? 'Xong' : 'Đã báo';
    x.xongLuc = b.xong ? bayGio_() : '';
    ghiXe_(SpreadsheetApp.getActive().getSheetByName(TEN_TAB_XE), x.so, x);
    return { ok: true, xe: sachLich_(x) };
  });
}

// Team đánh dấu "Đã làm" (hoặc bỏ đánh dấu). b = { id, xong:true|false }
function danhDau_(b) {
  return voiKhoa_(function () {
    const x = docTatCaLich_().filter(function (d) { return d.id === String(b.id || ''); })[0];
    if (!x || x.team === 'khach') return { ok: false, loi: 'khong_co', thongBao: 'Không tìm thấy hoạt động.' };
    if (x.tt === 'Huỷ') return { ok: false, loi: 'da_huy', thongBao: 'Hoạt động này đã bị huỷ.' };
    if (TEAM_CHUNG[x.team]) return { ok: false, loi: 'khong_can', thongBao: 'Lịch riêng của khách không cần đánh dấu.' };
    x.tt = b.xong ? 'Đã làm' : 'Chưa làm';
    x.xongLuc = b.xong ? bayGio_() : '';
    ghiDong_(SpreadsheetApp.getActive().getSheetByName(TEN_TAB_LICH), x.so, x);
    return { ok: true, dong: sachLich_(x) };
  });
}

function congNgay_(iso, n) {
  const p = iso.split('-');
  const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
  return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
}
function ngayNgan_(iso) { const p = String(iso || '').split('-'); return p.length === 3 ? (+p[2]) + '/' + (+p[1]) : '?'; }

// Trả 'yyyy-MM-dd' nếu đọc được ngày, không thì iso = ''.
function ngay_(gt, chu, tz) {
  if (gt instanceof Date && !isNaN(gt)) {
    const y = gt.getFullYear();
    if (y >= 2000 && y <= 2100) return { iso: Utilities.formatDate(gt, tz, 'yyyy-MM-dd'), chu: chu };
    return { iso: '', chu: chu };
  }
  return { iso: docNgayChu_(chu), chu: chu };
}

const THANG = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// Đọc "3-Jan-26", "14-Jan-2026", "15-09-2026", "15/09/2026".
function docNgayChu_(s) {
  s = String(s || '').trim();
  let m = s.match(/^(\d{1,2})[-\/ .]([A-Za-z]{3})[A-Za-z]*[-\/ .](\d{2,4})$/);
  let d, mo, y;
  if (m) {
    d = +m[1]; mo = THANG[m[2].toLowerCase()]; y = +m[3];
  } else {
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);
    if (!m) return '';
    d = +m[1]; mo = +m[2]; y = +m[3];
  }
  if (m[3].length === 2) y += 2000;
  if (!mo || mo > 12 || d < 1 || d > 31 || y < 2000 || y > 2100) return '';
  return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
}

// Xoá email, số điện thoại (chuỗi >= 8 chữ số, có thể có + ( ) - khoảng trắng).
function sach_(s) {
  return String(s || '')
    .replace(/[‪-‮⁦-⁩]/g, '')
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '')
    .replace(/\+?\(?\d[\d\s()‐-―-]{6,}\d/g, function (x) {
      return x.replace(/\D/g, '').length >= 8 ? '' : x;
    })
    .replace(/\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function traJson_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- Thông báo điện thoại (Firebase Cloud Messaging) ----------
// Mỗi 5 phút (trigger) gom các thay đổi mới ở tab "Lịch thực tế" → gửi 1 thông báo cho mỗi máy,
// đúng team (Lễ tân nhận tất cả). Chỉ báo việc của hôm nay → 2 ngày tới (và việc bị đổi ngày).
const TEN_TAB_TB = 'Thiết bị';
const TIEU_DE_TB = ['Token thông báo (đừng sửa)', 'Team', 'Cập nhật', 'Máy'];
const PHUT_TB = 5;
const URL_MO_TB = 'van-hanh/?man=thay-doi';

function tabTb_() {
  const ss = SpreadsheetApp.getActive();
  let t = ss.getSheetByName(TEN_TAB_TB);
  if (!t) {
    t = ss.insertSheet(TEN_TAB_TB);
    t.getRange(1, 1, 1, TIEU_DE_TB.length).setValues([TIEU_DE_TB]).setFontWeight('bold');
    t.setFrozenRows(1);
  }
  return t;
}
function timToken_(t, token) {
  if (t.getLastRow() < 2) return 0;
  const v = t.getRange(2, 1, t.getLastRow() - 1, 1).getDisplayValues();
  for (let i = 0; i < v.length; i++) if (v[i][0] === token) return i + 2;
  return 0;
}
function docThietBi_() {
  const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_TB);
  if (!t || t.getLastRow() < 2) return [];
  return t.getRange(2, 1, t.getLastRow() - 1, 2).getDisplayValues()
    .filter(function (d) { return d[0]; })
    .map(function (d) { return { token: d[0], team: d[1] }; });
}

// App Vận hành gửi lên sau khi người dùng bấm "Bật thông báo". b = { token, team, may }
// App Quản lý (viec_owner.js) đăng ký team 'owner' (chỉ PIN Owner) hoặc 'thu_ky' (PIN Quản lý / Owner).
function dangKyThietBi_(b, vaiTro) {
  const token = String(b.token || ''), team = String(b.team || '');
  if (!/^[\w:.\-]{20,4096}$/.test(token)) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Mã thiết bị không hợp lệ.' };
  if (TEAM_VIEC[team]) {
    if (team === 'owner' ? vaiTro !== 'chu' : vaiTro !== 'ql' && vaiTro !== 'chu') return { ok: false, loi: 'sai_quyen', thongBao: 'Mã PIN này không bật được thông báo việc Hương.' };
  } else if (!TEAM_HOP_LE[team] || team === 'khach' || TEAM_RIENG[team]) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Team không hợp lệ.' };
  return voiKhoa_(function () {
    const t = tabTb_();
    const so = timToken_(t, token) || t.getLastRow() + 1;
    t.getRange(so, 1, 1, TIEU_DE_TB.length).setNumberFormat('@').setValues([[token, team, bayGio_(), chu_(b.may, 60)]]);
    return { ok: true };
  });
}
function huyThietBi_(b) {
  return voiKhoa_(function () {
    const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_TB);
    const so = t ? timToken_(t, String(b.token || '')) : 0;
    if (so) t.deleteRow(so);
    return { ok: true };
  });
}
function xoaToken_(ds) {
  if (!ds.length) return;
  voiKhoa_(function () {
    const t = SpreadsheetApp.getActive().getSheetByName(TEN_TAB_TB);
    if (!t) return;
    ds.forEach(function (token) { const so = timToken_(t, token); if (so) t.deleteRow(so); });
  });
}

// Khoá nhận biết 1 lần sửa (sửa 2 lần trong cùng 1 phút vẫn khác khoá).
function khoaSua_(x) { return [x.id, x.suaLuc, x.thayDoi, x.ngay, x.gio, x.hd, x.tt, x.ghiChu.length].join('|'); }

// "03/12/2026 14:05" → "202612031405" (so sánh được)
function moc_(s) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(String(s || ''));
  return m ? m[3] + m[2] + m[1] + m[4] + m[5] : '';
}

// Trigger gọi mỗi PHUT_TB phút (tạo bằng batThongBao). Không chạy tay cũng được.
// Tiêu đề thông báo theo bộ phận của máy: nhìn màn hình khoá là biết tin của team nào.
const NHAN_TB = { spa: '🧖 SPA', bep: '🍳 BẾP', le_tan: '🛎 LỄ TÂN', hk: '🧹 HOUSEKEEPING', owner: '⏰ NHẮC VIỆC', thu_ky: '📌 PA' };
// Máy của Owner / thư ký chỉ nhận tin việc của đúng mình (máy Lễ tân KHÔNG nhận), mở app Quản lý.
const TEAM_VIEC = { owner: 1, thu_ky: 1 };
const URL_VIEC = { owner: 'quan-ly/?man=chu', thu_ky: 'quan-ly/?man=viec' };
const TEN_TEAM_TB = { spa: 'Spa', bep: 'Bếp', le_tan: 'Lễ tân', hk: 'Housekeeping', yoga: 'Yoga', ngoai: 'Khách ra ngoài', owner: 'Hương', thu_ky: 'Thư ký Hương' };

const GIO_BAO_DP_MAI = 17;   // giờ báo Housekeeping việc dọn phòng ngày mai (17:00)
// Việc dọn phòng ngày d (chỉ sau check-out / trước check-in, tính từ tab Retreat). Cùng phòng có khách đi + khách đến → gap.
function donPhongMai_(d) {
  const ds = [];
  docBookingVh_(d, d).forEach(function (b) {
    if (b.ra === d) ds.push({ loai: 'ra', ma: b.ma, phong: b.phong || '', khach: b.ten });
    else if (b.vao === d) ds.push({ loai: 'vao', ma: b.ma, phong: b.phong || '', khach: b.ten });
  });
  ds.forEach(function (x) {
    const p = String(x.phong).trim().toUpperCase();
    x.gap = !!p && ds.some(function (y) { return y !== x && y.loai !== x.loai && String(y.phong).trim().toUpperCase() === p; });
  });
  return ds.sort(function (a, b) { return (a.loai === 'ra' ? 0 : 1) - (b.loai === 'ra' ? 0 : 1) || String(a.phong).localeCompare(String(b.phong)); });
}

// ---------- Nhắc dọn phòng ----------
const GIO_TU_NHAC_DP = 12;    // 12:00: tự nhắc Housekeeping nếu phòng khách đến hôm nay (check-in 14:00) chưa dọn
const NHAC_CACH_PHUT = 10;    // bấm "Nhắc HK" cùng 1 phòng: cách nhau ít nhất 10 phút
// Giờ đã nhắc hôm nay: { id việc: 'HH:mm' } (Script Properties NHAC_DP, tự xoá sang ngày mới)
function docNhacDp_() {
  let k = {};
  try { k = JSON.parse(PropertiesService.getScriptProperties().getProperty('NHAC_DP') || '{}'); } catch (e) { k = {}; }
  return k.ngay === homNayIso_() ? (k.ds || {}) : {};
}
// Quản lý bấm "Nhắc HK" cạnh phòng chưa dọn → gửi thông báo ngay cho Housekeeping (+ Lễ tân).
// b = { viec:{ id, khach, phong }, nguoi }
function nhacDonPhong_(b) {
  const v = b.viec || {};
  const m = /^(vao|ra|o)\|(.+)\|(\d{4}-\d{2}-\d{2})$/.exec(String(v.id || ''));
  if (!m || m[3] !== homNayIso_()) return { ok: false, loi: 'sai_du_lieu', thongBao: 'Chỉ nhắc được việc dọn phòng hôm nay.' };
  const x = docTatCaDp_().filter(function (d) { return d.id === v.id; })[0];
  if (x && x.tt) return { ok: false, thongBao: 'Phòng này đã dọn xong rồi.' };
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('FCM_SA')) return { ok: false, thongBao: 'Chưa bật thông báo (chưa có FCM_SA), chưa nhắc được.' };
  const ds = docNhacDp_(), gio = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HH:mm');
  if (ds[v.id]) {
    const phut = function (s) { const a = String(s).split(':'); return Number(a[0]) * 60 + Number(a[1]); };
    if (phut(gio) - phut(ds[v.id]) < NHAC_CACH_PHUT) return { ok: false, thongBao: 'Vừa nhắc lúc ' + ds[v.id] + '. Đợi ' + NHAC_CACH_PHUT + ' phút rồi nhắc lại.' };
  }
  const loai = { vao: 'trước check-in', ra: 'sau check-out', o: 'trong kỳ ở' }[m[1]];
  const ai = chu_(b.nguoi, 40);
  guiTin_([{ team: 'hk', chu: '🔔 ' + (ai ? ai + ' nhắc' : 'Quản lý nhắc') + ': dọn phòng ' + (chu_(v.phong, 60) || '?') + ' (' + loai + ', ' + chu_(v.khach, 120) + ')' +
    (m[1] === 'vao' ? ' trước 14:00' : x && x.gio ? ' lúc ' + x.gio : '') }], 'Nhắc dọn phòng');
  ds[v.id] = gio;
  p.setProperty('NHAC_DP', JSON.stringify({ ngay: homNayIso_(), ds: ds }));
  return { ok: true, luc: gio };
}

function guiThongBaoDinhKy() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('FCM_SA')) return;
  const khoa = LockService.getScriptLock();
  if (!khoa.tryLock(5000)) return;   // đang có người sửa → để lần sau
  let tin = [];
  try {
    const tatCa = docTatCaLich_();
    const mocCu = p.getProperty('TB_MOC') || '';
    let daGui = {};
    try { daGui = JSON.parse(p.getProperty('TB_DA_GUI') || '{}'); } catch (e) { daGui = {}; }
    const moi = tatCa.filter(function (x) { const m = moc_(x.suaLuc); return m && m >= mocCu && !daGui[khoaSua_(x)]; });
    let mocMoi = mocCu;
    moi.forEach(function (x) { const m = moc_(x.suaLuc); if (m > mocMoi) mocMoi = m; });
    // Nhớ các dòng ở đúng phút mốc (để lần sau không gửi lại, mà dòng mới cùng phút vẫn được gửi).
    const ganMoc = mocMoi === mocCu ? daGui : {};
    tatCa.forEach(function (x) { if (moc_(x.suaLuc) === mocMoi) ganMoc[khoaSua_(x)] = 1; });
    p.setProperty('TB_MOC', mocMoi);
    p.setProperty('TB_DA_GUI', JSON.stringify(ganMoc));
    if (mocCu) tin = tinThayDoi_(moi, tatCa);   // lần đầu chạy: chỉ ghi mốc, không gửi
    // Bình luận mới (ID tăng dần theo thời gian).
    const bl = docTatCaBl_(), blCu = p.getProperty('TB_BL_MOC');
    const blMoc = bl.reduce(function (m, x) { return x.id > m ? x.id : m; }, blCu || '');
    if (blCu !== null) tin = tin.concat(bl.filter(function (x) { return x.id > blCu; }).map(tinBinhLuan_));
    p.setProperty('TB_BL_MOC', blMoc);
    // Lễ tân vừa hỏi khách "Cần dọn" (dọn trong kỳ ở) → báo Housekeeping.
    const dpCu = p.getProperty('TB_DP_MOC');
    let dpMoc = dpCu || '';
    docTatCaDp_().forEach(function (x) {
      const m = moc_(x.hoiLuc);
      if (!m) return;
      if (m > dpMoc) dpMoc = m;
      if (dpCu !== null && m > dpCu && x.can === 'Cần dọn' && !x.tt) {
        tin.push({ team: 'hk', chu: '🧹 ' + (x.phong || '?') + ' · ' + x.khach + ': cần dọn ' + (x.ngay === homNayIso_() ? 'hôm nay' : ngayNgan_(x.ngay)) + (x.gio ? ' lúc ' + x.gio : '') });
      }
    });
    p.setProperty('TB_DP_MOC', dpMoc);
    // Báo trước 1 ngày: từ GIO_BAO_DP_MAI giờ, gửi Housekeeping (+ Lễ tân) danh sách phòng cần dọn ngày mai.
    // Sau đó nếu booking ngày mai thay đổi (thêm / huỷ / đổi phòng) thì gửi lại bản cập nhật.
    const mai = congNgay_(homNayIso_(), 1);
    if (Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'H')) >= GIO_BAO_DP_MAI) {
      const dsMai = donPhongMai_(mai), khoaMai = mai + '#' + dsMai.map(function (x) { return x.loai + x.phong + x.khach; }).join('|');
      const daBao = p.getProperty('TB_DP_MAI') || '';
      if (khoaMai !== daBao && (dsMai.length || daBao.indexOf(mai + '#') === 0)) {
        const lan2 = daBao.indexOf(mai + '#') === 0;
        // Phòng đổi khách (khách đi + khách đến cùng phòng) ghi 1 lần: "đổi khách P (A → B) GẤP".
        const dongTb = [];
        dsMai.forEach(function (x) {
          if (x.gap && x.loai === 'vao') return;
          const v = x.gap ? dsMai.filter(function (y) { return y.loai === 'vao' && y.gap && String(y.phong).trim().toUpperCase() === String(x.phong).trim().toUpperCase(); })[0] : null;
          dongTb.push(v ? 'đổi khách ' + (x.phong || '?') + ' (' + x.khach + ' → ' + v.khach + ') GẤP'
            : (x.loai === 'ra' ? 'sau check-out ' : 'trước check-in ') + (x.phong || '?') + ' (' + x.khach + ')' + (x.gap ? ' GẤP' : ''));
        });
        tin.push({ team: 'hk', chu: '🧹 ' + (lan2 ? 'Cập nhật · ' : '') + 'Mai (' + ngayNgan_(mai) + ') dọn ' + dongTb.length + ' phòng' +
          (dongTb.length ? ': ' + dongTb.join(' · ') : '') });
        p.setProperty('TB_DP_MAI', khoaMai);
      }
    }
    // 12:00: phòng khách đến hôm nay chưa dọn → tự nhắc Housekeeping 1 lần.
    const hom = homNayIso_();
    if (Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'H')) >= GIO_TU_NHAC_DP && p.getProperty('TB_DP_TU_NHAC') !== hom) {
      const daDon = {};
      docTatCaDp_().forEach(function (x) { if (x.tt) daDon[x.id] = 1; });
      const chua = donPhongMai_(hom).filter(function (x) { return x.loai === 'vao' && !daDon['vao|' + x.ma + '|' + hom]; });
      if (chua.length) tin.push({ team: 'hk', chu: '🔔 Còn ' + chua.length + ' phòng chưa dọn, khách đến 14:00: ' +
        chua.map(function (x) { return (x.phong || '?') + ' (' + x.khach + ')' + (x.gap ? ' GẤP' : ''); }).join(' · ') });
      p.setProperty('TB_DP_TU_NHAC', hom);
    }
    // Việc Owner ↔ thư ký (Firestore 'viec'): lỗi ở đây không chặn các thông báo khác.
    try { tin = tin.concat(tinViec_(p)); } catch (e) { console.log('PA: ' + e.message); }
  } finally {
    khoa.releaseLock();
  }
  guiTin_(tin);
}

// Gửi danh sách tin tới các máy: máy team X nhận tin team X; máy Lễ tân nhận tất cả.
function guiTin_(tin, tieuDeRieng) {
  if (!tin.length) return;
  const hong = [];
  docThietBi_().forEach(function (tb) {
    const daCo = {}, mayNay = maMay_(tb.token);
    const cua = tin.filter(function (t) {
      if (TEAM_VIEC[t.team] || TEAM_VIEC[tb.team] ? t.team !== tb.team : !(t.team === '*' || tb.team === 'le_tan' || t.team === tb.team)) return false;
      if (daCo[t.chu]) return false;
      if (t.may && t.may === mayNay) return false;   // không báo lại cho chính máy vừa viết bình luận
      daCo[t.chu] = 1;
      return true;
    });
    if (!cua.length) return;
    const nhan = NHAN_TB[tb.team] || 'Naia';
    const tieuDe = nhan + ' · ' + (cua.length > 1 ? cua.length + ' tin mới' : cua[0].tieu || tieuDeRieng || (cua[0].bl ? 'Bình luận mới' : 'Lịch thay đổi'));
    // Máy Lễ tân nhận tin của mọi team → ghi thêm [Spa] / [Bếp] đầu dòng.
    const dong = cua.map(function (t) { return (tb.team === 'le_tan' && TEN_TEAM_TB[t.team] && t.team !== 'le_tan' && t.team !== 'ngoai' ? '[' + TEN_TEAM_TB[t.team] + '] ' : '') + t.chu; });
    const noiDung = dong.slice(0, 4).join('\n') + (dong.length > 4 ? '\n… xem thêm trong app' : '');
    const viec = TEAM_VIEC[tb.team];
    if (guiFcm_(tb.token, tieuDe, noiDung, viec ? URL_VIEC[tb.team] : '', viec ? 'naia-viec' : '') === 'hong') hong.push(tb.token);
  });
  xoaToken_(hong);
}

// 1 bình luận → tin cho team của việc (+ Lễ tân). Việc "khách ra ngoài" → chỉ Lễ tân.
function tinBinhLuan_(x) {
  const hom = homNayIso_();
  const ngay = x.ngay === hom ? 'hôm nay' : x.ngay === congNgay_(hom, 1) ? 'mai' : ngayNgan_(x.ngay);
  return { team: TEAM_CHUNG[x.team] ? 'le_tan' : x.team, bl: true, may: x.may,
    chu: '💬 ' + x.nguoi + ' (' + (BO_PHAN_BL[x.boPhan] || x.boPhan) + ') · ' + x.khach + ' ' + ngay + ' ' + x.viec + ': ' + x.noiDung };
}

// Các dòng thay đổi → [{ team ('*' = mọi team), chu }]
function tinThayDoi_(moi, tatCa) {
  const hom = homNayIso_(), den = congNgay_(hom, 2);
  const tin = [];
  moi.forEach(function (x) {
    if (x.team === 'khach') {
      if (!x.thayDoi) {   // vừa chốt lịch
        const teams = {};
        tatCa.forEach(function (v) { if (v.ma === x.ma && v.team !== 'khach' && !TEAM_RIENG[v.team] && !TEAM_CHUNG[v.team] && v.tt !== 'Huỷ' && v.ngay >= hom && v.ngay <= den) teams[v.team] = 1; });
        Object.keys(teams).forEach(function (tm) { tin.push({ team: tm, chu: '📋 Lịch mới: ' + x.khach + (x.phong ? ' (' + x.phong + ')' : '') }); });
      } else {
        tin.push({ team: '*', chu: '📝 ' + x.khach + ': sửa thông tin khách' });
      }
      return;
    }
    if (!x.thayDoi || TEAM_RIENG[x.team]) return;   // dòng tạo lúc chốt → đã báo bằng "Lịch mới"; yoga không báo
    if (!((x.ngay >= hom && x.ngay <= den) || /Đổi ngày/.test(x.thayDoi))) return;
    const ngay = x.ngay === hom ? 'hôm nay' : x.ngay === congNgay_(hom, 1) ? 'mai' : ngayNgan_(x.ngay);
    const gio = (x.gio || '') + (x.den ? '–' + x.den : '');
    if (TEAM_CHUNG[x.team]) tin.push({ team: 'le_tan', chu: '🚶 ' + x.khach + ' · ' + ngay + ' ' + gio + ' ' + x.hd + ': ' + x.thayDoi });
    else tin.push({ team: x.team, chu: '↻ ' + x.khach + ' · ' + ngay + ' ' + gio + ' ' + x.hd + ': ' + x.thayDoi });
  });
  return tin;
}

// ---------- Việc Owner ↔ thư ký: đọc Firestore 'viec' (app Quản lý, viec_owner.js) ----------
// Dùng chung khoá FCM_SA (service account của dự án Firebase naia-van-hanh) để đọc Firestore.
function tokenFs_(sa) {
  const cache = CacheService.getScriptCache(), daCo = cache.get('fs_oauth');
  if (daCo) return daCo;
  const bay = Math.floor(Date.now() / 1000);
  const b64 = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); };
  const dau = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: bay, exp: bay + 3600,
  }));
  const ky = b64(Utilities.computeRsaSha256Signature(dau, sa.private_key));
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: dau + '.' + ky } });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.access_token) throw new Error('Không lấy được quyền Firestore. ' + r.getContentText().slice(0, 200));
  cache.put('fs_oauth', j.access_token, 3000);
  return j.access_token;
}
function giaTriFs_(v) {
  if (!v || 'nullValue' in v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(giaTriFs_);
  if ('mapValue' in v) { const o = {}; const f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = giaTriFs_(f[k]); }); return o; }
  return null;
}
function docViec_() {
  const sa = JSON.parse(PropertiesService.getScriptProperties().getProperty('FCM_SA'));
  const goc = 'https://firestore.googleapis.com/v1/projects/' + sa.project_id + '/databases/(default)/documents/viec?pageSize=300';
  let kq = [], trang = '';
  for (let i = 0; i < 20; i++) {
    const r = UrlFetchApp.fetch(goc + (trang ? '&pageToken=' + encodeURIComponent(trang) : ''), { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + tokenFs_(sa) } });
    if (r.getResponseCode() === 404) break;
    if (r.getResponseCode() !== 200) throw new Error('Firestore báo lỗi ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 200));
    const j = JSON.parse(r.getContentText() || '{}');
    kq = kq.concat((j.documents || []).map(function (d) {
      const o = { id: String(d.name || '').split('/').pop() };
      Object.keys(d.fields || {}).forEach(function (k) { o[k] = giaTriFs_(d.fields[k]); });
      return o;
    }));
    if (!j.nextPageToken) break;
    trang = j.nextPageToken;
  }
  return kq;
}
// 'YYYY-MM-DDTHH:MM' → '9/12 14:30'
function nhanHanViec_(h) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(String(h || ''));
  return m ? Number(m[3]) + '/' + Number(m[2]) + ' ' + m[4] : '';
}
// So với lần chạy trước (Script Properties TB_VIEC) → tin cho máy Owner / thư ký:
//  - nhắc việc tới giờ (hạn hoặc "nhắc lại sau") → Owner
//  - Owner giao việc mới → thư ký; thư ký bấm Xong → Owner
//  - lời trao đổi mới → bên kia
// Mỗi việc nhớ [mốc nhắc đã gửi, đã báo giao, đã báo xong, số lời trao đổi]. Lần chạy đầu chỉ ghi nhớ, không gửi.
function tinViec_(p) {
  let cu = null;
  try { cu = JSON.parse(p.getProperty('TB_VIEC') || 'null'); } catch (e) { cu = null; }
  const ds = docViec_();
  const tz = Session.getScriptTimeZone(), bay = Utilities.formatDate(new Date(), tz, "yyyy-MM-dd'T'HH:mm");
  const homQua = new Date(Date.now() - 864e5).toISOString(), tuan = new Date(Date.now() - 7 * 864e5).toISOString();
  const tin = [], moi = {};
  const ngan = function (s) { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > 120 ? s.slice(0, 117) + '…' : s; };
  ds.forEach(function (x) {
    if (x.loai !== 'nhac' && x.loai !== 'giao') return;
    if (x.kpi) { tinKpi_(x, cu, moi, tin, bay, homQua, tuan, ngan); return; }   // việc KPI (app Lịch, 21/12)
    const bl = Array.isArray(x.bl) ? x.bl : [];
    const moc = x.hoanDen && x.hoanDen > (x.han || '') ? x.hoanDen : (x.han || '');
    const xong = x.tt === 'xong';
    const truoc = cu && cu[x.id];
    // Lần đầu chạy, hoặc việc cũ hơn 1 ngày mới thấy lần đầu → chỉ ghi nhớ.
    const ghiNho = !cu || (!truoc && String(x.createdAt || '') < homQua);
    const t = truoc || ['', 0, 0, 0];
    const dauVao = ghiNho ? [!xong && moc && moc <= bay ? moc : '', 1, xong ? 1 : 0, bl.length] : t.slice();
    if (!ghiNho) {
      if (x.loai === 'nhac' && !xong && moc && moc <= bay && t[0] !== moc) {
        tin.push({ team: 'owner', tieu: 'Đến giờ', chu: '⏰ ' + ngan(x.text) + (moc !== bay ? ' (' + nhanHanViec_(moc) + ')' : '') });
        dauVao[0] = moc;
      }
      if (x.loai === 'nhac' && !t[1]) {   // nhắc không đặt giờ → báo Owner 1 lần ngay khi tạo
        if (!moc && !xong) tin.push({ team: 'owner', tieu: 'Nhắc việc', chu: '⏰ ' + ngan(x.text) });
        dauVao[1] = 1;
      }
      if (x.loai === 'giao' && !t[1]) {
        if (x.tao !== 'admin') tin.push({ team: 'thu_ky', tieu: 'Hương giao việc', chu: '📌 ' + ngan(x.text) + (x.han ? ' · hạn ' + nhanHanViec_(x.han) : '') });
        dauVao[1] = 1;
      }
      if (x.loai === 'giao' && xong && !t[2]) tin.push({ team: 'owner', tieu: 'Thắng đã xong', chu: '✓ Thắng đã xong: ' + ngan(x.text) });
      dauVao[2] = xong ? 1 : 0;
      bl.slice(t[3] || 0).forEach(function (c) {
        if (!c || /^✓ Đã xong lần/.test(String(c.text || ''))) return;
        tin.push(c.ai === 'owner'
          ? { team: 'thu_ky', tieu: 'Hương trả lời', chu: '💬 Hương: ' + ngan(c.text) + ' (việc: ' + ngan(x.text).slice(0, 50) + ')' }
          : { team: 'owner', tieu: 'Thắng trả lời', chu: '💬 Thắng: ' + ngan(c.text) + ' (việc: ' + ngan(x.text).slice(0, 50) + ')' });
      });
      dauVao[3] = bl.length;
    }
    // Việc đã xong hơn 7 ngày: thôi nhớ (đỡ đầy bộ nhớ). Việc đó cũ hơn 1 ngày nên lần sau chỉ ghi nhớ lại, không gửi.
    if (xong && String(x.xongLuc || x.createdAt || '') < tuan && dauVao[3] === bl.length) return;
    moi[x.id] = dauVao;
  });
  p.setProperty('TB_VIEC', JSON.stringify(moi));
  return tin;
}

// Việc KPI (Hương giao / người làm tự ghi trong app Lịch): tin cho máy của Hương (team 'owner').
// Người làm nhận tin qua Apps Script của file Sheet Lịch (repo naia-lich-lam-viec). Nhớ [ 'k', tt, mốc xin dời, hạn đã báo quá hạn, số lời trao đổi ].
function tinKpi_(x, cu, moi, tin, bay, homQua, tuan, ngan) {
  // Gửi cả Hương (máy 'owner') và Admin (máy 'thu_ky'): từ 25/12 Admin cũng giao / duyệt việc KPI ở chế độ Quản lý.
  const dua = function (t) { tin.push(Object.assign({ team: 'owner' }, t)); tin.push(Object.assign({ team: 'thu_ky' }, t)); };
  const bl = Array.isArray(x.bl) ? x.bl : [], ai = x.toName || 'Người làm', ten = ngan(x.text);
  const xd = x.xinDoi && x.xinDoi.at ? x.xinDoi.at : '';
  const truoc = cu && cu[x.id] && cu[x.id][0] === 'k' ? cu[x.id] : null;
  const ghiNho = !cu || (!truoc && String(x.createdAt || '') < homQua);
  const dangLam = x.tt === 'nhan' || x.tt === 'choxn';
  const n = ['k', x.tt, xd, truoc ? truoc[3] : '', bl.length];
  if (ghiNho) { if (dangLam && x.han && x.han < bay) n[3] = x.han; }
  else {
    if (!truoc && x.tt === 'choxn') dua({ tieu: 'Việc mới cần xác nhận', chu: '📝 ' + ai + ' ghi việc: ' + ten + (x.han ? ' · hạn ' + nhanHanViec_(x.han) : '') });
    if (x.tt === 'choduyet' && (!truoc || truoc[1] !== 'choduyet')) dua({ tieu: 'Cần duyệt', chu: '✅ ' + ai + ' báo xong: ' + ten });
    if (xd && (!truoc || truoc[2] !== xd)) dua({ tieu: 'Xin dời hạn', chu: '📅 ' + ai + ' xin dời hạn: ' + ten + ' → ' + nhanHanViec_(x.xinDoi.han) });
    if (dangLam && x.han && x.han < bay && n[3] !== x.han) { dua({ tieu: 'Quá hạn', chu: '❗ Quá hạn: ' + ten + ' (' + ai + ', hạn ' + nhanHanViec_(x.han) + ')' }); n[3] = x.han; }
    bl.slice(truoc ? truoc[4] || 0 : bl.length).forEach(function (c) {
      if (c && c.ai !== 'owner' && c.ai !== 'admin') dua({ tieu: ai + ' trả lời', chu: '💬 ' + (c.ten || ai) + ': ' + ngan(c.text) + ' (việc: ' + ten.slice(0, 50) + ')' });
    });
  }
  if (x.tt === 'xong' && String(x.xongLuc || x.createdAt || '') < tuan) return;
  moi[x.id] = n;
}

// Gửi 1 thông báo. Trả 'ok' | 'hong' (máy đã gỡ app / tắt thông báo → xoá) | 'loi'.
function guiFcm_(token, tieuDe, noiDung, url, tag) {
  const sa = JSON.parse(PropertiesService.getScriptProperties().getProperty('FCM_SA'));
  const r = UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/' + sa.project_id + '/messages:send', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + tokenGoogle_(sa) },
    payload: JSON.stringify({ message: {
      token: token,
      data: { title: tieuDe, body: noiDung.slice(0, 900), url: url || URL_MO_TB, tag: tag || 'naia-thay-doi' },
      webpush: { headers: { Urgency: 'high', TTL: '43200' } },
    } }),
  });
  const c = r.getResponseCode();
  if (c === 200) return 'ok';
  const s = r.getContentText();
  if (c === 404 || /UNREGISTERED|NOT_FOUND/.test(s)) return 'hong';
  console.log('Firebase báo lỗi ' + c + ': ' + s.slice(0, 300));
  return 'loi';
}

// Lấy quyền gửi của Firebase từ khoá service account (JWT ký RS256), nhớ 50 phút.
function tokenGoogle_(sa) {
  const cache = CacheService.getScriptCache();
  const daCo = cache.get('fcm_oauth');
  if (daCo) return daCo;
  const bay = Math.floor(Date.now() / 1000);
  const b64 = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ''); };
  const dau = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: bay, exp: bay + 3600,
  }));
  const ky = b64(Utilities.computeRsaSha256Signature(dau, sa.private_key));
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', {
    method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: dau + '.' + ky },
  });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.access_token) throw new Error('Không lấy được quyền Firebase. Kiểm tra FCM_SA. ' + r.getContentText().slice(0, 200));
  cache.put('fcm_oauth', j.access_token, 3000);
  return j.access_token;
}

// Chạy 1 lần sau khi dán khoá Firebase vào Script Properties (FCM_SA).
function batThongBao() {
  const s = PropertiesService.getScriptProperties().getProperty('FCM_SA');
  if (!s) throw new Error('Chưa có FCM_SA trong Script Properties (Cài đặt dự án → Thuộc tính tập lệnh).');
  let sa;
  try { sa = JSON.parse(s); } catch (e) { throw new Error('FCM_SA không phải JSON hợp lệ: hãy dán NGUYÊN nội dung file khoá .json.'); }
  if (!sa.private_key || !sa.client_email || !sa.project_id) throw new Error('FCM_SA thiếu private_key / client_email / project_id.');
  tokenGoogle_(sa);   // thử lấy quyền ngay để báo lỗi sớm
  tatThongBao();
  ScriptApp.newTrigger('guiThongBaoDinhKy').timeBased().everyMinutes(PHUT_TB).create();
  guiThongBaoDinhKy();   // đặt mốc: thay đổi cũ không bị gửi lại
  Logger.log('Đã bật thông báo: kiểm tra thay đổi mỗi ' + PHUT_TB + ' phút. Máy đã đăng ký: ' + docThietBi_().length);
}
function tatThongBao() {
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'guiThongBaoDinhKy') ScriptApp.deleteTrigger(tr);
  });
}
// Gửi thử 1 thông báo tới mọi máy đã bật.
function thuThongBao() {
  const ds = docThietBi_();
  const hong = [];
  ds.forEach(function (tb) {
    const kq = guiFcm_(tb.token, (NHAN_TB[tb.team] || 'Naia') + ' · Thử thông báo', 'Thông báo hoạt động trên máy này (' + (TEN_TEAM_TB[tb.team] || tb.team) + ').', URL_VIEC[tb.team] || '', TEAM_VIEC[tb.team] ? 'naia-viec' : '');
    Logger.log(tb.team + ': ' + kq);
    if (kq === 'hong') hong.push(tb.token);
  });
  xoaToken_(hong);
  Logger.log('Đã gửi tới ' + ds.length + ' máy.');
}

// Chạy thử trong Apps Script (không cần PIN): xem 5 dòng đầu trong Nhật ký.
function thuDoc() {
  const pin = PropertiesService.getScriptProperties().getProperty('PIN');
  const kq = xuLy_(pin);  // cần đã chạy datPin()
  Logger.log(JSON.stringify(kq.ok ? kq.dong.slice(-5) : kq, null, 2));
}

// ---------- Menu "Naia" trên Google Sheet: sắp xếp tab Retreat theo ngày đến ----------
// onOpen tự chạy khi mở Sheet → thêm menu "Naia". Lần đầu bấm, Google hỏi cấp quyền: bấm Cho phép.
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Naia')
    .addItem('Sắp xếp theo ngày đến', 'sapXepTheoNgayDen')
    .addItem('Vẽ lại lịch phòng Spa House', 'capNhatLichPhong')
    .addToUi();
}

// Xếp các dòng booking (từ hàng 2) theo Check in tăng dần, cùng ngày thì theo Check out.
// Cả dòng đi cùng nhau (kể cả cột tiền, công thức). Sau đó đánh lại STT 1, 2, 3… và vẽ lại lịch phòng.
function sapXepTheoNgayDen() {
  const ui = SpreadsheetApp.getUi();
  const t = tabBooking_();
  if (!t) { ui.alert('Không thấy tab "Retreat".'); return; }
  const cuoi = t.getLastRow(), soCot = t.getLastColumn();
  if (cuoi < 3) return;
  const td = t.getRange(1, 1, 1, soCot).getValues()[0]
    .map(function (x) { return String(x).replace(/\s+/g, ' ').trim().toLowerCase(); });
  const cVao = td.indexOf('check in') + 1, cRa = td.indexOf('check out') + 1, cStt = td.indexOf('stt') + 1;
  if (!cVao) { ui.alert('Không thấy cột "Check in" ở hàng 1.'); return; }

  // Ngày phải là ngày thật (không phải chữ), nếu không Sheet xếp sai → báo hàng lỗi, không xếp.
  const vao = t.getRange(2, cVao, cuoi - 1, 1).getValues();
  const loi = [];
  vao.forEach(function (r, i) {
    if (r[0] !== '' && !(r[0] instanceof Date)) loi.push(i + 2);
  });
  if (loi.length) {
    ui.alert('Chưa xếp được. Ô Check in ở hàng ' + loi.join(', ') +
      ' không phải ngày (đang là chữ). Gõ lại theo dạng dd/mm/yyyy rồi bấm lại.');
    return;
  }

  const vung = t.getRange(2, 1, cuoi - 1, soCot);
  // Ô gộp theo chiều dọc (VD 3 dòng chung 1 ô "Nơi ở") làm Sheet không xếp được → báo để bỏ gộp.
  const gopDoc = vung.getMergedRanges().filter(function (g) { return g.getNumRows() > 1; });
  if (gopDoc.length) {
    ui.alert('Chưa xếp được. Có ô gộp nhiều dòng: ' + gopDoc.map(function (g) { return g.getA1Notation(); }).join(', ') +
      '. Chọn ô đó → Format → Merge cells → Unmerge, ghi lại giá trị cho từng dòng rồi bấm lại.');
    return;
  }

  // Dòng bị ẩn (VD booking cũ) Sheet không xếp → tạm hiện ra, xếp xong ẩn lại đúng các booking đó.
  const khoa = function (r) { return JSON.stringify(r); };
  const truoc = vung.getDisplayValues();
  const an = {};
  for (let i = 0; i < truoc.length; i++) {
    if (t.isRowHiddenByUser(i + 2)) { const k = khoa(truoc[i]); an[k] = (an[k] || 0) + 1; }
  }
  t.showRows(2, cuoi - 1);

  const theo = [{ column: cVao, ascending: true }];
  if (cRa) theo.push({ column: cRa, ascending: true });
  vung.sort(theo);
  SpreadsheetApp.flush();

  const sau = vung.getDisplayValues();
  for (let i = 0; i < sau.length; i++) {
    const k = khoa(sau[i]);
    if (an[k]) { t.hideRows(i + 2); an[k]--; }
  }

  if (cStt) {
    // Dòng trống (không có Check in) bị đẩy xuống cuối nên STT chỉ đánh cho dòng có ngày.
    const coNgay = vao.filter(function (r) { return r[0] !== ''; }).length;
    const ghi = [];
    for (let i = 0; i < cuoi - 1; i++) ghi.push([i < coNgay ? i + 1 : '']);
    t.getRange(2, cStt, cuoi - 1, 1).setValues(ghi);
  }
  capNhatLichPhong();
  SpreadsheetApp.getActive().toast('Đã xếp ' + (cuoi - 1) + ' dòng theo ngày đến.', 'Naia', 5);
}

// ---------- Lịch phòng Spa House (tab "Naia Spa House", tự gộp ô theo số đêm) ----------
// Mỗi tháng 1 khối: hàng tiêu đề (ô A = ngày 1 của tháng, B..AF = các ngày), rồi các hàng phòng (ô A = tên phòng,
// đúng như cột "Nơi ở" của tab Retreat). Script ghi tên khách vào ô ngày check-in và GỘP ô đến đêm cuối.
// Tự chạy khi sửa tab Retreat (onEdit). Chạy tay: capNhatLichPhong.
const TEN_TAB_PHONG = 'Naia Spa House';
const HANG_BAT_DAU_PHONG = 31;            // từ tháng 8/2026 (các tháng trước gõ tay, không đụng)
const MAU_PHONG = '#f7d3c7';
const MAU_GIU = '#d9d9de';                // phòng đang giữ cho việc khác (tab "Giữ phòng")
function chuanPhong_(s) { return String(s || '').toUpperCase().replace(/\s*-\s*/g, ' - ').replace(/\s+/g, ' ').trim(); }

function onEdit(e) {
  try {
    const ten = e && e.range && e.range.getSheet().getName();
    doiPhienBanNho_();   // sửa tay trên Sheet → app đọc lại ngay lần sau
    if (TEN_TAB_BOOKING.indexOf(ten) >= 0 || ten === TEN_TAB_GIU) capNhatLichPhong();
  } catch (x) { /* không làm gián đoạn việc sửa Sheet */ }
}

// chiPhong (không bắt buộc): mảng tên phòng, chỉ vẽ lại hàng của các phòng đó.
function capNhatLichPhong(chiPhong) {
  const chi = Array.isArray(chiPhong) ? chiPhong : null;
  const ss = SpreadsheetApp.getActive();
  const tp = ss.getSheetByName(TEN_TAB_PHONG);
  const tb = tabBooking_();
  if (!tp || !tb) return;
  const tz = Session.getScriptTimeZone();

  // Đọc booking: phòng → [{vao, ra, ten}]
  const v = tb.getDataRange().getValues();
  const hien = tb.getDataRange().getDisplayValues();
  const td = v[0].map(function (t) { return String(t).replace(/\s+/g, ' ').trim().toLowerCase(); });
  const c = { st: td.indexOf('status'), vao: td.indexOf('check in'), ra: td.indexOf('check out'), o: td.indexOf('nơi ở'), ten: td.indexOf('guest name') };
  const theoPhong = {};
  for (let r = 1; r < v.length; r++) {
    if (/cancel|huỷ|hủy/i.test(String(v[r][c.st]))) continue;
    const vao = ngay_(v[r][c.vao], hien[r][c.vao], tz).iso, ra = ngay_(v[r][c.ra], hien[r][c.ra], tz).iso;
    const phong = String(v[r][c.o] || '').trim().toUpperCase();
    if (!vao || !ra || ra <= vao || !phong) continue;
    (theoPhong[phong] = theoPhong[phong] || []).push({ vao: vao, ra: ra, ten: sach_(hien[r][c.ten]) });
  }

  const giu = docGiu_();
  const cuoi = tp.getLastRow();
  if (cuoi < HANG_BAT_DAU_PHONG) return;
  const cotA = tp.getRange(HANG_BAT_DAU_PHONG, 1, cuoi - HANG_BAT_DAU_PHONG + 1, 1).getValues();
  let thang = null;
  for (let i = 0; i < cotA.length; i++) {
    const a = cotA[i][0], hang = HANG_BAT_DAU_PHONG + i;
    if (a instanceof Date) { thang = a; continue; }
    const phong = String(a || '').trim().toUpperCase();
    if (!thang || !phong) continue;
    if (chi && chi.indexOf(chuanPhong_(phong)) < 0) continue;
    const kin = {};   // ngày đã có booking: phần giữ phòng không vẽ đè lên
    const y = thang.getFullYear(), m = thang.getMonth();
    const soNgay = new Date(y, m + 1, 0).getDate();
    const dau = Utilities.formatDate(new Date(y, m, 1), tz, 'yyyy-MM-dd');
    const sau = Utilities.formatDate(new Date(y, m + 1, 1), tz, 'yyyy-MM-dd');
    const o = tp.getRange(hang, 2, 1, 31);
    o.breakApart().clearContent().setBackground(null);
    (theoPhong[phong] || []).forEach(function (b) {
      if (b.ra <= dau || b.vao >= sau) return;
      const tu = b.vao < dau ? 1 : Number(b.vao.slice(8));
      const den = b.ra >= sau ? soNgay : Number(b.ra.slice(8)) - 1;   // đêm cuối = ngày check-out − 1
      if (den < tu) return;
      for (let d = tu; d <= den; d++) kin[d] = 1;
      const vung = tp.getRange(hang, 1 + tu, 1, den - tu + 1);
      vung.merge().setBackground(MAU_PHONG).setWrap(true).setVerticalAlignment('middle').setFontWeight('bold')
        .getCell(1, 1).setValue((b.vao < dau ? '← ' : '') + b.ten + (b.ra > sau ? ' →' : ''));
    });
    giu.forEach(function (g) {
      if (chuanPhong_(g.phong) !== chuanPhong_(phong) || g.den < dau || g.tu >= sau) return;
      const tu = g.tu < dau ? 1 : Number(g.tu.slice(8)), den = g.den >= sau ? soNgay : Number(g.den.slice(8));
      const chu = 'GIỮ: ' + g.lyDo + ' (đến ' + g.gioDen + ' ' + ngayNgan_(g.den) + ')';
      for (let d = tu; d <= den; d++) {
        if (kin[d]) continue;
        let het = d;
        while (het < den && !kin[het + 1]) het++;
        for (let i = d; i <= het; i++) kin[i] = 1;
        tp.getRange(hang, 1 + d, 1, het - d + 1).merge().setBackground(MAU_GIU).setWrap(true).setVerticalAlignment('middle').setFontWeight('bold')
          .getCell(1, 1).setValue(chu);
        d = het;
      }
    });
  }
}
