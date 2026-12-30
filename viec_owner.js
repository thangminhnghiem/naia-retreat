/* Naia Retreat — Việc giữa Owner và thư ký (09/12/2026).
 * 2 chiều: thư ký (Admin của app Lịch, dùng app Quản lý ở chế độ Quản lý) tạo NHẮC VIỆC cho Owner;
 * Owner GIAO VIỆC cho thư ký. Owner thấy ở đầu màn Today, thư ký thấy ở Thêm → "Việc với Owner".
 * Dữ liệu: Firestore dự án naia-van-hanh (dùng chung app Lịch), bộ sưu tập `viec`, chỉ Admin (config/access.managers)
 * và Owner (config/access.owners) đọc / ghi (firestore.rules của repo naia-lich-lam-viec). Đăng nhập Google,
 * dùng chung phiên với tab Nhân sự (app Firebase tên 'nhan-su'). ?demo hoặc chưa có config → localStorage.
 * viec {loai: 'nhac' (thư ký → Owner) | 'giao' (Owner → thư ký), text, han: 'YYYY-MM-DDTHH:MM' | '', lap: '' | 'tuan' | 'thang',
 *       tt: 'moi' | 'nhan' | 'xong', hoanDen: 'YYYY-MM-DDTHH:MM' | '', tao: 'owner' | 'admin', byEmail, createdAt, xongLuc,
 *       bl: [{ai: 'owner' | 'admin', text, at}]}
 */
(function () {
  'use strict';
  const CFG = window.NAIA_FIREBASE, BAN_FB = '10.12.2';
  const KET_NOI = !!(CFG && CFG.projectId) && !/[?&]demo\b/.test(location.search);
  const KHOA_DEMO = 'naia-viec-demo-v1';
  const S = { tt: 'chua', email: '', vai: '', loi: '', ds: [], fb: null, huy: null, nv: [], huyNv: null };
  let veLai = () => {};
  const coKhung = () => !!document.querySelector('[data-viec]');
  // Có dữ liệu mới → vẽ lại khung việc (nếu đang mở) + báo app.js cập nhật số trên menu.
  const capNhat = () => { if (coKhung()) veLai(); window.dispatchEvent(new Event('naia-viec')); };

  // ---------- KHO ----------
  async function mo() {
    if (!KET_NOI) { if (S.tt === 'chua') { S.tt = 'ok'; S.ds = docDemo(); } return; }
    if (S.tt !== 'chua') return;
    S.tt = 'dang-tai';
    try {
      const u = 'https://www.gstatic.com/firebasejs/' + BAN_FB + '/';
      const [a, au, f] = await Promise.all([import(u + 'firebase-app.js'), import(u + 'firebase-auth.js'), import(u + 'firebase-firestore.js')]);
      const app = a.getApps().find((x) => x.name === 'nhan-su') || a.initializeApp(CFG, 'nhan-su');
      S.fb = Object.assign({}, au, f, { auth: au.getAuth(app), db: f.getFirestore(app) });
    } catch (e) { S.tt = 'loi'; S.loi = 'Không tải được Firebase. Kiểm tra mạng rồi thử lại.'; capNhat(); return; }
    S.fb.onAuthStateChanged(S.fb.auth, vao);
  }
  async function vao(user) {
    const fb = S.fb;
    if (S.huy) { S.huy(); S.huy = null; }
    if (S.huyNv) { S.huyNv(); S.huyNv = null; }
    S.ds = []; S.vai = '';
    if (!user) { S.tt = 'dang-xuat'; S.email = ''; capNhat(); return; }
    S.email = String(user.email || '').toLowerCase(); S.tt = 'dang-tai'; capNhat();
    try {
      const s = await fb.getDoc(fb.doc(fb.db, 'config', 'access'));
      const d = s.exists() ? s.data() : {}, co = (k) => (d[k] || []).map((x) => String(x).toLowerCase()).includes(S.email);
      S.vai = co('owners') ? 'owner' : co('managers') ? 'admin' : '';
      if (!S.vai) { S.tt = 'khong-quyen'; capNhat(); return; }
    } catch (e) { S.tt = e.code === 'permission-denied' ? 'khong-quyen' : 'loi'; S.loi = 'Không đọc được dữ liệu (' + (e.code || e.message) + ').'; capNhat(); return; }
    // Danh sách nhân viên (app Lịch) để Hương / Admin chọn người nhận việc KPI
    S.huyNv = fb.onSnapshot(fb.collection(fb.db, 'staff'), (q) => { S.nv = q.docs.map((x) => Object.assign({ id: x.id }, x.data())).filter((p) => p.active !== false); capNhat(); }, (e) => console.warn(e));
    S.huy = fb.onSnapshot(fb.collection(fb.db, 'viec'), (q) => {
      S.ds = q.docs.map((x) => Object.assign({ id: x.id }, x.data())); S.tt = 'ok'; capNhat();
    }, (e) => { console.warn(e); S.tt = e.code === 'permission-denied' ? 'chua-quyen-viec' : 'loi'; S.loi = 'Mất kết nối (' + (e.code || '') + ').'; capNhat(); });
  }
  function docDemo() { try { return JSON.parse(localStorage.getItem(KHOA_DEMO) || '[]'); } catch (e) { return []; } }
  function ghi(x) {
    const i = S.ds.findIndex((o) => o.id === x.id);
    if (i < 0) S.ds.push(x); else S.ds[i] = x;
    if (!KET_NOI) { localStorage.setItem(KHOA_DEMO, JSON.stringify(S.ds)); return; }
    const o = Object.assign({}, x); delete o.id;
    S.fb.setDoc(S.fb.doc(S.fb.db, 'viec', x.id), o).catch((e) => { console.warn(e); NaiaHoi.bao('Chưa lưu được (' + (e.code || e.message) + '). Kiểm tra mạng rồi thử lại.'); });
  }
  function xoa(id) {
    S.ds = S.ds.filter((o) => o.id !== id);
    if (!KET_NOI) { localStorage.setItem(KHOA_DEMO, JSON.stringify(S.ds)); return; }
    S.fb.deleteDoc(S.fb.doc(S.fb.db, 'viec', id)).catch((e) => NaiaHoi.bao('Chưa xoá được (' + (e.code || e.message) + ').'));
  }
  async function dangNhap() {
    const fb = S.fb; if (!fb) return;
    const p = new fb.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    try { await fb.signInWithPopup(fb.auth, p); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await fb.signInWithRedirect(fb.auth, p);
      else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') NaiaHoi.bao('Đăng nhập không thành công (' + (e.code || e.message) + ').');
    }
  }

  // ---------- tiện ích ----------
  const pad = (n) => String(n).padStart(2, '0');
  const giaTri = (t) => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate()) + 'T' + pad(t.getHours()) + ':' + pad(t.getMinutes());
  const bayGio = () => giaTri(new Date());
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Link trong nội dung (vd Google Meet) thành link bấm được; trong dòng danh sách (là nút) chỉ hiện gọn icon + tên miền
  const URL_RE = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
  const tenMien = (u) => { try { const h = new URL(u).hostname.replace(/^www\./, ''); return h === 'meet.google.com' ? 'Google Meet' : h; } catch (e) { return 'link'; } };
  const linkHoa = (s) => { const t = String(s == null ? '' : s); let ra = '', i = 0; t.replace(URL_RE, (u, o) => { ra += esc(t.slice(i, o)) + '<a class="vc-link" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>'; i = o + u.length; return u; }); return ra + esc(t.slice(i)); };
  const gonLink = (s) => esc(String(s == null ? '' : s).replace(URL_RE, (u) => '\u0001' + tenMien(u))).replace(/\u0001/g, NaiaIc.lienket);
  const uid = () => 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  function nhanHan(h) {
    if (!h) return '';
    const t = new Date(h), hom = new Date(); hom.setHours(0, 0, 0, 0);
    const k = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - hom) / 864e5);
    const ngay = k === 0 ? 'Hôm nay' : k === 1 ? 'Mai' : k === -1 ? 'Hôm qua' : THU[t.getDay()] + ' ' + t.getDate() + '/' + (t.getMonth() + 1);
    return ngay + ' ' + pad(t.getHours()) + ':' + pad(t.getMinutes());
  }
  const gioLuc = (iso) => { const t = new Date(iso); return isNaN(t) ? '' : pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' ' + t.getDate() + '/' + (t.getMonth() + 1); };
  const mocNhac = (x) => x.hoanDen && x.hoanDen > (x.han || '') ? x.hoanDen : x.han;
  const toiGio = (x) => x.tt !== 'xong' && (!mocNhac(x) || mocNhac(x) <= bayGio());
  const quaHan = (x) => x.tt !== 'xong' && x.han && x.han < bayGio();
  function lapTiep(h, lap) {
    const t = new Date(h || bayGio());
    if (lap === 'tuan') t.setDate(t.getDate() + 7); else if (lap === 'thang') t.setMonth(t.getMonth() + 1);
    return giaTri(t);
  }
  const theoHan = (a, b) => (a.han || '9999').localeCompare(b.han || '9999') || String(a.createdAt).localeCompare(String(b.createdAt));
  const TT_GIAO = { moi: 'Chưa xem', nhan: 'Đã nhận', xong: 'Xong' };
  const LAP = { '': '', tuan: 'Lặp hằng tuần', thang: 'Lặp hằng tháng' };
  const ten = (ai) => ai === 'owner' ? 'Hương' : 'Thắng';

  // ---------- giao diện ----------
  function dong(x, vai) {
    const nhac = x.loai === 'nhac', xong = x.tt === 'xong';
    let chip = '';
    if (xong) chip = '<span class="vc-chip ok">' + NaiaIc.dung + 'Xong' + (x.xongLuc ? ' ' + esc(gioLuc(x.xongLuc)) : '') + '</span>';
    else if (nhac) chip = toiGio(x) ? '<span class="vc-chip do">Tới giờ</span>' : x.hoanDen && x.hoanDen > (x.han || '') ? '<span class="vc-chip">Nhắc lại ' + esc(nhanHan(x.hoanDen)) + '</span>' : '';
    else chip = '<span class="vc-chip' + (quaHan(x) ? ' do' : x.tt === 'moi' ? ' vang' : '') + '">' + (quaHan(x) ? 'Quá hạn · ' : '') + TT_GIAO[x.tt] + '</span>';
    const phu = [x.han ? (nhac ? '<span class="ic-gio">' : 'Hạn ') + esc(nhanHan(x.han)) + (nhac ? '</span>' : '') : '', esc(LAP[x.lap || ''] || ''), (x.bl || []).length ? '<span class="ic-bl">' + x.bl.length + '</span>' : ''].filter(Boolean).join(' · ');
    return '<button class="vc-dong' + (xong ? ' xong' : '') + (!xong && (nhac ? toiGio(x) : quaHan(x)) ? ' gap' : '') + '" data-vc-mo="' + esc(x.id) + '"><div class="vc-chu">' + gonLink(x.text) + '</div>' +
      '<div class="vc-phu">' + chip + (phu ? '<span>' + phu + '</span>' : '') + '</div></button>';
  }
  function nhom(tieuDe, ds, vai, rong, nut) {
    const con = ds.filter((x) => x.tt !== 'xong').sort(theoHan), xong = ds.filter((x) => x.tt === 'xong').sort((a, b) => String(b.xongLuc).localeCompare(String(a.xongLuc))).slice(0, 15);
    let h = '<div class="vc-nhom"><div class="vc-dau"><b>' + tieuDe + (con.length ? ' (' + con.length + ')' : '') + '</b>' + (nut || '') + '</div>';
    h += con.length ? con.map((x) => dong(x, vai)).join('') : '<p class="trong vc-trong">' + rong + '</p>';
    if (xong.length) h += '<details class="vc-xong"><summary>Đã xong (' + xong.length + ')</summary>' + xong.map((x) => dong(x, vai)).join('') + '</details>';
    return h + '</div>';
  }
  function trangThaiKhung(laOwner) {
    mo();
    if (!KET_NOI) return '';
    const t = S.tt, k = (chu, nut) => '<div class="o-khung vc-dn"><p>' + chu + '</p>' + (nut || '') + '</div>';
    if (t === 'chua' || t === 'dang-tai') return k('Đang tải việc…');
    if (t === 'loi') return k(esc(S.loi), '<button class="nut-phu" data-vc-dn="lai">Thử lại</button>');
    if (t === 'dang-xuat') return k(laOwner ? 'Đăng nhập Google bằng email Hương (giống tab Nhân sự) để xem nhắc việc và việc đã giao.' : 'Phần này chỉ dành cho thư ký của Hương. Đăng nhập Google bằng email Admin của app Lịch làm việc.', '<button class="nut-phu" data-vc-dn="vao">Đăng nhập bằng Google</button>');
    if (t === 'khong-quyen') return k('Email <b>' + esc(S.email) + '</b> không phải Admin hay Hương.', '<button class="nut-chinh" data-vc-dn="doi">Đăng nhập tài khoản khác</button>');
    if (t === 'chua-quyen-viec') return k('Firestore chưa cho phép mục Việc. Admin cần dán lại quy tắc (firestore.rules) mới nhất rồi bấm Publish.', '<button class="nut-phu" data-vc-dn="lai">Thử lại</button>');
    return '';
  }
  // ---------- Thông báo điện thoại (khi app đóng) ----------
  // Đăng ký máy với Apps Script (lệnh dangKyThietBi, team 'owner' | 'thu_ky'); Apps Script đọc Firestore 'viec' mỗi 5 phút rồi gửi.
  const KHOA_TB = 'naia_tb_viec';
  const laIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const laApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function trangThaiTb(vai) {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) return laIphone() && !laApp() ? 'can-cai' : 'khong-ho-tro';
    if (Notification.permission === 'denied') return 'bi-chan';
    return Notification.permission === 'granted' && localStorage.getItem(KHOA_TB) === vai ? 'bat' : 'chua';
  }
  function oTb(vai) {
    const tt = trangThaiTb(vai);
    const ai = vai === 'owner' ? 'khi tới giờ nhắc việc, khi Thắng xong việc hoặc trả lời' : 'khi Hương giao việc, khi có người báo xong, xin dời hạn, quá hạn hoặc trả lời';
    if (tt === 'bat') return '<p class="phu vc-tb"><span class="ic-chuong"></span>Đã bật thông báo trên máy này · <button class="nut-lien" data-vc-tb="tat">Tắt</button></p>';
    if (tt === 'khong-ho-tro') return '<p class="phu vc-tb">Trình duyệt này không nhận được thông báo.</p>';
    if (tt === 'can-cai') return '<div class="o-khung vc-tb-o"><p>Muốn điện thoại báo ' + ai + ': bấm <b>Chia sẻ</b> → <b>Thêm vào MH chính</b>, rồi mở app từ icon <b>Naia Quản lý</b> trên màn hình.</p></div>';
    if (tt === 'bi-chan') return '<div class="o-khung vc-tb-o"><p>Thông báo đang bị chặn. ' + (laIphone() ? 'Mở <b>Cài đặt</b> → <b>Thông báo</b> → <b>Naia Quản lý</b> → bật <b>Cho phép thông báo</b>.' : 'Bấm biểu tượng ổ khoá / ⋮ cạnh địa chỉ web → <b>Thông báo</b> → <b>Cho phép</b>.') + '</p></div>';
    return '<div class="o-khung vc-tb-o"><p>Bật thông báo để điện thoại báo ' + ai + ', kể cả khi app đang đóng.</p><button class="nut-phu ic-chuong" data-vc-tb="bat">Bật thông báo</button></div>';
  }
  async function batTb(vai) {
    const K = window.NaiaKetNoi;
    try {
      const quyen = await Notification.requestPermission();
      if (quyen !== 'granted') return;
      const reg = await navigator.serviceWorker.register('../sw.js');
      await navigator.serviceWorker.ready;
      let token = 'demo';
      if (!KET_NOI || (K && K.DEMO)) {
        await reg.showNotification(vai === 'owner' ? 'NHẮC VIỆC · Đến giờ' : 'PA · Hương giao việc', { body: '(Dùng thử) Thông báo sẽ hiện như thế này.', icon: 'icons/icon-192.png', tag: 'naia-viec' });
      } else {
        const VAPID = String(window.NAIA_VAPID_KEY || '').trim();
        if (!VAPID) throw new Error('config.js chưa có khoá VAPID.');
        const fm = await import('https://www.gstatic.com/firebasejs/' + BAN_FB + '/firebase-messaging.js');
        if (!(await fm.isSupported())) throw new Error('Trình duyệt này không hỗ trợ thông báo.');
        const a = await import('https://www.gstatic.com/firebasejs/' + BAN_FB + '/firebase-app.js');
        const app = a.getApps().find((x) => x.name === 'nhan-su') || a.initializeApp(CFG, 'nhan-su');
        token = await fm.getToken(fm.getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg });
        if (!token) throw new Error('Không lấy được mã thiết bị.');
        const kq = await K.goi({ action: 'dangKyThietBi', token, team: vai === 'owner' ? 'owner' : 'thu_ky', may: laIphone() ? 'iPhone' : /android/i.test(navigator.userAgent) ? 'Android' : 'Máy khác' });
        if (!kq.ok) throw new Error(kq.thongBao || 'Không đăng ký được.');
        localStorage.setItem(KHOA_TB + '_token', token);
      }
      localStorage.setItem(KHOA_TB, vai);
    } catch (e) { NaiaHoi.bao('Không bật được thông báo: ' + e.message); }
  }
  async function tatTb() {
    if (!(await NaiaHoi.hoi('Tắt thông báo việc trên máy này?', { nut: 'Tắt' }))) return;
    const token = localStorage.getItem(KHOA_TB + '_token');
    try { if (token && KET_NOI) await window.NaiaKetNoi.goi({ action: 'huyThietBi', token }); } catch (e) { /* vẫn tắt trong máy */ }
    localStorage.removeItem(KHOA_TB); localStorage.removeItem(KHOA_TB + '_token');
  }

  // Owner: khung ở đầu Today
  function khungOwner() {
    const ch = trangThaiKhung(true);
    if (ch) return '<div data-viec><h2 class="nhom" style="margin-top:4px">Nhắc việc</h2>' + ch + '</div>';
    if (KET_NOI && S.vai !== 'owner') return '<div data-viec><h2 class="nhom" style="margin-top:4px">Nhắc việc</h2><div class="o-khung vc-tb-o"><p>Máy này đang đăng nhập tài khoản thư ký (<b>' + esc(S.email) + '</b>). Để xem nhắc việc của Hương, đăng nhập bằng email của Hương.</p><button class="nut-phu" data-vc-dn="doi">Đăng nhập tài khoản khác</button></div></div>';
    const nhac = S.ds.filter((x) => x.loai === 'nhac'), giao = S.ds.filter((x) => x.loai === 'giao' && !x.kpi);
    // Chỉ hiện nhắc đã tới giờ + trong 7 ngày tới; xa hơn gập lại
    const sau7 = giaTri(new Date(Date.now() + 7 * 864e5));
    const gan = nhac.filter((x) => x.tt === 'xong' || !x.han || mocNhac(x) <= sau7), xa = nhac.filter((x) => x.tt !== 'xong' && x.han && mocNhac(x) > sau7);
    let h = '<div data-viec>' + nhom('Nhắc việc', gan, 'owner', 'Không có việc cần nhớ trong 7 ngày tới.');
    if (xa.length) h += '<details class="vc-xong vc-xa"><summary>Xa hơn 7 ngày (' + xa.length + ')</summary>' + xa.sort(theoHan).map((x) => dong(x, 'owner')).join('') + '</details>';
    // Việc giao kiểu cũ (trước khi có KPI): chỉ hiện khi còn việc chưa xong. Việc mới giao ở tab Việc.
    if (giao.some((x) => x.tt !== 'xong')) h += nhom('Đã giao cho Thắng (kiểu cũ)', giao, 'owner', '');
    h += khungKpiToday();
    return h + oTb('owner') + '</div>';
  }
  // Thư ký: màn Thêm → Việc với Owner
  function manAdmin() {
    let h = '';
    const ch = trangThaiKhung(false);
    if (ch) return '<div data-viec>' + h + ch + '</div>';
    if (KET_NOI && S.vai !== 'admin') return '<div data-viec>' + h + '<div class="o-khung vc-tb-o"><p>Máy này đang đăng nhập tài khoản của Hương (<b>' + esc(S.email) + '</b>). Mục PA cần tài khoản Google của thư ký (Admin app Lịch).</p><button class="nut-phu" data-vc-dn="doi">Đăng nhập tài khoản khác</button></div></div>';
    const nhac = S.ds.filter((x) => x.loai === 'nhac'), giao = S.ds.filter((x) => x.loai === 'giao' && !x.kpi);
    if (giao.some((x) => x.tt !== 'xong')) h += nhom('Hương giao (kiểu cũ)', giao, 'admin', '');
    h += nhom('Nhắc Hương', nhac, 'admin', 'Chưa có nhắc việc nào.', '<button class="nut-lien" data-vc-tao="nhac">' + NaiaIc.them + 'Tạo nhắc</button>');
    h += oTb('admin');
    if (KET_NOI) h += '<p class="phu vc-tk">Đăng nhập: ' + esc(S.email) + ' · <button class="nut-lien" data-vc-dn="ra">Đăng xuất</button></p>';
    return '<div data-viec>' + h + '</div>';
  }
  // Số việc cần chú ý (cho dòng báo ở Tổng quan / số trên tab)
  function soCan(vai) {
    mo();
    if (KET_NOI && (S.tt !== 'ok' || S.vai !== vai)) return 0;
    return vai === 'owner' ? S.ds.filter((x) => x.loai === 'nhac' && toiGio(x)).length + S.ds.filter((x) => x.loai === 'giao' && !x.kpi && x.tt !== 'xong' && quaHan(x)).length
      : S.ds.filter((x) => x.loai === 'giao' && !x.kpi && (x.tt === 'moi' || quaHan(x))).length;
  }
  // Số trên menu "Việc Owner" (thư ký): việc Owner giao chưa bấm Đã nhận + lời Owner trả lời sau lần mở màn gần nhất.
  const KHOA_XEM = 'naia_viec_xem';
  function soChuaXem() {
    mo();
    if (KET_NOI && (S.tt !== 'ok' || S.vai !== 'admin')) return 0;
    const moc = localStorage.getItem(KHOA_XEM) || '';
    return S.ds.filter((x) => !x.kpi).filter((x) => (x.loai === 'giao' && x.tt === 'moi') ||
      (x.bl || []).some((c) => c.ai === 'owner' && String(c.at || '') > moc && !/^✓ Đã xong lần/.test(c.text || ''))).length;
  }
  function daXem() { localStorage.setItem(KHOA_XEM, new Date().toISOString()); }
  function dongBaoAdmin() {
    const n = soCan('admin');
    const k = soKpi();
    return '<div data-viec>' + (n ? '<button class="o-khung vc-bao" data-vc-di="1"><b>Hương giao ' + n + ' việc cần xem</b><span>Mở PA' + NaiaIc.phai + '</span></button>' : '') +
      (k ? '<button class="o-khung vc-bao" data-vc-di="1"><b>Việc &amp; KPI: ' + k + ' việc cần xem</b><span>Mở PA' + NaiaIc.phai + '</span></button>' : '') + '</div>';
  }

  // ---------- hộp (dialog) ----------
  function hop(noiDung) {
    let h = document.getElementById('hop-vc');
    if (!h) { h = document.createElement('dialog'); h.id = 'hop-vc'; h.className = 'hop'; document.body.appendChild(h); h.addEventListener('click', (e) => { if (e.target === h) h.close(); }); }
    h.innerHTML = noiDung; if (!h.open) h.showModal(); return h;
  }
  const vaiToi = () => KET_NOI ? S.vai : (document.body.classList.contains('che-do-chu') ? 'owner' : 'admin');
  // Việc & KPI dùng chung cho Hương và Admin (chế độ Quản lý, 25/12, Thang: Admin giao, duyệt và xem KPI cả team như Hương).
  const tenMinh = () => vaiToi() === 'owner' ? 'Hương' : 'Admin';
  const tenBl = (c, x) => c.ai === 'owner' ? 'Hương' : c.ai === 'admin' ? 'Admin' : c.ten || tenNv(x);
  function hopTao(loai, sua) {
    const x = sua || null, laNhac = loai === 'nhac';
    const [ng, gi] = x && x.han ? x.han.split('T') : ['', ''];
    const h = hop('<h3>' + (x ? 'Sửa ' : '') + (laNhac ? 'Nhắc việc cho Hương' : 'Giao việc cho Thắng') + '</h3><form id="vc-form">' +
      '<label class="truong">Nội dung<textarea id="vc-chu" maxlength="500" required placeholder="' + (laNhac ? 'Ví dụ: Ký hợp đồng nhà cung cấp rau' : 'Ví dụ: Đặt lại lịch bảo trì máy lạnh phòng 3') + '">' + esc(x ? x.text : '') + '</textarea></label>' +
      '<div class="vc-2"><label class="truong">' + (laNhac ? 'Ngày nhắc' : 'Hạn chót (không bắt buộc)') + '<input type="date" id="vc-ngay" value="' + esc(ng) + '"' + (laNhac ? ' required' : '') + '></label>' +
      '<label class="truong">Giờ<input type="time" id="vc-gio" value="' + esc(gi || '09:00') + '"></label></div>' +
      (laNhac ? '<label class="truong">Lặp lại<select id="vc-lap"><option value="">Không lặp</option><option value="tuan"' + (x && x.lap === 'tuan' ? ' selected' : '') + '>Hằng tuần</option><option value="thang"' + (x && x.lap === 'thang' ? ' selected' : '') + '>Hằng tháng</option></select></label>' : '') +
      '<p class="loi-hop" id="vc-loi"></p><div class="ns-nut"><button class="nut-phu" type="submit">' + (x ? 'Lưu' : laNhac ? 'Tạo nhắc' : 'Giao việc') + '</button><button class="nut-chinh" type="button" data-dong>Huỷ</button></div></form>');
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('#vc-form').onsubmit = (e) => {
      e.preventDefault();
      const text = h.querySelector('#vc-chu').value.trim(), ngay = h.querySelector('#vc-ngay').value, gio = h.querySelector('#vc-gio').value || '09:00';
      if (!text) { h.querySelector('#vc-loi').textContent = 'Hãy viết nội dung.'; return; }
      if (laNhac && !ngay) { h.querySelector('#vc-loi').textContent = 'Chọn ngày nhắc.'; return; }
      const han = ngay ? ngay + 'T' + gio : '';
      const moi = x ? Object.assign({}, x, { text: text.slice(0, 500), han, hoanDen: '' }) : { id: uid(), loai, text: text.slice(0, 500), han, lap: '', tt: 'moi', hoanDen: '', tao: vaiToi(), byEmail: S.email, createdAt: new Date().toISOString(), xongLuc: '', bl: [] };
      if (laNhac) moi.lap = h.querySelector('#vc-lap').value;
      ghi(moi); h.close(); veLai();
    };
  }
  function hopMo(id) {
    const x = S.ds.find((o) => o.id === id); if (!x) return;
    const vai = vaiToi(), nhac = x.loai === 'nhac', laNguoiTao = (nhac && vai === 'admin') || (!nhac && vai === 'owner');
    const xong = x.tt === 'xong';
    let nut = '';
    if (!xong && nhac && vai === 'owner') nut += '<button class="nut-phu" data-vc-lam="xong">Xong</button><button class="nut-chinh" data-vc-lam="1h">Nhắc lại sau 1 giờ</button><button class="nut-chinh" data-vc-lam="mai">Nhắc lại sáng mai</button>';
    if (!xong && !nhac && vai === 'admin') nut += (x.tt === 'moi' ? '<button class="nut-chinh" data-vc-lam="nhan">Đã nhận</button>' : '') + '<button class="nut-phu" data-vc-lam="xong">Xong</button>';
    if (xong && ((nhac && vai === 'owner') || (!nhac && vai === 'admin'))) nut += '<button class="nut-chinh" data-vc-lam="mo-lai">Mở lại</button>';
    if (laNguoiTao) nut += '<button class="nut-chinh" data-vc-lam="sua">Sửa</button><button class="nut-chinh do" data-vc-lam="xoa">Xoá</button>';
    const bl = (x.bl || []).map((c) => '<div class="ns-bl' + (c.ai === vai ? ' cua-minh' : '') + '"><b>' + ten(c.ai) + '</b> <span class="phu">' + esc(gioLuc(c.at)) + '</span><div>' + linkHoa(c.text) + '</div></div>').join('');
    const h = hop('<h3>' + (nhac ? 'Nhắc việc' : 'Hương giao cho Thắng') + '</h3><div class="vc-noi">' + linkHoa(x.text) + '</div>' +
      '<p class="phu" style="margin:8px 0 8px">' + [x.han ? (nhac ? 'Nhắc ' : 'Hạn ') + nhanHan(x.han) : 'Không có hạn', LAP[x.lap || ''], nhac ? '' : TT_GIAO[x.tt]].filter(Boolean).map(esc).join(' · ') + '</p>' +
      (nut ? '<div class="ns-nut vc-nut">' + nut + '</div>' : '') +
      '<h4 class="vc-bl-dau">Trao đổi</h4>' + (bl || '<p class="trong">Chưa có trao đổi.</p>') +
      '<form id="vc-bl"><label class="truong">Trả lời<textarea id="vc-bl-chu" maxlength="500"></textarea></label><div class="ns-nut"><button class="nut-phu" type="submit">Gửi</button><button class="nut-chinh" type="button" data-dong>Đóng</button></div></form>');
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelectorAll('[data-vc-lam]').forEach((b) => b.onclick = async () => {
      const k = b.dataset.vcLam, m = Object.assign({}, x);
      if (k === 'sua') { hopTao(x.loai, x); return; }
      if (k === 'xoa') { if (!(await NaiaHoi.hoi('Xoá việc này?', { nut: 'Xoá', nguy: true }))) return; xoa(x.id); h.close(); veLai(); return; }
      if (k === 'xong') {
        if (nhac && x.lap) { m.han = lapTiep(x.han, x.lap); m.hoanDen = ''; m.tt = 'moi'; m.bl = (x.bl || []).concat([{ ai: vai, text: '✓ Đã xong lần ' + nhanHan(x.han) + '. Nhắc lần sau: ' + nhanHan(m.han), at: new Date().toISOString() }]); }
        else { m.tt = 'xong'; m.xongLuc = new Date().toISOString(); }
      }
      if (k === 'nhan') m.tt = 'nhan';
      if (k === 'mo-lai') { m.tt = nhac ? 'moi' : 'nhan'; m.xongLuc = ''; }
      if (k === '1h') m.hoanDen = giaTri(new Date(Date.now() + 3600e3));
      if (k === 'mai') { const t = new Date(); t.setDate(t.getDate() + 1); t.setHours(8, 0, 0, 0); m.hoanDen = giaTri(t); }
      ghi(m); h.close(); veLai();
    });
    h.querySelector('#vc-bl').onsubmit = (e) => {
      e.preventDefault(); const text = h.querySelector('#vc-bl-chu').value.trim(); if (!text) return;
      const m = Object.assign({}, x, { bl: (x.bl || []).concat([{ ai: vai, text: text.slice(0, 500), at: new Date().toISOString() }]) });
      ghi(m); hopMo(x.id); veLai();
    };
  }


  // =====================================================================================
  // Việc & KPI (21/12/2026): Hương giao việc cho Thắng và team Marketing, hoặc người nhận tự ghi việc Hương nhắn
  // (app Lịch làm việc, tab Việc, repo naia-lich-lam-viec js/viec.js). Hương xác nhận hạn, duyệt Đạt / Trả lại,
  // đồng ý dời hạn và xem KPI đúng hạn. viec {loai:'giao', kpi:true, to, toEmail, toName, text, nguon, han, hanGoc,
  // tt 'choxn'|'nhan'|'choduyet'|'xong', xinDoi, ketQua, baoXongLuc, traLai, soDoi, dungHan, xongLuc, lap, bl, lichSu}.
  // =====================================================================================
  const NGAY = 864e5, TU_XN_GIO = 24;
  const KP = { tab: 'viec', thang: '' };
  const kpis = () => S.ds.filter((x) => x.kpi && x.loai === 'giao');
  const ttKp = (x) => x.tt === 'choxn' && Date.now() - new Date(x.createdAt).getTime() > TU_XN_GIO * 3600e3 ? 'nhan' : x.tt;
  const xongKp = (x) => x.tt === 'xong';
  const quaHanKp = (x) => !xongKp(x) && ttKp(x) !== 'choduyet' && x.han && x.han < bayGio();
  const conNgay = (x) => x.han ? (new Date(x.han) - Date.now()) / NGAY : Infinity;
  const sapHanKp = (x) => !xongKp(x) && !quaHanKp(x) && ttKp(x) === 'nhan' && conNgay(x) <= 2;
  const canXem = (x) => !xongKp(x) && (ttKp(x) === 'choxn' || ttKp(x) === 'choduyet' || !!x.xinDoi || quaHanKp(x));
  const soNgayTre = (tu, den) => Math.max(1, Math.ceil((new Date(den) - new Date(tu)) / NGAY));
  const tenNv = (x) => x.toName || ((S.nv.find((p) => p.id === x.to) || {}).name) || 'Không rõ';
  function kpiThang(ds, ym) {
    const k = { giao: 0, dung: 0, tre: 0, ngayTre: 0, traLai: 0 };
    const nay = bayGio();
    ds.filter((x) => x.han && x.han.slice(0, 7) === ym && ttKp(x) !== 'choxn').forEach((x) => {
      k.giao++; k.traLai += Number(x.traLai) || 0;
      if (xongKp(x)) { if (x.dungHan) k.dung++; else { k.tre++; k.ngayTre += soNgayTre(x.han, x.baoXongLuc || x.xongLuc); } }
      else if (x.han < nay && !(ttKp(x) === 'choduyet' && x.baoXongLuc && new Date(x.baoXongLuc) <= new Date(x.han))) { k.tre++; k.ngayTre += soNgayTre(x.han, new Date()); }
    });
    k.tinh = k.dung + k.tre; k.tiLe = k.tinh ? Math.round(k.dung * 100 / k.tinh) : null;
    k.tbTre = k.tre ? Math.round(k.ngayTre * 10 / k.tre) / 10 : 0;
    return k;
  }
  // Người nhận được: team Marketing (mkt) + Admin của app Lịch (Thắng) + cộng tác viên (ctv). Dùng thử: đọc danh sách của app Lịch trên máy này.
  function dsNguoiNhan() {
    let nv = S.nv;
    if (!KET_NOI) { try { nv = (JSON.parse(localStorage.getItem('naia-lich-demo-v1') || '{}').staff || []).filter((p) => p.active !== false); } catch (e) { nv = []; } }
    return nv.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
  }
  // Ô "Giao cho": không chọn sẵn ai (tránh giao nhầm), chia nhóm để thấy đủ mọi người.
  function chonNguoi(nv) {
    const nhom = (p) => (p.ctv ? 3 : p.teamId === 'mkt' ? 0 : p.isManager ? 1 : 2);
    return ['Marketing', 'Admin', 'Nhân viên các team khác', 'Cộng tác viên'].map((ten, i) => {
      const ds = nv.filter((p) => nhom(p) === i);
      return ds.length ? '<optgroup label="' + ten + '">' + ds.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + (p.ctv && p.teamId === 'mkt' ? ' · Marketing' : '') + '</option>').join('') + '</optgroup>' : '';
    }).join('');
  }
  function chipKp(x) {
    const t = ttKp(x);
    if (xongKp(x)) return x.dungHan ? '<span class="vc-chip ok">Đạt</span>' : '<span class="vc-chip vang">Đạt · trễ</span>';
    if (t === 'choduyet') return '<span class="vc-chip tim">Chờ duyệt</span>';
    if (t === 'choxn') return '<span class="vc-chip">Chờ xác nhận</span>';
    if (x.xinDoi) return '<span class="vc-chip vang">Xin dời hạn</span>';
    if (quaHanKp(x)) return '<span class="vc-chip do">Quá hạn</span>';
    if (sapHanKp(x)) return '<span class="vc-chip vang">Sắp hạn</span>';
    return '<span class="vc-chip xanh">Đang làm</span>';
  }
  function dongKp(x) {
    const phu = [esc(tenNv(x)), x.han ? 'Hạn ' + esc(nhanHan(x.han)) : '', quaHanKp(x) ? 'trễ ' + soNgayTre(x.han, new Date()) + ' ngày' : '',
      x.xinDoi ? 'xin dời → ' + esc(nhanHan(x.xinDoi.han)) : '', x.uuTien === 'gap' ? 'Gấp' : '', x.tao === 'nv' && ttKp(x) === 'choxn' ? esc(tenNv(x)) + ' tự ghi' : '',
      (x.bl || []).length ? '<span class="ic-bl">' + x.bl.length + '</span>' : ''].filter(Boolean);
    return '<button class="vc-dong' + (quaHanKp(x) ? ' gap' : '') + (xongKp(x) ? ' xong' : '') + '" data-kp-mo="' + esc(x.id) + '"><div class="vc-chu">' + gonLink(x.text) + '</div><div class="vc-phu">' + chipKp(x) + '<span>' + phu.join(' · ') + '</span></div></button>';
  }
  const theoHanKp = (a, b) => String(a.han || '9').localeCompare(String(b.han || '9'));
  // Khối nhỏ ở Today của Hương
  function khungKpiToday() {
    const ds = kpis(), can = ds.filter(canXem).length, qh = ds.filter(quaHanKp).length;
    return '<button class="o-khung vc-bao kp-today" data-kp-di="1"><b>Việc & KPI</b><span>' +
      (can ? can + ' việc cần Hương xem' + (qh ? ' · ' + qh + ' quá hạn' : '') : 'Không có việc cần xem') + '' + NaiaIc.phai + '</span></button>';
  }
  function manKpi() {
    const ch = trangThaiKhung(document.body.classList.contains('che-do-chu'));
    if (ch) return '<div data-viec>' + ch + '</div>';
    const ds = kpis(), mo = ds.filter((x) => !xongKp(x));
    let h = '<div data-viec>';
    h += '<div class="kp-o4">' + [['do', mo.filter(quaHanKp).length, 'Quá hạn'], ['vang', mo.filter(sapHanKp).length, 'Sắp hạn'], ['xanh', mo.filter((x) => ttKp(x) === 'nhan').length, 'Đang làm'], ['tim', mo.filter((x) => ttKp(x) === 'choduyet').length, 'Chờ duyệt']]
      .map(([c, n, t]) => '<div class="o-khung kp-o"><b class="' + c + '">' + n + '</b><span>' + t + '</span></div>').join('') + '</div>';
    h += '<div class="kp-seg" role="tablist"><button role="tab" class="' + (KP.tab === 'viec' ? 'chon' : '') + '" data-kp-tab="viec">Việc</button><button role="tab" class="' + (KP.tab === 'bc' ? 'chon' : '') + '" data-kp-tab="bc">Báo cáo tháng</button></div>';
    if (KP.tab === 'bc') return h + baoCaoKp(ds) + '</div>';
    h += '<button class="nut-phu kp-giao" data-kp-giao="1">' + NaiaIc.them + 'Giao việc mới</button>';
    const can = mo.filter(canXem).sort((a, b) => (ttKp(a) === 'choduyet' ? 0 : 1) - (ttKp(b) === 'choduyet' ? 0 : 1) || theoHanKp(a, b));
    h += '<div class="vc-nhom"><div class="vc-dau"><b>Cần ' + tenMinh() + ' xem' + (can.length ? ' (' + can.length + ')' : '') + '</b></div>' + (can.length ? can.map(dongKp).join('') : '<p class="trong vc-trong">Không có việc nào cần xem.</p>') + '</div>';
    const lam = mo.filter((x) => !canXem(x)).sort(theoHanKp);
    h += '<div class="vc-nhom"><div class="vc-dau"><b>Đang làm' + (lam.length ? ' (' + lam.length + ')' : '') + '</b></div>' + (lam.length ? lam.map(dongKp).join('') : '<p class="trong vc-trong">Chưa có việc đang làm.</p>') + '</div>';
    const ym = bayGio().slice(0, 7), nguoi = {};
    ds.forEach((x) => { const k = x.to || '?'; (nguoi[k] = nguoi[k] || []).push(x); });
    const hang = Object.keys(nguoi).map((k) => ({ ten: tenNv(nguoi[k][0]), k: kpiThang(nguoi[k], ym) })).filter((o) => o.k.giao).sort((a, b) => (b.k.tiLe ?? -1) - (a.k.tiLe ?? -1));
    h += '<div class="vc-nhom"><div class="vc-dau"><b>Theo người · tháng ' + Number(ym.slice(5)) + '</b><button class="nut-lien" data-kp-tab="bc">Báo cáo' + NaiaIc.phai + '</button></div>' +
      (hang.length ? '<div class="o-khung kp-nguoi">' + hang.map((o) => '<div class="kp-ng"><span class="kp-avt" aria-hidden="true">' + esc(String(o.ten).trim().slice(0, 1).toUpperCase()) + '</span><div class="kp-ng-g"><b>' + esc(o.ten) + '</b> <small>· ' + (o.k.tinh ? o.k.dung + '/' + o.k.tinh + ' đúng hạn' : 'chưa đến hạn') + '</small><div class="kp-thanh"><i style="width:' + (o.k.tiLe || 0) + '%"></i></div></div><span class="kp-pt">' + (o.k.tiLe == null ? '–' : o.k.tiLe + '%') + '</span></div>').join('') + '</div>' : '<p class="trong vc-trong">Tháng này chưa có việc có hạn.</p>') + '</div>';
    const xong = ds.filter(xongKp).sort((a, b) => String(b.xongLuc).localeCompare(String(a.xongLuc))).slice(0, 20);
    if (xong.length) h += '<details class="vc-xong"><summary>Đã xong gần đây (' + xong.length + ')</summary>' + xong.map(dongKp).join('') + '</details>';
    return h + (vaiToi() === 'owner' ? oTb('owner') : '') + '</div>';
  }
  // Chế độ Quản lý, tab PA: Việc & KPI ở trên, nhắc Hương + việc kiểu cũ ở dưới.
  function manQl() {
    if (trangThaiKhung(false) || (KET_NOI && S.vai !== 'admin')) return manAdmin();
    return manKpi() + manAdmin();
  }
  function baoCaoKp(ds) {
    const ym = KP.thang || bayGio().slice(0, 7), [y, m] = ym.split('-').map(Number);
    const k = kpiThang(ds, ym), nguoi = {};
    ds.forEach((x) => { const id = x.to || '?'; (nguoi[id] = nguoi[id] || []).push(x); });
    const hang = Object.keys(nguoi).map((id) => ({ ten: tenNv(nguoi[id][0]), k: kpiThang(nguoi[id], ym) })).filter((o) => o.k.giao);
    let h = '<div class="kp-thang"><button class="nut-tron-nho" data-kp-thang="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button><b>Tháng ' + m + ' / ' + y + '</b><button class="nut-tron-nho" data-kp-thang="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>';
    h += '<div class="kp-o4">' + [['', k.giao, 'Đã giao'], ['ok', k.dung, 'Đúng hạn'], ['do', k.tre, 'Trễ'], ['', k.tre ? String(k.tbTre).replace('.', ',') : '–', 'TB ngày trễ']]
      .map(([c, n, t]) => '<div class="o-khung kp-o"><b class="' + c + '">' + n + '</b><span>' + t + '</span></div>').join('') + '</div>';
    h += '<div class="vc-nhom"><div class="vc-dau"><b>Từng người</b></div>' + (hang.length ? '<div class="o-khung kp-bang-boc"><table class="kp-bang"><thead><tr><th>Người</th><th>Giao</th><th>Đúng hạn</th><th>Trễ</th><th>TB trễ</th><th>Trả lại</th></tr></thead><tbody>' +
      hang.map((o) => '<tr><td>' + esc(o.ten) + '</td><td>' + o.k.giao + '</td><td>' + o.k.dung + '</td><td>' + o.k.tre + '</td><td>' + (o.k.tre ? String(o.k.tbTre).replace('.', ',') + ' ngày' : '–') + '</td><td>' + o.k.traLai + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="trong vc-trong">Tháng này chưa có việc có hạn.</p>') + '</div>';
    const nay = bayGio();
    const tre = ds.filter((x) => x.han && x.han.slice(0, 7) === ym && ttKp(x) !== 'choxn' && ((xongKp(x) && !x.dungHan) || (!xongKp(x) && x.han < nay && ttKp(x) !== 'choduyet'))).sort(theoHanKp);
    h += '<div class="vc-nhom"><div class="vc-dau"><b>Việc trễ' + (tre.length ? ' (' + tre.length + ')' : '') + '</b></div>' + (tre.length ? tre.map(dongKp).join('') : '<p class="trong vc-trong">Không có việc trễ.</p>') + '</div>';
    return h + '<p class="phu kp-ghi">Chỉ tính việc đã xác nhận có hạn trong tháng. Đúng hạn: lần báo xong được Hương hoặc Admin bấm Đạt nằm trước hạn. Việc chưa đến hạn không tính vào tỉ lệ.</p>';
  }
  // Số trên tab Việc của Hương
  function soKpi() {
    mo();
    if (KET_NOI && (S.tt !== 'ok' || !S.vai)) return 0;
    return kpis().filter(canXem).length;
  }
  const themLs = (x, text) => { x.lichSu = (x.lichSu || []).concat([{ at: new Date().toISOString(), text }]).slice(-40); return x; };
  function hopGiaoKp(sua) {
    const x = sua || null, nv = dsNguoiNhan();
    const [ng, gi] = x && x.han ? x.han.split('T') : ['', '17:00'];
    const h = hop('<h3>' + (x ? 'Sửa việc' : 'Giao việc') + '</h3><form id="kp-form">' +
      (x ? '<p class="phu">Người làm: <b>' + esc(tenNv(x)) + '</b></p>' : '<label class="truong">Giao cho<select id="kp-ai" required>' + (nv.length ? '<option value="" selected disabled>Chọn người nhận</option>' + chonNguoi(nv) : '<option value="">(chưa tải được danh sách nhân viên)</option>') + '</select></label>') +
      '<label class="truong">Việc cần làm<textarea id="kp-chu" maxlength="200" required>' + esc(x ? x.text : '') + '</textarea></label>' +
      '<div class="vc-2"><label class="truong">Hạn chót<input type="date" id="kp-ngay" required value="' + esc(ng) + '"></label><label class="truong">Giờ<input type="time" id="kp-gio" value="' + esc(gi || '17:00') + '"></label></div>' +
      '<div class="vc-2"><label class="truong">Mức độ<select id="kp-ut"><option value="">Thường</option><option value="gap"' + (x && x.uuTien === 'gap' ? ' selected' : '') + '>Gấp</option></select></label>' +
      '<label class="truong">Lặp lại<select id="kp-lap"><option value="">Không</option><option value="tuan"' + (x && x.lap === 'tuan' ? ' selected' : '') + '>Mỗi tuần</option><option value="thang"' + (x && x.lap === 'thang' ? ' selected' : '') + '>Mỗi tháng</option></select></label></div>' +
      '<p class="loi-hop" id="kp-loi"></p><div class="ns-nut"><button class="nut-phu" type="submit">' + (x ? 'Lưu' : 'Giao việc') + '</button><button class="nut-chinh" type="button" data-dong>Huỷ</button></div></form>');
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('#kp-form').onsubmit = (e) => {
      e.preventDefault();
      const text = h.querySelector('#kp-chu').value.trim(), ngay = h.querySelector('#kp-ngay').value, han = ngay + 'T' + (h.querySelector('#kp-gio').value || '17:00');
      if (!text || !ngay) { h.querySelector('#kp-loi').textContent = 'Ghi việc cần làm và hạn chót.'; return; }
      const ut = h.querySelector('#kp-ut').value, lap = h.querySelector('#kp-lap').value;
      if (x) {
        const m = Object.assign({}, x, { text: text.slice(0, 200), uuTien: ut, lap });
        if (han !== x.han) { m.han = han; themLs(m, tenMinh() + ' đổi hạn thành ' + nhanHan(han)); }
        if (m.tt === 'choxn') { m.tt = 'nhan'; m.boi = tenMinh(); m.xnLuc = new Date().toISOString(); m.hanGoc = m.han; themLs(m, tenMinh() + ' xác nhận hạn ' + nhanHan(m.han)); }
        ghi(m); h.close(); veLai(); return;
      }
      const p = nv.find((o) => o.id === h.querySelector('#kp-ai').value);
      if (!p) { h.querySelector('#kp-loi').textContent = 'Chọn người nhận việc.'; return; }
      const now = new Date().toISOString();
      ghi(themLs({ id: uid(), loai: 'giao', kpi: true, to: p.id, toEmail: String(p.email || '').trim().toLowerCase(), toName: p.name || '', text: text.slice(0, 200), nguon: '', giaoNgay: bayGio().slice(0, 10),
        han, hanGoc: han, uuTien: ut, lap, tt: 'nhan', tao: vaiToi(), boi: tenMinh(), by: '', byEmail: S.email, createdAt: now, xnLuc: now, tuXn: false, xinDoi: null, soDoi: 0,
        ketQua: null, baoXongLuc: '', traLai: 0, xongLuc: '', dungHan: false, bl: [], lichSu: [] }, tenMinh() + ' giao việc, hạn ' + nhanHan(han)));
      h.close(); veLai();
    };
  }
  function hopKp(id) {
    const x = kpis().find((o) => o.id === id); if (!x) return;
    const t = ttKp(x), buoc = ['Đã ghi', 'Xác nhận', 'Đang làm', 'Chờ duyệt', 'Đạt'], toi = xongKp(x) ? 5 : t === 'choduyet' ? 3 : t === 'nhan' ? 2 : 1;
    let b = '<h3>' + esc(x.text) + '</h3><ol class="kp-buoc">' + buoc.map((s, i) => '<li class="' + (i < toi ? 'xong' : i === toi ? 'nay' : '') + '">' + s + '</li>').join('') + '</ol>';
    b += '<p class="phu" style="margin:0 0 8px"><b>' + esc(tenNv(x)) + '</b> · Hạn ' + esc(nhanHan(x.han)) + (x.hanGoc && x.hanGoc !== x.han ? ' (hạn đầu ' + esc(nhanHan(x.hanGoc)) + ')' : '') + (x.uuTien === 'gap' ? ' · Gấp' : '') + (x.lap ? ' · ' + LAP[x.lap] : '') + (x.traLai ? ' · trả lại ' + x.traLai + ' lần' : '') + '</p>';
    if (x.nguon) b += '<div class="kp-goc"><small>Tin nhắn Hương giao (người làm dán vào)</small>' + linkHoa(x.nguon) + '</div>';
    if (x.ketQua && (x.ketQua.link || x.ketQua.note)) b += '<div class="kp-goc"><small>Kết quả' + (x.baoXongLuc ? ' · báo xong ' + esc(gioLuc(x.baoXongLuc)) + (new Date(x.baoXongLuc) <= new Date(x.han) ? ', đúng hạn' : ', trễ hạn') : '') + '</small>' + (x.ketQua.link ? linkHoa(/^https?:\/\//.test(x.ketQua.link) ? x.ketQua.link : 'https://' + x.ketQua.link) + '\n' : '') + linkHoa(x.ketQua.note || '') + '</div>';
    if (x.xinDoi) b += '<div class="kp-goc vang"><small>Xin dời hạn sang ' + esc(nhanHan(x.xinDoi.han)) + '</small>' + esc(x.xinDoi.lyDo || '') + '</div>';
    let nut = '';
    if (t === 'choxn' || x.tt === 'choxn') nut += '<button class="nut-phu" data-kp-lam="xn">Xác nhận hạn ' + esc(nhanHan(x.han)) + '</button><button class="nut-chinh" data-kp-lam="sua">Sửa hạn rồi xác nhận</button>';
    if (x.xinDoi) nut += '<button class="nut-phu" data-kp-lam="doi-ok">Đồng ý dời hạn</button><button class="nut-chinh" data-kp-lam="doi-ko">Không đồng ý</button>';
    if (t === 'choduyet') nut += '<button class="nut-phu" data-kp-lam="dat">Đạt</button><button class="nut-chinh do" data-kp-lam="tra">Trả lại</button>';
    if (!xongKp(x) && t !== 'choxn') nut += '<button class="nut-chinh" data-kp-lam="sua">Sửa</button>';
    if (!xongKp(x)) nut += '<button class="nut-chinh do" data-kp-lam="xoa">Xoá</button>';
    b += nut ? '<div class="ns-nut vc-nut">' + nut + '</div>' : '';
    b += '<h4 class="vc-bl-dau">Trao đổi</h4>' + ((x.bl || []).map((c) => '<div class="ns-bl' + (c.ai === vaiToi() ? ' cua-minh' : '') + '"><b>' + esc(tenBl(c, x)) + '</b> <span class="phu">' + esc(gioLuc(c.at)) + '</span><div>' + linkHoa(c.text) + '</div></div>').join('') || '<p class="trong">Chưa có trao đổi.</p>');
    b += '<form id="kp-bl"><label class="truong">Nhận xét / trả lời (bắt buộc khi Trả lại)<textarea id="kp-bl-chu" maxlength="500"></textarea></label><p class="loi-hop" id="kp-bl-loi"></p><div class="ns-nut"><button class="nut-phu" type="submit">Gửi</button><button class="nut-chinh" type="button" data-dong>Đóng</button></div></form>';
    const ls = (x.lichSu || []).slice(-10).reverse();
    if (ls.length) b += '<details class="vc-xong kp-ls"><summary>Lịch sử (' + (x.lichSu || []).length + ')</summary>' + ls.map((l) => '<p><span class="phu">' + esc(gioLuc(l.at)) + '</span> ' + esc(l.text) + '</p>').join('') + '</details>';
    const h = hop(b);
    h.querySelector('[data-dong]').onclick = () => h.close();
    const loBl = () => h.querySelector('#kp-bl-chu').value.trim().slice(0, 500);
    const luu = (m) => { ghi(m); h.close(); veLai(); };
    h.querySelectorAll('[data-kp-lam]').forEach((nb) => nb.onclick = async () => {
      const k = nb.dataset.kpLam, now = new Date().toISOString(), m = Object.assign({}, x), loi = loBl();
      if (loi && k !== 'sua' && k !== 'xoa') m.bl = (x.bl || []).concat([{ ai: vaiToi(), text: loi, at: now }]);
      if (k !== 'sua' && k !== 'xoa') m.boi = tenMinh();
      if (k === 'xn') { m.tt = 'nhan'; m.xnLuc = now; m.hanGoc = x.han; themLs(m, tenMinh() + ' xác nhận hạn ' + nhanHan(x.han)); return luu(m); }
      if (k === 'sua') { hopGiaoKp(x); return; }
      if (k === 'xoa') { if (!(await NaiaHoi.hoi('Xoá việc này? Việc sẽ không còn trong KPI.', { nut: 'Xoá', nguy: true }))) return; xoa(x.id); h.close(); veLai(); return; }
      if (k === 'doi-ok') { m.han = x.xinDoi.han; m.soDoi = (Number(x.soDoi) || 0) + 1; m.xinDoi = null; themLs(m, tenMinh() + ' đồng ý dời hạn sang ' + nhanHan(m.han)); return luu(m); }
      if (k === 'doi-ko') { m.xinDoi = null; themLs(m, tenMinh() + ' không đồng ý dời hạn'); return luu(m); }
      if (k === 'dat') {
        m.tt = 'xong'; m.xongLuc = now; m.dungHan = !!x.baoXongLuc && new Date(x.baoXongLuc) <= new Date(x.han);
        themLs(m, tenMinh() + ' bấm Đạt' + (m.dungHan ? ' (đúng hạn)' : ' (trễ hạn)'));
        luu(m);
        if (x.lap) {   // việc lặp lại: tạo kỳ sau, đã xác nhận sẵn
          const han = lapTiep(x.han, x.lap);
          ghi(themLs(Object.assign({}, x, { id: uid(), han, hanGoc: han, tt: 'nhan', createdAt: now, xnLuc: now, tuXn: false, xinDoi: null, soDoi: 0, ketQua: null, baoXongLuc: '', traLai: 0, xongLuc: '', dungHan: false, bl: [], lichSu: [] }), 'Kỳ mới của việc lặp lại, hạn ' + nhanHan(han)));
          veLai();
        }
        return;
      }
      if (k === 'tra') {
        if (!loi) { h.querySelector('#kp-bl-loi').textContent = 'Viết lý do trả lại vào ô Nhận xét.'; h.querySelector('#kp-bl-chu').focus(); return; }
        m.tt = 'nhan'; m.traLai = (Number(x.traLai) || 0) + 1; themLs(m, tenMinh() + ' trả lại: ' + loi); return luu(m);
      }
    });
    h.querySelector('#kp-bl').onsubmit = (e) => {
      e.preventDefault(); const text = loBl(); if (!text) return;
      ghi(Object.assign({}, x, { bl: (x.bl || []).concat([{ ai: vaiToi(), text, at: new Date().toISOString() }]) })); hopKp(x.id); veLai();
    };
  }

  function gan(nd, ve) {
    veLai = ve;
    nd.querySelectorAll('[data-vc-mo]').forEach((b) => b.onclick = () => hopMo(b.dataset.vcMo));
    nd.querySelectorAll('[data-vc-tao]').forEach((b) => b.onclick = () => hopTao(b.dataset.vcTao));
    nd.querySelectorAll('[data-kp-mo]').forEach((b) => b.onclick = () => hopKp(b.dataset.kpMo));
    nd.querySelectorAll('[data-kp-giao]').forEach((b) => b.onclick = () => hopGiaoKp(null));
    nd.querySelectorAll('[data-kp-tab]').forEach((b) => b.onclick = () => { KP.tab = b.dataset.kpTab; ve(); });
    nd.querySelectorAll('[data-kp-thang]').forEach((b) => b.onclick = () => {
      const [y, m] = (KP.thang || bayGio().slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + Number(b.dataset.kpThang), 1);
      KP.thang = d.getFullYear() + '-' + pad(d.getMonth() + 1); ve();
    });
    nd.querySelectorAll('[data-vc-tb]').forEach((b) => b.onclick = async () => {
      if (b.dataset.vcTb === 'tat') await tatTb();
      else { b.disabled = true; b.textContent = 'Đang bật…'; await batTb(vaiToi()); }
      ve();
    });
    nd.querySelectorAll('[data-vc-dn]').forEach((b) => b.onclick = async () => {
      const k = b.dataset.vcDn;
      if (k === 'vao' || k === 'doi') dangNhap();   // 'doi': chọn tài khoản Google khác (thay tài khoản đang dùng)
      if (k === 'ra' && S.fb && await NaiaHoi.hoi('Đăng xuất tài khoản Google này?', { nut: 'Đăng xuất' })) S.fb.signOut(S.fb.auth);
      if (k === 'lai') { if (S.fb && S.fb.auth.currentUser) vao(S.fb.auth.currentUser); else { S.tt = 'chua'; mo(); } ve(); }
    });
  }
  window.addEventListener('storage', (e) => { if (!KET_NOI && e.key === KHOA_DEMO) { S.ds = docDemo(); capNhat(); } });
  // Cứ 1 phút vẽ lại nếu đang mở, để "Tới giờ" hiện đúng lúc.
  setInterval(() => { if (coKhung() && !document.querySelector('dialog[open]')) veLai(); }, 60e3);

  window.NaiaViec = { khungOwner, manAdmin, dongBaoAdmin, soCan, soChuaXem, daXem, gan, manKpi, manQl, soKpi };
})();
