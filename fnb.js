/* Naia Retreat · Báo cáo F&B trong chế độ Hương (23/12, chỉ xem, có số tiền).
   Dữ liệu: lệnh fnbBaoCao (apps_script/Fnb.gs, chỉ PIN Hương) đọc Google Sheet của app bán hàng Naia F&B.
   Số liệu chỉ giữ trong bộ nhớ trang, không lưu vào máy. */
(function () {
  'use strict';
  const KY = [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng']];
  const LOI = {
    chua_noi: 'Chưa nối file Naia F&B. Chạy datFileFnb trong Apps Script (HUONG_DAN.md, mục Báo cáo F&B).',
    chua_cai: 'App F&B chưa được cài nên chưa có số liệu.',
    sai_lenh: 'Apps Script chưa có phần báo cáo F&B. Dán Code.gs và Fnb.gs mới rồi Triển khai phiên bản mới.',
  };
  const TEN = { day: 'ngày', week: 'tuần', month: 'tháng' };
  let ky = 'day', ngay = '', dl = null, loi = '', dang = false, lan = 0, hetMon = false, cot = '', luc = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tien = (n) => (n < 0 ? '−' : '') + Math.abs(n || 0).toLocaleString('vi-VN') + 'đ';
  const utc = (d) => new Date(d + 'T12:00:00Z');
  const lech = (d, n) => { const x = utc(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const ngan = (d) => +d.slice(8) + '/' + +d.slice(5, 7);
  const thu = (d) => ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][utc(d).getUTCDay()];
  const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

  /** Viên so sánh. tot = true: tăng là tốt; null: tăng giảm không nói lên tốt xấu (tiền chi). */
  function doi(moi, cu, chu, tot, gon) {
    if (!cu) return '';
    const p = Math.round((moi - cu) / Math.abs(cu) * 100);
    if (!p) return '<span class="bc-doi">bằng ' + chu + '</span>';
    return '<span class="bc-doi' + (tot == null ? '' : (p > 0) === tot ? ' tot' : ' xau') + '">' + (p > 0 ? NaiaIc.len : NaiaIc.xuong) + Math.abs(p) + '%' + (gon ? '' : ' so với ' + chu) + '</span>';
  }
  const o = (nhan, so, phu, am) => '<div class="bc-khung bc-o"><div class="bc-nhan">' + nhan + '</div><div class="bc-o-dong"><b class="bc-so fb-vua' + (am ? ' am' : '') + '">' + so + '</b></div>' + (phu || '') + '</div>';
  const vien = (chu, lop) => '<span class="bc-doi ' + (lop || '') + '">' + chu + '</span>';
  const muc = (t, trong) => '<h3 class="bc-muc">' + t + '</h3><section class="bc-khung' + (trong.startsWith('<div class="bc-dong') || trong.startsWith('<button') ? ' bc-ds' : '') + '">' + trong + '</section>';
  const dong = (dau, chu, phu, so, lop) => '<div class="bc-dong ' + (lop || '') + '">' + (dau ? '<i aria-hidden="true">' + dau + '</i>' : '') + '<span>' + chu + (phu ? '<small>' + phu + '</small>' : '') + '</span><b>' + so + '</b></div>';
  function ngang(ds, phu, theo) {
    const lon = Math.max(1, ...ds.map((x) => x[theo || 'total']));
    return ds.map((x) => '<div class="bc-ngang"><div class="bc-ngang-dau"><span class="bc-ten">' + esc(x.name) + '</span>' + (phu ? '<small>' + phu(x) + '</small>' : '') + '<b>' + (theo ? x[theo] + ' phần' : tien(x.total)) + '</b></div>' +
      '<span class="bc-thanh"><i style="width:' + Math.round(x[theo || 'total'] / lon * 100) + '%"></i></span></div>').join('');
  }
  const cachThu = (m) => muc('Đã thu bằng', ngang(Object.keys(m).map((k) => ({ name: k, total: m[k] }))));
  function monBan(items) {
    if (!items.length) return '';
    return muc('Món bán chạy', ngang(hetMon ? items : items.slice(0, 6), (x) => tien(x.total), 'qty') +
      (items.length > 6 ? '<button type="button" class="nut-nho fb-het" data-fb="mon" aria-expanded="' + hetMon + '">' + (hetMon ? 'Thu gọn' : 'Xem cả ' + items.length + ' món') + '</button>' : ''));
  }
  const lechChu = (n) => n > 0 ? 'Thừa ' + tien(n) : n < 0 ? 'Thiếu ' + tien(-n) : 'Khớp';

  function hero(d, soSanh) {
    return '<section class="bc-khung bc-hero"><div class="bc-nhan">Tổng thu</div>' +
      '<div class="bc-hero-dong"><b class="bc-so-lon fb-tien">' + tien(d.total) + '</b>' + soSanh + '</div>' +
      '<div class="bc-hero-phu"><span><b>' + d.count + '</b> đơn</span>' + (d.count ? '<span><b>' + tien(Math.round(d.total / d.count)) + '</b> / đơn</span>' : '') +
      (d.voidCount ? '<span><b>' + d.voidCount + '</b> đơn hủy</span>' : '') + '</div></section>';
  }

  function theNgay() {
    const d = dl.d, c = d.close, tr = dl.truoc, nay = d.day === d.today;
    let h = '';
    if (nay) h += '<p class="bc-ghi">Đang bán, số liệu còn thay đổi.' + (d.openCount ? ' Còn ' + d.openCount + ' đơn chưa thu tiền.' : '') + '</p>';
    if (!d.count && !d.spend.length && !c) return h + '<section class="bc-khung fb-trong"><h3>Chưa có số liệu</h3><p>Ngày này chưa có đơn, khoản chi hay chốt ca.</p></section>';
    if (!nay && tr.total) h += '<p class="bc-ghi">So với hôm trước, ' + thu(tr.day) + ' ' + ngan(tr.day) + '.</p>';
    h += hero(d, nay ? '' : doi(d.total, tr.total, 'hôm trước', true));
    h += '<div class="bc-luoi">' + o('Đã chi', tien(d.spendTotal), nay ? '' : doi(d.spendTotal, tr.spendTotal, 'hôm trước', null, true)) +
      o('Còn lại', tien(d.net), vien('thu trừ chi'), d.net < 0) + '</div>';
    if (!c) h += muc('Chốt ca', dong('!', nay ? 'Hôm nay chưa chốt' : 'Ngày này chưa chốt', nay ? 'Nhân viên chốt cuối ngày ở app F&B.' : 'Nhắc nhân viên chốt bù ở app F&B.', '', 'thieu'));
    else {
      const khop = !c.diff;
      h += muc('Chốt ca', (d.closeStale ? dong('!', 'Số liệu đã đổi sau khi chốt', 'Cần chốt lại ở app F&B.', '', 'thieu') : '') +
        (c.counted == null ? '' : dong(khop ? NaiaIc.dung : '!', khop ? 'Két khớp' : lechChu(c.diff), 'Đếm được ' + tien(c.counted) + ', cần có ' + tien(c.due), '', khop ? 'on' : 'gap')) +
        dong('', 'Đã cất đi', c.out > 0 ? 'Đưa cho ' + esc(c.receiver || '(chưa ghi tên)') : '', tien(c.out)) +
        dong('', 'Để lại cho ca sau', '', tien(c.left)) + dong('', 'Chốt lúc', esc(c.note), esc(c.at.slice(11, 16))));
    }
    if (d.count) h += cachThu(d.byMethod);
    h += muc('Khoản chi', d.spend.length ? d.spend.map((x) => { const huy = x.status !== 'Đã chi'; return dong('', huy ? '<s>' + esc(x.type) + '</s>' : esc(x.type), (huy ? 'Đã hủy' : esc(x.time) + ' · ' + esc(x.method)) + (x.note ? ' · ' + esc(x.note) : ''), huy ? '<s>' + tien(x.amount) + '</s>' : tien(x.amount)); }).join('') : '<p class="trong">Không có khoản chi.</p>');
    return h + monBan(d.items);
  }

  function docCot(d) {
    return '<div><b class="bc-so">' + tien(d.total) + '</b><span>' + thu(d.day) + ' ' + ngan(d.day) + ' · ' + d.count + ' đơn · chi ' + tien(d.spend) + '</span></div><button type="button" class="fb-chu" data-fb-ngay="' + d.day + '" aria-label="Xem báo cáo ' + thu(d.day) + ' ' + ngan(d.day) + '">Xem ngày' + NaiaIc.phai + '</button>';
  }
  function bieuDo(d) {
    const lon = Math.max(1, ...d.days.map((x) => x.total)), tuan = d.kind === 'week', n = tuan ? 7 : +d.to.slice(8);
    const chon = d.days.find((x) => x.day === cot) || d.days.reduce((a, b) => b.total > a.total ? b : a);
    cot = chon.day;
    let c = '';
    for (let i = 0; i < n; i++) {
      const x = d.days[i];
      c += x ? '<button type="button" class="bc-cot' + (x.day === d.today ? ' hom-nay' : '') + (x === chon ? ' chon' : '') + '" data-fb-cot="' + i + '" aria-label="' + thu(x.day) + ' ' + ngan(x.day) + ': thu ' + tien(x.total) + '"><i style="height:' + (x.total ? Math.max(4, Math.round(x.total / lon * 100)) : 0) + '%"></i></button>' : '<span class="bc-cot"></span>';
    }
    return '<h3 class="bc-muc">Tiền thu mỗi ngày</h3><section class="bc-khung' + (tuan ? ' fb-tuan' : '') + '"><div class="bc-chon fb-doc" id="fb-doc" aria-live="polite">' + docCot(chon) + '</div>' +
      '<div class="bc-bieu-do"><div class="bc-cot-ngay" id="fb-cot" role="group" aria-label="Tiền thu mỗi ngày, cao nhất ' + tien(lon) + '. Rê ngón tay ngang biểu đồ để xem từng ngày">' + c + '</div></div>' +
      (tuan ? '<div class="fb-truc7" aria-hidden="true">' + ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => '<span>' + x + '</span>').join('') + '</div>'
        : '<div class="bc-truc" aria-hidden="true">' + [1, 8, 15, 22, 29].filter((x) => x <= n).map((x) => '<span style="left:' + ((x - 0.5) / n * 100).toFixed(2) + '%">' + x + '</span>').join('') + '</div>') +
      '<p class="bc-chu-thich">Bấm hoặc rê trên cột để xem từng ngày</p></section>';
  }
  function theKy() {
    const d = dl.d, p = d.prev, ten = TEN[d.kind], tr = ten + ' trước';
    if (!d.count && !d.spendTotal && !d.days.some((x) => x.close)) return '<section class="bc-khung fb-trong"><h3>Chưa có số liệu</h3><p>' + (d.kind === 'week' ? 'Tuần' : 'Tháng') + ' này chưa có đơn hay khoản chi.</p></section>';
    let h = '';
    const coTruoc = p.total || p.spendTotal;
    h += '<p class="bc-ghi">' + (d.running ? 'Tính tới hôm nay ' + ngan(d.today) + (coTruoc ? ', so với cùng số ngày của ' + tr + '.' : '.') : coTruoc ? 'So với ' + tr + ', ' + ngan(p.from) + ' đến ' + ngan(p.to) + '.' : 'Chưa có số liệu ' + tr + ' để so sánh.') + '</p>';
    const xem = d.days.filter((x) => x.day !== d.today && (x.count || x.spend) && !x.close), sai = d.days.filter((x) => x.close && x.close.diff);
    const tongLech = sai.reduce((a, x) => a + x.close.diff, 0), cat = d.receivers.reduce((a, x) => a + x.total, 0);
    h += hero(d, doi(d.total, p.total, tr, true));
    h += '<div class="bc-luoi">' + o('Đã chi', tien(d.spendTotal), doi(d.spendTotal, p.spendTotal, tr, null, true)) +
      o('Còn lại', tien(d.net), p.net > 0 ? doi(d.net, p.net, tr, true, true) : vien('thu trừ chi'), d.net < 0) +
      o('Đã cất đi', tien(cat), vien('tiền mặt')) +
      o('Lệch két', sai.length ? sai.length + ' ngày' : 'Không', sai.length ? vien(tongLech ? lechChu(tongLech).toLowerCase() : 'bù trừ hết', 'xau') : vien('két khớp', 'tot')) + '</div>';
    if (d.count) h += bieuDo(d);
    const canh = xem.map((x) => [x, 'Chưa chốt ca', 'thieu']).concat(sai.map((x) => [x, lechChu(x.close.diff), 'gap'])).sort((a, b) => b[0].day.localeCompare(a[0].day));
    if (canh.length) h += muc('Ngày cần xem lại', canh.map(([x, chu, lop]) => '<button type="button" class="bc-dong fb-mo ' + lop + '" data-fb-ngay="' + x.day + '"><i aria-hidden="true">!</i><span>' + chu + '<small>' + thu(x.day) + ' ' + ngan(x.day) + '</small></span></button>').join(''));
    if (d.receivers.length) h += muc('Tiền mặt đã đưa cho', d.receivers.map((x) => dong('', esc(x.name), x.count + ' lần nhận', tien(x.total))).join(''));
    h += monBan(d.items);
    if (d.spendTypes.length) h += muc('Chi theo loại', ngang(d.spendTypes, (x) => x.count + ' khoản'));
    return h + (d.count ? cachThu(d.byMethod) : '');
  }

  const khoang = () => {
    if (ky === 'day') return [ngay, ngay];
    if (ky === 'month') { const [y, m] = ngay.split('-').map(Number); return [ngay.slice(0, 8) + '01', new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)]; }
    const t = lech(ngay, -((utc(ngay).getUTCDay() + 6) % 7)); return [t, lech(t, 6)];
  };
  function tieuDe() {
    const [a, b] = khoang();
    return ky === 'day' ? (ngay === homNay() ? 'Hôm nay ' : thu(ngay) + ' ') + ngan(ngay) : ky === 'week' ? ngan(a) + ' đến ' + ngan(b) : 'Tháng ' + +a.slice(5, 7) + '/' + a.slice(0, 4);
  }

  function html() {
    if (!ngay) ngay = homNay();
    const nay = khoang()[1] >= homNay(), Ten = TEN[ky][0].toUpperCase() + TEN[ky].slice(1);
    return '<div class="fb-xem' + (dang && dl ? ' dang' : '') + '" aria-busy="' + dang + '"><div class="fb-ky" role="group" aria-label="Xem theo">' +
      KY.map(([v, t]) => '<button type="button" data-fb-ky="' + v + '" aria-pressed="' + (v === ky) + '"' + (v === ky ? ' class="chon"' : '') + '>' + t + '</button>').join('') + '</div>' +
      '<div class="dau-thang"><button type="button" class="nut-nho" data-fb-di="-1" aria-label="' + Ten + ' trước">' + NaiaIc.trai + '</button><h2 aria-live="polite">' + tieuDe() + '</h2>' +
      '<button type="button" class="nut-nho" data-fb-di="1" aria-label="' + Ten + ' sau"' + (nay ? ' disabled' : '') + '>' + NaiaIc.phai + '</button></div>' +
      (nay ? '' : '<p class="bc-ghi"><button type="button" class="fb-chu" data-fb-di="0">Về ' + (ky === 'day' ? 'hôm nay' : TEN[ky] + ' này') + '</button></p>') +
      (loi ? '<p class="bao bao-loi" role="alert">' + esc(loi) + ' <button type="button" class="fb-chu" data-fb="lai">Tải lại</button></p>' : !dl ? window.NaiaUI.khungTai() : ky === 'day' ? theNgay() : theKy()) + '</div>';
  }

  /** Tải số liệu đang chọn. Chỉ nhận kết quả của lần bấm cuối, vì mạng chậm có thể trả về sai thứ tự. */
  async function tai(ve) {
    const n = ++lan; dang = true; loi = '';
    ve();
    try {
      const nguon = window.NaiaFnbNguon || window.NaiaKetNoi.goi;   // NaiaFnbNguon: số liệu mẫu của trang xem thử
      const kq = await nguon({ action: 'fnbBaoCao', kieu: ky, ngay });
      if (n !== lan) return;
      if (!kq || !kq.ok) { dl = null; loi = kq && LOI[kq.loi] || (kq && kq.thongBao) || 'Không tải được báo cáo F&B.'; } else { dl = kq; luc = Date.now(); }
    } catch (e) { if (n !== lan) return; dl = null; loi = 'Không tải được báo cáo F&B. Kiểm tra mạng rồi thử lại.'; }
    dang = false; ve();
  }

  function gan(nd, ve) {
    if (!dang && !loi && (!dl || Date.now() - luc > 120000)) { tai(ve); return; }   // cũ hơn 2 phút thì tải lại
    const mo = (k, d) => { if (k !== ky) dl = null; ky = k; ngay = d > homNay() ? homNay() : d; hetMon = false; cot = ''; tai(ve); };
    nd.querySelectorAll('[data-fb-ky]').forEach((b) => b.onclick = () => { if (b.dataset.fbKy !== ky) mo(b.dataset.fbKy, ky === 'day' ? ngay : khoang()[1]); });
    nd.querySelectorAll('[data-fb-di]').forEach((b) => b.onclick = () => { const v = +b.dataset.fbDi, [a, z] = khoang(); mo(ky, !v ? homNay() : v < 0 ? lech(a, -1) : lech(z, 1)); });
    const xemNgay = (b) => b.onclick = () => { mo('day', b.dataset.fbNgay); window.scrollTo(0, 0); };
    nd.querySelectorAll('[data-fb-ngay]').forEach(xemNgay);
    nd.querySelectorAll('[data-fb]').forEach((b) => b.onclick = () => { if (b.dataset.fb === 'lai') return tai(ve); hetMon = !hetMon; ve(); });
    const khung = nd.querySelector('#fb-cot');
    if (!khung) return;
    const chon = (i) => {
      const x = dl.d.days[i]; if (!x || x.day === cot) return;
      cot = x.day;
      khung.querySelectorAll('.bc-cot').forEach((c, k) => c.classList.toggle('chon', k === i));
      const doc = nd.querySelector('#fb-doc'); doc.innerHTML = docCot(x); xemNgay(doc.querySelector('[data-fb-ngay]'));
    };
    khung.querySelectorAll('[data-fb-cot]').forEach((b) => b.onclick = () => chon(+b.dataset.fbCot));
    const tu = (e) => { const r = khung.getBoundingClientRect(), n = khung.children.length; chon(Math.max(0, Math.min(dl.d.days.length - 1, Math.floor((e.clientX - r.left) / r.width * n)))); };
    let re = false;
    khung.addEventListener('pointerdown', (e) => { re = true; tu(e); });
    khung.addEventListener('pointermove', (e) => { if (re) tu(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => khung.addEventListener(t, () => { re = false; }));
  }

  // Nút Tải lại: bỏ số cũ, lần vẽ tới sẽ tải lại.
  window.NaiaFnb = { html, gan, lamMoi: () => { luc = 0; loi = ''; } };
})();
