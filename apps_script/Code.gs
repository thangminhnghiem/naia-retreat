/**
 * Naia 4D Retreat — Apps Script trả lịch retreat cho app điện thoại.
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
 * Số điện thoại / email lỡ ghi trong tên khách hoặc Remark sẽ bị xoá trước khi gửi.
 */

const TEN_TAB = '4D Retreat';

// Sửa mã PIN ở đây rồi chạy hàm datPin() một lần. Sau đó có thể xoá số này đi.
const MA_PIN_MOI = '000000';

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
  PropertiesService.getScriptProperties().setProperty('PIN', MA_PIN_MOI);
  Logger.log('Đã lưu PIN mới.');
}

function doGet(e) {
  const pin = String((e && e.parameter && e.parameter.pin) || '');
  return traJson_(xuLy_(pin));
}

function xuLy_(pin) {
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

  const tab = SpreadsheetApp.getActive().getSheetByName(TEN_TAB);
  if (!tab) return { ok: false, loi: 'khong_co_tab', thongBao: 'Không thấy tab "' + TEN_TAB + '".' };

  const giaTri = tab.getDataRange().getValues();
  const hienThi = tab.getDataRange().getDisplayValues();
  if (giaTri.length < 2) return { ok: true, capNhat: new Date().toISOString(), dong: [] };

  const tieuDe = giaTri[0].map(function (t) {
    return String(t).replace(/\s+/g, ' ').trim().toLowerCase();
  });
  const viTri = {};
  Object.keys(COT).forEach(function (k) { viTri[k] = tieuDe.indexOf(COT[k]); });
  if (viTri.checkIn < 0 || viTri.ten < 0) {
    return { ok: false, loi: 'sai_tieu_de', thongBao: 'Không thấy cột "Check in" hoặc "Guest name" ở hàng 1.' };
  }

  const tz = Session.getScriptTimeZone();
  const dong = [];
  for (let r = 1; r < giaTri.length; r++) {
    const lay = function (k) { return viTri[k] < 0 ? '' : giaTri[r][viTri[k]]; };
    const layChu = function (k) { return viTri[k] < 0 ? '' : String(hienThi[r][viTri[k]]).trim(); };
    const ten = sach_(layChu('ten'));
    const vao = ngay_(lay('checkIn'), layChu('checkIn'), tz);
    if (!ten && !vao.chu) continue; // hàng trống
    const ra = ngay_(lay('checkOut'), layChu('checkOut'), tz);
    dong.push({
      hang: r + 1,
      status: layChu('status'),
      vao: vao.iso,
      ra: ra.iso,
      vaoChu: vao.chu,
      raChu: ra.chu,
      retreat: layChu('retreat'),
      noiO: layChu('noiO'),
      ten: ten,
      pax: layChu('pax'),
      ghiChu: sach_(layChu('ghiChu')),
    });
  }
  return { ok: true, capNhat: new Date().toISOString(), dong: dong };
}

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

// Chạy thử trong Apps Script (không cần PIN): xem 5 dòng đầu trong Nhật ký.
function thuDoc() {
  const pin = PropertiesService.getScriptProperties().getProperty('PIN');
  const kq = xuLy_(pin);
  Logger.log(JSON.stringify(kq.ok ? kq.dong.slice(-5) : kq, null, 2));
}
