/* Naia Retreat — chế độ Owner · tab Nhân sự (09/12/2026).
 * Owner xem / sửa lịch làm của nhân viên, duyệt nghỉ phép + đổi ca, gửi thông báo lên Bảng tin của app Lịch làm việc và Thông báo
 * (repo naia-lich-lam-viec) và xem ai đã bấm "Đã đọc".
 * BẢN DÙNG THỬ: đọc / ghi thẳng dữ liệu dùng thử của app Lịch (localStorage `naia-lich-demo-v1`, cùng tên miền
 * github.io nên dùng chung được trên cùng máy + trình duyệt). Khi app Lịch nối Firebase thì đổi phần KHO bên dưới.
 * Dữ liệu (giống app Lịch): teams {id,name,order,minStaff,color}; staff {id,name,teamId,active,order};
 * sched {'YYYY-MM': {staffId: {ngày: "HH:MM-HH:MM" | ca gãy nối "+" | "OFF", làm thay team khác thêm "@teamId"}}};
 * leaves / swaps (status cho | duyet | tuchoi); posts {byOwner, teams[], people[] (gửi riêng), needAck, reads{staffId: ISO}, pinned};
 * comments {target:'posts/<id>', byOwner}; notifs {to: staffId | 'mgr' | 'all'}; logs {byName, why, ym, n, changes}.
 */
(function () {
  'use strict';

  // ---------- KHO ----------
  // Có window.NAIA_FIREBASE (config.js) và không mở ?demo → Firestore dự án naia-van-hanh (dùng chung với app Lịch),
  // Owner đăng nhập Google; email phải nằm trong config/access.owners (Admin nhập ở Cài đặt của app Lịch).
  // Còn lại → bản dùng thử: localStorage `naia-lich-demo-v1` của app Lịch trên cùng trình duyệt.
  const KHOA = 'naia-lich-demo-v1';
  const LINK_LICH = 'https://thangminhnghiem.github.io/naia-lich-lam-viec/';
  const CFG = window.NAIA_FIREBASE, BAN_FB = '10.12.2';
  const KET_NOI = !!(CFG && CFG.projectId) && !/[?&]demo\b/.test(location.search);
  const DS = ['teams', 'staff', 'leaves', 'swaps', 'posts', 'comments'];
  const FS = { trangThai: 'chua', email: '', loi: '', d: null, fb: null, huy: [], thang: {} };
  const veNeuDangMo = () => { if (document.querySelector('[data-ns-man]')) veLai(); };
  async function moKho() {
    if (FS.trangThai !== 'chua') return;
    FS.trangThai = 'dang-tai';
    try {
      const u = 'https://www.gstatic.com/firebasejs/' + BAN_FB + '/';
      const [a, au, f] = await Promise.all([import(u + 'firebase-app.js'), import(u + 'firebase-auth.js'), import(u + 'firebase-firestore.js')]);
      const app = (a.getApps().find((x) => x.name === 'nhan-su')) || a.initializeApp(CFG, 'nhan-su');
      FS.fb = Object.assign({}, au, f, { auth: au.getAuth(app), db: f.getFirestore(app) });
    } catch (e) { FS.trangThai = 'loi'; FS.loi = 'Không tải được Firebase. Kiểm tra mạng rồi thử lại.'; veNeuDangMo(); return; }
    const fb = FS.fb;
    fb.onAuthStateChanged(fb.auth, vaoVoi);
  }
  async function vaoVoi(user) {
    const fb = FS.fb;
    {
      FS.huy.forEach((h) => h()); FS.huy = []; FS.thang = {}; FS.d = null;
      if (!user) { FS.trangThai = 'dang-xuat'; FS.email = ''; veNeuDangMo(); return; }
      FS.email = String(user.email || '').toLowerCase(); FS.trangThai = 'dang-tai'; veNeuDangMo();
      try {
        const s = await fb.getDoc(fb.doc(fb.db, 'config', 'access'));
        if (!s.exists() || !(s.data().owners || []).map((x) => String(x).toLowerCase()).includes(FS.email)) { FS.trangThai = 'khong-quyen'; veNeuDangMo(); return; }
      } catch (e) { FS.trangThai = e.code === 'permission-denied' ? 'khong-quyen' : 'loi'; FS.loi = 'Không đọc được dữ liệu (' + (e.code || e.message) + ').'; veNeuDangMo(); return; }
      FS.d = { teams: [], staff: [], leaves: [], swaps: [], posts: [], comments: [], notifs: [], logs: [], cfg: {}, sched: {} };
      const xong = new Set(), loi = (e) => { console.warn(e); FS.loi = 'Mất kết nối dữ liệu (' + (e.code || '') + ')'; veNeuDangMo(); };
      DS.forEach((c) => FS.huy.push(fb.onSnapshot(fb.collection(fb.db, c), (q) => {
        FS.d[c] = q.docs.map((x) => Object.assign({ id: x.id }, x.data())); xong.add(c);
        if (xong.size === DS.length) FS.trangThai = 'ok'; veNeuDangMo();
      }, loi)));
      FS.huy.push(fb.onSnapshot(fb.doc(fb.db, 'config', 'main'), (x) => { FS.d.cfg = x.exists() ? x.data() : {}; veNeuDangMo(); }, loi));
    }
  }
  // Lịch tháng: chỉ tải tháng đang cần (sched/{YYYY-MM} = {cells})
  function canThang(ym) {
    if (!KET_NOI || !FS.d || FS.thang[ym]) return;
    FS.thang[ym] = 1;
    FS.huy.push(FS.fb.onSnapshot(FS.fb.doc(FS.fb.db, 'sched', ym), (x) => { FS.d.sched[ym] = x.exists() ? (x.data().cells || {}) : {}; veNeuDangMo(); }, (e) => console.warn(e)));
  }
  const emailToi = () => KET_NOI ? FS.email : '';
  function doc() {
    if (KET_NOI) return FS.trangThai === 'ok' && FS.d && FS.d.staff.length ? FS.d : null;
    try { const d = JSON.parse(localStorage.getItem(KHOA) || 'null'); return d && Array.isArray(d.staff) && d.staff.length ? d : null; } catch (e) { return null; }
  }
  function luu(d) { try { localStorage.setItem(KHOA, JSON.stringify(d)); return true; } catch (e) { NaiaHoi.bao('Không lưu được trên máy này.'); return false; } }
  // Ghi lên Firestore phần đã đổi (so bản cũ với bản mới), hiện ngay trên máy, lỗi thì báo.
  function ghiFs(cu, moi) {
    const fb = FS.fb, viec = [], cat = (o) => { const x = Object.assign({}, o); delete x.id; return x; };
    DS.filter((c) => c !== 'teams' && c !== 'staff').forEach((c) => {
      const m = {}; (cu[c] || []).forEach((x) => { m[x.id] = JSON.stringify(x); });
      (moi[c] || []).forEach((x) => { if (m[x.id] !== JSON.stringify(x)) viec.push(fb.setDoc(fb.doc(fb.db, c, x.id), cat(x))); delete m[x.id]; });
      Object.keys(m).forEach((id) => viec.push(fb.deleteDoc(fb.doc(fb.db, c, id))));
    });
    ['notifs', 'logs'].forEach((c) => { const co = new Set((cu[c] || []).map((x) => x.id)); (moi[c] || []).forEach((x) => { if (!co.has(x.id)) viec.push(fb.setDoc(fb.doc(fb.db, c, x.id), cat(x))); }); });
    Object.keys(moi.sched || {}).forEach((ym) => { if (JSON.stringify((cu.sched || {})[ym] || {}) !== JSON.stringify(moi.sched[ym])) viec.push(fb.setDoc(fb.doc(fb.db, 'sched', ym), { cells: moi.sched[ym] })); });
    moi.notifs = []; moi.logs = [];
    FS.d = moi;
    Promise.all(viec).catch((e) => { console.warn(e); NaiaHoi.bao('Chưa lưu được lên máy chủ (' + (e.code || e.message) + '). Kiểm tra mạng rồi thử lại.'); });
  }
  function sua(fn) {
    const d = doc(); if (!d) return;
    const moi = JSON.parse(JSON.stringify(d));
    ['leaves', 'swaps', 'posts', 'comments', 'notifs', 'logs'].forEach((k) => { if (!Array.isArray(moi[k])) moi[k] = []; }); moi.sched = moi.sched || {};
    try { fn(moi); } catch (e) { if (e.message === 'chua-tai-thang') { NaiaHoi.bao('Lịch tháng này chưa tải xong. Chờ vài giây rồi thử lại.'); return; } throw e; }
    if (KET_NOI) ghiFs(d, moi); else luu(moi);
  }

  // ---------- tiện ích ngày giờ, ca ----------
  const pad = (n) => String(n).padStart(2, '0');
  const isoD = (t) => t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  const homNay = () => isoD(new Date());
  const congNgay = (s, k) => { const t = new Date(s + 'T00:00:00'); t.setDate(t.getDate() + k); return isoD(t); };
  const thangCua = (s) => s.slice(0, 7);
  const soNgay = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
  const thangLech = (ym, k) => isoD(new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + k, 1)).slice(0, 7);
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], THU_DAI = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
  const thuCua = (s) => new Date(s + 'T00:00:00').getDay();
  const ngayNgan = (s) => s.slice(8) + '/' + s.slice(5, 7);
  const ngayDai = (s) => THU_DAI[thuCua(s)] + ', ' + Number(s.slice(8)) + '/' + Number(s.slice(5, 7));
  const OFF = 'OFF';
  const bareCode = (s) => String(s || '').split('@')[0];
  const coverOf = (s) => { const i = String(s || '').indexOf('@'); return i < 0 ? '' : String(s).slice(i + 1); };
  const withCover = (code, team, home) => { const b = bareCode(code); return b && b !== OFF && team && team !== home ? b + '@' + team : b; };
  const effTeam = (p, c) => coverOf(c) || (p && p.teamId) || '';
  const parseShifts = (s) => (!s || s === OFF) ? [] : bareCode(s).split('+').map((x) => { const [a, b] = x.split('-'); return a && b ? { a, b } : null; }).filter(Boolean);
  const isWork = (s) => !!s && s !== OFF;
  const ngan = (t) => { const [h, m] = t.split(':'); return m === '00' ? String(+h) : +h + ':' + m; };
  const caNgan = (s) => s === OFF ? 'Nghỉ' : parseShifts(s).map((p) => ngan(p.a) + '–' + ngan(p.b)).join(', ');
  const caDai = (s) => !s ? 'chưa xếp' : s === OFF ? 'Nghỉ tuần' : parseShifts(s).map((p) => p.a + '–' + p.b).join(' và ');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const clip = (t, n) => '“' + String(t).slice(0, n || 80) + (String(t).length > (n || 80) ? '…' : '') + '”';
  const gioPhut = (iso) => { const t = new Date(iso); return isNaN(t) ? '' : pad(t.getHours()) + ':' + pad(t.getMinutes()) + ' ' + pad(t.getDate()) + '/' + pad(t.getMonth() + 1); };
  const ST = { cho: 'Chờ duyệt', duyet: 'Đã duyệt', tuchoi: 'Từ chối' };

  // ---------- đọc dữ liệu ----------
  const doi = (d) => [...(d.teams || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  // Cộng tác viên (staff.ctv, app Lịch) chỉ nhận việc: không có trong lịch, không nhận thông báo Bảng tin.
  const nguoi = (d) => (d.staff || []).filter((p) => p.active !== false && !p.ctv).sort((a, b) => {
    const ta = doi(d).findIndex((t) => t.id === a.teamId), tb = doi(d).findIndex((t) => t.id === b.teamId);
    return (ta < 0 ? 99 : ta) - (tb < 0 ? 99 : tb) || (a.order || 0) - (b.order || 0);
  });
  const ai = (d, id) => (d.staff || []).find((p) => p.id === id);
  const tenAi = (d, id) => (ai(d, id) || {}).name || '?';
  const doiCua = (d, id) => (d.teams || []).find((t) => t.id === id);
  const caNgay = (d, sid, s) => (canThang(thangCua(s)), 0) || (((d.sched || {})[thangCua(s)] || {})[sid] || {})[Number(s.slice(8))] || '';
  function phep(d) { const m = {}; (d.leaves || []).forEach((l) => { if (l.status !== 'duyet') return; for (let x = l.from; x <= l.to; x = congNgay(x, 1)) (m[l.staffId] || (m[l.staffId] = {}))[x] = l; }); return m; }
  const doiNguoi = (x) => (Array.isArray(x.teams) ? x.teams : []).filter(Boolean);
  // people [] = gửi riêng từng người (có thì bỏ qua teams); app Lịch chỉ cho người nhận + Admin thấy.
  const riengNguoi = (x) => (Array.isArray(x.people) ? x.people : []).filter(Boolean);
  const nguoiNhan = (d, x) => riengNguoi(x).length ? nguoi(d).filter((p) => riengNguoi(x).includes(p.id)) : nguoi(d).filter((p) => !doiNguoi(x).length || doiNguoi(x).includes(p.teamId));
  const daDoc = (x, sid) => (x.reads || {})[sid] || '';
  const choDuyet = (d) => (d.leaves || []).filter((l) => l.status === 'cho').length + (d.swaps || []).filter((w) => w.status === 'cho').length;
  function thieuNguoi(d, s) {
    const pm = phep(d);
    return doi(d).filter((t) => t.minStaff && nguoi(d).filter((p) => { const c = caNgay(d, p.id, s); return isWork(c) && !(pm[p.id] || {})[s] && effTeam(p, c) === t.id; }).length < t.minStaff);
  }

  // ---------- ghi: thông báo, lịch sử, sửa ca ----------
  function baoTin(d, to, text, view) {
    d.notifs.unshift({ id: uid('n'), to, text, view: view || '', createdAt: new Date().toISOString(), by: 'owner' });
    if (d.notifs.length > 150) d.notifs.length = 150;
  }
  function ghiLichSu(d, ym, changes, why) {
    if (!changes.length) return;
    d.logs.push({ id: uid('h'), at: new Date().toISOString(), by: '', byName: 'Hương', byEmail: emailToi(), ym, why: why || 'sua', n: changes.length, changes: changes.slice(0, 120) });
    if (d.logs.length > 200) d.logs.splice(0, d.logs.length - 200);
  }
  function datCa(d, sid, s, code) {
    const ym = thangCua(s), day = Number(s.slice(8));
    if (KET_NOI && !Object.prototype.hasOwnProperty.call(d.sched, ym)) throw new Error('chua-tai-thang');
    const th = d.sched[ym] || (d.sched[ym] = {}), r = th[sid] || (th[sid] = {});
    const cu = r[day] || '';
    if (code) r[day] = code; else delete r[day];
    return cu === (code || '') ? null : { s: sid, d: day, f: cu, t: code || '' };
  }
  const nhanCa = (c) => !c ? 'chưa xếp' : c === OFF ? 'Nghỉ tuần' : caDai(c);

  // ---------- trạng thái màn ----------
  const UI = { tab: 'nay', ngay: homNay(), thang: thangCua(homNay()), doi: '', moTin: {} };

  function html() { return '<div data-ns-man>' + html2() + '</div>'; }
  function html2() {
    if (KET_NOI) {
      moKho();
      const t = FS.trangThai, khung = (tieuDe, chu, nut) => '<div class="o-khung ns-dn"><h3>' + tieuDe + '</h3><p>' + chu + '</p>' + (nut || '') + '</div>';
      if (t === 'chua' || t === 'dang-tai') return khung('Đang tải…', 'Đang mở dữ liệu nhân sự.');
      if (t === 'loi') return khung('Chưa mở được dữ liệu', esc(FS.loi), '<button class="nut-phu" data-ns-dn="lai">Thử lại</button>');
      if (t === 'dang-xuat') return khung('Đăng nhập tài khoản Hương', 'Tab Nhân sự dùng chung dữ liệu với app Lịch làm việc và Thông báo. Đăng nhập Google bằng email Hương một lần, máy sẽ nhớ cho lần sau.', '<button class="nut-phu ns-dn-nut" data-ns-dn="vao">Đăng nhập bằng Google</button>');
      if (t === 'khong-quyen') return khung('Email này chưa có quyền Hương', 'Bạn đang đăng nhập bằng <b>' + esc(FS.email) + '</b>. Nhờ Admin mở app Lịch làm việc và Thông báo → Nhân sự → Cài đặt → điền đúng email này vào ô "Email của Hương", rồi bấm Thử lại.',
        '<div class="ns-nut"><button class="nut-phu" data-ns-dn="lai">Thử lại</button><button class="nut-chinh" data-ns-dn="ra">Đổi tài khoản</button></div>');
      if (FS.d && !FS.d.staff.length) return khung('Chưa có nhân viên', 'App Lịch làm việc chưa có danh sách nhân viên. Admin thêm nhân viên trong app Lịch trước.', '<button class="nut-phu" data-ns-dn="lai">Thử lại</button>');
    }
    const d = doc();
    if (!d) {
      return '<div class="o-khung"><h3>Chưa có dữ liệu lịch làm việc trên máy này</h3>' +
        '<p>Đây là bản dùng thử: tab Nhân sự lấy dữ liệu của app Lịch làm việc và Thông báo trên cùng máy và cùng trình duyệt. Hãy mở app Lịch một lần trên máy này rồi quay lại.</p>' +
        '<p><a class="nut-phu" style="display:inline-block;text-decoration:none;line-height:24px" href="' + LINK_LICH + '" target="_blank" rel="noopener">Mở app Lịch làm việc và Thông báo' + NaiaIc.phai + '</a></p>' +
        '<p class="phu">Khi app Lịch nối Firebase, Hương xem được lịch thật ở mọi máy.</p></div>';
    }
    const cd = choDuyet(d), tin = (d.posts || []).filter((x) => x.byOwner).length;
    const seg = [['nay', 'Theo ngày'], ['thang', 'Tháng'], ['yc', 'Yêu cầu' + (cd ? ' (' + cd + ')' : '')], ['tb', 'Thông báo']];
    let h = '<div class="phan-doan ns-seg">' + seg.map((x) => '<button data-ns-tab="' + x[0] + '"' + (UI.tab === x[0] ? ' class="chon"' : '') + '>' + x[1] + '</button>').join('') + '</div>';
    h += UI.tab === 'nay' ? veNgay(d) : UI.tab === 'thang' ? veThang(d) : UI.tab === 'yc' ? veYeuCau(d) : veThongBao(d);
    h += KET_NOI ? '<p class="phu ns-demo">Đăng nhập: ' + esc(FS.email) + ' · <button class="nut-lien" data-ns-dn="ra">Đăng xuất</button></p>' : '<p class="phu ns-demo">Bản dùng thử: dữ liệu lấy từ app Lịch làm việc và Thông báo trên máy này' + (tin ? '' : '') + '.</p>';
    return h;
  }

  // ---------- Theo ngày ----------
  function veNgay(d) {
    const s = UI.ngay, pm = phep(d), ds = nguoi(d);
    let h = '<div class="ns-ngay"><button class="nut-tron" data-ns-ngay="-1" aria-label="Ngày trước">' + NaiaIc.trai + '</button><div><b>' + (s === homNay() ? 'Hôm nay · ' : s === congNgay(homNay(), 1) ? 'Ngày mai · ' : '') + esc(ngayDai(s)) + '</b>' +
      (s !== homNay() ? '<button class="nut-lien" data-ns-ngay="0">Về hôm nay</button>' : '') + '</div><button class="nut-tron" data-ns-ngay="1" aria-label="Ngày sau">' + NaiaIc.phai + '</button></div>';
    const the = doi(d).map((t) => {
      const lam = ds.filter((p) => { const c = caNgay(d, p.id, s); return isWork(c) && !(pm[p.id] || {})[s] && effTeam(p, c) === t.id; })
        .sort((a, b) => (parseShifts(caNgay(d, a.id, s))[0] || {}).a.localeCompare((parseShifts(caNgay(d, b.id, s))[0] || {}).a));
      const nha = ds.filter((p) => p.teamId === t.id);
      const nghiPhep = nha.filter((p) => (pm[p.id] || {})[s]), nghiTuan = nha.filter((p) => !(pm[p.id] || {})[s] && caNgay(d, p.id, s) === OFF);
      const chuaXep = nha.filter((p) => !(pm[p.id] || {})[s] && !caNgay(d, p.id, s)), diThay = nha.filter((p) => { const c = caNgay(d, p.id, s); return isWork(c) && coverOf(c) && coverOf(c) !== t.id && !(pm[p.id] || {})[s]; });
      const thieu = t.minStaff && lam.length < t.minStaff;
      let b = '<div class="o-khung ns-doi' + (thieu ? ' thieu' : '') + '"><div class="ns-doi-dau"><i style="background:' + esc(t.color || '#888') + '"></i><b>' + esc(t.name) + '</b><span>' + lam.length + (t.minStaff ? '/' + t.minStaff : '') + ' người' + (thieu ? ' · thiếu ' + (t.minStaff - lam.length) : '') + '</span></div>';
      b += lam.length ? lam.map((p) => { const c = caNgay(d, p.id, s); return '<button class="ns-dong" data-ns-o="' + esc(p.id) + '|' + s + '"><b>' + esc(p.name) + '</b>' + (p.teamId !== t.id ? '<span class="chip ns-thay">Làm thay</span>' : '') + '<span class="ns-gio">' + esc(caNgan(c)) + '</span></button>'; }).join('') : '<p class="trong">Không ai làm.</p>';
      const phu = [nghiPhep.length ? 'Nghỉ phép: ' + nghiPhep.map((p) => esc(p.name)).join(', ') : '', nghiTuan.length ? 'Nghỉ tuần: ' + nghiTuan.map((p) => esc(p.name)).join(', ') : '',
        diThay.length ? 'Đi làm thay team khác: ' + diThay.map((p) => esc(p.name) + ' (' + esc((doiCua(d, coverOf(caNgay(d, p.id, s))) || {}).name || '') + ')').join(', ') : '',
        chuaXep.length ? 'Chưa xếp ca: ' + chuaXep.map((p) => '<button class="nut-lien" data-ns-o="' + esc(p.id) + '|' + s + '">' + esc(p.name) + '</button>').join(' ') : ''].filter(Boolean);
      if (phu.length) b += '<div class="ns-phu">' + phu.join('<br>') + '</div>';
      return { thieu, b: b + '</div>' };
    });
    return h + the.filter((x) => x.thieu).map((x) => x.b).join('') + the.filter((x) => !x.thieu).map((x) => x.b).join('');
  }

  // ---------- Tháng ----------
  function veThang(d) {
    const ym = UI.thang, n = soNgay(ym), pm = phep(d), hn = homNay();
    let h = '<div class="ns-ngay"><button class="nut-tron" data-ns-thang="-1" aria-label="Tháng trước">' + NaiaIc.trai + '</button><div><b>Tháng ' + Number(ym.slice(5)) + '/' + ym.slice(0, 4) + '</b></div><button class="nut-tron" data-ns-thang="1" aria-label="Tháng sau">' + NaiaIc.phai + '</button></div>';
    h += '<div class="loc-bl">' + [['', 'Tất cả']].concat(doi(d).map((t) => [t.id, t.name])).map((x) => '<button data-ns-doi="' + esc(x[0]) + '"' + (UI.doi === x[0] ? ' class="chon"' : '') + '>' + esc(x[1]) + '</button>').join('') + '</div>';
    const ds = nguoi(d).filter((p) => !UI.doi || p.teamId === UI.doi);
    let tb = '<thead><tr><th class="ns-ten">Tên</th>';
    for (let i = 1; i <= n; i++) { const s = ym + '-' + pad(i); tb += '<th class="' + (s === hn ? 'nay' : '') + (thuCua(s) === 0 ? ' cn' : '') + '">' + THU[thuCua(s)] + '<br>' + i + '</th>'; }
    tb += '</tr></thead><tbody>';
    ds.forEach((p) => {
      tb += '<tr><th class="ns-ten"><b>' + esc(p.name) + '</b><small>' + esc((doiCua(d, p.teamId) || {}).name || '') + '</small></th>';
      for (let i = 1; i <= n; i++) {
        const s = ym + '-' + pad(i), c = caNgay(d, p.id, s), lv = (pm[p.id] || {})[s];
        const chu = lv ? 'Phép' : c === OFF ? 'Nghỉ' : isWork(c) ? parseShifts(c).map((r) => '<span>' + ngan(r.a) + '-' + ngan(r.b) + '</span>').join('') : '';
        tb += '<td class="' + (lv ? 'phep' : c === OFF ? 'off' : isWork(c) ? 'lam' : '') + (coverOf(c) ? ' thay' : '') + (s === hn ? ' nay' : '') + '" data-ns-o="' + esc(p.id) + '|' + s + '">' + chu + '</td>';
      }
      tb += '</tr>';
    });
    h += '<div class="ns-bang-boc" tabindex="0" role="region" aria-label="Bảng lịch tháng"><table class="ns-bang">' + tb + '</tbody></table></div>';
    const thieu = []; for (let i = 1; i <= n; i++) { const s = ym + '-' + pad(i); if (s < hn || s > congNgay(hn, 6)) continue; const t = thieuNguoi(d, s); if (t.length) thieu.push(ngayNgan(s) + ' ' + t.map((x) => x.name).join(', ')); }
    if (thieu.length) h += '<div class="o-khung ns-canh"><b>Thiếu người trong 7 ngày tới</b>' + thieu.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>';
    return h + '<p class="phu">Bấm vào một ô để sửa ca. Ô viền cam là làm thay team khác.</p>';
  }

  // ---------- Yêu cầu: nghỉ phép + đổi ca ----------
  function veYeuCau(d) {
    const lv = (d.leaves || []).filter((l) => l.status === 'cho').sort((a, b) => String(a.from).localeCompare(String(b.from)));
    const sw = (d.swaps || []).filter((w) => w.status === 'cho');
    let h = '<h2 class="nhom" style="margin-top:4px">Nghỉ phép chờ duyệt (' + lv.length + ')</h2>';
    h += lv.length ? lv.map((l) => '<div class="o-khung"><b>' + esc(tenAi(d, l.staffId)) + '</b> · ' + esc((doiCua(d, (ai(d, l.staffId) || {}).teamId) || {}).name || '') +
      '<p>' + esc(l.type || 'Nghỉ') + ': ' + esc(ngayNgan(l.from)) + (l.to !== l.from ? ' – ' + esc(ngayNgan(l.to)) : '') + '</p>' + (l.reason ? '<p class="phu">“' + esc(l.reason) + '”</p>' : '') +
      '<div class="ns-nut"><button class="nut-phu" data-ns-duyet="leaves|' + esc(l.id) + '">Duyệt</button><button class="nut-chinh ns-nguy" data-ns-tuchoi="leaves|' + esc(l.id) + '">Từ chối</button></div></div>').join('') : '<p class="trong">Không có đơn nào.</p>';
    h += '<h2 class="nhom">Đổi ca chờ xác nhận (' + sw.length + ')</h2>';
    h += sw.length ? sw.map((w) => {
      const pa = ai(d, w.a), pb = ai(d, w.b), khac = pa && pb && pa.teamId !== pb.teamId;
      const dong = (s) => esc(ngayNgan(s)) + ': ' + esc(tenAi(d, w.a)) + ' ' + esc(caDai(caNgay(d, w.a, s))) + ' và ' + esc(tenAi(d, w.b)) + ' ' + esc(caDai(caNgay(d, w.b, s)));
      return '<div class="o-khung"><b>' + esc(tenAi(d, w.a)) + ' và ' + esc(tenAi(d, w.b)) + '</b><p>' + dong(w.da) + (w.db && w.db !== w.da ? '<br>' + dong(w.db) : '') + '</p>' +
        (khac ? '<p class="ns-cam">Khác team: ' + esc((doiCua(d, pa.teamId) || {}).name || '') + ' và ' + esc((doiCua(d, pb.teamId) || {}).name || '') + '</p>' : '') + (w.reason ? '<p class="phu">“' + esc(w.reason) + '”</p>' : '') +
        '<div class="ns-nut"><button class="nut-phu" data-ns-duyet="swaps|' + esc(w.id) + '">Xác nhận đổi</button><button class="nut-chinh ns-nguy" data-ns-tuchoi="swaps|' + esc(w.id) + '">Từ chối</button></div></div>';
    }).join('') : '<p class="trong">Không có yêu cầu nào.</p>';
    return h;
  }

  // ---------- Thông báo của Owner ----------
  function veThongBao(d) {
    const ds = (d.posts || []).filter((x) => x.byOwner).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    let h = '<button class="nut-phu ns-viet" data-ns-viet="1">' + NaiaIc.them + 'Gửi thông báo</button>';
    h += '<h2 class="nhom">Đã gửi (' + ds.length + ')</h2>';
    if (!ds.length) return h + '<p class="trong">Chưa gửi thông báo nào. Thông báo hiện trên Bảng tin của app Lịch làm việc và Thông báo.</p>';
    return h + ds.map((x) => {
      const nn = nguoiNhan(d, x), doc_ = nn.filter((p) => daDoc(x, p.id)), chua = nn.filter((p) => !daDoc(x, p.id));
      const tg = riengNguoi(x).length ? ['riêng ' + riengNguoi(x).map((i) => tenAi(d, i)).join(', ')] : doiNguoi(x).map((i) => (doiCua(d, i) || {}).name).filter(Boolean);
      const bl = (d.comments || []).filter((c) => c.target === 'posts/' + x.id).length;
      const nhacGan = x.nhacLuc && Date.now() - new Date(x.nhacLuc) < 3600e3;
      let b = '<div class="o-khung ns-tin' + (x.pinned ? ' ghim' : '') + '">' + (x.pinned ? '<div class="ns-ghim">Đã ghim</div>' : '') +
        '<div class="ns-tin-chu">' + esc(x.text) + '</div><p class="phu">Gửi ' + esc(tg.length ? tg.join(', ') : 'Tất cả') + ' · ' + esc(gioPhut(x.createdAt)) + '</p>';
      if (x.needAck) {
        b += '<div class="ns-doc"><div class="ns-doc-dau"><b>Đã đọc ' + doc_.length + '/' + nn.length + '</b>' + (chua.length ? '<button class="nut-lien" data-ns-mo="' + esc(x.id) + '">' + (UI.moTin[x.id] ? 'Ẩn' : 'Ai chưa đọc?') + '</button>' : '<span class="ns-ok">' + NaiaIc.dung + 'Mọi người đã đọc</span>') + '</div>' +
          '<i class="tien-do-chu"><i style="width:' + (nn.length ? Math.round(100 * doc_.length / nn.length) : 0) + '%"></i></i>';
        if (UI.moTin[x.id] && chua.length) {
          b += '<div class="ns-chua">' + doi(d).map((t) => { const p = chua.filter((q) => q.teamId === t.id); return p.length ? '<div><b>' + esc(t.name) + ':</b> ' + p.map((q) => esc(q.name)).join(', ') + '</div>' : ''; }).join('') + '</div>';
          if (doc_.length) b += '<div class="ns-chua phu">Đã đọc: ' + doc_.map((p) => esc(p.name) + ' ' + esc(gioPhut(daDoc(x, p.id)).slice(0, 5))).join(', ') + '</div>';
        }
        if (chua.length) b += '<button class="nut-chinh ns-nhac" data-ns-nhac="' + esc(x.id) + '"' + (nhacGan ? ' disabled' : '') + '>' + (nhacGan ? 'Đã nhắc lúc ' + esc(gioPhut(x.nhacLuc).slice(0, 5)) : 'Nhắc ' + chua.length + ' người chưa đọc') + '</button>';
        b += '</div>';
      }
      b += '<div class="ns-nut"><button class="nut-chinh" data-ns-bl="' + esc(x.id) + '">Bình luận' + (bl ? ' (' + bl + ')' : '') + '</button><button class="nut-chinh" data-ns-ghim="' + esc(x.id) + '">' + (x.pinned ? 'Bỏ ghim' : 'Ghim') + '</button><button class="nut-chinh ns-nguy" data-ns-xoa="' + esc(x.id) + '">Xoá</button></div>';
      return b + '</div>';
    }).join('');
  }

  // ---------- hộp thoại ----------
  function hop(noiDung) {
    let h = document.getElementById('hop-ns');
    if (!h) { h = document.createElement('dialog'); h.id = 'hop-ns'; h.className = 'hop'; document.body.appendChild(h); h.addEventListener('click', (e) => { if (e.target === h) h.close(); }); }
    h.innerHTML = noiDung; if (!h.open) h.showModal(); return h;
  }
  function hopSuaCa(sid, s) {
    const d = doc(); if (!d) return; const p = ai(d, sid); if (!p) return;
    const c = caNgay(d, sid, s), rs = parseShifts(c), presets = ((d.cfg || {}).presets || ['08:00-16:00', '14:00-22:00']);
    const lv = (phep(d)[sid] || {})[s];
    const h = hop('<h3>' + esc(p.name) + ' · ' + esc(ngayDai(s)) + '</h3>' +
      '<p class="phu" style="margin:-8px 0 16px">Hiện tại: ' + esc(nhanCa(c)) + (coverOf(c) ? ' (làm thay ' + esc((doiCua(d, coverOf(c)) || {}).name || '') + ')' : '') + (lv ? ' · đang nghỉ phép (' + esc(lv.type || '') + ')' : '') + '</p>' +
      '<div class="ns-mau">' + presets.map((x) => '<button type="button" class="nut-chinh" data-mau="' + esc(x) + '">' + esc(caNgan(x)) + '</button>').join('') + '<button type="button" class="nut-chinh" data-mau="OFF">Nghỉ tuần</button></div>' +
      '<form id="ns-form-ca"><div class="hai-cot"><label class="truong">Giờ vào<input type="time" id="ns-a1" value="' + esc((rs[0] || {}).a || '') + '"></label><label class="truong">Giờ ra<input type="time" id="ns-b1" value="' + esc((rs[0] || {}).b || '') + '"></label></div>' +
      '<details class="ns-gay"' + (rs[1] ? ' open' : '') + '><summary>Ca gãy (thêm khoảng giờ thứ 2)</summary><div class="hai-cot"><label class="truong">Vào lại<input type="time" id="ns-a2" value="' + esc((rs[1] || {}).a || '') + '"></label><label class="truong">Ra<input type="time" id="ns-b2" value="' + esc((rs[1] || {}).b || '') + '"></label></div></details>' +
      '<label class="truong">Làm ở team<select id="ns-doi">' + doi(d).map((t) => '<option value="' + esc(t.id) + '"' + (t.id === effTeam(p, c) ? ' selected' : '') + '>' + esc(t.name) + (t.id === p.teamId ? ' (team của mình)' : '') + '</option>').join('') + '</select></label>' +
      '<p class="loi-hop" id="ns-loi"></p><div class="ns-nut"><button class="nut-phu" type="submit">Lưu</button><button class="nut-chinh" type="button" data-xoa-ca>Xoá ca</button><button class="nut-chinh" type="button" data-dong>Huỷ</button></div></form>');
    const ghi = (code) => {
      sua((dd) => {
        const ch = datCa(dd, sid, s, code); if (!ch) return;
        ghiLichSu(dd, thangCua(s), [ch], 'sua');
        const txt = THU[thuCua(s)] + ' ' + ngayNgan(s) + ': ' + nhanCa(ch.f) + ' → ' + nhanCa(ch.t);
        baoTin(dd, sid, 'Hương đã sửa lịch làm của bạn: ' + txt + '.', 'toi');
        baoTin(dd, 'mgr', 'Hương đã sửa ca của ' + p.name + ': ' + txt + '.', 'lich');
      });
      h.close(); veLai();
    };
    h.querySelectorAll('[data-mau]').forEach((b) => b.onclick = () => { const m = b.dataset.mau; if (m === OFF) { ghi(OFF); return; } const r = parseShifts(m); h.querySelector('#ns-a1').value = r[0].a; h.querySelector('#ns-b1').value = r[0].b; h.querySelector('#ns-a2').value = r[1] ? r[1].a : ''; h.querySelector('#ns-b2').value = r[1] ? r[1].b : ''; if (r[1]) h.querySelector('.ns-gay').open = true; });
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('[data-xoa-ca]').onclick = () => ghi('');
    h.querySelector('#ns-form-ca').onsubmit = (e) => {
      e.preventDefault();
      const v = (id) => h.querySelector(id).value, loi = (m) => { h.querySelector('#ns-loi').textContent = m; };
      const r = [[v('#ns-a1'), v('#ns-b1')], [v('#ns-a2'), v('#ns-b2')]].filter((x) => x[0] || x[1]);
      if (!r.length) return loi('Chọn giờ vào và giờ ra, hoặc bấm một ca có sẵn.');
      if (r.some((x) => !x[0] || !x[1])) return loi('Điền đủ giờ vào và giờ ra.');
      if (r.some((x) => x[0] === x[1])) return loi('Giờ vào và giờ ra phải khác nhau.');
      r.sort((x, y) => x[0].localeCompare(y[0]));
      if (r[1] && r[0][1] > r[0][0] && r[1][0] < r[0][1]) return loi('Hai khoảng giờ bị chồng nhau.');
      ghi(withCover(r.map((x) => x[0] + '-' + x[1]).join('+'), v('#ns-doi'), p.teamId));
    };
  }
  function hopTuChoi(col, id) {
    const d = doc(); if (!d) return; const x = (d[col] || []).find((o) => o.id === id); if (!x) return;
    const ve = col === 'leaves' ? 'đơn nghỉ ' + ngayNgan(x.from) + (x.to !== x.from ? '–' + ngayNgan(x.to) : '') + ' của ' + tenAi(d, x.staffId) : 'yêu cầu đổi ca ' + tenAi(d, x.a) + ' và ' + tenAi(d, x.b);
    const h = hop('<h3>Từ chối</h3><p class="phu" style="margin:-8px 0 16px">Từ chối ' + esc(ve) + '. Người gửi nhận thông báo kèm lý do.</p><form id="ns-form-tc"><label class="truong">Lý do (bắt buộc)<textarea id="ns-ly-do" maxlength="300" required></textarea></label><p class="loi-hop" id="ns-loi"></p>' +
      '<div class="ns-nut"><button class="nut-phu ns-do" type="submit">Từ chối</button><button class="nut-chinh" type="button" data-dong>Huỷ</button></div></form>');
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('#ns-form-tc').onsubmit = (e) => {
      e.preventDefault(); const note = h.querySelector('#ns-ly-do').value.trim(); if (note.length < 3) { h.querySelector('#ns-loi').textContent = 'Hãy ghi lý do từ chối.'; return; }
      sua((dd) => {
        const o = dd[col].find((q) => q.id === id); if (!o || o.status !== 'cho') return;
        Object.assign(o, { status: 'tuchoi', note, decidedAt: new Date().toISOString(), decidedBy: 'Hương' });
        if (col === 'leaves') baoTin(dd, o.staffId, 'Đơn nghỉ ' + ngayNgan(o.from) + (o.to !== o.from ? '–' + ngayNgan(o.to) : '') + ' của bạn bị từ chối. Lý do: ' + note, 'nghi');
        else { const m = 'Yêu cầu đổi ca ' + tenAi(dd, o.a) + ' và ' + tenAi(dd, o.b) + ' (' + ngayNgan(o.da) + ') bị từ chối. Lý do: ' + note; baoTin(dd, o.a, m, 'doica'); baoTin(dd, o.b, m, 'doica'); }
        baoTin(dd, 'mgr', 'Hương đã từ chối ' + ve + '.', col === 'leaves' ? 'nghi' : 'doica');
      });
      h.close(); veLai();
    };
  }
  function duyet(col, id) {
    sua((d) => {
      const o = d[col].find((q) => q.id === id); if (!o || o.status !== 'cho') return;
      if (col === 'leaves') {
        Object.assign(o, { status: 'duyet', decidedAt: new Date().toISOString(), decidedBy: 'Hương' });
        const r = ngayNgan(o.from) + (o.to !== o.from ? '–' + ngayNgan(o.to) : '');
        baoTin(d, o.staffId, 'Đơn nghỉ ' + r + ' của bạn đã được duyệt.', 'nghi');
        baoTin(d, 'mgr', 'Hương đã duyệt đơn nghỉ ' + r + ' của ' + tenAi(d, o.staffId) + '.', 'nghi');
      } else {
        // Đổi ca: hoán đổi ô của 2 người; khác team thì người nhận ca làm ở team của chủ ca cũ (giống app Lịch)
        const pa = ai(d, o.a), pb = ai(d, o.b), ch = {};
        [o.da].concat(o.db && o.db !== o.da ? [o.db] : []).forEach((s) => {
          const ca0 = caNgay(d, o.a, s), cb0 = caNgay(d, o.b, s);
          const ca = pa && pb ? withCover(ca0, effTeam(pa, ca0), pb.teamId) : ca0, cb = pa && pb ? withCover(cb0, effTeam(pb, cb0), pa.teamId) : cb0;
          [datCa(d, o.a, s, cb), datCa(d, o.b, s, ca)].filter(Boolean).forEach((c) => (ch[thangCua(s)] || (ch[thangCua(s)] = [])).push(c));
        });
        Object.keys(ch).forEach((ym) => ghiLichSu(d, ym, ch[ym], 'doica'));
        Object.assign(o, { status: 'duyet', decidedAt: new Date().toISOString(), decidedBy: 'Hương' });
        const m = 'Đổi ca ' + tenAi(d, o.a) + ' và ' + tenAi(d, o.b) + ' (' + ngayNgan(o.da) + (o.db && o.db !== o.da ? ', ' + ngayNgan(o.db) : '') + ') đã được xác nhận. Lịch đã cập nhật.';
        baoTin(d, o.a, m, 'toi'); baoTin(d, o.b, m, 'toi'); baoTin(d, 'mgr', 'Hương đã xác nhận: ' + m, 'doica');
      }
    });
    veLai();
  }
  function hopViet() {
    const d = doc(); if (!d) return;
    const h = hop('<h3>Gửi thông báo cho nhân viên</h3><form id="ns-form-tb"><label class="truong">Nội dung<textarea id="ns-tb-chu" maxlength="1000" required placeholder="Ví dụ: Thứ Bảy này cả nhà họp lúc 15:00 ở sảnh."></textarea></label>' +
      '<div class="truong">Gửi cho<div class="phan-doan ns-seg ns-kieu"><button type="button" data-kieu="team" class="chon">Theo team</button><button type="button" data-kieu="nguoi">Chọn người</button></div>' +
      '<div class="loc-bl ns-nhan" data-o="team"><button type="button" data-nhan="" class="chon">Tất cả</button>' + doi(d).map((t) => '<button type="button" data-nhan="' + esc(t.id) + '">' + esc(t.name) + '</button>').join('') + '</div>' +
      '<div class="ns-chon-nguoi" data-o="nguoi" hidden><p class="phu">Chỉ người được chọn (và Admin) thấy thông báo này.</p>' + doi(d).map((t) => { const ps = nguoi(d).filter((p) => p.teamId === t.id); return ps.length ? '<div class="ns-nhom-nguoi"><b>' + esc(t.name) + '</b><div class="loc-bl ns-nhan">' + ps.map((p) => '<button type="button" data-nguoi="' + esc(p.id) + '">' + esc(p.name) + '</button>').join('') + '</div></div>' : ''; }).join('') + '</div></div>' +
      '<label class="ns-chon"><input type="checkbox" id="ns-tb-doc" checked> Nhân viên phải bấm “Đã đọc”</label><label class="ns-chon"><input type="checkbox" id="ns-tb-ghim"> Ghim lên đầu Bảng tin</label>' +
      '<p class="loi-hop" id="ns-loi"></p><div class="ns-nut"><button class="nut-phu" type="submit">Gửi</button><button class="nut-chinh" type="button" data-dong>Huỷ</button></div></form>');
    const chon = new Set(), chonNguoi = new Set(); let kieu = 'team';
    const veChon = () => h.querySelectorAll('[data-nhan]').forEach((b) => b.classList.toggle('chon', b.dataset.nhan ? chon.has(b.dataset.nhan) : !chon.size));
    h.querySelectorAll('[data-nhan]').forEach((b) => b.onclick = () => { const k = b.dataset.nhan; if (!k) chon.clear(); else if (chon.has(k)) chon.delete(k); else chon.add(k); veChon(); });
    h.querySelectorAll('[data-nguoi]').forEach((b) => b.onclick = () => { const k = b.dataset.nguoi; if (chonNguoi.has(k)) chonNguoi.delete(k); else chonNguoi.add(k); b.classList.toggle('chon', chonNguoi.has(k)); });
    h.querySelectorAll('[data-kieu]').forEach((b) => b.onclick = () => {
      kieu = b.dataset.kieu; h.querySelectorAll('[data-kieu]').forEach((x) => x.classList.toggle('chon', x === b));
      h.querySelectorAll('[data-o]').forEach((o) => { o.hidden = o.dataset.o !== kieu; });
    });
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('#ns-form-tb').onsubmit = (e) => {
      e.preventDefault(); const text = h.querySelector('#ns-tb-chu').value.trim(); if (!text) { h.querySelector('#ns-loi').textContent = 'Hãy viết nội dung.'; return; }
      const rieng = kieu === 'nguoi';
      if (rieng && !chonNguoi.size) { h.querySelector('#ns-loi').textContent = 'Hãy chọn ít nhất 1 người.'; return; }
      sua((dd) => {
        const x = { id: uid('p'), text: text.slice(0, 1000), by: '', byEmail: emailToi(), byMgr: false, byOwner: true, teams: rieng ? [] : [...chon], people: rieng ? [...chonNguoi] : [], needAck: h.querySelector('#ns-tb-doc').checked, reads: {}, pinned: h.querySelector('#ns-tb-ghim').checked, createdAt: new Date().toISOString() };
        dd.posts.push(x);
        const m = 'Hương gửi ' + (rieng ? 'riêng bạn' : 'thông báo') + ': ' + clip(text) + (x.needAck ? ' Hãy mở Bảng tin và bấm “Đã đọc”.' : '');
        if (!rieng && !chon.size) baoTin(dd, 'all', m, 'tin'); else nguoiNhan(dd, x).forEach((p) => baoTin(dd, p.id, m, 'tin'));
      });
      h.close(); UI.tab = 'tb'; veLai();
    };
  }
  function hopBinhLuan(id) {
    const d = doc(); if (!d) return; const x = (d.posts || []).find((o) => o.id === id); if (!x) return;
    const ds = (d.comments || []).filter((c) => c.target === 'posts/' + id).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
    const h = hop('<h3>Bình luận</h3><p class="phu" style="margin:-8px 0 16px">' + esc(clip(x.text, 120)) + '</p>' +
      (ds.length ? ds.map((c) => '<div class="ns-bl' + (c.byOwner ? ' cua-minh' : '') + '"><b>' + esc(c.byOwner ? 'Hương' : tenAi(d, c.by) === '?' ? 'Admin' : tenAi(d, c.by)) + '</b> <span class="phu">' + esc(gioPhut(c.createdAt)) + '</span><div>' + esc(c.text) + '</div></div>').join('') : '<p class="trong">Chưa có bình luận.</p>') +
      '<form id="ns-form-bl"><label class="truong">Trả lời<textarea id="ns-bl-chu" maxlength="500"></textarea></label><div class="ns-nut"><button class="nut-phu" type="submit">Gửi</button><button class="nut-chinh" type="button" data-dong>Đóng</button></div></form>');
    h.querySelector('[data-dong]').onclick = () => h.close();
    h.querySelector('#ns-form-bl').onsubmit = (e) => {
      e.preventDefault(); const text = h.querySelector('#ns-bl-chu').value.trim(); if (!text) return;
      sua((dd) => {
        dd.comments.push({ id: uid('c'), target: 'posts/' + id, by: '', byEmail: emailToi(), byMgr: false, byOwner: true, text: text.slice(0, 500), createdAt: new Date().toISOString() });
        [...new Set(ds.map((c) => c.by).filter(Boolean))].forEach((sid) => baoTin(dd, sid, 'Hương trả lời bình luận trên bảng tin: ' + clip(text), 'tin'));
      });
      hopBinhLuan(id); veLai();
    };
  }

  // ---------- gắn sự kiện ----------
  let veLai = () => {};
  function gan(nd, ve) {
    veLai = ve;
    const q = (sel, fn) => nd.querySelectorAll(sel).forEach((b) => { b.onclick = () => fn(b); });
    q('[data-ns-dn]', async (b) => {
      const k = b.dataset.nsDn, fb = FS.fb;
      if (k === 'lai') { if (!fb) { FS.trangThai = 'chua'; ve(); return; } vaoVoi(fb.auth.currentUser); return; }
      if (!fb) return;
      if (k === 'ra') { await fb.signOut(fb.auth); return; }
      const p = new fb.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
      try { await fb.signInWithPopup(fb.auth, p); }
      catch (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') await fb.signInWithRedirect(fb.auth, p);
        else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') NaiaHoi.bao('Đăng nhập không thành công: ' + (e.code || e.message));
      }
    });
    q('[data-ns-tab]', (b) => { UI.tab = b.dataset.nsTab; ve(); });
    q('[data-ns-ngay]', (b) => { const k = Number(b.dataset.nsNgay); UI.ngay = k ? congNgay(UI.ngay, k) : homNay(); ve(); });
    q('[data-ns-thang]', (b) => { UI.thang = thangLech(UI.thang, Number(b.dataset.nsThang)); ve(); });
    q('[data-ns-doi]', (b) => { UI.doi = b.dataset.nsDoi; ve(); });
    q('[data-ns-o]', (b) => { const [sid, s] = b.dataset.nsO.split('|'); hopSuaCa(sid, s); });
    q('[data-ns-duyet]', (b) => { const [c, id] = b.dataset.nsDuyet.split('|'); duyet(c, id); });
    q('[data-ns-tuchoi]', (b) => { const [c, id] = b.dataset.nsTuchoi.split('|'); hopTuChoi(c, id); });
    q('[data-ns-viet]', () => hopViet());
    q('[data-ns-mo]', (b) => { UI.moTin[b.dataset.nsMo] = !UI.moTin[b.dataset.nsMo]; ve(); });
    q('[data-ns-bl]', (b) => hopBinhLuan(b.dataset.nsBl));
    q('[data-ns-ghim]', (b) => { sua((d) => { const x = d.posts.find((o) => o.id === b.dataset.nsGhim); if (x) x.pinned = !x.pinned; }); ve(); });
    q('[data-ns-xoa]', async (b) => { if (!(await NaiaHoi.hoi('Xoá thông báo này? Nhân viên sẽ không thấy nữa.', { nut: 'Xoá', nguy: true }))) return; sua((d) => { d.posts = d.posts.filter((o) => o.id !== b.dataset.nsXoa); d.comments = d.comments.filter((c) => c.target !== 'posts/' + b.dataset.nsXoa); }); ve(); });
    q('[data-ns-nhac]', (b) => {
      sua((d) => {
        const x = d.posts.find((o) => o.id === b.dataset.nsNhac); if (!x || (x.nhacLuc && Date.now() - new Date(x.nhacLuc) < 3600e3)) return;
        nguoiNhan(d, x).filter((p) => !daDoc(x, p.id)).forEach((p) => baoTin(d, p.id, 'Nhắc: bạn chưa bấm “Đã đọc” thông báo của Hương ' + clip(x.text, 60), 'tin'));
        x.nhacLuc = new Date().toISOString();
      });
      ve();
    });
  }

  // Số hiện trên nút Nhân sự: yêu cầu chờ duyệt
  function soCho() { const d = doc(); return d ? choDuyet(d) : 0; }

  window.NaiaNhanSu = { html, gan, soCho };
})();
