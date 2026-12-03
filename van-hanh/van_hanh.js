/* Naia Vận hành — app cho team Spa, Yoga, Bếp, Lễ tân.
   Chỉ XEM lịch thực tế + đánh dấu "Đã làm". Sửa lịch: lễ tân / sales làm trong app Quản lý. */
(function () {
  'use strict';
  const L = window.NaiaLich, K = window.NaiaKetNoi;
  const DEMO = K.DEMO;
  const KHOA_PIN = 'naia_pin_vh';
  const KHOA_TEAM = 'naia_team';
  const KHOA_DA_XEM = 'naia_vh_da_xem';   // lúc mở màn Thay đổi gần nhất
  const KHOA_DL = 'naia_vh_du_lieu';
  const GIO_MOI_DOI = 24;                 // thay đổi trong 24 giờ gần nhất = "mới đổi"
  const $ = (s) => document.querySelector(s);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let duLieu = null;     // { capNhat, homNay, dong }
  let man = 'hom-nay';
  let khachChon = null;  // mã booking đang xem ở màn Khách
  let team = localStorage.getItem(KHOA_TEAM) || '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function tuIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function tenNgay(s) { const d = tuIso(s); return THU[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); }
  // "dd/MM/yyyy HH:mm" → Date
  function docLuc(s) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(s || '');
    return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]) : null;
  }
  function moiDoi(x) { const d = docLuc(x.suaLuc); return !!(x.thayDoi && d && Date.now() - d < GIO_MOI_DOI * 3600000); }
  function homNay() { return (duLieu && duLieu.homNay) || L.homNay(); }

  // ---------- Dữ liệu ----------
  function viec() { return duLieu ? duLieu.dong.filter((x) => x.team !== 'khach') : []; }
  function cuaToi(x) { return team === 'le_tan' || x.team === team; }
  function thongTin(ma) { const x = duLieu.dong.find((d) => d.ma === ma && d.team === 'khach'); return x ? x.ghiChu : ''; }
  // Dòng thông tin liên quan tới team (Bếp: ăn uống; Spa/Yoga: sức khoẻ; Lễ tân: tất cả).
  function luuYCho(ma, t) {
    const tt = thongTin(ma);
    if (!tt) return '';
    if (t === 'le_tan') return tt;
    const dong = tt.split('\n');
    const loc = t === 'bep' ? /^(ăn|diet|dị ứng)/i : /^(sức khoẻ|sức khỏe|health)/i;
    return dong.filter((d) => loc.test(d)).join('\n');
  }
  function sapXep(a, b) { return a.ngay.localeCompare(b.ngay) || (a.gio || '99').localeCompare(b.gio || '99') || a.khach.localeCompare(b.khach); }

  async function tai(imLang) {
    const nut = $('#nut-tai');
    nut.classList.add('dang-quay');
    try {
      const kq = await K.goi({ action: 'docVanHanh', khoaPin: KHOA_PIN });
      if (!kq.ok) {
        if (kq.loi === 'sai_pin' || kq.loi === 'khoa') { thoat(kq.thongBao); return false; }
        throw new Error(kq.thongBao || 'Lỗi không rõ');
      }
      duLieu = { capNhat: kq.capNhat, homNay: kq.homNay, dong: kq.dong, cu: false };
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      $('#bao-loi').hidden = true;
      return true;
    } catch (e) {
      if (!duLieu) { try { duLieu = JSON.parse(localStorage.getItem(KHOA_DL) || 'null'); } catch (x) { duLieu = null; } }
      if (duLieu) duLieu.cu = true;
      if (!imLang || !duLieu) {
        $('#bao-loi').textContent = duLieu ? 'Không tải được bản mới (mất mạng?). Đang hiện bản lưu gần nhất — có thể đã có thay đổi.' : 'Không tải được dữ liệu: ' + e.message;
        $('#bao-loi').hidden = false;
      }
      return !!duLieu;
    } finally {
      nut.classList.remove('dang-quay');
      veDau();
    }
  }

  function veDau() {
    const t = L.thongTinTeam(team);
    $('#nut-team').textContent = t.icon + ' ' + t.ten + ' ▾';
    $('#cap-nhat').textContent = duLieu ? (duLieu.cu ? 'bản lưu ' : 'cập nhật ') + String(duLieu.capNhat || '').slice(-5) : '';
    const daXem = localStorage.getItem(KHOA_DA_XEM) || '';
    $('#cham-moi').hidden = !viec().some((x) => cuaToi(x) && moiDoi(x) && luc(x) > daXem);
  }
  // Thời điểm sửa dạng so sánh được (yyyyMMddHHmm).
  function luc(x) { const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/.exec(x.suaLuc || ''); return m ? m[3] + m[2] + m[1] + m[4] + m[5] : ''; }

  // ---------- PIN + team ----------
  function thoat(thongBao) {
    localStorage.removeItem(KHOA_PIN); localStorage.removeItem(KHOA_DL);
    duLieu = null;
    $('#app').hidden = true; $('#man-team').hidden = true; $('#man-pin').hidden = false;
    $('#loi-pin').textContent = thongBao || ''; $('#o-pin').value = '';
  }
  $('#form-pin').addEventListener('submit', async (e) => {
    e.preventDefault();
    localStorage.setItem(KHOA_PIN, $('#o-pin').value.trim());
    $('#loi-pin').textContent = 'Đang kiểm tra…';
    if (await tai(false)) { $('#loi-pin').textContent = ''; $('#man-pin').hidden = true; vaoApp(); }
    else if (!$('#man-pin').hidden && $('#loi-pin').textContent === 'Đang kiểm tra…') $('#loi-pin').textContent = 'Không tải được. Kiểm tra mạng rồi thử lại.';
  });

  $('#chon-team').innerHTML = L.TEAM.map((t) => '<button data-team="' + t.id + '"><span>' + t.icon + '</span>' + t.ten +
    '<small>' + ({ spa: 'massage, tắm, xông…', yoga: 'yoga, thiền, sound healing', bep: 'bữa ăn + ăn kiêng', le_tan: 'xem tất cả' })[t.id] + '</small></button>').join('');
  $('#chon-team').addEventListener('click', (e) => {
    const b = e.target.closest('[data-team]');
    if (!b) return;
    team = b.dataset.team; localStorage.setItem(KHOA_TEAM, team);
    vaoApp();
  });
  $('#nut-team').addEventListener('click', () => { $('#app').hidden = true; $('#man-team').hidden = false; });

  function vaoApp() {
    if (!team) { $('#app').hidden = true; $('#man-team').hidden = false; return; }
    $('#man-team').hidden = true; $('#app').hidden = false;
    veDau(); ve();
  }

  // ---------- Vẽ ----------
  function theViec(x, coTenKhach) {
    const daLam = x.tt === 'Đã làm', huy = x.tt === 'Huỷ';
    const t = L.thongTinTeam(x.team);
    const p = (x.gio || '').split(':');
    const now = new Date();
    const quaGio = !daLam && !huy && x.ngay === homNay() && x.gio && (+p[0] * 60 + +p[1]) < now.getHours() * 60 + now.getMinutes() - 15;
    const luuY = luuYCho(x.ma, x.team === 'le_tan' ? 'le_tan' : x.team);
    const doi = moiDoi(x);
    const duocDanh = cuaToi(x) && !huy;
    return '<article class="viec' + (huy ? ' huy' : daLam ? ' xong' : '') + (doi && !huy ? ' moi-doi' : '') + '">' +
      '<div class="tren"><div class="gio">' + esc(x.gio || '—') + '</div><div class="noi">' +
      '<div class="ten-hd">' + esc(x.hd) + '</div>' +
      (coTenKhach ? '<div class="ai"><b>' + esc(x.khach) + '</b> · ' + esc(x.phong || '?') + ' · ' + esc(x.pax || 1) + ' khách</div>' : '') +
      '<div class="chips">' + (team === 'le_tan' || !coTenKhach ? '<span class="chip team-' + t.id + '">' + t.icon + ' ' + t.ten + '</span>' : '') +
      (huy ? '<span class="chip huy">ĐÃ HUỶ</span>' : '') + (quaGio ? '<span class="chip qua-gio">Quá giờ</span>' : '') + '</div>' +
      (doi ? '<div class="doi-moi">↻ Mới đổi: ' + esc(x.thayDoi) + ' · ' + esc(x.suaBoi || '') + ' ' + esc(x.suaLuc.slice(-5)) + '</div>' : '') +
      (x.ghiChu ? '<div class="ghi">📝 ' + esc(x.ghiChu) + '</div>' : '') +
      (luuY && coTenKhach ? '<div class="luu-y">⚠ ' + esc(luuY) + '</div>' : '') +
      '</div></div>' +
      (duocDanh ? '<button class="nut-xong' + (daLam ? ' da' : '') + '" data-xong="' + esc(x.id) + '">' +
        (daLam ? '✓ Đã làm' + (x.xongLuc ? ' lúc ' + esc(x.xongLuc.slice(-5)) : '') + ' · bấm để bỏ' : 'Bấm khi đã làm xong') + '</button>' : '') +
      '</article>';
  }

  function veNgay(d) {
    const ds = viec().filter((x) => x.ngay === d && cuaToi(x)).sort(sapXep);
    const conHieuLuc = ds.filter((x) => x.tt !== 'Huỷ');
    const xong = conHieuLuc.filter((x) => x.tt === 'Đã làm').length;
    let h = '<h2 class="nhom" style="margin-top:4px">' + (d === homNay() ? 'Hôm nay' : 'Ngày mai') + ' · ' + tenNgay(d) + '</h2>' +
      '<div class="tom-tat"><div class="o-so"><b>' + conHieuLuc.length + '</b><span>việc</span></div>' +
      '<div class="o-so xong"><b>' + xong + '</b><span>đã làm</span></div>' +
      '<div class="o-so do"><b>' + ds.filter((x) => moiDoi(x)).length + '</b><span>mới đổi</span></div></div>';
    if (team === 'bep') h += veBua(conHieuLuc);
    if (!ds.length) return h + '<p class="trong">Không có việc nào cho team ' + esc(L.thongTinTeam(team).ten) + ' ngày này.</p>';
    return h + ds.map((x) => theViec(x, true)).join('');
  }

  // Bếp: số suất theo bữa + ăn kiêng.
  function veBua(ds) {
    const bua = { 'Sáng': [], 'Trưa': [], 'Tối': [] };
    ds.forEach((x) => { const b = L.buaAn(x.hd); if (b) bua[b].push(x); });
    let h = '';
    Object.keys(bua).forEach((b) => {
      if (!bua[b].length) return;
      const tong = bua[b].reduce((s, x) => s + (parseInt(x.pax, 10) || 1), 0);
      h += '<div class="bua"><div class="dau-bua"><b>Bữa ' + b.toLowerCase() + ' · ' + esc(bua[b].map((x) => x.gio).filter(Boolean).sort()[0] || '') + '</b><span>' + tong + ' suất</span></div><ul>' +
        bua[b].map((x) => { const an = luuYCho(x.ma, 'bep'); return '<li>' + esc(x.khach) + ' (' + esc(x.pax || 1) + ')' + (an ? ' — <span class="an">' + esc(an.replace(/^Ăn uống:\s*/i, '')) + '</span>' : '') + '</li>'; }).join('') +
        '</ul></div>';
    });
    return h;
  }

  function cacKhach() {
    const m = {};
    viec().forEach((x) => {
      const k = m[x.ma] || (m[x.ma] = { ma: x.ma, ten: x.khach, phong: x.phong, pax: x.pax, tu: x.ngay, den: x.ngay, tong: 0, xong: 0 });
      if (x.ngay < k.tu) k.tu = x.ngay;
      if (x.ngay > k.den) k.den = x.ngay;
      if (x.tt !== 'Huỷ') { k.tong++; if (x.tt === 'Đã làm') k.xong++; }
    });
    return Object.values(m).filter((k) => k.den >= homNay()).sort((a, b) => a.tu.localeCompare(b.tu));
  }

  function veKhach() {
    if (khachChon) return veMotKhach(khachChon);
    const ds = cacKhach();
    if (!ds.length) return '<p class="trong">Chưa có khách nào được chốt lịch.</p>';
    return '<h2 class="nhom" style="margin-top:4px">Khách đang ở / sắp đến (' + ds.length + ')</h2>' + ds.map((k) =>
      '<button class="khach-the" data-khach="' + esc(k.ma) + '"><b>' + esc(k.ten) + '</b>' +
      '<div class="phu">' + esc(k.phong || '?') + ' · ' + esc(k.pax || 1) + ' khách · ' + tenNgay(k.tu) + ' → ' + tenNgay(k.den) + '</div>' +
      '<div class="phu">' + k.xong + '/' + k.tong + ' hoạt động đã làm</div>' +
      '<div class="tien-do"><i style="width:' + (k.tong ? Math.round(k.xong / k.tong * 100) : 0) + '%"></i></div></button>').join('');
  }

  function veMotKhach(ma) {
    const ds = viec().filter((x) => x.ma === ma).sort(sapXep);
    if (!ds.length) { khachChon = null; return veKhach(); }
    const tt = thongTin(ma);
    let h = '<button class="nut-lien" data-ve-ds style="padding-left:0">← Tất cả khách</button>' +
      '<div class="o-khung" style="margin-top:8px"><h3>' + esc(ds[0].khach) + '</h3><p class="chu-mo">' + esc(ds[0].phong || '?') + ' · ' + esc(ds[0].pax || 1) + ' khách</p>' +
      (tt ? '<div class="thong-tin-khach">' + esc(tt) + '</div>' : '') + '</div>';
    let ngay = '';
    ds.forEach((x) => {
      if (x.ngay !== ngay) { ngay = x.ngay; h += '<div class="ngay-lich' + (ngay === homNay() ? ' hom-nay' : '') + '"><h2>' + tenNgay(ngay) + (ngay === homNay() ? ' · hôm nay' : '') + '</h2></div>'; }
      h += theViec(x, false);
    });
    return h;
  }

  function cacThayDoi() {
    return viec().filter((x) => cuaToi(x) && moiDoi(x)).sort((a, b) => luc(b).localeCompare(luc(a)));
  }
  function veThayDoi() {
    const ds = cacThayDoi();
    const daXem = sessionStorage.getItem('naia_vh_xem_truoc') || '';
    let h = '<h2 class="nhom" style="margin-top:4px">Thay đổi trong ' + GIO_MOI_DOI + ' giờ qua · ' + esc(L.thongTinTeam(team).ten) + '</h2>';
    if (!ds.length) return h + '<p class="trong">Không có thay đổi nào.</p>';
    h += '<button class="nut-chinh zalo" id="nut-zalo" style="width:100%">Copy tin nhắn Zalo (' + ds.length + ' thay đổi)</button>';
    return h + ds.map((x) => {
      const moi = luc(x) > daXem;
      return '<div class="thay-doi' + (moi ? ' moi' : '') + '"><div class="luc">' + (moi ? '<span class="chip moi">MỚI</span> ' : '') +
        esc(x.suaLuc) + ' · ' + esc(x.suaBoi || '?') + '</div>' +
        '<div class="noi-dung-doi">↻ ' + esc(x.thayDoi) + '</div>' +
        '<div class="viec-doi"><b>' + esc(x.khach) + '</b> · ' + tenNgay(x.ngay) + ' ' + esc(x.gio || '') + ' · ' + esc(x.hd) +
        (x.tt === 'Huỷ' ? ' · <span class="canh-bao-chu">ĐÃ HUỶ</span>' : '') + '</div></div>';
    }).join('');
  }

  function tinZalo() {
    const t = L.thongTinTeam(team), d = new Date(), p = (n) => String(n).padStart(2, '0');
    const dong = ['🔔 THAY ĐỔI LỊCH · ' + t.icon + ' ' + t.ten.toUpperCase() + ' · ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()), ''];
    cacThayDoi().forEach((x) => {
      dong.push('• ' + x.khach + (x.phong ? ' (' + x.phong + ')' : '') + ' · ' + tenNgay(x.ngay) + ' ' + (x.gio || '') + ' · ' + x.hd + (x.tt === 'Huỷ' ? ' · ĐÃ HUỶ' : ''));
      dong.push('   ↻ ' + x.thayDoi + (x.suaBoi ? ' (' + x.suaBoi + ')' : ''));
    });
    return dong.join('\n');
  }

  function ve() {
    if (!duLieu) return;
    const nd = $('#noi-dung');
    if (man === 'hom-nay') nd.innerHTML = veNgay(homNay());
    else if (man === 'ngay-mai') nd.innerHTML = veNgay(L.congNgay(homNay(), 1));
    else if (man === 'khach') nd.innerHTML = veKhach();
    else nd.innerHTML = veThayDoi();
    document.querySelectorAll('.thanh-duoi button').forEach((b) => b.classList.toggle('dang-chon', b.dataset.man === man));
  }

  // ---------- Bấm ----------
  document.querySelectorAll('.thanh-duoi button').forEach((b) => b.addEventListener('click', () => {
    man = b.dataset.man; khachChon = null;
    if (man === 'thay-doi') {
      // Nhớ mốc "đã xem" cũ để còn tô chữ MỚI trong lần xem này, rồi cập nhật mốc.
      sessionStorage.setItem('naia_vh_xem_truoc', localStorage.getItem(KHOA_DA_XEM) || '');
      const moiNhat = cacThayDoi().map(luc).sort().pop();
      if (moiNhat) localStorage.setItem(KHOA_DA_XEM, moiNhat);
    }
    ve(); veDau(); window.scrollTo(0, 0);
  }));

  $('#noi-dung').addEventListener('click', async (e) => {
    const kh = e.target.closest('[data-khach]');
    if (kh) { khachChon = kh.dataset.khach; ve(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-ve-ds]')) { khachChon = null; ve(); return; }
    if (e.target.id === 'nut-zalo') {
      const ok = await chep(tinZalo());
      e.target.textContent = ok ? '✓ Đã copy — dán vào nhóm Zalo' : 'Không copy được, thử lại';
      setTimeout(() => ve(), 2500);
      return;
    }
    const nut = e.target.closest('[data-xong]');
    if (!nut) return;
    const x = viec().find((d) => d.id === nut.dataset.xong);
    if (!x) return;
    const xong = x.tt !== 'Đã làm';
    if (!xong && !confirm('Bỏ đánh dấu "Đã làm" của "' + x.hd + '"?')) return;
    nut.disabled = true; nut.textContent = 'Đang lưu…';
    try {
      const kq = await K.goi({ action: 'danhDau', id: x.id, xong, khoaPin: KHOA_PIN });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      Object.assign(x, kq.dong);
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      ve();
    } catch (loi) {
      alert('Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'));
      ve();
    }
  });

  async function chep(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) {
      const o = document.createElement('textarea'); o.value = s; o.style.position = 'fixed'; o.style.opacity = '0';
      document.body.append(o); o.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; }
      o.remove(); return ok;
    }
  }

  $('#nut-tai').addEventListener('click', async () => { if (await tai(false)) ve(); });

  // Tự tải lại: mở lại app sau 2 phút, và mỗi 3 phút khi đang mở.
  let anLuc = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { anLuc = Date.now(); return; }
    if (duLieu && Date.now() - anLuc > 2 * 60 * 1000 && await tai(true)) ve();
  });
  setInterval(async () => { if (!document.hidden && duLieu && !$('#app').hidden && await tai(true)) ve(); }, 3 * 60 * 1000);

  // ---------- Bắt đầu ----------
  (async function batDau() {
    if (DEMO) $('#bao-demo').hidden = false;
    if (!DEMO && !localStorage.getItem(KHOA_PIN)) { $('#man-pin').hidden = false; return; }
    if (await tai(true)) vaoApp();
    else if ($('#man-pin').hidden) { $('#man-pin').hidden = false; }
  })();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
