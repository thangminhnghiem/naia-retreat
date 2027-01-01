/* Naia Vận hành — app cho team Spa, Bếp, Lễ tân (Yoga do giáo viên riêng phụ trách, chỉ hiện để xem).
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
  let blMap = {};        // id việc → [bình luận]
  let blViec = null;     // việc đang mở hộp bình luận
  let team = localStorage.getItem(KHOA_TEAM) || '';
  if (team && (L.thongTinTeam(team).rieng || L.thongTinTeam(team).chung || !L.TEAM.some((t) => t.id === team))) team = '';   // máy từng chọn Yoga → chọn lại
  const rieng = (id) => !!L.thongTinTeam(id).rieng;

  // ---------- Thông báo điện thoại ----------
  const FB = window.NAIA_FIREBASE, VAPID = String(window.NAIA_VAPID_KEY || '').trim();
  const BAN_FIREBASE = '10.12.2';
  const KHOA_TB = 'naia_tb_token';       // mã máy đã đăng ký ('demo' ở chế độ DEMO)
  const KHOA_TB_DEMO_MOC = 'naia_tb_demo_moc';
  function laIphone() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function laApp() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function tenMay() { return laIphone() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Máy khác'; }
  // 'bat' | 'chua' | 'bi-chan' | 'can-cai' (iPhone chưa lưu ra màn hình chính) | 'khong-ho-tro'
  function trangThaiTb() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return laIphone() && !laApp() ? 'can-cai' : 'khong-ho-tro';
    }
    if (Notification.permission === 'denied') return 'bi-chan';
    if (Notification.permission === 'granted' && localStorage.getItem(KHOA_TB)) return 'bat';
    return 'chua';
  }
  function oThongBao() {
    const tt = trangThaiTb();
    if (tt === 'bat' || tt === 'khong-ho-tro' || sessionStorage.getItem('naia_tb_an')) return '';
    const an = '<button class="an-tb" data-an-tb>Để sau</button>';
    if (tt === 'can-cai') return '<div class="o-tb"><p>Muốn nhận thông báo khi lịch đổi: bấm <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, rồi mở app từ icon <b>Naia Vận hành</b> trên màn hình.</p>' + an + '</div>';
    if (tt === 'bi-chan') return '<div class="o-tb"><p>Thông báo đang bị chặn. ' + (laIphone()
      ? 'Mở <b>Cài đặt</b> → <b>Thông báo</b> → <b>Naia Vận hành</b> → bật <b>Cho phép thông báo</b>.'
      : 'Bấm biểu tượng ổ khoá / ⋮ → <b>Thông tin trang web</b> → <b>Thông báo</b> → <b>Cho phép</b>.') + '</p>' + an + '</div>';
    return '<div class="o-tb"><p>Bật thông báo để điện thoại báo ngay khi lịch của team bị đổi.</p><button data-bat-tb>Bật thông báo</button>' + an + '</div>';
  }

  async function batTb() {
    try {
      if (!DEMO && !(FB && VAPID)) throw new Error('Quản lý chưa cài Firebase cho app (config.js).');
      const quyen = await Notification.requestPermission();
      if (quyen !== 'granted') { ve(); veDau(); return; }
      const reg = await navigator.serviceWorker.register('../sw.js');
      await navigator.serviceWorker.ready;
      let token = 'demo';
      if (DEMO) {
        await reg.showNotification('Naia · Đã bật thông báo', { body: '(Demo) Khi lễ tân đổi lịch của team ' + L.thongTinTeam(team).ten + ', thông báo sẽ hiện như thế này.', icon: 'icons/icon-192.png', tag: 'naia-thu' });
        localStorage.setItem(KHOA_TB_DEMO_MOC, mocMoiNhat());
      } else {
        const fa = await import('https://www.gstatic.com/firebasejs/' + BAN_FIREBASE + '/firebase-app.js');
        const fm = await import('https://www.gstatic.com/firebasejs/' + BAN_FIREBASE + '/firebase-messaging.js');
        if (!(await fm.isSupported())) throw new Error('Trình duyệt này không hỗ trợ thông báo.');
        const app = fa.getApps().length ? fa.getApp() : fa.initializeApp(FB);
        token = await fm.getToken(fm.getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
        if (!token) throw new Error('Không lấy được mã thiết bị.');
        const kq = await K.goi({ action: 'dangKyThietBi', token, team, may: tenMay(), khoaPin: KHOA_PIN });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không đăng ký được.');
      }
      localStorage.setItem(KHOA_TB, token);
    } catch (e) {
      NaiaHoi.bao('Không bật được thông báo: ' + e.message);
    }
    ve(); veDau();
  }
  async function tatTb() {
    const token = localStorage.getItem(KHOA_TB);
    if (!(await NaiaHoi.hoi('Tắt thông báo trên máy này?', { nut: 'Tắt' }))) return;
    try {
      if (token && token !== 'demo') await K.goi({ action: 'huyThietBi', token, khoaPin: KHOA_PIN });
      const reg = await navigator.serviceWorker.getRegistration('../');
      const sub = reg && await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    } catch (e) { /* vẫn xoá trong máy */ }
    localStorage.removeItem(KHOA_TB);
    ve(); veDau();
  }
  // Đổi team → báo lại cho Apps Script để nhận đúng thông báo của team mới.
  function capNhatTeamTb() {
    const token = localStorage.getItem(KHOA_TB);
    if (token && token !== 'demo') K.goi({ action: 'dangKyThietBi', token, team, may: tenMay(), khoaPin: KHOA_PIN }).catch(() => {});
  }
  // Demo: giả thông báo khi tải thấy thay đổi mới (thật thì Apps Script gửi qua Firebase).
  function mocMoiNhat() { return viec().map(luc).sort().pop() || ''; }
  async function thongBaoDemo() {
    if (!DEMO || trangThaiTb() !== 'bat') return;
    const moc = localStorage.getItem(KHOA_TB_DEMO_MOC) || '';
    const ds = viec().filter((x) => hienCho(x) && x.thayDoi && luc(x) > moc);
    localStorage.setItem(KHOA_TB_DEMO_MOC, mocMoiNhat());
    if (!ds.length || !moc) return;
    const reg = await navigator.serviceWorker.getRegistration('../');
    if (reg) reg.showNotification(ds.length === 1 ? 'Naia · Lịch thay đổi' : 'Naia · ' + ds.length + ' thay đổi lịch', {
      body: ds.slice(0, 4).map((x) => '↻ ' + x.khach + ' · ' + (x.gio || '') + ' ' + x.hd + ': ' + x.thayDoi).join('\n'),
      icon: 'icons/icon-192.png', tag: 'naia-thay-doi', data: { url: location.href.split('?')[0] + '?man=thay-doi' } });
  }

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
  const chung = (id) => !!L.thongTinTeam(id).chung;
  // Việc của team mình (có nút "Đã làm").
  // Lớp yoga (giáo viên riêng): Lễ tân bấm "Đã làm" thay (07/12).
  function cuaToi(x) { return !chung(x.team) && (team === 'le_tan' || (!rieng(x.team) && x.team === team)); }
  // Hiện cho team mình: Spa / Bếp chỉ thấy việc của team mình; Lễ tân thấy thêm lịch riêng của khách (khách ra ngoài).
  function hienCho(x) { return (chung(x.team) && team === 'le_tan') || cuaToi(x); }
  let trungVang = {};   // id việc → dòng "khách ra ngoài" trùng giờ (tính lại mỗi lần vẽ)
  function thongTin(ma) { const x = duLieu.dong.find((d) => d.ma === ma && d.team === 'khach'); return x ? x.ghiChu : ''; }
  // Dòng thông tin liên quan tới team (Bếp: ăn uống; Spa: sức khoẻ; Lễ tân: tất cả).
  function luuYCho(ma, t) { return L.luuYTeam(thongTin(ma), t); }
  function sapXep(a, b) { return a.ngay.localeCompare(b.ngay) || (a.gio || '99').localeCompare(b.gio || '99') || a.khach.localeCompare(b.khach); }

  async function tai(imLang) {
    const nut = $('#nut-tai');
    nut.classList.add('dang-quay');
    NaiaUI.hienKhungTai();
    try {
      const pMini = window.NaiaMini ? NaiaMini.taiVh(KHOA_PIN) : Promise.resolve(null);   // Mini-retreat (file Sheet riêng) tải song song
      const kq = await K.goi({ action: 'docVanHanh', khoaPin: KHOA_PIN });
      if (!kq.ok) {
        if (kq.loi === 'sai_pin' || kq.loi === 'khoa') { thoat(kq.thongBao); return false; }
        throw new Error(kq.thongBao || 'Lỗi không rõ');
      }
      duLieu = { capNhat: kq.capNhat, homNay: kq.homNay, dong: kq.dong, duaDon: kq.duaDon || [], booking: kq.booking || [], chotLich: kq.chotLich || [], donPhong: kq.donPhong || [], xacNhan: kq.xacNhan || [], binhLuan: kq.binhLuan || [], cu: false };
      const mini = await pMini;
      if (mini) { duLieu.dong = duLieu.dong.concat(NaiaMini.dongVh(mini)); duLieu.binhLuan = duLieu.binhLuan.concat(mini.binhLuan || []); }
      thongBaoDemo();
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
    $('#nut-team').textContent = t.ten;
    $('#cap-nhat').textContent = duLieu ? (duLieu.cu ? 'bản lưu ' : 'cập nhật ') + String(duLieu.capNhat || '').slice(-5) : '';
    const daXem = localStorage.getItem(KHOA_DA_XEM) || '';
    $('#cham-moi').hidden = !viec().some((x) => hienCho(x) && moiDoi(x) && luc(x) > daXem);
    const bat = trangThaiTb() === 'bat';
    $('#nut-chuong').innerHTML = bat ? NaiaIc.chuong : NaiaIc.chuongtat;
    $('#nut-chuong').title = bat ? 'Đang bật thông báo (bấm để tắt)' : 'Bật thông báo';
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

  $('#chon-team').innerHTML = L.TEAM.filter((t) => !t.rieng && !t.chung).map((t) => '<button data-team="' + t.id + '">' + t.ten + '</button>').join('');
  $('#chon-team').addEventListener('click', (e) => {
    const b = e.target.closest('[data-team]');
    if (!b) return;
    team = b.dataset.team; localStorage.setItem(KHOA_TEAM, team);
    capNhatTeamTb();
    vaoApp();
  });
  $('#nut-team').addEventListener('click', () => { $('#app').hidden = true; $('#man-team').hidden = false; });

  function vaoApp() {
    if (!team) { $('#app').hidden = true; $('#man-team').hidden = false; return; }
    $('#man-team').hidden = true; $('#app').hidden = false;
    veDau(); ve();
  }

  // ---------- Vẽ ----------
  const ICON_TICK = NaiaIc.dung;
  const ICON_BL = NaiaIc.bl;
  // Lưu ý khách: dòng Remark / Yêu cầu tô nổi bật (dễ bỏ sót), các dòng khác (ăn uống, sức khoẻ) để khung xám.
  const LA_REMARK = /^(remark(?:\s+(?:spa|bếp|bep|lễ tân|le tan))?|yêu cầu)\s*:\s*/i;
  function veLuuY(luuY) {
    if (!luuY) return '';
    const dong = luuY.split('\n'), rm = dong.filter((d) => LA_REMARK.test(d)), khac = dong.filter((d) => !LA_REMARK.test(d));
    return (khac.length ? '<div class="luu-y">' + esc(khac.join('\n')) + '</div>' : '') +
      rm.map((d) => '<div class="remark"><i>' + esc(/^yêu/i.test(d) ? 'Yêu cầu' : team === 'le_tan' ? LA_REMARK.exec(d)[1] : 'Remark') + '</i>' + esc(d.replace(LA_REMARK, '')) + '</div>').join('');
  }
  // "Breakfast 9am Grilled cheese Toast" → { ten: 'Breakfast', mon: 'Grilled cheese Toast' }.
  const TU_BUA = /\b(breakfast|brunch|lunch|dinner)\b|ăn sáng|ăn trưa|ăn tối|bữa sáng|bữa trưa|bữa tối/i;
  const GIO_CHU = /(^|\s)(\d{1,2}([:.h]\d{2})?\s*(am|pm|h)?)(?=\s|$|[,;:.\-–])/gi;
  function tachMon(hd) {
    const m = TU_BUA.exec(hd || '');
    if (!m) return null;
    const mon = String(hd).replace(TU_BUA, ' ').replace(GIO_CHU, (a, b, c) => (/[:.h]\d{2}|am$|pm$|h$/i.test(c) ? b : a))
      .replace(/^\s*(at|lúc|luc|-)\s+/i, '')
      .replace(/^[\s,;:.\-–·()]+|[\s,;:.\-–·()]+$/g, '').replace(/\s{2,}/g, ' ');
    return { ten: m[0].charAt(0).toUpperCase() + m[0].slice(1), mon };
  }
  function theViec(x, coTenKhach) {
    const daLam = x.tt === 'Đã làm', huy = x.tt === 'Huỷ';
    const t = L.thongTinTeam(x.team);
    const p = (x.gio || '').split(':');
    const now = new Date();
    const ngoai = chung(x.team);
    const quaGio = !ngoai && !daLam && !huy && x.ngay === homNay() && x.gio && (+p[0] * 60 + +p[1]) < now.getHours() * 60 + now.getMinutes() - 15;
    const canh = !ngoai && !huy && (x.team === 'bep' || x.team === 'spa' || x.team === 'yoga') ? L.canhBaoKhach(thongTin(x.ma), x.team) : [];
    // Dòng đã lên nhãn đỏ thì không lặp lại trong khung lưu ý.
    const luuY = luuYCho(x.ma, x.team === 'le_tan' ? 'le_tan' : x.team).split('\n').filter((d) => !canh.some((c) => d.includes(c))).join('\n');
    const doi = moiDoi(x);
    const duocDanh = cuaToi(x) && !huy;
    const vang = trungVang[x.id];
    const bls = blMap[x.id] || [], cuoi = bls[bls.length - 1];
    // Bữa ăn: món lễ tân gõ chung vào tên hoạt động ("Breakfast 9am Grilled cheese Toast") → tách ra làm Món, tên chỉ còn "Breakfast".
    const tach = x.team === 'bep' && L.buaAn(x.hd) ? tachMon(x.hd) : null;
    const mon = x.an || (tach && tach.mon) || '';
    const tenHd = tach && tach.mon && !x.an ? tach.ten : x.hd;
    return '<article class="viec' + (huy ? ' huy' : daLam && !ngoai ? ' xong' : '') + (ngoai ? ' ngoai' : '') + (doi && !huy ? ' moi-doi' : '') + '" data-team="' + esc(t.id) + '">' +
      '<div class="tren"><div class="gio">' + esc(x.gio || '—') + (x.den ? '<small>–' + esc(x.den) + '</small>' : '') + '</div><div class="noi">' +
      '<div class="ten-hd">' + (ngoai ? 'Khách ra ngoài: ' : '') + esc(tenHd) + '</div>' +
      (coTenKhach ? '<div class="ten-khach">' + esc(x.khach) + ((parseInt(x.pax, 10) || 1) > 1 ? '<small> · ' + esc(x.pax) + ' khách</small>' : '') + '</div>' : '') +
      canh.map((c) => '<div class="canh-bao-khach"><b aria-hidden="true">!</b>' + esc(c) + '</div>').join('') +
      ((((team === 'le_tan' || !coTenKhach) && !ngoai) || huy || quaGio || (doi && !huy) || x.mini) ? '<div class="chips">' +
      (x.mini ? '<span class="chip mr-chip" title="' + esc('Mini-retreat ' + (x.khung || '')) + '">Mini · ' + esc(x.nhom || 'gói') + '</span>' : '') + ((team === 'le_tan' || !coTenKhach) && !ngoai ? '<span class="chip team-' + t.id + '">' + t.ten + (t.rieng ? ' · Lễ tân bấm khi lớp xong' : '') + '</span>' : '') +
      (doi && !huy ? '<span class="chip moi-doi" title="' + esc(x.thayDoi) + '">Mới đổi</span>' : '') +
      (huy ? '<span class="chip huy">' + (x.khongDen ? 'KHÁCH KHÔNG ĐẾN' : 'ĐÃ HUỶ') + '</span>' : '') + (quaGio ? '<span class="chip qua-gio">Quá giờ</span>' : '') + '</div>' : '') +

      (x.mini && x.ttoan && !huy && team === 'le_tan' ? NaiaMini.htmlThuVh(x.ttoan) : '') +
      (x.mini && !huy && !daLam && team === 'le_tan' ? '<button type="button" class="mr-ghi-mon" data-mr-gio="' + esc(x.id) + '" aria-label="Sửa giờ ' + esc(x.hd) + '">Sửa giờ</button>' : '') +
      (x.mini && x.mrBk && team === 'le_tan' ? NaiaMini.htmlBkVh(x.mrBk) : '') +
      (vang ? '<div class="trung-vang">Khách vắng ' + esc(L.khungGio(vang)) + ' (' + esc(vang.hd) + ') — hỏi lễ tân trước khi làm</div>' : '') +
      (mon ? '<div class="mon"><i>Món</i>' + esc(mon) + '</div>' : '') +
      (x.uong ? '<div class="mon"><i>Uống</i>' + esc(x.uong) + '</div>' : '') +
      (x.team === 'bep' && !mon && L.buaAn(x.hd) && !huy && !daLam ? '<div class="mon thieu"><i>Món</i>' + (x.mini ? 'chưa ghi' : 'lễ tân chưa ghi') + '</div>' : '') +
      (x.lieuTrinh ? '<div class="mon"><i>Liệu trình</i>' + esc(x.lieuTrinh) + '</div>' : '') +
      (x.dau ? '<div class="mon"><i>Dầu</i>' + esc(x.dau) + '</div>' : '') +
      (x.mini && !huy && (x.team === 'bep' || x.team === 'spa') && (team === 'le_tan' || team === x.team)
        ? '<button type="button" class="mr-ghi-mon" data-mr-sua="' + esc(x.id) + '">' + (x.team === 'bep' ? (mon || x.uong ? 'Sửa món' : 'Ghi món') : (x.lieuTrinh || x.dau ? 'Sửa liệu trình' : 'Ghi liệu trình')) + '</button>' : '') +
      (x.ghiChu ? '<div class="remark"><i>Ghi chú</i>' + esc(x.ghiChu) + '</div>' : '') +
      (coTenKhach && !ngoai ? veLuuY(luuY) : '') +
      (cuoi ? '<div class="bl-cuoi ic-bl' + (cuoi.boPhan === 'quan_ly' || (cuoi.boPhan === 'le_tan' && team !== 'le_tan') ? ' tra-loi' : '') + '"><b>' + esc(cuoi.nguoi) + ' (' + esc(L.BO_PHAN_BL[cuoi.boPhan] || '') + ')</b> ' + esc(cuoi.noiDung) + '</div>' : '') +
      '</div>' +
      (huy ? '' : '<div class="cot-nut">' + (duocDanh ? '<button class="nut-tick' + (daLam ? ' da' : '') + '" data-xong="' + esc(x.id) + '" aria-label="' +
        (daLam ? 'Đã làm, bấm để bỏ' : 'Bấm khi làm xong') + '" title="' + (daLam ? 'Đã làm, bấm để bỏ' : 'Bấm khi làm xong') + '">' + ICON_TICK + '</button>' +
        (daLam && x.xongLuc ? '<small class="luc-xong">' + esc(x.xongLuc.slice(-5)) + '</small>' : '') : '') +
        '<button class="nut-bl-tron" data-bl="' + esc(x.id) + '" aria-label="Bình luận' + (bls.length ? ' (' + bls.length + ')' : '') + '">' + ICON_BL +
        (bls.length ? '<span>' + bls.length + '</span>' : '') + '</button></div>') +
      '</div>' +
      '</article>';
  }

  // ---------- Housekeeping (dọn phòng) ----------
  function viecDon(d) { return duLieu ? gopDoiKhach(L.viecDonPhong(duLieu.booking, duLieu.donPhong, d, duLieu.duaDon)) : []; }
  // Phòng đổi khách trong ngày (khách cũ check-out + khách mới check-in cùng phòng): gộp 2 việc thành 1 thẻ.
  // Dữ liệu vẫn 2 dòng (ra|… và vao|…): bấm Đã dọn / Đạt / Dọn lại thì ghi cho cả 2 (x.cap).
  function gopDoiKhach(ds) {
    const bo = new Set(), kq = [];
    ds.forEach((x) => {
      if (bo.has(x)) return;
      const v = x.loai === 'ra' && x.gap ? ds.find((y) => y.loai === 'vao' && y.gap && y.phong === x.phong && !bo.has(y)) : null;
      if (!v) { kq.push(x); return; }
      bo.add(v);
      const hai = [x, v], kiem = hai.every((y) => y.kiem === 'Đạt') ? 'Đạt' : hai.some((y) => y.kiem === 'Dọn lại' && !y.xong) ? 'Dọn lại' : '';
      const nguon = hai.find((y) => y.kiem === kiem) || x;
      kq.push(Object.assign({}, x, { cap: hai, khachMoi: v.khach, pax: v.pax, xong: hai.every((y) => y.xong), kiem, kiemBoi: nguon.kiemBoi, kiemLuc: nguon.kiemLuc,
        ghiChu: nguon.ghiChu || x.ghiChu || v.ghiChu, xongLuc: hai.map((y) => y.xongLuc || '').sort().pop() }));
    });
    return kq;
  }
  function timDon(id) { return viecDon(String(id).split('|').pop()).find((x) => x.id === id); }
  const canDon = (x) => x.can === 'Cần dọn';
  function theDon(x) {
    const choHoi = x.loai === 'o' && !x.can, khong = x.can === 'Không cần';
    const duocTick = canDon(x) && (team === 'hk' || team === 'le_tan');
    const nho = x.loai === 'ra' ? 'trả phòng' : x.loai === 'vao' ? 'khách đến' : x.gio ? 'khách hẹn' : '';
    const pax = parseInt(x.pax, 10) || 1;
    const choKiem = team === 'le_tan' && x.loai !== 'o' && x.xong && x.kiem !== 'Đạt';   // Lễ tân cần bấm → không làm mờ thẻ
    return '<article class="viec don' + (x.xong && !choKiem ? ' xong' : khong ? ' khong-don' : '') + (x.gap && !x.xong ? ' gap' : '') + '">' +
      '<div class="tren"><div class="gio">' + esc(x.gio || '—') + (nho ? '<small>' + nho + '</small>' : '') + '</div><div class="noi">' +
      '<div class="ten-hd">' + (x.cap ? 'Đổi khách trong ngày' : esc(L.LOAI_DON[x.loai])) + '</div>' +
      '<div class="ten-khach">' + (x.phong ? esc(x.phong) : '<span class="chu-mo">Chưa xếp phòng</span>') + '</div>' +
      (x.cap ? '<div class="ai">Đi: ' + esc(x.khach) + '<br>Đến: ' + esc(x.khachMoi) + (pax > 1 ? ' · ' + pax + ' khách' : '') + '</div>'
        : '<div class="ai">' + esc(x.khach) + (pax > 1 ? ' · ' + pax + ' khách' : '') + '</div>') +
      (x.cap && !x.xong ? '<div class="don-gap">Khách cũ trả phòng, khách mới nhận lúc ' + L.GIO_CHECK_IN + ' · dọn gấp, bấm Đã dọn 1 lần</div>' :
       x.gap && !x.xong ? '<div class="don-gap">' + (x.loai === 'ra' ? 'Khách mới vào phòng này lúc ' + L.GIO_CHECK_IN + ' (' + esc(x.gap) + ') · dọn gấp'
        : 'Phòng có khách trả hôm nay (' + esc(x.gap) + ') · dọn xong mới nhận khách') + '</div>' : '') +
      (x.xeDi ? '<div class="ghi">Khách đi xe lúc ' + esc(x.xeDi) + '</div>' : '') +
      (choHoi ? '<div class="chips"><span class="chip cho-hoi">' + (team === 'le_tan' ? 'Chưa hỏi khách' : 'Chờ lễ tân hỏi khách') + '</span></div>' : '') +
      (khong ? '<div class="chips"><span class="chip">Khách không cần dọn</span></div>' : '') +
      (x.kiem === 'Dọn lại' && !x.xong ? '<div class="don-lai"><b>Lễ tân yêu cầu dọn lại</b>' + (x.ghiChu ? esc(x.ghiChu) : '') + '<small>' + esc(x.kiemBoi) + ' · ' + esc(String(x.kiemLuc).slice(-5)) + '</small></div>' :
        x.ghiChu ? '<div class="remark"><i>Ghi chú</i>' + esc(x.ghiChu) + '</div>' : '') +
      (x.loai !== 'o' && x.xong ? (x.kiem === 'Đạt' ? '<div class="chips"><span class="chip kiem-dat">' + NaiaIc.dung + 'Lễ tân đã kiểm · ' + esc(x.kiemBoi) + ' ' + esc(String(x.kiemLuc).slice(-5)) + '</span></div>'
        : x.ngay < homNay() ? '' : '<div class="chips"><span class="chip cho-kiem">Chờ Lễ tân kiểm tra</span></div>') : '') +
      (x.loai === 'o' && x.hoiBoi ? '<div class="ghi">Lễ tân ' + esc(x.hoiBoi) + ' hỏi lúc ' + esc(String(x.hoiLuc).slice(-5)) + '</div>' : '') +
      '</div>' +
      (duocTick ? '<div class="cot-nut"><button class="nut-tick' + (x.xong ? ' da' : '') + '" data-don-xong="' + esc(x.id) + '" aria-label="' +
        (x.xong ? 'Đã dọn, bấm để bỏ' : 'Bấm khi dọn xong') + '" title="' + (x.xong ? 'Đã dọn, bấm để bỏ' : 'Bấm khi dọn xong') + '">' + ICON_TICK + '</button>' +
        (x.xong && x.xongLuc ? '<small class="luc-xong">' + esc(x.xongLuc.slice(-5)) + '</small>' : '') + '</div>' : '') +
      '</div>' +
      (team === 'le_tan' && x.loai !== 'o' && x.xong && x.kiem !== 'Đạt' ? '<div class="hoi-don kiem-don"><span>Kiểm tra phòng sau khi Housekeeping dọn:</span>' +
        '<button class="chon-dat" data-kiem-dat="' + esc(x.id) + '">' + NaiaIc.dung + 'Đạt</button><button data-kiem-lai="' + esc(x.id) + '">Dọn lại</button></div>' : '') +
      (team === 'le_tan' && x.loai === 'o' && !x.xong ? '<div class="hoi-don"><span>Khách cần dọn phòng không?</span>' +
        '<label>Giờ khách muốn<input type="time" data-don-gio="' + esc(x.id) + '" value="' + esc(x.gio) + '"></label>' +
        '<button class="' + (canDon(x) ? 'chon' : '') + '" data-don-can="' + esc(x.id) + '">' + (canDon(x) ? NaiaIc.dung : '') + 'Cần dọn</button>' +
        '<button class="' + (khong ? 'chon' : '') + '" data-don-khong="' + esc(x.id) + '">' + (khong ? NaiaIc.dung : '') + 'Không cần</button></div>' : '') +
      '</article>';
  }
  let moDonXong = false, moDonLt = false;
  function veNgayHk(d) {
    const homnay = d === homNay();
    const ds = viecDon(d), can = ds.filter(canDon), xong = can.filter((x) => x.xong).length;
    const choHoi = ds.filter((x) => x.loai === 'o' && !x.can).length;
    const khac = viec().filter((x) => x.ngay === d && cuaToi(x)).sort(sapXep);   // việc lễ tân giao thêm (team Housekeeping)
    let h = '<div class="tien-trinh">' + (homnay ? '' : '<div class="tt-dau">' + tenNgay(d) + '</div>') +
      (can.length ? '<span>Đã dọn <b>' + xong + '/' + can.length + '</b></span><i class="thanh"><i style="width:' + Math.round(100 * xong / can.length) + '%"></i></i>' : '<span><b>0</b> phòng</span>') +
      (can.some((x) => !x.xong) ? '<small class="goi-y-tick">Dọn xong phòng nào thì bấm <i>' + ICON_TICK + '</i> ở thẻ đó</small>' : '') + '</div>';
    if (choHoi) h += '<p class="bao" style="margin:0 0 16px">' + choHoi + ' phòng khách đang ở: lễ tân chưa hỏi khách có cần dọn không.</p>';
    if (homnay) h += oQuen(d);
    if (homnay) {   // Báo trước 1 ngày: phòng sau check-out / trước check-in ngày mai
      const mai = viecDon(L.congNgay(d, 1)).filter((x) => x.loai !== 'o');
      if (mai.length) {
        const doi = mai.filter((x) => x.cap).length, ra = mai.filter((x) => x.loai === 'ra' && !x.cap).length, vao = mai.length - ra - doi;
        h += '<button class="bao-mai" data-sang-mai><b>Ngày mai: ' + mai.length + ' phòng cần dọn</b><span>' +
          [doi ? doi + ' đổi khách (gấp)' : '', ra ? ra + ' sau check-out' : '', vao ? vao + ' trước check-in' : ''].filter(Boolean).join(' · ') + '</span><em aria-hidden="true">' + NaiaIc.phai + '</em></button>';
      }
    }
    const conLai = ds.filter((x) => !x.xong && x.can !== 'Không cần'), daXong = ds.filter((x) => x.xong || x.can === 'Không cần');
    if (!ds.length && !khac.length) return h + '<p class="trong">Không có phòng nào cần dọn ngày này.</p>';
    if (!conLai.length && !khac.some((x) => x.tt !== 'Đã làm' && x.tt !== 'Huỷ')) h += '<p class="xong-het">' + NaiaIc.dung + 'Đã dọn xong hết</p>';
    [['doi', 'Đổi khách trong ngày'], ['ra', 'Sau check-out'], ['vao', 'Trước check-in'], ['o', 'Trong kỳ ở']].forEach(([l, ten]) => {
      const nhom = conLai.filter((x) => (x.cap ? 'doi' : x.loai) === l);
      if (nhom.length) h += '<h2 class="nhom">' + ten + ' (' + nhom.length + ')</h2>' + nhom.map(theDon).join('');
    });
    if (khac.length) h += '<h2 class="nhom">Việc khác (' + khac.length + ')</h2>' + khac.map((x) => theViec(x, true)).join('');
    if (daXong.length) h += '<details class="da-xong don-xong"' + (moDonXong ? ' open' : '') + '><summary>Đã dọn / không cần dọn (' + daXong.length + ')</summary>' + daXong.map(theDon).join('') + '</details>';
    return h;
  }
  // Lễ tân: hỏi khách đang ở có cần dọn phòng không + xem tiến độ Housekeeping.
  function oDonPhongLt(d) {
    const ds = viecDon(d);
    if (!ds.length) return '';
    const kiem = ds.filter((x) => x.loai !== 'o' && x.xong && x.kiem !== 'Đạt');
    const hoi = ds.filter((x) => x.loai === 'o' && !x.xong), con = ds.filter((x) => !hoi.includes(x) && !kiem.includes(x));
    const can = ds.filter(canDon), xong = can.filter((x) => x.xong).length;
    let h = '';
    if (kiem.length) h += '<h2 class="nhom">Kiểm tra phòng · <span class="canh-bao-chu">' + kiem.length + ' chờ kiểm</span></h2>' + kiem.map(theDon).join('');
    if (hoi.length) h += '<h2 class="nhom">Hỏi khách dọn phòng · đã hỏi ' + hoi.filter((x) => x.can).length + '/' + hoi.length + '</h2>' + hoi.map(theDon).join('');
    if (con.length) h += '<details class="da-xong don-lt"' + (moDonLt ? ' open' : '') + '><summary>Housekeeping · đã dọn ' + xong + '/' + can.length + ' phòng</summary>' + con.map(theDon).join('') + '</details>';
    return h;
  }
  // Chốt lịch (Lễ tân): khách đã đến / đến mai, chưa đi. Chưa chốt lên đầu; đã chốt gom lại, bấm "Sửa lịch" để dời giờ, thêm, huỷ.
  function oChotLich() {
    const h0 = homNay(), ds = ((duLieu && duLieu.chotLich) || []).slice().sort((a, b) => a.vao.localeCompare(b.vao) || a.ten.localeCompare(b.ten));
    if (!ds.length) return '';
    const chua = ds.filter((k) => !k.lich), da = ds.filter((k) => k.lich);
    const dong = (k) => '<div class="chot-dong' + (!k.lich && k.vao <= h0 ? ' can' : '') + '"><div class="chot-giua"><b>' + esc(k.ten) + '</b><span>' +
      esc([k.noiO, k.vao === h0 ? 'đến hôm nay' : k.vao > h0 ? 'đến mai' : 'đang ở', (k.pax || 1) + ' khách'].filter(Boolean).join(' · ')) +
      (k.lich ? ' · đã chốt ' + k.lich + ' hoạt động' : k.itin ? ' · có itinerary' : ' · chưa có itinerary, dùng lịch mẫu') + '</span></div>' +
      '<button type="button" class="nut-chot-vh' + (k.lich ? ' phu' : '') + '" data-chot-lich="' + esc(k.ma) + '">' + (k.lich ? 'Sửa lịch' : 'Chốt lịch') + '</button></div>';
    let h = '<h2 class="nhom">Chốt lịch khách' + (chua.length ? ' · <span class="canh-bao-chu">' + chua.length + ' chưa chốt</span>' : '') + '</h2>';
    if (chua.length) h += '<section class="chot-ds">' + chua.map(dong).join('') + '</section>';
    if (da.length) h += '<details class="da-xong"><summary>Đã chốt lịch (' + da.length + ')</summary><section class="chot-ds">' + da.map(dong).join('') + '</section></details>';
    return h;
  }
  // Lễ tân: hỏi lịch khách ngày mai (06/12, chuyển từ app Quản lý). Mở van-hanh/ngay.html.
  function khachNgayHoi(d) {
    return ((duLieu && duLieu.booking) || []).filter((b) => b.vao <= d && b.ra >= d)
      .map((b) => ({ ma: b.ma, ten: b.ten, noiO: b.phong, pax: b.pax, vao: b.vao, ra: b.ra }));
  }
  function oHoiLich() {
    const mai = L.congNgay(homNay(), 1), ds = khachNgayHoi(mai);
    if (!ds.length) return '';
    const da = {}; ((duLieu && duLieu.xacNhan) || []).forEach((x) => { if (x.ngay === mai) da[x.ma] = 1; });
    const chua = ds.filter((k) => !da[k.ma]);
    return '<h2 class="nhom">Hỏi lịch ngày mai' + (chua.length ? ' · <span class="canh-bao-chu">' + chua.length + ' chưa hỏi</span>' : ' · đã hỏi hết') + '</h2>' +
      '<section class="chot-ds"><div class="chot-dong' + (chua.length && new Date().getHours() >= 12 ? ' can-hoi' : '') + '"><div class="chot-giua"><b>' + ds.length + ' khách ở ngày mai · đã hỏi ' + (ds.length - chua.length) + '/' + ds.length + '</b><span>' +
      (chua.length ? 'Chưa hỏi: ' + esc(chua.map((k) => k.ten).join(', ')) + ' · ' : '') + 'giờ spa, món ăn, đồ uống, có ra ngoài không</span></div>' +
      '<button type="button" class="nut-chot-vh' + (chua.length ? '' : ' phu') + '" data-hoi-lich="' + mai + '">' + (chua.length ? 'Hỏi lịch' : 'Xem') + '</button></div></section>';
  }
  function veKhachHk() {
    const h0 = homNay();
    const ds = ((duLieu && duLieu.booking) || []).filter((b) => b.ra >= h0).sort((a, b) => a.vao.localeCompare(b.vao) || String(a.phong).localeCompare(String(b.phong)));
    if (!ds.length) return '<p class="trong">Không có khách trong 7 ngày tới.</p>';
    return '<p class="chu-mo" style="margin:0 0 8px">Phòng có khách trong 7 ngày tới: ' + ds.length + '</p>' + ds.map((b) =>
      '<div class="khach-the"><b>' + esc(b.phong || 'Chưa xếp phòng') + '</b><div class="phu">' + esc(b.ten) + ' · ' + esc(b.pax || 1) + ' khách</div>' +
      '<div class="phu">' + tenNgay(b.vao) + ' → ' + tenNgay(b.ra) + (b.ra === h0 ? ' · trả phòng hôm nay' : b.vao === h0 ? ' · đến hôm nay' : b.vao < h0 ? ' · đang ở' : '') + '</div></div>').join('');
  }

  // Hôm nay: việc của những ngày đã qua mà team quên bấm → bấm bù tại đây (app Quản lý đang thấy là "quá giờ").
  // Hôm qua hiện sẵn; các ngày trước nữa gập lại. Dữ liệu 7 ngày trước do Code.gs + Mini.gs gửi (31/12; bản cũ chỉ gửi hôm qua).
  // vuaBu: vừa bấm bù trong lần mở này → giữ thẻ lại để bấm nhầm còn bỏ được.
  const SO_NGAY_BU = 7, vuaBu = new Set();
  let moQuen = false;
  function viecQuen(d) {
    const the = [], them = (id, thieu, html) => { if (thieu || vuaBu.has(id)) the.push({ thieu, html }); };
    if (team === 'hk') viecDon(d).filter(canDon).forEach((x) => them(x.id, !x.xong, theDon(x)));
    if (team === 'le_tan') ((duLieu && duLieu.duaDon) || []).filter((x) => x.ngay === d && x.tt !== 'Huỷ')
      .sort((a, b) => (a.gio || '99').localeCompare(b.gio || '99')).forEach((x) => them(x.id, x.tt !== 'Xong', theXe(x)));
    viec().filter((x) => x.ngay === d && x.tt !== 'Huỷ' && cuaToi(x)).sort(sapXep).forEach((x) => them(x.id, L.chuaXongQuaGio(x), theViec(x, true)));
    return { n: the.filter((x) => x.thieu).length, html: the.map((x) => x.html).join('') };
  }
  function oQuen(d) {
    const qua = viecQuen(L.congNgay(d, -1));
    let h = qua.html ? '<h2 class="nhom canh-bao-chu">Hôm qua quên bấm (' + qua.n + ')</h2>' + qua.html : '', n = 0, cu = '';
    for (let i = 2; i <= SO_NGAY_BU; i++) {
      const ngay = L.congNgay(d, -i), q = viecQuen(ngay);
      n += q.n;
      if (q.html) cu += '<h2 class="nhom">' + tenNgay(ngay) + '</h2>' + q.html;
    }
    if (cu) h += '<details class="da-xong don-quen"' + (moQuen ? ' open' : '') + '><summary>Các ngày trước chưa bấm (' + n + ')</summary>' + cu + '</details>';
    return h;
  }

  function veNgay(d) {
    if (team === 'hk') return veNgayHk(d);
    const homnay = d === homNay();
    const ds = viec().filter((x) => x.ngay === d && hienCho(x)).sort(sapXep);
    const can = ds.filter((x) => x.tt !== 'Huỷ' && cuaToi(x));
    const xong = can.filter((x) => x.tt === 'Đã làm').length;
    // Việc còn phải làm lên trên; việc đã làm + đã huỷ (không mới đổi) gom xuống cuối, bấm mới mở.
    const xa = (x) => x.tt === 'Đã làm' || (x.tt === 'Huỷ' && !moiDoi(x));
    const conLai = ds.filter((x) => !xa(x)), daXong = ds.filter(xa);
    let h = '<div class="tien-trinh">' + (homnay ? '' : '<div class="tt-dau">' + tenNgay(d) + '</div>') +
      (homnay && can.length ? '<span>Đã làm <b>' + xong + '/' + can.length + '</b></span><i class="thanh"><i style="width:' + Math.round(100 * xong / can.length) + '%"></i></i>'
        : '<span><b>' + can.length + '</b> việc</span>') +
      (can.some((x) => x.tt !== 'Đã làm') ? '<small class="goi-y-tick">Làm xong việc nào thì bấm <i>' + ICON_TICK + '</i> ở thẻ đó</small>' : '') + '</div>' + oXacNhan(d);
    // Lễ tân: chốt lịch khách (từ 06/12 chuyển từ app Quản lý sang đây).
    if (team === 'le_tan' && homnay) h += oChotLich() + oHoiLich();
    if (homnay) h += oQuen(d);
    // Lễ tân: chuyến đưa đón trong ngày.
    if (team === 'le_tan') {
      const xe = ((duLieu && duLieu.duaDon) || []).filter((x) => x.ngay === d && x.tt !== 'Huỷ').sort((a, b) => (a.gio || '99').localeCompare(b.gio || '99'));
      if (xe.length) h += '<h2 class="nhom">Đưa đón (' + xe.length + ')</h2>' + xe.map(theXe).join('');
    }
    if (team === 'le_tan') h += oDonPhongLt(d);
    if (!ds.length) return h + '<p class="trong">Không có việc nào cho team ' + esc(L.thongTinTeam(team).ten) + ' ngày này.</p>';
    if (!conLai.length) h += '<p class="xong-het">' + NaiaIc.dung + 'Đã làm xong hết việc</p>';
    else if (team === 'bep') h += theoBua(conLai);
    else { if (daXong.length) h += '<h2 class="nhom">Cần làm (' + conLai.filter((x) => cuaToi(x) && x.tt !== 'Huỷ').length + ')</h2>'; h += conLai.map((x) => theViec(x, true)).join(''); }
    if (daXong.length) h += '<details class="da-xong"' + (moDaXong ? ' open' : '') + '><summary>Đã làm' + (daXong.some((x) => x.tt === 'Huỷ') ? ' / đã huỷ' : '') + ' (' + daXong.length + ')</summary>' +
      daXong.map((x) => theViec(x, true)).join('') + '</details>';
    return h;
  }
  let moDaXong = false;

  // Bếp: thẻ việc chia theo bữa, đầu mỗi bữa ghi tổng số suất.
  function theoBua(ds) {
    const suat = {};
    ds.forEach((x) => { if (x.team === 'bep' && x.tt !== 'Huỷ') { const b = L.buaAn(x.hd) || 'Khác'; suat[b] = (suat[b] || 0) + (parseInt(x.pax, 10) || 1); } });
    let truoc = '', h = '';
    ds.forEach((x) => {
      if (x.team === 'bep') {
        const b = L.buaAn(x.hd) || 'Khác';
        if (b !== truoc) { truoc = b; h += '<h2 class="dau-bua-vh"><span>' + (b === 'Khác' ? 'Đồ uống / ăn nhẹ' : 'Bữa ' + b.toLowerCase()) + '</span><b>' + (suat[b] || 0) + ' suất</b></h2>'; }
      }
      h += theViec(x, true);
    });
    return h;
  }

  // Lễ tân đã hỏi khách lịch ngày d chưa (hỏi từ hôm trước): "Lễ tân đã hỏi lịch 2/3 khách".
  function oXacNhan(d) {
    const ma = {};
    viec().forEach((x) => { if (x.ngay === d && x.tt !== 'Huỷ' && hienCho(x)) ma[x.ma] = x.khach; });
    const tong = Object.keys(ma);
    if (!tong.length) return '';
    const da = {};
    ((duLieu && duLieu.xacNhan) || []).forEach((x) => { if (x.ngay === d) da[x.ma] = 1; });
    const chua = tong.filter((m) => !da[m]);
    if (!chua.length) return '';
    return '<p class="bao bao-loi" style="margin:0 0 16px">Lễ tân chưa hỏi lịch: <b>' + chua.map((m) => esc(ma[m])).join(', ') + '</b> · giờ có thể còn đổi.</p>';
  }

  // Thẻ chuyến đưa đón cho lễ tân.
  function theXe(x) {
    const xong = x.tt === 'Xong';
    const tu = x.loai === 'Tiễn' ? 'Naia' : (x.diem || '?'), den = x.loai === 'Tiễn' ? (x.diem || '?') : 'Naia';
    const chi = [x.chuyenBay, x.soKhach && x.soKhach + ' khách', x.hanhLy, x.xe, x.taiXe].filter(Boolean).map(esc).join(' · ');
    return '<article class="viec' + (xong ? ' xong' : '') + '"><div class="tren"><div class="gio">' + esc(x.gio || '--:--') + '</div><div class="noi">' +
      '<div class="ten-hd">' + (x.loai === 'Tiễn' ? 'Tiễn' : 'Đón') + ' · ' + esc(x.khach) + '</div>' +
      '<div class="ai">' + esc(tu) + ' → ' + esc(den) + '</div>' +
      (chi ? '<div class="ghi">' + chi + '</div>' : '') + (x.ghiChu ? '<div class="ghi">' + esc(x.ghiChu) + '</div>' : '') +
      (x.tt === 'Chưa báo' ? '<div class="luu-y">Quản lý chưa báo tài xế</div>' : '') + '</div></div>' +
      '<button class="nut-xong' + (xong ? ' da' : '') + '" data-xong-xe="' + esc(x.id) + '">' +
      (xong ? (x.loai === 'Tiễn' ? 'Đã tiễn' : 'Đã đón') + (x.xongLuc ? ' lúc ' + esc(x.xongLuc.slice(-5)) : '') + ' · bấm để bỏ' : 'Bấm khi ' + (x.loai === 'Tiễn' ? 'đã tiễn khách' : 'đã đón khách')) + '</button></article>';
  }

  function cacKhach() {
    const m = {};
    viec().filter((x) => team === 'le_tan' || hienCho(x)).forEach((x) => {
      const k = m[x.ma] || (m[x.ma] = { ma: x.ma, ten: x.khach, phong: x.phong, pax: x.pax, tu: x.ngay, den: x.ngay, tong: 0, xong: 0 });
      if (x.ngay < k.tu) k.tu = x.ngay;
      if (x.ngay > k.den) k.den = x.ngay;
      if (x.tt !== 'Huỷ' && !chung(x.team)) { k.tong++; if (x.tt === 'Đã làm') k.xong++; }
    });
    return Object.values(m).filter((k) => k.den >= homNay()).sort((a, b) => a.tu.localeCompare(b.tu));
  }

  function veKhach() {
    if (team === 'hk') return veKhachHk();
    if (khachChon) return veMotKhach(khachChon);
    const ds = cacKhach();
    if (!ds.length) return '<p class="trong">Chưa có khách nào được chốt lịch.</p>';
    return '<p class="chu-mo" style="margin:0 0 8px">Đang ở và sắp đến: ' + ds.length + ' booking</p>' + ds.map((k) =>
      '<button class="khach-the" data-khach="' + esc(k.ma) + '"><b>' + esc(k.ten) + '</b>' +
      '<div class="phu">' + esc(k.phong || '?') + ' · ' + esc(k.pax || 1) + ' khách · ' + tenNgay(k.tu) + ' → ' + tenNgay(k.den) + '</div>' +
      '<div class="phu">' + k.xong + '/' + k.tong + ' hoạt động đã làm</div>' +
      '<div class="tien-do"><i style="width:' + (k.tong ? Math.round(k.xong / k.tong * 100) : 0) + '%"></i></div></button>').join('');
  }

  function veMotKhach(ma) {
    const ds = viec().filter((x) => x.ma === ma && (team === 'le_tan' || hienCho(x))).sort(sapXep);
    if (!ds.length) { khachChon = null; return veKhach(); }
    const tt = team === 'le_tan' ? thongTin(ma) : luuYCho(ma, team);
    let h = '<button class="nut-lien" data-ve-ds style="padding-left:0">' + NaiaIc.trai + 'Tất cả khách</button>' +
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
    return viec().filter((x) => hienCho(x) && moiDoi(x)).sort((a, b) => luc(b).localeCompare(luc(a)));
  }
  function veThayDoi() {
    const ds = cacThayDoi();
    const daXem = sessionStorage.getItem('naia_vh_xem_truoc') || '';
    let h = '<p class="chu-mo" style="margin:0 0 16px">Trong ' + GIO_MOI_DOI + ' giờ qua, team ' + esc(L.thongTinTeam(team).ten) + '</p>';
    if (!ds.length) return h + '<p class="trong">Không có thay đổi nào.</p>';
    h += '<button class="nut-chinh zalo" id="nut-zalo" style="width:100%">Copy tin nhắn Zalo (' + ds.length + ' thay đổi)</button>';
    return h + ds.map((x) => {
      const moi = luc(x) > daXem;
      return '<div class="thay-doi' + (moi ? ' moi' : '') + '"><div class="luc">' + (moi ? '<span class="chip moi">MỚI</span> ' : '') +
        esc(x.suaLuc) + ' · ' + esc(x.suaBoi || '?') + '</div>' +
        '<div class="noi-dung-doi">' + esc(x.thayDoi) + '</div>' +
        '<div class="viec-doi"><b>' + esc(x.khach) + '</b> · ' + tenNgay(x.ngay) + ' ' + esc(x.gio || '') + ' · ' + esc(x.hd) +
        (x.tt === 'Huỷ' ? ' · <span class="canh-bao-chu">ĐÃ HUỶ</span>' : '') + '</div></div>';
    }).join('');
  }

  function tinZalo() {
    const t = L.thongTinTeam(team), d = new Date(), p = (n) => String(n).padStart(2, '0');
    const dong = ['THAY ĐỔI LỊCH · ' + t.ten.toUpperCase() + ' · ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()), ''];
    cacThayDoi().forEach((x) => {
      dong.push('• ' + x.khach + (x.phong ? ' (' + x.phong + ')' : '') + ' · ' + tenNgay(x.ngay) + ' ' + (x.gio || '') + ' · ' + x.hd + (x.tt === 'Huỷ' ? ' · ĐÃ HUỶ' : ''));
      dong.push('   ↻ ' + x.thayDoi + (x.suaBoi ? ' (' + x.suaBoi + ')' : ''));
    });
    return dong.join('\n');
  }

  const TEN_MAN = { 'hom-nay': 'Hôm nay', 'ngay-mai': 'Ngày mai', khach: 'Khách', 'thay-doi': 'Thay đổi' };
  function ve() {
    if (!duLieu) return;
    trungVang = L.trungGioVang(duLieu.dong);
    blMap = L.blTheoViec(duLieu.binhLuan);
    const nd = $('#noi-dung');
    $('.dau h1').textContent = TEN_MAN[man] || 'Naia Vận hành';   // 30/12: tiêu đề lớn = tên màn
    if (man === 'hom-nay') nd.innerHTML = oThongBao() + veNgay(homNay());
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

  $('#noi-dung').addEventListener('toggle', (e) => {
    if (!e.target.matches) return;
    if (e.target.matches('.don-quen')) moQuen = e.target.open;
    else if (e.target.matches('.don-xong')) moDonXong = e.target.open;
    else if (e.target.matches('.don-lt')) moDonLt = e.target.open;
    else if (e.target.matches('.da-xong')) moDaXong = e.target.open;
  }, true);
  $('#noi-dung').addEventListener('click', async (e) => {
    if (e.target.closest('[data-bat-tb]')) { e.target.disabled = true; e.target.textContent = 'Đang bật…'; batTb(); return; }
    if (e.target.closest('[data-an-tb]')) { sessionStorage.setItem('naia_tb_an', '1'); ve(); return; }
    const kh = e.target.closest('[data-khach]');
    if (kh) { khachChon = kh.dataset.khach; ve(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-ve-ds]')) { khachChon = null; ve(); return; }
    if (e.target.id === 'nut-zalo') {
      const ok = await chep(tinZalo());
      e.target.textContent = ok ? 'Đã copy, dán vào nhóm Zalo' : 'Không copy được, thử lại';
      setTimeout(() => ve(), 2500);
      return;
    }
    const nutXe = e.target.closest('[data-xong-xe]');
    if (nutXe) {
      const x = ((duLieu && duLieu.duaDon) || []).find((d) => d.id === nutXe.dataset.xongXe);
      if (!x) return;
      const xong = x.tt !== 'Xong';
      if (!xong && !(await NaiaHoi.hoi('Bỏ đánh dấu chuyến ' + x.loai + ' ' + x.khach + '?', { nut: 'Bỏ đánh dấu' }))) return;
      nutXe.disabled = true; nutXe.textContent = 'Đang lưu…';
      try {
        const kq = await K.goi({ action: 'xongXe', id: x.id, xong, khoaPin: KHOA_PIN });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
        Object.assign(x, kq.xe);
        if (x.ngay < homNay()) vuaBu.add(x.id);
        if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      } catch (loi) { NaiaHoi.bao('Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)')); }
      ve();
      return;
    }
    const nd = e.target.closest('[data-don-xong],[data-don-can],[data-don-khong],[data-kiem-dat],[data-kiem-lai]');
    if (nd) {
      const id = nd.dataset.donXong || nd.dataset.donCan || nd.dataset.donKhong || nd.dataset.kiemDat || nd.dataset.kiemLai, x = timDon(id);
      if (!x) return;
      let sua;
      if (nd.dataset.kiemDat) sua = { kiem: 'Đạt' };
      else if (nd.dataset.kiemLai) {
        const lyDo = await NaiaHoi.nhap('Phòng ' + (x.phong || x.khach) + ' cần dọn lại chỗ nào? (Housekeeping sẽ nhận thông báo)', '', { nut: 'Gửi' });
        if (lyDo === null) return;
        sua = { kiem: 'Dọn lại', ghiChu: lyDo.trim().slice(0, 300) };
      } else if (nd.dataset.donXong) {
        if (x.xong && !(await NaiaHoi.hoi('Bỏ đánh dấu "Đã dọn" phòng ' + (x.phong || x.khach) + '?', { nut: 'Bỏ đánh dấu' }))) return;
        sua = { xong: !x.xong };
      } else {
        const muon = nd.dataset.donCan ? 'Cần dọn' : 'Không cần';
        const o = document.querySelector('[data-don-gio="' + CSS.escape(id) + '"]');
        sua = { can: x.can === muon ? '' : muon, gio: muon === 'Cần dọn' && o ? o.value : '' };
      }
      nd.disabled = true; nd.classList.add('dang-luu');
      try {
        for (const y of (x.cap || [x])) {   // phòng đổi khách: ghi cho cả việc sau check-out và trước check-in
          const kq = await K.goi({ action: 'donPhong', viec: { id: y.id, khach: y.khach, phong: y.phong }, sua,
            nguoi: localStorage.getItem('naia_ten') || L.thongTinTeam(team).ten, khoaPin: KHOA_PIN });
          if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
          const ds = duLieu.donPhong = duLieu.donPhong || [], i = ds.findIndex((d) => d.id === kq.donPhong.id);
          if (i >= 0) ds[i] = kq.donPhong; else ds.push(kq.donPhong);
        }
        if (x.ngay < homNay()) vuaBu.add(x.id);
        if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      } catch (loi) { NaiaHoi.bao('Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)')); }
      ve();
      return;
    }
    const nChot = e.target.closest('[data-chot-lich]');
    if (nChot) {
      const k = ((duLieu && duLieu.chotLich) || []).find((x) => x.ma === nChot.dataset.chotLich);
      if (!k) return;
      sessionStorage.setItem('naia-lich-mo', JSON.stringify(Object.assign({}, k, { khoaPin: KHOA_PIN })));
      sessionStorage.removeItem('naia-lich-ve');
      location.href = 'lich.html';
      return;
    }
    const nHoi = e.target.closest('[data-hoi-lich]');
    if (nHoi) {
      const d = nHoi.dataset.hoiLich;
      // ds: booking ở hôm nay → 3 ngày tới, để đổi ngày trong trang vẫn có khách.
      const ds = ((duLieu && duLieu.booking) || []).map((b) => ({ ma: b.ma, ten: b.ten, noiO: b.phong, pax: b.pax, vao: b.vao, ra: b.ra }));
      sessionStorage.setItem('naia-ds-ngay', JSON.stringify({ ngay: d, ds, khoaPin: KHOA_PIN }));
      sessionStorage.setItem('naia-ngay-chon', d);
      location.href = 'ngay.html';
      return;
    }
    if (e.target.closest('[data-sang-mai]')) { const b = document.querySelector('.thanh-duoi [data-man="ngay-mai"]'); if (b) b.click(); return; }
    const nbl = e.target.closest('[data-bl]');
    if (nbl) return moBinhLuan(nbl.dataset.bl);
    // Mini-retreat: Khách không đến / đã đến, sửa số khách, sửa giờ (Lễ tân, 20/12).
    const luuMini = (kq) => { duLieu.dong = NaiaMini.thayVh(duLieu.dong, kq); if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu)); ve(); };
    const nkd = e.target.closest('[data-mr-kd-vh], [data-mr-pax]');
    if (nkd) {
      const ma = nkd.dataset.mrKdVh || nkd.dataset.mrPax;
      const m = (duLieu.dong.find((d) => d.mini && d.mrBk && d.mrBk.ma === ma) || {}).mrBk;
      if (!m) return;
      if (nkd.dataset.mrPax) await NaiaMini.paxVh(m, KHOA_PIN, luuMini);
      else await NaiaMini.khongDenVh(m, nkd.dataset.kd === '1', KHOA_PIN, localStorage.getItem('naia_ten') || L.thongTinTeam(team).ten, luuMini);
      return;
    }
    const ngio = e.target.closest('[data-mr-gio]');
    if (ngio) {
      const x = viec().find((d) => d.id === ngio.dataset.mrGio);
      if (x) NaiaMini.moSuaGio(x, KHOA_PIN, (v) => { Object.assign(x, { gio: v.gio, den: v.den, suaGio: v.suaGio }); if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu)); ve(); });
      return;
    }
    const nthu = e.target.closest('[data-mr-thu], [data-mr-thu-bo]');
    if (nthu) {
      const ma = nthu.dataset.mrThu || nthu.dataset.mrThuBo, thu = !!nthu.dataset.mrThu;
      nthu.disabled = true;
      await NaiaMini.thuVh(ma, thu, KHOA_PIN, localStorage.getItem('naia_ten') || L.thongTinTeam(team).ten, (b) => {
        duLieu.dong.forEach((d) => { if (d.mini && d.ttoan && d.ttoan.ma === ma) d.ttoan = { ma, tt: b.thanhToan || '', ghi: b.ghiThu || '' }; });
        if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      });
      ve();
      return;
    }
    const nmr = e.target.closest('[data-mr-sua]');
    if (nmr) {
      const x = viec().find((d) => d.id === nmr.dataset.mrSua);
      if (x) NaiaMini.moSuaViec(x, KHOA_PIN, (v) => { Object.assign(x, v); if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu)); ve(); });
      return;
    }
    const nut = e.target.closest('[data-xong]');
    if (!nut) return;
    const x = viec().find((d) => d.id === nut.dataset.xong);
    if (!x) return;
    const xong = x.tt !== 'Đã làm';
    if (!xong && !(await NaiaHoi.hoi('Bỏ đánh dấu "Đã làm" của "' + x.hd + '"?', { nut: 'Bỏ đánh dấu' }))) return;
    nut.disabled = true; nut.classList.add('dang-luu');
    if (xong && navigator.vibrate) navigator.vibrate(12);   // rung nhẹ trên Android khi bấm Đã làm
    try {
      const kq = x.mini
        ? await NaiaMini.goi({ action: 'miniXong', id: x.id, xong, nguoi: localStorage.getItem('naia_ten') || L.thongTinTeam(team).ten, khoaPin: KHOA_PIN })
        : await K.goi({ action: 'danhDau', id: x.id, xong, khoaPin: KHOA_PIN });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      Object.assign(x, x.mini ? kq.viec : kq.dong);
      if (x.ngay < homNay()) vuaBu.add(x.id);
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      ve();
    } catch (loi) {
      NaiaHoi.bao('Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'));
      ve();
    }
  });

  // ---------- Bình luận ----------
  const KHOA_TEN = 'naia_ten';
  const GOI_Y_BL = {
    spa: ['Khách đến muộn', 'Khách không đến', 'Khách muốn đổi giờ', 'Hết dầu / đồ dùng', 'Khách khen 👍'],
    bep: ['Khách đến muộn', 'Khách không ăn', 'Khách muốn đổi món', 'Hết nguyên liệu', 'Khách khen 👍'],
    le_tan: ['Đã báo khách', 'Đã xử lý', 'Khách đến muộn', 'Khách không đến'],
    hk: ['Khách còn trong phòng', 'Hết khăn / đồ dùng', 'Phòng có đồ hỏng', 'Khách để quên đồ'],
  };
  function veHopBl() {
    const x = blViec, ds = blMap[x.id] || [];
    $('#bl-tieu-de').textContent = (x.gio ? x.gio + ' ' : '') + x.hd;
    $('#bl-phu').textContent = x.khach + (x.phong ? ' · ' + x.phong : '') + ' · ' + tenNgay(x.ngay);
    $('#bl-ds').innerHTML = ds.length ? ds.map((b) => '<div class="bl-mot ' + (b.boPhan === team ? 'cua-minh' : '') + '"><div class="bl-ai"><b>' + esc(b.nguoi) + '</b> · ' +
      esc(L.BO_PHAN_BL[b.boPhan] || '') + ' · ' + esc(String(b.luc || '').slice(-5)) + '</div>' + esc(b.noiDung) + '</div>').join('')
      : '<p class="chu-mo" style="margin:0 0 8px">Chưa có bình luận. Báo lại cho lễ tân nếu có gì khác lịch.</p>';
    $('#bl-goi-y').innerHTML = (GOI_Y_BL[team] || []).map((g) => '<button type="button" data-goi-y>' + esc(g) + '</button>').join('');
    const ten = localStorage.getItem(KHOA_TEN) || '';
    $('#bl-ten').value = ten;
    $('#bl-o-ten').hidden = !!ten;
    $('#bl-dong-ten').hidden = !ten;
    $('#bl-dong-ten').innerHTML = 'Gửi với tên <b>' + esc(ten) + '</b> · <button type="button" class="nut-lien" data-doi-ten>đổi tên</button>';
    $('#bl-loi').textContent = '';
    const ds2 = $('#bl-ds'); ds2.scrollTop = ds2.scrollHeight;
  }
  function moBinhLuan(id) {
    blViec = viec().find((d) => d.id === id);
    if (!blViec) return;
    $('#bl-noi-dung').value = '';
    veHopBl();
    $('#hop-bl').showModal();
  }
  $('#bl-goi-y').addEventListener('click', (e) => {
    const b = e.target.closest('[data-goi-y]');
    if (!b) return;
    const o = $('#bl-noi-dung');
    o.value = o.value.trim() ? o.value.trim() + '. ' + b.textContent : b.textContent;
    o.focus();
  });
  $('#bl-dong-ten').addEventListener('click', (e) => { if (e.target.closest('[data-doi-ten]')) { $('#bl-o-ten').hidden = false; $('#bl-dong-ten').hidden = true; $('#bl-ten').focus(); } });
  $('#bl-dong').addEventListener('click', () => $('#hop-bl').close());
  $('#form-bl').addEventListener('submit', async (e) => {
    e.preventDefault();
    const noiDung = $('#bl-noi-dung').value.trim(), nguoi = $('#bl-ten').value.trim();
    if (!noiDung) { $('#bl-loi').textContent = 'Viết nội dung hoặc bấm 1 câu gợi ý ở trên.'; return; }
    if (!nguoi) { $('#bl-loi').textContent = 'Ghi tên của bạn để lễ tân biết ai báo.'; $('#bl-o-ten').hidden = false; $('#bl-ten').focus(); return; }
    localStorage.setItem(KHOA_TEN, nguoi);
    const nut = $('#bl-gui'); nut.disabled = true; nut.textContent = 'Đang gửi…';
    try {
      const lenh = { action: blViec.mini ? 'miniBl' : 'binhLuan', idViec: blViec.id, noiDung, nguoi, boPhan: team, token: localStorage.getItem(KHOA_TB) || '', khoaPin: KHOA_PIN };
      const kq = blViec.mini ? await NaiaMini.goi(lenh) : await K.goi(lenh);
      if (!kq.ok) throw new Error(kq.thongBao || 'Không gửi được.');
      (duLieu.binhLuan = duLieu.binhLuan || []).push(kq.binhLuan);
      if (!DEMO) localStorage.setItem(KHOA_DL, JSON.stringify(duLieu));
      $('#bl-noi-dung').value = '';
      ve(); veHopBl();
    } catch (loi) { $('#bl-loi').textContent = 'Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'); }
    nut.disabled = false; nut.textContent = 'Gửi';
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
  $('#nut-chuong').addEventListener('click', () => {
    const tt = trangThaiTb();
    if (tt === 'bat') return tatTb();
    if (tt === 'chua') return batTb();
    sessionStorage.removeItem('naia_tb_an'); man = 'hom-nay'; ve(); window.scrollTo(0, 0);   // hiện hướng dẫn
  });
  function moThayDoi() { const b = document.querySelector('.thanh-duoi [data-man="thay-doi"]'); if (b && duLieu) b.click(); }
  // Tin từ service worker: có thông báo mới → tải lại; bấm thông báo khi app đang mở → sang màn Thay đổi.
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', async (e) => {
    const d = e.data || {};
    if (d.loai === 'thay-doi' && duLieu && await tai(true)) ve();
    if (d.loai === 'mo-thay-doi') { if (await tai(true)) moThayDoi(); }
  });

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
    if (await tai(true)) {
      vaoApp();
      if (/[?&]man=thay-doi/.test(location.search) && team) { moThayDoi(); history.replaceState(null, '', location.pathname); }
    }
    else if ($('#man-pin').hidden) { $('#man-pin').hidden = false; }
  })();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
