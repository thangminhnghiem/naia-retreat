/**
 * Naia Mini-retreat (gói theo khung giờ, không lưu trú) — file thứ 2 trong CÙNG dự án Apps Script với Code.gs.
 *
 * Dữ liệu nằm ở một Google Sheet RIÊNG ("Naia Mini-retreat"), không chung file Retreat.
 * Script mở file đó bằng ID lưu trong Script Properties (MINI_SHEET_ID) → dùng chung PIN, chung link /exec,
 * chung danh sách máy nhận thông báo với app Retreat.
 *
 * Cài (1 lần, xem HUONG_DAN.md):
 *   1. Trong Apps Script của file Retreat: bấm + cạnh "Tệp" → Tập lệnh → đặt tên "Mini" → dán toàn bộ file này.
 *   2. Sửa dòng MINI_ID_MOI ngay dưới (dán ID file Mini-retreat) → chạy hàm datFileMini() → xoá ID khỏi dòng đó.
 *   3. Triển khai → Quản lý bản triển khai → sửa → Phiên bản mới (link /exec giữ nguyên).
 *
 * Tab trong file Mini-retreat:
 *   Gói           (người dùng nhập) 1 dòng = 1 dịch vụ con.
 *   Booking       Nhập ở app HOẶC gõ thẳng trên Sheet (Ngày, Gói, Tên khách là đủ; script tự điền Mã, Nhóm,
 *                 Bắt đầu/Kết thúc và tạo Lịch thực tế, xem miniDongBo_). Cột 17 "Thành tiền" người dùng TỰ NHẬP:
 *                 script không đọc, không ghi đè. Cột 18 "Thanh toán" (Đã trả trước / Trả khi đến / Đã thu tại Naia, Thang 20/12:
 *                 Lễ tân cần biết khách đã trả trước chưa) + cột 19 "Thu tiền lúc" (app ghi khi Lễ tân bấm Đã thu). Không có số tiền.
 *   Lịch thực tế  (tạo từ Gói cho mỗi booking; team bấm Đã làm)
 *   Bình luận     (app ghi)
 *   Tổng          (công thức)
 * Không bao giờ gửi giá / thành tiền lên app.
 */

const MINI_ID_MOI = '';   // dán ID file Mini-retreat vào đây, chạy datFileMini(), rồi xoá đi
function datFileMini() {
  const id = String(MINI_ID_MOI || '').trim().replace(/^.*\/d\/([\w-]+).*$/, '$1') ||
    PropertiesService.getScriptProperties().getProperty('MINI_SHEET_ID');   // chạy lại lần 2 không cần dán ID
  if (!id) throw new Error('Dán ID (hoặc link) file Mini-retreat vào dòng MINI_ID_MOI trước.');
  const ss = SpreadsheetApp.openById(id);   // báo lỗi ngay nếu sai ID / không có quyền
  PropertiesService.getScriptProperties().setProperty('MINI_SHEET_ID', id);
  // File tạo từ .xlsx thường mang khu vực Mỹ + giờ California → ngày gõ 21/12/2026 không thành ngày, ngày lệch 1.
  ss.setSpreadsheetLocale('vi_VN');
  ss.setSpreadsheetTimeZone(Session.getScriptTimeZone());
  miniTab_(ss, 'goi'); miniTab_(ss, 'bk'); miniTab_(ss, 'viec'); miniTab_(ss, 'bl');
  miniCaiBooking_(ss, true);
  miniSuaHuongDan_(ss);
  // Tự tạo lịch cho booking gõ tay trên Sheet mỗi 5 phút (kể cả khi không ai mở app).
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'miniTuDong') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('miniTuDong').timeBased().everyMinutes(5).create();
  const kq = miniDongBo_();
  Logger.log('Đã nối file Mini-retreat: ' + ss.getName() + '. Gói: ' + miniDocGoi_().length + '. Booking gõ tay vừa xử lý: ' + kq.n + '.');
}
// Sửa 2 dòng trong tab Hướng dẫn của file mẫu (chỉ khi vẫn là chữ cũ, không đè chữ người dùng tự sửa).
function miniSuaHuongDan_(ss) {
  const t = ss.getSheetByName('Hướng dẫn');
  if (!t) return;
  const doi = [
    ['Tab Booking: app ghi khi bấm Lưu booking.', 'Tab Booking: nhập ở app HOẶC gõ thẳng ở đây: chỉ cần Ngày, Gói (chọn trong danh sách), Tên khách; Số khách để trống = 1. Mã, Nhóm, Bắt đầu, Kết thúc, Người nhập, Lúc nhập để trống, script tự điền. Gói có nhiều khung giờ thì chọn thêm Bắt đầu. Trạng thái: Sắp tới → Đang diễn ra → Done tự đổi theo giờ của gói (chọn tay cũng được); huỷ thì chọn Huỷ. Cột Thành tiền BẠN TỰ NHẬP, app không đọc và không ghi đè. Cột Thanh toán: Đã trả trước / Trả khi đến (Lễ tân bấm Đã thu trên app → Đã thu tại Naia). Cột Ăn uống (Bếp thấy) và Sức khoẻ (Spa, lớp Yoga thấy): ghi ăn chay, dị ứng, mang thai, đau lưng…'],
    ['Tab Booking: nhập ở app HOẶC gõ thẳng ở đây', 'Tab Booking: nhập ở app HOẶC gõ thẳng ở đây: chỉ cần Ngày, Gói (chọn trong danh sách), Tên khách; Số khách để trống = 1. Mã, Nhóm, Bắt đầu, Kết thúc, Người nhập, Lúc nhập để trống, script tự điền. Gói có nhiều khung giờ thì chọn thêm Bắt đầu. Trạng thái: Sắp tới → Đang diễn ra → Done tự đổi theo giờ của gói (chọn tay cũng được); huỷ thì chọn Huỷ. Cột Thành tiền BẠN TỰ NHẬP, app không đọc và không ghi đè. Cột Thanh toán: Đã trả trước / Trả khi đến (Lễ tân bấm Đã thu trên app → Đã thu tại Naia). Cột Ăn uống (Bếp thấy) và Sức khoẻ (Spa, lớp Yoga thấy): ghi ăn chay, dị ứng, mang thai, đau lưng…'],   // bản 20/12 chưa có dòng Thanh toán
    ['Tab Lịch thực tế: app tạo từ tab Gói khi lưu booking', 'Tab Lịch thực tế: tự tạo từ tab Gói cho mỗi booking (gõ trên Sheet: trong vòng 5 phút, hoặc ngay khi có người mở app). Đổi ngày / gói thì lịch tự tạo lại nếu chưa việc nào Đã làm. Team bấm Đã làm trên app Vận hành. Không sửa tay tab này.'],
  ];
  const vung = t.getRange(1, 1, Math.max(1, t.getLastRow()), 1), gt = vung.getValues();
  gt.forEach(function (r, i) { doi.forEach(function (x) { if (String(r[0]).indexOf(x[0]) === 0 && String(r[0]) !== x[1]) t.getRange(i + 1, 1).setValue(x[1]); }); });
}
// Trigger 5 phút (datFileMini tạo).
function miniTuDong() { try { miniCaiBooking_(miniSs_(), false); miniDongBo_(); } catch (e) { console.log('Mini tự động: ' + e); } }

const MINI_TAB = {
  goi: { ten: 'Gói', cot: ['Nhóm', 'Tối đa khách / khung', 'Gói', 'Bắt đầu', 'Kết thúc', 'Giờ dịch vụ', 'Dịch vụ', 'Team', 'Giá (nghìn đồng)', 'Thuế + phí 12%', 'Tổng', 'Đang bán'] },
  bk: { ten: 'Booking', cot: ['Mã', 'Ngày', 'Nhóm', 'Gói', 'Bắt đầu', 'Kết thúc', 'Tên khách', 'Số khách', 'Nguồn', 'Remark Spa', 'Remark Bếp', 'Remark Lễ tân', 'Ghi chú', 'Trạng thái', 'Người nhập', 'Lúc nhập'] },
  viec: { ten: 'Lịch thực tế', cot: ['ID', 'Mã booking', 'Khách', 'Số khách', 'Ngày', 'Giờ', 'Đến giờ', 'Dịch vụ', 'Team', 'Trạng thái', 'Xong lúc', 'Người bấm', 'Món ăn', 'Đồ uống', 'Liệu trình', 'Dầu massage', 'Sửa giờ'] },
  bl: { ten: 'Bình luận', cot: ['ID', 'Lúc', 'Ngày việc', 'Mã booking', 'Khách', 'ID việc', 'Việc', 'Team việc', 'Bộ phận viết', 'Người viết', 'Nội dung', 'Máy (mã ẩn, đừng sửa)'] },
};
const MINI_NGUON = { 'Website': 1, 'OTA': 1, 'Walk-in': 1 };
// Thanh toán (Thang 20/12): khách trả online trước, hoặc trả khi đến (Lễ tân thu rồi bấm Đã thu). Chỉ trạng thái, không số tiền.
const MINI_COT_TT = 18;   // cột 18 Thanh toán, cột 19 Thu tiền lúc (cột 17 Thành tiền ở giữa: người dùng tự nhập)
const MINI_THANH_TOAN = ['Đã trả trước', 'Trả khi đến', 'Đã thu tại Naia'];
function miniThanhToan_(s) {
  const k = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').trim().toLowerCase();
  if (!k) return '';
  if (/^da thu/.test(k)) return 'Đã thu tại Naia';
  if (/^(da tra|da thanh toan|tra truoc|online|prepaid|paid)/.test(k)) return 'Đã trả trước';
  if (/^(tra khi den|tra sau|chua|thu khi den|tai quay|pay at)/.test(k)) return 'Trả khi đến';
  return '';
}
// Bảo đảm tab Booking có cột 18–21 + tiêu đề + danh sách chọn (file cũ chưa có). Trả true nếu vừa thêm cột Thanh toán.
// Cột 20 "Ăn uống" (Bếp thấy), 21 "Sức khoẻ" (Spa + lớp Yoga thấy) — Thang 20/12: ghi chú sức khoẻ / ăn uống của khách.
const MINI_COT_SK = 20;
function miniCotThanhToan_(t) {
  if (t.getMaxColumns() < MINI_COT_SK + 1) t.insertColumnsAfter(t.getMaxColumns(), MINI_COT_SK + 1 - t.getMaxColumns());
  const sk = t.getRange(1, MINI_COT_SK, 1, 2);
  if (!String(sk.getValues()[0][0]).trim()) {
    sk.setValues([['Ăn uống', 'Sức khoẻ']]).setFontWeight('bold');
    t.getRange(1, MINI_COT_SK).setNote('Ăn chay, thuần chay, dị ứng, kiêng… Bếp thấy trên app Vận hành (nhãn đỏ).');
    t.getRange(1, MINI_COT_SK + 1).setNote('Mang thai, đau lưng, chấn thương, huyết áp, dị ứng tinh dầu… Spa và lớp Yoga (Lễ tân) thấy trên app Vận hành (nhãn đỏ).');
  }
  const dau = t.getRange(1, MINI_COT_TT, 1, 2);
  if (String(dau.getValues()[0][0]).trim()) return false;
  dau.setValues([['Thanh toán', 'Thu tiền lúc']]).setFontWeight('bold');
  t.getRange(1, MINI_COT_TT).setNote('Khách đã trả trước (online / OTA) hay trả khi đến. Lễ tân thấy trên app Vận hành; khách trả khi đến thì Lễ tân bấm "Đã thu". Không ghi số tiền ở đây.');
  t.getRange(1, MINI_COT_TT + 1).setNote('App tự ghi giờ + tên Lễ tân khi bấm Đã thu.');
  t.getRange(2, MINI_COT_TT, Math.max(1, t.getMaxRows() - 1)).setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(MINI_THANH_TOAN, true).setAllowInvalid(false).setHelpText('Đã trả trước / Trả khi đến / Đã thu tại Naia.').build());
  return true;
}
// Lịch thực tế: cột 17 "Sửa giờ" (file cũ chưa có).
function miniCotViec_(t) {
  if (t.getMaxColumns() < 17) t.insertColumnsAfter(t.getMaxColumns(), 17 - t.getMaxColumns());
  const o = t.getRange(1, 17);
  if (String(o.getValue()).trim()) return;
  o.setValue('Sửa giờ').setFontWeight('bold').setNote('x = Lễ tân đã đổi giờ việc này (khách đến muộn). Script không tạo lại việc theo giờ trong tab Gói.');
}
function miniGhiThanhToan_(t, so, tt, ghi) {
  if (t.getMaxColumns() < MINI_COT_SK + 1) miniCotThanhToan_(t);
  t.getRange(so, MINI_COT_TT, 1, 2).setNumberFormat('@').setValues([[tt || '', ghi || '']]);
}
const MINI_TEAM = { 'lễ tân': 'le_tan', 'le tan': 'le_tan', 'bếp': 'bep', 'bep': 'bep', 'spa': 'spa', 'yoga': 'yoga' };

function miniSs_() {
  return nhoTrong_('mini_ss', function () {
    const id = PropertiesService.getScriptProperties().getProperty('MINI_SHEET_ID');
    if (!id) throw new Error('chua_noi');
    return SpreadsheetApp.openById(id);
  });
}
function miniTab_(ss, k) {
  const d = MINI_TAB[k];
  let t = ss.getSheetByName(d.ten);
  if (!t) {
    t = ss.insertSheet(d.ten);
    t.getRange(1, 1, 1, d.cot.length).setValues([d.cot]).setFontWeight('bold');
    t.setFrozenRows(1);
  }
  return t;
}
function miniDocTab_(k) {
  return nhoTrong_('mini_' + k, function () {
    const t = miniSs_().getSheetByName(MINI_TAB[k].ten);
    if (!t || t.getLastRow() < 2) return [];
    const n = MINI_TAB[k].cot.length, dong = t.getLastRow() - 1, coCot = Math.min(n, t.getMaxColumns());
    const ds = t.getRange(2, 1, dong, coCot).getDisplayValues();
    ds.forEach(function (d) { while (d.length < n) d.push(''); });   // tab cũ ít cột hơn (vd Lịch thực tế chưa có cột Sửa giờ)
    // Booking: thêm cột 18–21 (Thanh toán, Thu tiền lúc, Ăn uống, Sức khoẻ) vào d[16..19]. KHÔNG đọc cột 17 Thành tiền.
    if (k === 'bk') {
      const coThem = Math.max(0, Math.min(4, t.getMaxColumns() - MINI_COT_TT + 1));
      const them = coThem ? t.getRange(2, MINI_COT_TT, dong, coThem).getDisplayValues() : [];
      ds.forEach(function (d, i) { for (let j = 0; j < 4; j++) d.push(them[i] && j < coThem ? them[i][j] : ''); });
    }
    return ds.map(function (d, i) { return { so: i + 2, d: d }; });
  });
}
// "8:00" / "08:00" / "8h30" → "08:00"; khác → ''.
function miniGio_(s) {
  const m = /^\s*(\d{1,2})\s*[:h.]\s*(\d{2})/.exec(String(s || ''));
  if (!m || +m[1] > 23 || +m[2] > 59) return '';
  return ('0' + m[1]).slice(-2) + ':' + m[2];
}
// "dd/MM/yyyy" | "yyyy-MM-dd" (ô ngày) → "yyyy-MM-dd"
function miniNgay_(s) {
  s = String(s || '').trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2);
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s);
  return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : '';
}
function miniTeam_(team, ten) {
  const t = MINI_TEAM[String(team || '').trim().toLowerCase()];
  if (t) return t;
  const s = String(ten || '').toLowerCase();
  if (/yoga|sound|thiền|meditation|yin/.test(s)) return 'yoga';
  if (/spa|massage|scrub|facial/.test(s)) return 'spa';
  if (/breakfast|lunch|dinner|coffee|ăn|bữa/.test(s)) return 'bep';
  return 'le_tan';
}
// Gói: mỗi dòng 1 dịch vụ con; ô Nhóm / Tối đa / Gói / Bắt đầu / Kết thúc để trống (hoặc gộp ô) = lấy theo dòng trên.
// id gói = Nhóm|Gói|Bắt đầu. KHÔNG gửi cột giá.
function miniDocGoi_() {
  const ds = [], theoId = {};
  let tren = ['', '', '', '', ''];
  miniDocTab_('goi').forEach(function (h) {
    const d = h.d;
    if (!d.slice(0, 8).join('').trim()) return;
    const c = [0, 1, 2, 3, 4].map(function (i) { return String(d[i] || '').trim() || tren[i]; });
    tren = c;
    const nhom = c[0], toiDa = Math.max(0, parseInt(c[1], 10) || 0), ten = c[2], bd = miniGio_(c[3]), kt = miniGio_(c[4]);
    if (!ten || !bd) return;
    const id = nhom + '|' + ten + '|' + bd;
    let g = theoId[id];
    if (!g) {
      g = theoId[id] = { id: id, nhom: nhom, toiDa: toiDa, ten: ten, bd: bd, kt: kt, ban: true, dv: [] };
      ds.push(g);
    }
    if (/^không|^khong|^no$/i.test(String(d[11] || '').trim())) g.ban = false;
    const p = String(d[5] || '').split(/\s*[-–—]\s*/);
    const ten2 = String(d[6] || '').trim();
    if (ten2) g.dv.push({ gio: miniGio_(p[0]), den: miniGio_(p[1] || ''), ten: chu_(ten2, 80), team: miniTeam_(d[7], ten2) });
  });
  return ds;
}
function miniDocBk_() {
  return miniDocTab_('bk').filter(function (h) { return h.d[0]; }).map(function (h) {
    const d = h.d;
    return { so: h.so, ma: d[0], ngay: miniNgay_(d[1]), goi: d[2] + '|' + d[3] + '|' + miniGio_(d[4]), nhom: d[2], tenGoi: d[3], bd: miniGio_(d[4]), kt: miniGio_(d[5]),
      ten: chu_(d[6], 80), pax: Math.max(1, parseInt(d[7], 10) || 1), nguon: d[8], rmSpa: chu_(d[9], 300), rmBep: chu_(d[10], 300), rmLt: chu_(d[11], 300),
      ghiChu: chu_(d[12], 300), tt: miniTt_(d[13]), nguoi: d[14], luc: d[15], thanhToan: miniThanhToan_(d[16]), ghiThu: chu_(d[17], 80),
      anUong: chu_(d[18], 300), sucKhoe: chu_(d[19], 300) };
  });
}
function miniDocViec_() {
  return miniDocTab_('viec').filter(function (h) { return h.d[0]; }).map(function (h) {
    const d = h.d;
    return { so: h.so, id: d[0], ma: d[1], khach: d[2], pax: d[3], ngay: miniNgay_(d[4]), gio: miniGio_(d[5]), den: miniGio_(d[6]), hd: d[7], team: d[8],
      tt: d[9] || 'Chưa làm', xongLuc: d[10], nguoiXong: d[11], an: d[12], uong: d[13], lieuTrinh: d[14], dau: d[15], suaGio: d[16] ? 'x' : '' };
  });
}
function miniDocBl_() {
  return miniDocTab_('bl').filter(function (h) { return h.d[0]; }).map(function (h) {
    const d = h.d;
    return { id: d[0], luc: d[1], ngay: miniNgay_(d[2]), ma: d[3], khach: d[4], idViec: d[5], viec: d[6], team: d[7], boPhan: d[8], nguoi: d[9], noiDung: d[10], may: d[11] };
  });
}
// "Huỷ" / "Hủy" / "huy" (gõ tay kiểu nào cũng nhận)
function miniLaHuy_(s) { return /^huy/.test(String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()); }
// Trạng thái booking (Thang 20/12): Sắp tới → Đang diễn ra → Done, hoặc Huỷ. Gõ tay kiểu khác (done, đang diễn ra…) cũng nhận.
// 'Không đến' (Thang 20/12): khách đặt mà không đến; Lễ tân bấm trên app Vận hành sau giờ bắt đầu. Script không tự đổi trạng thái này.
const MINI_TT = ['Sắp tới', 'Đang diễn ra', 'Done', 'Không đến', 'Huỷ'];
const MINI_KD = 'Không đến';
function miniTt_(s) {
  if (miniLaHuy_(s)) return 'Huỷ';
  // 'Đ' không tách dấu khi normalize → đổi tay, không thì "Đang diễn ra" bị đọc thành Sắp tới.
  const k = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').trim().toLowerCase();
  if (/^(khong den|no.?show|vang)/.test(k)) return MINI_KD;
  if (/^(done|xong|da xong|hoan thanh|finish)/.test(k)) return 'Done';
  if (/^(dang)/.test(k)) return 'Đang diễn ra';
  return 'Sắp tới';
}
// Trạng thái tự tính theo giờ: ngày sau → Sắp tới; ngày trước → Done; hôm nay: trước giờ bắt đầu Sắp tới,
// từ giờ bắt đầu Đang diễn ra, qua giờ kết thúc hoặc team làm xong hết → Done.
function miniTtTuDong_(bk, viec, hom, gio) {
  if (bk.ngay > hom) return 'Sắp tới';
  if (bk.ngay < hom) return 'Done';
  const can = viec.filter(function (v) { return v.tt !== 'Huỷ' && v.tt !== MINI_KD; });
  if ((bk.kt && gio >= bk.kt) || (can.length && can.every(function (v) { return v.tt === 'Đã làm'; }))) return 'Done';
  return bk.bd && gio >= bk.bd ? 'Đang diễn ra' : 'Sắp tới';
}
function miniSo_(s) { return String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(); }
function bo_(x) { const o = Object.assign({}, x); delete o.so; delete o.may; return o; }

// Đọc cho app. vaiTro 'vh' (app Vận hành): 7 ngày trước → 7 ngày tới; Quản lý / Hương: 30 ngày trước → 4 tháng tới.
function miniDoc_(vaiTro) {
  try { miniSs_(); } catch (e) { return { ok: false, loi: 'chua_noi', thongBao: 'Chưa nối file Mini-retreat: chạy datFileMini() trong Apps Script.' }; }
  try { miniDongBo_(); } catch (e) { console.log('Mini đồng bộ: ' + e); }   // booking gõ tay trên Sheet
  const hom = homNayIso_(), vh = vaiTro === 'vh';
  const tu = congNgay_(hom, vh ? -7 : -30), den = congNgay_(hom, vh ? 7 : 120);
  const trong = function (x) { return x.ngay >= tu && x.ngay <= den; };
  return { ok: true, capNhat: new Date().toISOString(), homNay: hom, tu: tu, den: den,
    goi: miniDocGoi_(),
    booking: miniDocBk_().filter(trong).map(bo_),
    viec: miniDocViec_().filter(trong).map(bo_),
    binhLuan: miniDocBl_().filter(trong).map(bo_) };
}

function miniHangBk_(x) {
  const p = x.ngay.split('-');
  return [x.ma, new Date(+p[0], +p[1] - 1, +p[2]), x.nhom, x.tenGoi, x.bd, x.kt, x.ten, x.pax, x.nguon, x.rmSpa, x.rmBep, x.rmLt, x.ghiChu, x.tt, x.nguoi, x.luc];
}
function miniGhiBk_(t, so, x) {
  t.getRange(so, 1, 1, 16).setNumberFormat('@').setValues([miniHangBk_(x)]);
  t.getRange(so, 2).setNumberFormat('dd/mm/yyyy');
  t.getRange(so, 8).setNumberFormat('0');
}
function miniHangViec_(x) {
  const p = x.ngay.split('-');
  return [x.id, x.ma, x.khach, x.pax, new Date(+p[0], +p[1] - 1, +p[2]), x.gio, x.den, x.hd, x.team, x.tt, x.xongLuc || '', x.nguoiXong || '', x.an || '', x.uong || '', x.lieuTrinh || '', x.dau || '', x.suaGio ? 'x' : ''];
}
function miniGhiViec_(t, so, x) {
  if (t.getMaxColumns() < 17) miniCotViec_(t);
  t.getRange(so, 1, 1, 17).setNumberFormat('@').setValues([miniHangViec_(x)]);
  t.getRange(so, 5).setNumberFormat('dd/mm/yyyy');
}
// Mã mới không trùng mã nào trong Booking lẫn Lịch thực tế (dòng booking đã xoá vẫn còn việc Huỷ mang mã cũ).
function miniMaMoi_(ngay, ds) {
  ds = ds.concat(miniDocViec_());
  const goc = 'MR-' + ngay.slice(2).replace(/-/g, '') + '-';
  let n = 0;
  ds.forEach(function (x) { if (x.ma.indexOf(goc) === 0) n = Math.max(n, +x.ma.slice(goc.length) || 0); });
  return goc + ('0' + (n + 1)).slice(-2);
}
// Chỉ báo việc từ hôm nay → 2 ngày tới (giống app Retreat).
function miniGanDay_(ngay) { const h = homNayIso_(); return ngay >= h && ngay <= congNgay_(h, 2); }
function miniNgayChu_(ngay) { const h = homNayIso_(); return ngay === h ? 'hôm nay' : ngay === congNgay_(h, 1) ? 'mai' : ngayNgan_(ngay); }
function miniBao_(tin) { try { if (PropertiesService.getScriptProperties().getProperty('FCM_SA')) guiTin_(tin); } catch (e) { console.log('Mini: không gửi được thông báo: ' + e); } }
function miniTinBk_(bk, goi, chu) {
  const daCo = {};
  return goi.dv.map(function (d) { return d.team === 'yoga' ? 'le_tan' : d.team; })
    .filter(function (t) { if (daCo[t]) return false; daCo[t] = 1; return true; })
    .map(function (t) { return { team: t, tieu: 'Mini-retreat', chu: chu + ' · ' + bk.ten + ' (' + bk.pax + ' khách) ' + miniNgayChu_(bk.ngay) + ' ' + goi.bd + '–' + goi.kt + ' · ' + goi.ten }; });
}

// Thêm / sửa booking (chỉ PIN Quản lý / Hương). b.booking = { ma?, ngay, goi, ten, pax, nguon, rmSpa, rmBep, rmLt, ghiChu }, b.nguoi
// Vượt số khách tối đa: VẪN LƯU (người dùng chọn 20/12), app báo ở Cần xử lý.
function miniLuu_(b) {
  const v = b.booking || {};
  const ngay = String(v.ngay || ''), ten = chu_(v.ten, 80), pax = parseInt(v.pax, 10);
  if (!ngayHopLe_(ngay)) return { ok: false, thongBao: 'Ngày không hợp lệ.' };
  if (!ten) return { ok: false, thongBao: 'Chưa ghi tên khách.' };
  if (!(pax >= 1 && pax <= 99)) return { ok: false, thongBao: 'Số khách không hợp lệ.' };
  if (!MINI_NGUON[v.nguon]) return { ok: false, thongBao: 'Chọn nguồn Website, OTA hoặc Walk-in.' };
  // App cũ (trước naia-v114) không gửi thanhToan → giữ giá trị cũ, không báo lỗi.
  const coTt = v.thanhToan != null && v.thanhToan !== '';
  if (coTt && !miniThanhToan_(v.thanhToan)) return { ok: false, thongBao: 'Chọn thanh toán: Đã trả trước hoặc Trả khi đến.' };
  return voiKhoa_(function () {
    const ss = miniSs_();
    const goi = miniDocGoi_().filter(function (g) { return g.id === String(v.goi || ''); })[0];
    if (!goi) return { ok: false, thongBao: 'Không tìm thấy gói này trong tab Gói. Tải lại app.' };
    if (!goi.dv.length) return { ok: false, thongBao: 'Gói này chưa có dịch vụ con trong tab Gói.' };
    const tBk = miniTab_(ss, 'bk'), tV = miniTab_(ss, 'viec');
    const dsBk = miniDocBk_();
    const cu = v.ma ? dsBk.filter(function (x) { return x.ma === String(v.ma); })[0] : null;
    if (v.ma && !cu) return { ok: false, thongBao: 'Không tìm thấy booking ' + v.ma + '.' };
    const thanhToan = coTt ? miniThanhToan_(v.thanhToan) : cu ? cu.thanhToan : '';
    const x = { ma: cu ? cu.ma : miniMaMoi_(ngay, dsBk), ngay: ngay, nhom: goi.nhom, tenGoi: goi.ten, bd: goi.bd, kt: goi.kt, ten: ten, pax: pax, nguon: v.nguon,
      rmSpa: chu_(v.rmSpa, 300), rmBep: chu_(v.rmBep, 300), rmLt: chu_(v.rmLt, 300), ghiChu: chu_(v.ghiChu, 300), tt: cu && cu.tt !== 'Huỷ' && cu.ngay === ngay ? cu.tt : 'Sắp tới',
      nguoi: cu ? cu.nguoi : chu_(b.nguoi, 40), luc: cu ? cu.luc : bayGio_(), thanhToan: thanhToan,
      ghiThu: thanhToan !== 'Đã thu tại Naia' ? '' : cu && cu.thanhToan === thanhToan ? cu.ghiThu : bayGio_() + ' · ' + chu_(b.nguoi, 40) };
    const soBk = cu ? cu.so : tBk.getLastRow() + 1;
    miniGhiBk_(tBk, soBk, x);
    miniGhiThanhToan_(tBk, soBk, x.thanhToan, x.ghiThu);
    // Ăn uống / Sức khoẻ: app cũ không gửi → giữ nguyên ô trên Sheet.
    if ('anUong' in v || 'sucKhoe' in v) {
      x.anUong = 'anUong' in v ? chu_(v.anUong, 300) : cu ? cu.anUong : '';
      x.sucKhoe = 'sucKhoe' in v ? chu_(v.sucKhoe, 300) : cu ? cu.sucKhoe : '';
      tBk.getRange(soBk, MINI_COT_SK, 1, 2).setNumberFormat('@').setValues([[x.anUong, x.sucKhoe]]);
    } else if (cu) { x.anUong = cu.anUong; x.sucKhoe = cu.sucKhoe; }
    const dsViec = miniDocViec_().filter(function (d) { return d.ma === x.ma; });
    const doiLich = !cu || cu.ngay !== ngay || cu.goi !== goi.id || cu.tt === 'Huỷ' || !dsViec.length;
    if (doiLich) {
      // Đổi ngày / đổi gói: xoá việc cũ (từ dưới lên), tạo lại từ Gói.
      dsViec.slice().sort(function (a, b2) { return b2.so - a.so; }).forEach(function (d) { tV.deleteRow(d.so); });
      let so = tV.getLastRow() + 1;
      goi.dv.forEach(function (d, i) {
        miniGhiViec_(tV, so++, { id: x.ma + '-' + (i + 1), ma: x.ma, khach: x.ten, pax: x.pax, ngay: ngay, gio: d.gio, den: d.den, hd: d.ten, team: d.team, tt: 'Chưa làm' });
      });
    } else {
      dsViec.forEach(function (d) { d.khach = x.ten; d.pax = x.pax; miniGhiViec_(tV, d.so, d); });
    }
    if (miniGanDay_(ngay) || (cu && miniGanDay_(cu.ngay))) miniBao_(miniTinBk_(x, goi, cu ? (doiLich ? '↻ Đổi lịch' : '↻ Sửa') : '＋ Mới'));
    return { ok: true, booking: bo_(x) };
  });
}

// Huỷ booking (PIN Quản lý / Hương): Trạng thái = Huỷ, các việc = Huỷ. b = { ma }
function miniHuy_(b) {
  return voiKhoa_(function () {
    const ss = miniSs_();
    const x = miniDocBk_().filter(function (d) { return d.ma === String(b.ma || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy booking.' };
    x.tt = 'Huỷ';
    miniGhiBk_(miniTab_(ss, 'bk'), x.so, x);
    const tV = miniTab_(ss, 'viec');
    miniDocViec_().filter(function (d) { return d.ma === x.ma; }).forEach(function (d) { d.tt = 'Huỷ'; miniGhiViec_(tV, d.so, d); });
    const goi = miniDocGoi_().filter(function (g) { return g.id === x.goi; })[0];
    if (goi && miniGanDay_(x.ngay)) miniBao_(miniTinBk_(x, goi, '✕ Huỷ'));
    return { ok: true };
  });
}

// Đánh dấu Đã làm (cả 2 PIN). b = { id, xong, nguoi }
function miniXong_(b) {
  return voiKhoa_(function () {
    const x = miniDocViec_().filter(function (d) { return d.id === String(b.id || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy việc.' };
    if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Booking này đã huỷ.' };
    if (x.tt === MINI_KD) return { ok: false, thongBao: 'Khách không đến: bấm "Khách đã đến" trước.' };
    x.tt = b.xong ? 'Đã làm' : 'Chưa làm';
    x.xongLuc = b.xong ? bayGio_() : '';
    x.nguoiXong = b.xong ? chu_(b.nguoi, 40) : '';
    miniGhiViec_(miniTab_(miniSs_(), 'viec'), x.so, x);
    return { ok: true, viec: bo_(x) };
  });
}

// Lễ tân bấm "Đã thu" / bỏ (cả 2 PIN, Thang 20/12). b = { ma, thu, nguoi }. Chỉ đổi trạng thái, không có số tiền.
function miniThu_(b) {
  return voiKhoa_(function () {
    const x = miniDocBk_().filter(function (d) { return d.ma === String(b.ma || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy booking.' };
    if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Booking này đã huỷ.' };
    if (x.thanhToan === 'Đã trả trước') return { ok: false, thongBao: 'Khách đã trả trước, không cần thu.' };
    x.thanhToan = b.thu ? 'Đã thu tại Naia' : 'Trả khi đến';
    x.ghiThu = b.thu ? bayGio_() + ' · ' + (chu_(b.nguoi, 40) || 'Lễ tân') : '';
    miniGhiThanhToan_(miniTab_(miniSs_(), 'bk'), x.so, x.thanhToan, x.ghiThu);
    return { ok: true, booking: bo_(x) };
  });
}

// Tin báo team khi khách không đến (kd = true) / đã đến lại. viec = các việc vừa đổi.
function miniTinKd_(bk, viec, kd) {
  const theoTeam = {};
  viec.forEach(function (v) { const t = v.team === 'yoga' ? 'le_tan' : v.team; (theoTeam[t] = theoTeam[t] || []).push(v.gio + ' ' + v.hd); });
  return Object.keys(theoTeam).map(function (t) {
    return { team: t, tieu: 'Mini-retreat', chu: (kd ? '✕ ' + bk.khach + ' không đến ' + miniNgayChu_(bk.ngay) + ', dừng chuẩn bị: ' : '↻ ' + bk.khach + ' đã đến, làm lại: ') + theoTeam[t].join(', ') };
  });
}
// Lễ tân bấm "Khách không đến" / "Khách đã đến" (cả 2 PIN, Thang 20/12). b = { ma, khongDen, nguoi }
// Không đến: chỉ từ giờ bắt đầu gói; việc chưa làm → Không đến; việc đã làm giữ nguyên.
function miniKhongDen_(b) {
  return voiKhoa_(function () {
    const ss = miniSs_();
    const x = miniDocBk_().filter(function (d) { return d.ma === String(b.ma || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy booking.' };
    if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Booking này đã huỷ.' };
    const hom = homNayIso_(), gio = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HH:mm');
    const tV = miniTab_(ss, 'viec'), viec = miniDocViec_().filter(function (d) { return d.ma === x.ma; });
    const nguoi = chu_(b.nguoi, 40) || 'Lễ tân', doi = [];
    if (b.khongDen) {
      if (x.ngay > hom || (x.ngay === hom && x.bd && gio < x.bd)) return { ok: false, thongBao: 'Chưa tới giờ bắt đầu ' + x.bd + '.' };
      x.tt = MINI_KD;
      viec.forEach(function (v) { if (v.tt === 'Chưa làm') { v.tt = MINI_KD; v.xongLuc = bayGio_(); v.nguoiXong = nguoi; miniGhiViec_(tV, v.so, v); doi.push(v); } });
    } else {
      viec.forEach(function (v) { if (v.tt === MINI_KD) { v.tt = 'Chưa làm'; v.xongLuc = ''; v.nguoiXong = ''; miniGhiViec_(tV, v.so, v); doi.push(v); } });
      x.tt = miniTtTuDong_(x, viec, hom, gio);
    }
    miniTab_(ss, 'bk').getRange(x.so, 14).setValue(x.tt);
    if (doi.length) miniBao_(miniTinKd_({ khach: x.ten, ngay: x.ngay }, doi, !!b.khongDen).filter(function (t) { return t.team !== 'le_tan'; }));
    return { ok: true, booking: bo_(x), viec: viec.map(bo_) };
  });
}
// Lễ tân sửa số khách (cả 2 PIN, Thang 20/12: nhóm chỉ vài người đến). b = { ma, pax }
function miniSuaKhach_(b) {
  const pax = parseInt(b.pax, 10);
  if (!(pax >= 1 && pax <= 99)) return { ok: false, thongBao: 'Số khách từ 1 đến 99.' };
  return voiKhoa_(function () {
    const ss = miniSs_();
    const x = miniDocBk_().filter(function (d) { return d.ma === String(b.ma || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy booking.' };
    if (x.tt === 'Huỷ') return { ok: false, thongBao: 'Booking này đã huỷ.' };
    const cu = x.pax;
    x.pax = pax;
    miniTab_(ss, 'bk').getRange(x.so, 8).setNumberFormat('0').setValue(pax);
    const tV = miniTab_(ss, 'viec'), viec = miniDocViec_().filter(function (d) { return d.ma === x.ma; });
    viec.forEach(function (v) { v.pax = pax; miniGhiViec_(tV, v.so, v); });
    const goi = miniDocGoi_().filter(function (g) { return g.id === x.goi; })[0];
    if (goi && cu !== pax && miniGanDay_(x.ngay)) miniBao_(miniTinBk_(x, goi, '↻ Số khách ' + cu + ' → ' + pax).filter(function (t) { return t.team !== 'le_tan'; }));
    return { ok: true, booking: bo_(x), viec: viec.map(bo_) };
  });
}

// Ghi món / liệu trình / giờ cho 1 việc (cả 2 PIN). b = { id, an, uong, lieuTrinh, dau, gio, den }
// Sửa giờ (Thang 20/12: khách đến muộn): đánh dấu cột Sửa giờ để đồng bộ không tạo lại việc theo giờ của gói.
function miniSuaViec_(b) {
  return voiKhoa_(function () {
    const x = miniDocViec_().filter(function (d) { return d.id === String(b.id || ''); })[0];
    if (!x) return { ok: false, thongBao: 'Không tìm thấy việc.' };
    if (x.tt === 'Huỷ' || x.tt === MINI_KD) return { ok: false, thongBao: 'Việc này đã huỷ / khách không đến.' };
    let doiGio = '';
    if ('gio' in b) {
      const g = miniGio_(b.gio), d = b.den ? miniGio_(b.den) : '';
      if (!g || (b.den && !d)) return { ok: false, thongBao: 'Giờ không hợp lệ (vd 09:30).' };
      if (d && d <= g) return { ok: false, thongBao: 'Giờ kết thúc phải sau giờ bắt đầu.' };
      if (g !== x.gio || d !== x.den) { doiGio = (x.gio || '?') + ' → ' + g + (d ? '–' + d : ''); x.gio = g; x.den = d; x.suaGio = 'x'; }
    }
    ['an', 'uong', 'lieuTrinh', 'dau'].forEach(function (k) { if (k in b) x[k] = chu_(b[k], 300); });
    miniGhiViec_(miniTab_(miniSs_(), 'viec'), x.so, x);
    if (miniGanDay_(x.ngay) && x.team !== 'le_tan' && x.team !== 'yoga') {
      miniBao_([{ team: x.team, tieu: 'Mini-retreat', chu: doiGio ? '↻ Đổi giờ ' + x.khach + ' ' + miniNgayChu_(x.ngay) + ' ' + x.hd + ': ' + doiGio
        : '↻ ' + x.khach + ' ' + miniNgayChu_(x.ngay) + ' ' + x.gio + ' ' + x.hd + ': ' + [x.an, x.uong, x.lieuTrinh, x.dau].filter(String).join(' · ') }]);
    }
    return { ok: true, viec: bo_(x) };
  });
}

// Bình luận (cả 2 PIN, giống binhLuan_ của Retreat). b = { idViec, noiDung, nguoi, boPhan, token }
function miniBl_(b, vaiTro) {
  const noiDung = chu_(b.noiDung, 500), nguoi = chu_(b.nguoi, 40);
  const boPhan = vaiTro === 'chu' ? 'chu' : vaiTro === 'ql' ? 'quan_ly' : String(b.boPhan || '');
  if (!noiDung) return { ok: false, thongBao: 'Chưa ghi nội dung.' };
  if (!nguoi) return { ok: false, thongBao: 'Chưa ghi tên người viết.' };
  if (!BO_PHAN_BL[boPhan] || (vaiTro === 'vh' && (boPhan === 'quan_ly' || boPhan === 'chu'))) return { ok: false, thongBao: 'Bộ phận không hợp lệ.' };
  return voiKhoa_(function () {
    const v = miniDocViec_().filter(function (d) { return d.id === String(b.idViec || ''); })[0];
    if (!v) return { ok: false, thongBao: 'Không tìm thấy việc.' };
    const t = miniTab_(miniSs_(), 'bl');
    Utilities.sleep(2);
    const x = { id: 'MBL' + Date.now(), luc: bayGio_(), ngay: v.ngay, ma: v.ma, khach: v.khach, idViec: v.id,
      viec: chu_((v.gio ? v.gio + ' ' : '') + v.hd, 120), team: v.team, boPhan: boPhan, nguoi: nguoi, noiDung: noiDung };
    t.getRange(t.getLastRow() + 1, 1, 1, 12).setNumberFormat('@')
      .setValues([[x.id, x.luc, x.ngay, x.ma, x.khach, x.idViec, x.viec, x.team, x.boPhan, x.nguoi, x.noiDung, maMay_(b.token)]]);
    const tin = tinBinhLuan_(Object.assign({}, x, { team: x.team === 'yoga' ? 'le_tan' : x.team, may: maMay_(b.token) }));
    tin.tieu = 'Bình luận Mini-retreat';
    miniBao_([tin]);
    return { ok: true, binhLuan: x };
  });
}


// ───────────── Booking gõ tay trên Sheet (Thang yêu cầu 20/12) ─────────────
// Tìm gói cho 1 dòng Booking: theo tên Gói (+ Nhóm, + Bắt đầu nếu có ghi). Trả { goi } hoặc { loi }.
function miniTimGoi_(dsGoi, nhom, ten, bd) {
  ten = miniSo_(ten); nhom = miniSo_(nhom); bd = miniGio_(bd);
  if (!ten) return { loi: '' };
  let ung = dsGoi.filter(function (g) { return miniSo_(g.ten) === ten && (!bd || g.bd === bd); });
  if (!ung.length) return { loi: bd ? 'Gói này không có khung bắt đầu ' + bd + ' trong tab Gói.' : 'Không thấy gói này trong tab Gói. Chọn từ danh sách.' };
  if (ung.length > 1 && nhom) {
    const cungNhom = ung.filter(function (g) { return miniSo_(g.nhom) === nhom; });
    if (cungNhom.length) ung = cungNhom;
  }
  if (ung.length > 1) {
    const dangBan = ung.filter(function (g) { return g.ban; });
    if (dangBan.length) ung = dangBan;
  }
  if (ung.length > 1) return { loi: 'Gói này có ' + ung.length + ' khung giờ (' + ung.map(function (g) { return g.bd; }).join(', ') + '): chọn ô Bắt đầu.' };
  return { goi: ung[0] };
}

// Việc của 1 booking (đã xếp theo giờ) có khớp đúng ngày + dịch vụ của gói không.
function miniCungLich_(viec, goi, ngay) {
  if (viec.length !== goi.dv.length) return false;
  // Ghép theo tên dịch vụ + team (không theo thứ tự). Việc Lễ tân đã sửa giờ (khách đến muộn, cột Sửa giờ) thì không so giờ.
  const con = viec.slice();
  return goi.dv.every(function (d) {
    const i = con.findIndex(function (v) { return v.ngay === ngay && v.hd === d.ten && v.team === d.team && (v.suaGio || (v.gio === d.gio && v.den === d.den)); });
    if (i < 0) return false;
    con.splice(i, 1);
    return true;
  });
}

// Đối chiếu tab Booking ↔ Lịch thực tế. lam = false: chỉ đếm việc cần làm (không khoá, không ghi).
// - Dòng chưa có Mã mà đủ Ngày + Gói + Tên khách → điền Mã, Nhóm, Bắt đầu, Kết thúc, Số khách (1), Trạng thái, Người nhập, Lúc nhập + tạo việc.
// - Booking có Mã mà chưa có việc / đổi ngày / đổi gói / gói đổi dịch vụ (và chưa việc nào Đã làm) → tạo lại việc
//   (giữ món, liệu trình đã ghi nếu cùng tên dịch vụ). Ngày đã qua (trước hôm qua) không đụng.
// - Đổi tên / số khách → sửa trong việc. Trạng thái Huỷ, hoặc xoá dòng booking → việc chưa qua thành Huỷ.
// - Dòng chưa đủ / gói không rõ → ghi chú (note) ở ô Gói để người nhập thấy.
function miniDongBo_(lam) {
  if (!lam) {
    const n = miniDongBo_ke_().n;
    if (!n) return { n: 0 };
    return voiKhoa_(function () { return miniDongBo_(true); });
  }
  const ke = miniDongBo_ke_();
  if (!ke.n) return { n: 0 };
  const ss = miniSs_(), tBk = miniTab_(ss, 'bk'), tV = miniTab_(ss, 'viec');
  // 1) Booking: điền ô còn thiếu, ghi chú lỗi.
  ke.dien.forEach(function (x) {
    tBk.getRange(x.so, 1).setNumberFormat('@').setValue(x.ma);
    tBk.getRange(x.so, 3, 1, 4).setNumberFormat('@').setValues([[x.nhom, x.tenGoi, x.bd, x.kt]]);
    if (x.dienPax) tBk.getRange(x.so, 8).setNumberFormat('0').setValue(x.pax);
    tBk.getRange(x.so, 14, 1, 3).setNumberFormat('@').setValues([[x.ttGoc ? miniTt_(x.ttGoc) : 'Sắp tới', x.nguoi, x.luc]]);
  });
  ke.ghiChu.forEach(function (x) { tBk.getRange(x.so, 4).setNote(x.chu); });
  ke.tt.forEach(function (x) { tBk.getRange(x.so, 14).setValue(x.tt); });
  // 2) Việc: sửa tại chỗ trước (số dòng chưa đổi), rồi xoá (từ dưới lên), rồi thêm cuối bảng.
  ke.sua.forEach(function (v) { miniGhiViec_(tV, v.so, v); });
  ke.xoa.sort(function (a, b) { return b - a; }).forEach(function (so) { tV.deleteRow(so); });
  if (ke.them.length) {
    const dau = tV.getLastRow() + 1;
    if (tV.getMaxColumns() < 17) miniCotViec_(tV);
    tV.getRange(dau, 1, ke.them.length, 17).setNumberFormat('@').setValues(ke.them.map(miniHangViec_));
    tV.getRange(dau, 5, ke.them.length, 1).setNumberFormat('dd/mm/yyyy');
  }
  doiPhienBanNho_();
  if (ke.tin.length) miniBao_(ke.tin);
  return { n: ke.n };
}

function miniDongBo_ke_() {
  const hom = homNayIso_(), homQua = congNgay_(hom, -1);
  const dsGoi = miniDocGoi_();
  const hang = miniDocTab_('bk');
  const tBk = miniTab_(miniSs_(), 'bk');
  const ghiChuCu = hang.length ? tBk.getRange(2, 4, hang.length, 1).getNotes().map(function (r) { return r[0]; }) : [];
  const viecTheoMa = {};
  miniDocViec_().forEach(function (v) { (viecTheoMa[v.ma] = viecTheoMa[v.ma] || []).push(v); });
  const ke = { n: 0, dien: [], ghiChu: [], sua: [], xoa: [], them: [], tin: [], tt: [] };
  const gio = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'HH:mm');
  const maDaCo = {}, maMoiTrongLan = [];
  hang.forEach(function (h) { if (String(h.d[0]).trim()) maDaCo[String(h.d[0]).trim()] = 1; });

  hang.forEach(function (h, i) {
    const d = h.d, ma0 = String(d[0] || '').trim(), ngay = miniNgay_(d[1]), ten = chu_(d[6], 80);
    const conLai = d.slice(1, 16).join('').trim();
    let ghiChu = '';
    if (!ma0 && !conLai) return;   // dòng trống
    const tim = miniTimGoi_(dsGoi, d[2], d[3], d[4]);
    if (!ma0) {
      // Dòng gõ tay chưa có Mã: đủ Ngày + Gói + Tên khách mới nhận.
      const thieu = [!ngay && 'Ngày (vd 21/12/2026)', !String(d[3]).trim() && 'Gói', !ten && 'Tên khách'].filter(Boolean);
      if (thieu.length) ghiChu = 'Còn thiếu: ' + thieu.join(', ') + '. Đủ thì app tự tạo lịch cho team.';
      else if (tim.loi) ghiChu = tim.loi;
      else {
        const g = tim.goi, pax = parseInt(d[7], 10);
        const ma = miniMaMoi_(ngay, Object.keys(maDaCo).concat(maMoiTrongLan).map(function (m) { return { ma: m }; }));
        maMoiTrongLan.push(ma);
        const x = { so: h.so, ma: ma, ngay: ngay, nhom: g.nhom, tenGoi: g.ten, bd: g.bd, kt: g.kt, ten: ten, pax: pax >= 1 ? pax : 1, dienPax: !(pax >= 1),
          ttGoc: String(d[13] || '').trim(), nguoi: String(d[14] || '').trim() || 'Sheet', luc: String(d[15] || '').trim() || bayGio_() };
        ke.dien.push(x); ke.n++;
        if (!miniLaHuy_(x.ttGoc)) {
          g.dv.forEach(function (dv, k) { ke.them.push(miniViecMoi_(x, dv, k, null)); });
          if (miniGanDay_(ngay)) ke.tin = ke.tin.concat(miniTinBk_(x, g, '＋ Mới'));
        }
      }
    } else {
      const ds = viecTheoMa[ma0] || [];
      delete viecTheoMa[ma0];
      const huy = miniLaHuy_(d[13]), pax = Math.max(1, parseInt(d[7], 10) || 1);
      const ngayCu = ds.length ? ds[0].ngay : '';
      const khongDen = !huy && miniTt_(d[13]) === MINI_KD;
      if (khongDen) {
        // Không đến (chọn trên Sheet hoặc app): việc chưa làm → Không đến, báo team.
        const doi = [];
        ds.forEach(function (v) { if (v.tt === 'Chưa làm' && v.ngay >= homQua) { v.tt = MINI_KD; ke.sua.push(v); ke.n++; doi.push(v); } });
        if (doi.length && miniGanDay_(ngayCu || ngay)) ke.tin = ke.tin.concat(miniTinKd_({ khach: ten, ngay: ngayCu || ngay }, doi, true));
      } else if (huy) {
        // Huỷ: việc chưa qua → Huỷ.
        let doi = false;
        ds.forEach(function (v) { if (v.tt !== 'Huỷ' && v.ngay >= hom) { v.tt = 'Huỷ'; ke.sua.push(v); ke.n++; doi = true; } });
        if (doi && tim.goi && miniGanDay_(ngayCu || ngay)) ke.tin = ke.tin.concat(miniTinBk_({ ten: ten, pax: pax, ngay: ngayCu || ngay }, tim.goi, '✕ Huỷ'));
      } else if (ngay && tim.goi && (ngay >= homQua || !ds.length)) {
        const g = tim.goi;
        // Trạng thái đổi từ Không đến về bình thường → mở lại việc.
        const moLai = ds.filter(function (v) { return v.tt === MINI_KD; });
        moLai.forEach(function (v) { v.tt = 'Chưa làm'; v.xongLuc = ''; v.nguoiXong = ''; ke.sua.push(v); ke.n++; });
        if (moLai.length && miniGanDay_(ngay)) ke.tin = ke.tin.concat(miniTinKd_({ khach: ten, ngay: ngay }, moLai, false));
        const conSong = ds.filter(function (v) { return v.tt !== 'Huỷ'; });
        const daLam = ds.some(function (v) { return v.tt === 'Đã làm'; });
        const sapXep = conSong.slice().sort(function (a, b) { return (a.gio || '').localeCompare(b.gio || '') || a.so - b.so; });
        const giongGoi = conSong.length === ds.length && miniCungLich_(sapXep, { dv: g.dv.slice().sort(function (a, b) { return (a.gio || '').localeCompare(b.gio || ''); }) }, ngay);
        if (!giongGoi && !daLam) {
          // Tạo lại từ Gói, giữ món / liệu trình đã ghi theo tên dịch vụ.
          const giu = {};
          ds.forEach(function (v) { if (v.an || v.uong || v.lieuTrinh || v.dau) giu[v.hd] = v; });
          ds.forEach(function (v) { ke.xoa.push(v.so); });
          const x = { ma: ma0, ngay: ngay, ten: ten, pax: pax };
          g.dv.forEach(function (dv, k) { ke.them.push(miniViecMoi_(x, dv, k, giu[dv.ten])); });
          ke.n++;
          if (miniGanDay_(ngay) || (ngayCu && miniGanDay_(ngayCu))) ke.tin = ke.tin.concat(miniTinBk_(x, g, ds.length ? '↻ Đổi lịch' : '＋ Mới'));
        } else {
          ds.forEach(function (v) {
            if (v.khach !== ten || String(v.pax) !== String(pax)) { v.khach = ten; v.pax = pax; ke.sua.push(v); ke.n++; }
          });
        }
      } else if (!tim.goi && String(d[3]).trim()) ghiChu = tim.loi;
      // Trạng thái tự chạy tới (không lùi, trừ khi đổi sang ngày sau): Sắp tới → Đang diễn ra → Done.
      if (!huy && !khongDen && ngay) {
        const cu = miniTt_(d[13]), moi = miniTtTuDong_({ ngay: ngay, bd: miniGio_(d[4]), kt: miniGio_(d[5]) }, ds, hom, gio);
        const thu = { 'Sắp tới': 0, 'Đang diễn ra': 1, 'Done': 2 };
        if (moi !== String(d[13]).trim() && (thu[moi] > thu[cu] || (ngay > hom && cu !== 'Sắp tới'))) { ke.tt.push({ so: h.so, tt: moi }); ke.n++; }
      }
    }
    if ((ghiChuCu[i] || '') !== ghiChu) { ke.ghiChu.push({ so: h.so, chu: ghiChu }); ke.n++; }
  });
  // Xoá dòng booking trên Sheet → việc chưa qua thành Huỷ.
  Object.keys(viecTheoMa).forEach(function (ma) {
    viecTheoMa[ma].forEach(function (v) { if (v.tt !== 'Huỷ' && v.ngay >= hom) { v.tt = 'Huỷ'; ke.sua.push(v); ke.n++; } });
  });
  return ke;
}
function miniViecMoi_(x, dv, k, cu) {
  return { id: x.ma + '-' + (k + 1), ma: x.ma, khach: x.ten, pax: x.pax, ngay: x.ngay, gio: dv.gio, den: dv.den, hd: dv.ten, team: dv.team, tt: 'Chưa làm',
    an: cu ? cu.an : '', uong: cu ? cu.uong : '', lieuTrinh: cu ? cu.lieuTrinh : '', dau: cu ? cu.dau : '' };
}

// Danh sách chọn trong tab Booking (Gói, Bắt đầu, Nguồn, Trạng thái, Ngày, Số khách). luon = true: cài lại hết.
// Gọi từ datFileMini và mỗi 5 phút (chỉ cài lại khi tab Gói đổi tên gói / giờ bắt đầu).
function miniCaiBooking_(ss, luon) {
  const goi = miniDocGoi_();
  const duy = function (a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); };
  const ten = duy(goi.filter(function (g) { return g.ban; }).map(function (g) { return g.ten; }));
  const bd = duy(goi.map(function (g) { return g.bd; })).sort();
  const p = PropertiesService.getScriptProperties(), khoa = ten.join('|') + '#' + bd.join('|');
  const t = miniTab_(ss, 'bk');
  miniCotThanhToan_(t);   // file cũ chưa có cột Thanh toán → thêm (chỉ 1 lần)
  miniCotViec_(miniTab_(ss, 'viec'));
  if (!luon && p.getProperty('MINI_DS_GOI') === khoa) return;
  const n = Math.max(1, t.getMaxRows() - 1);
  const ds = function (mang, sai, chu) { return SpreadsheetApp.newDataValidation().requireValueInList(mang, true).setAllowInvalid(sai).setHelpText(chu).build(); };
  if (ten.length) t.getRange(2, 4, n).setDataValidation(ds(ten, false, 'Chọn gói (lấy từ tab Gói, chỉ gói Đang bán).'));
  if (bd.length) t.getRange(2, 5, n).setDataValidation(ds(bd, true, 'Để trống thì tự điền. Gói có nhiều khung giờ thì chọn giờ bắt đầu.'));
  if (luon) {
    t.getRange(2, 2, n).setNumberFormat('dd/mm/yyyy').setDataValidation(SpreadsheetApp.newDataValidation().requireDate()
      .setAllowInvalid(false).setHelpText('Ngày khách đến, vd 21/12/2026 (bấm đúp để chọn trên lịch).').build());
    t.getRange(2, 8, n).setDataValidation(SpreadsheetApp.newDataValidation().requireNumberBetween(1, 99)
      .setAllowInvalid(false).setHelpText('Số khách, để trống = 1.').build());
    t.getRange(2, 9, n).setDataValidation(ds(['Website', 'OTA', 'Walk-in'], false, 'Nguồn booking.'));
    t.getRange(2, 14, n).setDataValidation(ds(MINI_TT, false, 'Tự đổi theo giờ: Sắp tới → Đang diễn ra → Done. Khách không đến: chọn Không đến (Lễ tân bấm trên app cũng được). Chọn Huỷ để huỷ booking (team thấy ngay).'));
    const tu = 'Để trống: script tự điền khi bạn gõ booking trên Sheet.';
    [1, 3, 5, 6, 15, 16, MINI_COT_TT + 1].forEach(function (c) { t.getRange(1, c).setNote(tu); });
    t.getRange(2, MINI_COT_TT, n).setDataValidation(ds(MINI_THANH_TOAN, false, 'Đã trả trước (online / OTA) / Trả khi đến / Đã thu tại Naia. Lễ tân thấy trên app Vận hành.'));
    t.getRange(1, 4).setNote('Chọn gói. Đủ Ngày + Gói + Tên khách thì trong vòng 5 phút app tự tạo lịch cho team (mở app thì tạo ngay).');
  }
  p.setProperty('MINI_DS_GOI', khoa);
}

// Báo cáo tháng Mini-retreat (PIN Quản lý / Hương, Thang 20/12: "có báo cáo riêng"). b = { thang: 'yyyy-MM' }
// Gửi booking từ 5 tháng trước → 2 tháng sau (biểu đồ theo tháng) + thống kê việc team trong tháng. KHÔNG gửi tiền.
function miniBaoCao_(b) {
  try { miniSs_(); } catch (e) { return { ok: false, loi: 'chua_noi', thongBao: 'Chưa nối file Mini-retreat.' }; }
  const thang = /^\d{4}-\d{2}$/.test(String(b.thang || '')) ? String(b.thang) : homNayIso_().slice(0, 7);
  const lech = function (n) { const p = thang.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2); };
  const tu = lech(-5) + '-01', den = lech(3) + '-01', hom = homNayIso_();
  const tk = {};
  miniDocViec_().forEach(function (v) {
    if (v.ngay.slice(0, 7) !== thang || v.ngay > hom || v.tt === 'Huỷ' || v.tt === MINI_KD) return;
    const t = tk[v.team] = tk[v.team] || { tong: 0, xong: 0 };
    t.tong++; if (v.tt === 'Đã làm') t.xong++;
  });
  return { ok: true, thang: thang, homNay: hom, goi: miniDocGoi_(),
    booking: miniDocBk_().filter(function (x) { return x.ngay >= tu && x.ngay < den; }).map(function (x) {
      return { ma: x.ma, ngay: x.ngay, goi: x.goi, nhom: x.nhom, tenGoi: x.tenGoi, bd: x.bd, kt: x.kt, pax: x.pax, nguon: x.nguon, tt: x.tt, thanhToan: x.thanhToan };
    }),
    viec: tk };
}
