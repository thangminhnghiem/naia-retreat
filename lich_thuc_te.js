/* Naia — Lịch thực tế của 1 booking (app Quản lý, cho lễ tân + sales).
   Chốt lịch lúc khách check-in (chép từ itinerary đã lưu, chưa có thì dùng lịch mẫu),
   sau đó sửa: dời giờ, đổi dịch vụ, huỷ, thêm, ghi chú. Team vận hành xem ở app Naia Vận hành. */
(function () {
  'use strict';
  const L = window.NaiaLich, K = window.NaiaKetNoi;
  const $ = (s) => document.querySelector(s);
  const KHOA_TEN = 'naia_ten';
  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  let bk = null;        // booking (từ app lịch)
  let dong = [];        // các dòng lịch thực tế của booking
  let blMap = {};       // id hoạt động → [bình luận]
  let blMo = null;      // hoạt động đang mở hộp bình luận
  let banNhap = null;   // { hoatDong, thongTin, nguon } khi chưa chốt
  let dangSua = null;   // dòng đang sửa (null = thêm mới)
  let ngayThem = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function tuIso(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function tenNgay(s) { const d = tuIso(s); return THU[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); }
  function cacNgay() {
    const kq = [];
    for (let d = bk.vao; d <= bk.ra && kq.length < 30; d = L.congNgay(d, 1)) kq.push(d);
    (dangNhap() ? banNhap.hoatDong : dong).forEach((x) => { if (x.team !== 'khach' && !kq.includes(x.ngay)) kq.push(x.ngay); });
    return kq.sort();
  }
  function chipTeam(id) { const t = L.thongTinTeam(id); return '<span class="chip team-' + t.id + '">' + t.ten + '</span>'; }
  // Hoạt động trùng giờ khách ra ngoài: "⚠ Trùng giờ khách vắng: Đi phố cổ 16:00–18:00"
  function canhBaoTrung(x, trung) {
    const v = trung[x.id];
    return v ? '<span class="trung-vang">Trùng giờ khách vắng: ' + esc(v.hd) + ' ' + esc(L.khungGio(v)) + '</span>' : '';
  }

  function layTen(batBuoc) {
    let ten = localStorage.getItem(KHOA_TEN) || '';
    if (!ten && batBuoc) {
      ten = '';   // hỏi tên: dùng layTenBatBuoc() (hộp hỏi của app, chờ được)
    }
    return ten;
  }
  async function layTenBatBuoc() {
    let ten = layTen(false);
    if (!ten) {
      ten = ((await NaiaHoi.nhap('Tên của bạn (ghi vào lịch sử sửa, VD: Lan lễ tân):', '', { autocomplete: 'name' })) || '').trim().slice(0, 40);
      if (ten) localStorage.setItem(KHOA_TEN, ten);
    }
    return ten;
  }

  // App Quản lý mở để xem (chiXem): không chốt, không sửa — Lễ tân làm trên app Vận hành.
  const chiXem = () => !!(bk && bk.chiXem);
  // Mở từ app Vận hành (Lễ tân) → dùng PIN Vận hành.
  function goi(lenh) { return K.goi(bk && bk.khoaPin ? Object.assign({}, lenh, { khoaPin: bk.khoaPin }) : lenh); }

  function baoLoi(chu) { $('#bao-loi').textContent = chu; $('#bao-loi').hidden = !chu; }

  // ---------- Tải ----------
  async function tai() {
    const nut = $('#nut-tai');
    nut.classList.add('dang-quay'); baoLoi('');
    try {
      const kq = await goi({ action: 'docLich', ma: bk.ma });
      if (!kq.ok) throw new Error(kq.thongBao || 'Lỗi không rõ');
      dong = kq.dong || [];
      blMap = L.blTheoViec(kq.binhLuan || []);
      if (!dong.length && !chiXem()) await taoBanNhap();
      ve();
    } catch (e) {
      baoLoi('Không tải được: ' + e.message + (navigator.onLine ? '' : ' (mất mạng)'));
    } finally { nut.classList.remove('dang-quay'); }
  }

  // Chưa chốt: lấy itinerary đã lưu, không có thì dùng lịch mẫu. Bản nháp sửa được trong máy trước khi bấm Chốt lịch.
  let soNhap = 0;
  const danhSo = (b) => { b.hoatDong.forEach((x) => { x.id = 'n' + (soNhap++); }); return b; };
  const dangNhap = () => !dong.length && !!banNhap;
  async function taoBanNhap() { await taoBanNhap0(); danhSo(banNhap); }
  async function taoBanNhap0() {
    if (bk.itin) {
      const kq = await goi({ action: 'docItin', ma: bk.itin.ma || bk.ma, hang: bk.hang, vao: bk.vao });
      if (kq.ok) {
        try {
          const st = JSON.parse(kq.duLieu);
          banNhap = { hoatDong: L.tuItinerary(st, bk.vao), thongTin: L.thongTinTuItinerary(st, bk.ghiChu), nguon: 'itinerary đã lưu lúc ' + kq.capNhat };
          if (banNhap.hoatDong.length) return;
        } catch (e) { /* itinerary hỏng → dùng lịch mẫu */ }
      }
    }
    banNhap = { hoatDong: L.lichMau(bk.vao, bk.ra), thongTin: L.remarkTheoTeam(bk.ghiChu).join('\n'), nguon: 'lịch mẫu (booking chưa có itinerary)' };
  }

  // ---------- Vẽ ----------
  function ve() {
    $('#tieu-de').textContent = bk.ten || 'Lịch thực tế';
    $('#phu-de').textContent = [bk.noiO, L.ngayNgan(bk.vao) + ' → ' + L.ngayNgan(bk.ra), (bk.pax || 1) + ' khách'].filter(Boolean).join(' · ');
    $('#noi-dung').innerHTML = dong.length ? veDaChot() : veChuaChot();
  }

  function nhomTheoNgay(ds) {
    const m = {};
    ds.forEach((x) => { (m[x.ngay] = m[x.ngay] || []).push(x); });
    Object.values(m).forEach((a) => a.sort((p, q) => (p.gio || '99').localeCompare(q.gio || '99')));
    return m;
  }
  function dauNgay(d, i, them) {
    return '<div class="ngay-lich' + (d === L.homNay() ? ' hom-nay' : '') + '"><h2>Ngày ' + i + ' · ' + tenNgay(d) +
      (d === L.homNay() ? ' · hôm nay' : '') + '</h2>' + (them ? '<button class="nut-lien" data-them="' + d + '">+ Thêm</button>' : '') + '</div>';
  }

  function veChuaChot() {
    if (chiXem()) return '<div class="o-khung"><h3>Chưa chốt lịch thực tế</h3><p class="chu-mo">Lễ tân chốt lịch trên app <b>Naia Vận hành</b>. Chốt xong, lịch hiện ở đây (chỉ xem).</p></div>';
    const m = nhomTheoNgay(banNhap.hoatDong);
    const nutChot = (id) => '<button class="nut-chinh" id="' + id + '" style="width:100%">Chốt lịch (' + banNhap.hoatDong.length + ' hoạt động)</button>';
    let h = '<div class="o-khung"><h3>Bản nháp lịch · chưa chốt</h3>' +
      '<p>Lịch dưới đây lấy từ <b>' + esc(banNhap.nguon) + '</b>. <b>Sửa cho đúng với khách trước khi chốt:</b> bấm vào hoạt động để đổi giờ, tên (VD "Yoga class or Sound Healing" → "Sound Healing"), team, món ăn, liệu trình hoặc xoá; bấm <b>+ Thêm</b> ở mỗi ngày để thêm.</p>' +
      '<p class="chu-mo">Bản nháp chỉ nằm trong máy này. Bấm <b>Chốt lịch</b> thì team Spa, Bếp, Lễ tân mới thấy (lớp yoga chỉ hiện để xem). Sau khi chốt vẫn sửa được.</p>' +
      '<label class="truong" style="margin-top:10px">Tên bạn (ghi vào lịch sử sửa)<input id="o-ten" type="text" maxlength="40" placeholder="VD: Lan lễ tân" value="' + esc(layTen(false)) + '"></label>' +
      nutChot('nut-chot') + '</div>';
    h += '<div class="o-khung"><h3>Thông tin khách cho team</h3><div class="thong-tin-khach">' +
      (banNhap.thongTin ? esc(banNhap.thongTin) : '<span class="chu-mo">Chưa có (ăn uống, sức khoẻ, yêu cầu…)</span>') + '</div>' +
      '<div class="hang-nut"><button class="nut-phu" data-sua="_khach">Sửa thông tin khách</button></div></div>';
    const trung = L.trungGioVang(banNhap.hoatDong.map((x) => Object.assign({ ma: bk.ma, tt: '' }, x)));
    cacNgay().forEach((d, i) => {
      h += dauNgay(d, i + 1, true);
      (m[d] || []).forEach((x) => { h += dongHd(x, true, trung); });
      if (!m[d]) h += '<p class="trong">Chưa có hoạt động.</p>';
    });
    return h + '<div style="margin-top:16px">' + nutChot('nut-chot-duoi') + '</div>';
  }

  function veDaChot() {
    const tt = dong.find((x) => x.team === 'khach');
    const m = nhomTheoNgay(dong.filter((x) => x.team !== 'khach'));
    const soXong = dong.filter((x) => L.daXong(x)).length, soHuy = dong.filter((x) => x.tt === 'Huỷ').length;
    const cx = chiXem();
    let h = cx ? '<div class="o-khung"><h3>Lịch đã chốt · chỉ xem</h3><p class="chu-mo">' + (dong.length - 1) + ' hoạt động · ' + soXong + ' đã làm' + (soHuy ? ' · ' + soHuy + ' huỷ' : '') +
      '. Bấm vào hoạt động để <b>bình luận</b> cho team (Spa / Bếp / Lễ tân nhận thông báo). Muốn dời giờ, thêm hay huỷ: nhắn Lễ tân sửa trên app Naia Vận hành.</p></div>' : '<div class="o-khung"><h3>Đã chốt lịch thực tế</h3>' +
      '<p class="chu-mo">' + (dong.length - 1) + ' hoạt động · ' + soXong + ' đã làm' + (soHuy ? ' · ' + soHuy + ' huỷ' : '') +
      '. Bấm vào hoạt động để dời giờ, đổi, huỷ hoặc ghi chú. Team vận hành thấy ngay khi tải lại app.</p>' +
      '<p class="chu-mo">Người sửa: <b>' + esc(layTen(false) || '(chưa ghi tên)') + '</b> <button class="nut-lien" id="doi-ten">đổi</button></p></div>';
    h += '<div class="o-khung"><h3>Thông tin khách cho team</h3><div class="thong-tin-khach">' +
      (tt && tt.ghiChu ? esc(tt.ghiChu) : '<span class="chu-mo">Chưa có (ăn uống, sức khoẻ, yêu cầu…)</span>') + '</div>' +
      (tt && !cx ? '<div class="hang-nut"><button class="nut-phu" data-sua="' + esc(tt.id) + '">Sửa thông tin khách</button></div>' : '') + '</div>';
    const trung = L.trungGioVang(dong);
    const soTrung = Object.keys(trung).length;
    if (soTrung) h += '<p class="bao bao-loi" style="margin:0 0 12px">' + soTrung + ' hoạt động trùng giờ khách ra ngoài (đánh dấu đỏ bên dưới). Dời giờ hoặc huỷ nếu cần.</p>';
    cacNgay().forEach((d, i) => {
      h += dauNgay(d, i + 1, !cx);
      (m[d] || []).forEach((x) => { h += dongHd(x, !cx, trung, cx); });
      if (!m[d]) h += '<p class="trong">Chưa có hoạt động.</p>';
    });
    if (cx) return h;
    h += '<div class="o-khung" style="margin-top:20px"><h3>Chốt lại từ đầu</h3><p class="chu-mo">Xoá lịch thực tế hiện tại (cả trạng thái "Đã làm") và chép lại từ itinerary đã lưu. Chỉ dùng khi lịch sai nhiều.</p>' +
      '<button class="nut-phu nguy" id="nut-chot-lai">Chốt lại từ itinerary</button></div>';
    return h;
  }

  function dongHd(x, bam, trung, binhLuan) {
    const lop = (x.tt === 'Huỷ' ? ' huy' : !dangNhap() && L.daXong(x) ? ' xong' : '') + (x.team === 'ngoai' ? ' ngoai' : '');
    const the = bam || binhLuan ? 'button' : 'div', soBl = (blMap[x.id] || []).length;
    return '<' + the + ' class="hd' + lop + '"' + (bam ? ' data-sua="' + esc(x.id) + '"' : binhLuan ? ' data-bl-hd="' + esc(x.id) + '"' : '') + '>' +
      '<span class="gio">' + esc(x.gio || '—') + (x.den ? '<small>–' + esc(x.den) + '</small>' : '') + '</span><span class="noi"><span class="ten-hd">' + esc(x.hd) + '</span>' +
      '<span class="phu-hd">' + chipTeam(x.team) +
      (x.tt === 'Đã làm' ? '<span class="chip xong">Đã làm' + (x.xongLuc ? ' ' + esc(x.xongLuc.slice(-5)) : '') + '</span>' : !dangNhap() && L.daXong(x) ? '<span class="chip xong">Đã xong</span>' : '') +
      (x.tt === 'Huỷ' ? '<span class="chip huy">ĐÃ HUỶ</span>' : '') +
      (!dangNhap() && L.chuaXongQuaGio(x) ? '<span class="chip qua-gio">Quá giờ, chưa bấm Đã làm</span>' : '') +
      (soBl ? '<span class="chip bl-dem ic-bl">' + soBl + '</span>' : binhLuan ? '<span class="chip bl-dem nhat ic-bl">Bình luận</span>' : '') + '</span>' +
      (x.an ? '<span class="mon"><i>Món</i>' + esc(x.an) + '</span>' : '') +
      (x.uong ? '<span class="mon"><i>Uống</i>' + esc(x.uong) + '</span>' : '') +
      (x.lieuTrinh ? '<span class="mon"><i>Liệu trình</i>' + esc(x.lieuTrinh) + '</span>' : '') +
      (x.dau ? '<span class="mon"><i>Dầu</i>' + esc(x.dau) + '</span>' : '') +
      canhBaoTrung(x, trung || {}) +
      (x.ghiChu ? '<span class="ghi">' + esc(x.ghiChu) + '</span>' : '') +
      (x.thayDoi ? '<span class="doi-moi">Đã đổi: ' + esc(x.thayDoi) + ' · ' + esc(x.suaBoi || '?') + ' ' + esc(x.suaLuc) + '</span>' : '') +
      '</span></' + the + '>';
  }

  // ---------- Bấm ----------
  $('#noi-dung').addEventListener('click', async (e) => {
    const t = e.target;
    if (chiXem()) { const b = t.closest('[data-bl-hd]'); if (b) moBl(dong.find((x) => x.id === b.dataset.blHd)); return; }
    if (t.id === 'nut-chot' || t.id === 'nut-chot-duoi') return chot(false, t);
    if (t.id === 'nut-chot-lai') {
      if (!(await NaiaHoi.hoi('Xoá lịch thực tế hiện tại của ' + bk.ten + ' (cả trạng thái "Đã làm") và chốt lại từ itinerary?', { nut: 'Xoá và chốt lại', nguy: true }))) return;
      t.disabled = true; t.textContent = 'Đang tải itinerary…';
      try { await taoBanNhap(); } catch (x) { /* dùng lịch mẫu */ }
      return chot(true, t);
    }
    if (t.id === 'doi-ten') { localStorage.removeItem(KHOA_TEN); await layTenBatBuoc(); ve(); return; }
    const them = t.closest('[data-them]');
    if (them) return moHop(null, them.dataset.them);
    const sua = t.closest('[data-sua]');
    if (sua && dangNhap()) moHop(sua.dataset.sua === '_khach' ? { id: '_khach', team: 'khach', ghiChu: banNhap.thongTin } : banNhap.hoatDong.find((x) => x.id === sua.dataset.sua));
    else if (sua) moHop(dong.find((x) => x.id === sua.dataset.sua));
  });

  // ---------- Bình luận (app Quản lý, chế độ chỉ xem) ----------
  function moBl(x) {
    if (!x) return;
    blMo = x;
    let hop = $('#hop-bl');
    if (!hop) {
      document.body.insertAdjacentHTML('beforeend', '<dialog id="hop-bl" class="hop"><form method="dialog"><h3 id="bl-tieu"></h3><p id="bl-phu" class="chu-mo"></p>' +
        '<div id="bl-ds" class="bl-ds"></div><label class="truong">Bình luận cho team<textarea id="bl-noi-dung" maxlength="500" placeholder="VD: Khách muốn dời massage sang 16:30, Spa xem được không?"></textarea></label>' +
        '<p class="chu-mo">Không ghi số điện thoại, email.</p><p id="bl-loi" class="loi-hop" role="alert"></p>' +
        '<button type="button" class="nut-chinh" id="bl-gui" style="width:100%">Gửi bình luận</button>' +
        '<div class="hang-nut"><button type="button" class="nut-phu" id="bl-dong">Đóng</button></div></form></dialog>');
      hop = $('#hop-bl');
      $('#bl-dong').addEventListener('click', () => hop.close());
      hop.addEventListener('click', (e) => { if (e.target === hop) hop.close(); });
      $('#bl-gui').addEventListener('click', guiBl);
    }
    const t = L.thongTinTeam(x.team);
    $('#bl-tieu').textContent = (x.gio ? x.gio + ' · ' : '') + x.hd;
    $('#bl-phu').textContent = tenNgay(x.ngay) + ' · team ' + t.ten + ' nhận thông báo (Lễ tân cũng thấy)';
    veBlDs();
    $('#bl-noi-dung').value = ''; $('#bl-loi').textContent = '';
    hop.showModal();
  }
  function veBlDs() {
    const ds = blMap[blMo.id] || [];
    $('#bl-ds').innerHTML = ds.length ? ds.map((b) => '<div class="bl-mot ' + (b.boPhan === 'quan_ly' || b.boPhan === 'chu' ? 'cua-minh' : '') + '"><div class="bl-ai"><b>' + esc(b.nguoi) + '</b> · ' +
      esc(L.BO_PHAN_BL[b.boPhan] || '') + ' · ' + esc(String(b.luc || '').replace(/^(\d{2}\/\d{2})\/\d{4}/, '$1')) + '</div>' + esc(b.noiDung) + '</div>').join('') : '<p class="chu-mo">Chưa có bình luận.</p>';
  }
  async function guiBl() {
    const noiDung = $('#bl-noi-dung').value.trim();
    if (!noiDung) { $('#bl-loi').textContent = 'Chưa ghi nội dung.'; return; }
    const nguoi = await layTenBatBuoc();
    if (!nguoi) return;
    const nut = $('#bl-gui'); nut.disabled = true; nut.textContent = 'Đang gửi…';
    try {
      const kq = await goi({ action: 'binhLuan', idViec: blMo.id, noiDung, nguoi });
      if (!kq.ok) throw new Error(kq.thongBao || 'Không gửi được.');
      (blMap[blMo.id] = blMap[blMo.id] || []).push(kq.binhLuan);
      $('#bl-noi-dung').value = ''; $('#bl-loi').textContent = '';
      veBlDs(); ve();
    } catch (loi) { $('#bl-loi').textContent = 'Lỗi: ' + loi.message + (navigator.onLine ? '' : ' (mất mạng)'); }
    nut.disabled = false; nut.textContent = 'Gửi bình luận';
  }

  async function chot(ghiDe, nut) {
    const o = $('#o-ten');
    if (o && o.value.trim()) localStorage.setItem(KHOA_TEN, o.value.trim().slice(0, 40));
    const nguoi = await layTenBatBuoc();
    if (!nguoi) { NaiaHoi.bao('Hãy ghi tên bạn trước khi chốt lịch.'); return; }
    nut.disabled = true; nut.textContent = 'Đang chốt…';
    try {
      const kq = await goi({ action: 'chotLich', ghiDe, nguoi, thongTin: banNhap.thongTin, hoatDong: banNhap.hoatDong,
        booking: { ma: bk.ma, ten: bk.ten, phong: bk.noiO, pax: bk.pax } });
      if (!kq.ok && kq.loi === 'da_chot') { await tai(); NaiaHoi.bao('Booking này đã được người khác chốt lịch. Đã tải lịch hiện tại.'); return; }
      if (!kq.ok) throw new Error(kq.thongBao || 'Không chốt được.');
      dong = kq.dong; banNhap = null; ve(); window.scrollTo(0, 0);
    } catch (e) {
      NaiaHoi.bao('Lỗi: ' + e.message); nut.disabled = false; nut.textContent = 'Thử lại';
    }
  }

  // ---------- Hộp sửa / thêm ----------
  const hop = $('#hop');
  $('#f-team').innerHTML = L.TEAM.map((t) => '<option value="' + t.id + '">' + t.ten + (t.rieng ? ' (giáo viên yoga dạy, Lễ tân bấm Đã làm)' : t.chung ? ' (lịch riêng của khách, Lễ tân xem)' : '') + '</option>').join('');
  $('#f-hd').addEventListener('input', () => { if (!dangSua) { $('#f-team').value = L.teamCua($('#f-hd').value); goiYTeam(); } });
  $('#f-team').addEventListener('change', goiYTeam);
  function goiYTeam() { $('#goi-y-team').hidden = $('#f-team').value !== 'ngoai'; $('#vung-an').hidden = $('#f-team').value !== 'bep'; $('#vung-spa').hidden = $('#f-team').value !== 'spa'; }

  function moHop(x, ngay) {
    dangSua = x || null; ngayThem = ngay || '';
    const laKhach = x && x.team === 'khach';
    $('#vung-hd').hidden = laKhach;
    $('#nhan-ghi-chu').textContent = laKhach ? 'Thông tin khách (dòng "Ăn uống: …" → Bếp, "Sức khoẻ: …" → Spa, còn lại chỉ Lễ tân)' : 'Ghi chú cho team';
    $('#hop-tieu-de').textContent = laKhach ? 'Thông tin khách' : x ? 'Sửa hoạt động' : 'Thêm hoạt động';
    $('#f-ngay').innerHTML = cacNgay().map((d) => '<option value="' + d + '">' + tenNgay(d) + '</option>').join('');
    $('#f-ngay').value = x ? x.ngay : ngay;
    $('#f-gio').value = x ? x.gio : '';
    $('#f-den').value = x ? (x.den || '') : '';
    $('#f-hd').value = x ? x.hd : '';
    $('#f-team').value = x && !laKhach ? x.team : 'le_tan';
    $('#f-an').value = x ? (x.an || '') : '';
    $('#f-uong').value = x ? (x.uong || '') : '';
    $('#f-lieu').value = x ? (x.lieuTrinh || '') : '';
    $('#f-dau').value = x ? (x.dau || '') : '';
    goiYTeam();
    $('#vung-remark').hidden = !laKhach;
    if (laKhach) {
      const r = L.tachRemark(x.ghiChu);
      $('#f-ghi').value = r.khac;
      ['spa', 'bep', 'le_tan'].forEach((t) => { $('#f-rm-' + t).value = r[t]; });
    } else $('#f-ghi').value = x ? (x.ghiChu || '') : '';
    $('#f-ghi').rows = laKhach ? 4 : 2;
    const nutHuy = $('#nut-huy-hd');
    nutHuy.hidden = !x || laKhach;
    if (x) nutHuy.textContent = dangNhap() ? 'Xoá khỏi bản nháp' : x.tt === 'Huỷ' ? 'Khôi phục hoạt động' : 'Huỷ hoạt động';
    $('#loi-hop').textContent = '';
    $('#nut-luu').disabled = false; $('#nut-luu').textContent = x ? (dangNhap() ? 'Sửa bản nháp' : 'Lưu thay đổi') : 'Thêm';
    hop.showModal();
  }

  $('#nut-dong').addEventListener('click', () => hop.close());
  hop.addEventListener('click', (e) => { if (e.target === hop) hop.close(); });   // bấm ra ngoài để đóng

  async function gui(lenh, nut) {
    const nguoi = await layTenBatBuoc();
    if (!nguoi) { $('#loi-hop').textContent = 'Hãy ghi tên bạn trước.'; return; }
    const chu = nut.textContent;
    nut.disabled = true; nut.textContent = 'Đang lưu…'; $('#loi-hop').textContent = '';
    try {
      const kq = await goi(Object.assign({ nguoi }, lenh));
      if (!kq.ok) throw new Error(kq.thongBao || 'Không lưu được.');
      const i = dong.findIndex((x) => x.id === kq.dong.id);
      if (i >= 0) dong[i] = kq.dong; else dong.push(kq.dong);
      hop.close(); ve();
    } catch (e) {
      $('#loi-hop').textContent = 'Lỗi: ' + e.message + (navigator.onLine ? '' : ' (mất mạng)');
      nut.disabled = false; nut.textContent = chu;
    }
  }

  $('#form-hd').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nut = $('#nut-luu');
    const bep = $('#f-team').value === 'bep', spa = $('#f-team').value === 'spa';
    const moi = { ngay: $('#f-ngay').value, gio: $('#f-gio').value, den: $('#f-den').value, hd: $('#f-hd').value.trim(), team: $('#f-team').value,
      an: bep ? $('#f-an').value.trim() : (dangSua ? dangSua.an || '' : ''), uong: bep ? $('#f-uong').value.trim() : (dangSua ? dangSua.uong || '' : ''),
      lieuTrinh: spa ? $('#f-lieu').value.trim() : (dangSua ? dangSua.lieuTrinh || '' : ''),
      dau: spa ? $('#f-dau').value.trim() : (dangSua ? dangSua.dau || '' : ''), ghiChu: $('#f-ghi').value.trim() };
    if (dangSua && dangSua.team === 'khach') {
      const ghiChu = L.ghepRemark(moi.ghiChu, { spa: $('#f-rm-spa').value, bep: $('#f-rm-bep').value, le_tan: $('#f-rm-le_tan').value });
      if (dangNhap()) { banNhap.thongTin = ghiChu; hop.close(); ve(); return; }
      if (ghiChu === (dangSua.ghiChu || '')) { hop.close(); return; }
      return gui({ action: 'suaLich', id: dangSua.id, sua: { ghiChu } }, nut);
    }
    if (!moi.hd) { $('#loi-hop').textContent = 'Chưa ghi tên hoạt động.'; return; }
    if (moi.den && (!moi.gio || moi.den <= moi.gio)) { $('#loi-hop').textContent = '"Đến giờ" phải sau "Từ giờ".'; return; }
    if (moi.team === 'ngoai' && !(moi.gio && moi.den)) { $('#loi-hop').textContent = 'Khách ra ngoài: ghi cả "Từ giờ" và "Đến giờ" để team biết khách vắng lúc nào.'; return; }
    // Cảnh báo trùng giờ khách ra ngoài (chỉ báo những chỗ trùng do lần lưu này gây ra).
    const thu = (dangNhap() ? banNhap.hoatDong.map((x) => Object.assign({ ma: bk.ma, tt: '' }, x)) : dong).filter((x) => !dangSua || x.id !== dangSua.id).concat([Object.assign({ id: '_moi', ma: bk.ma, tt: dangSua ? dangSua.tt : 'Chưa làm' }, moi)]);
    const trung = L.trungGioVang(thu);
    const dsTrung = Object.keys(trung).filter((id) => id === '_moi' || trung[id].id === '_moi');
    if (dsTrung.length) {
      const mo = dsTrung.map((id) => { const a = thu.find((x) => x.id === id); return '• ' + a.gio + ' ' + a.hd + ' ↔ ' + trung[id].hd + ' ' + L.khungGio(trung[id]); }).join('\n');
      if (!(await NaiaHoi.hoi('Trùng giờ khách ra ngoài:\n' + mo + '\n\nVẫn lưu?', { nut: 'Vẫn lưu' }))) return;
    }
    if (dangNhap()) {   // bản nháp: sửa trong máy, chưa gửi lên
      if (dangSua) Object.assign(dangSua, moi); else banNhap.hoatDong.push(Object.assign({ id: 'n' + (soNhap++) }, moi));
      hop.close(); ve(); return;
    }
    if (!dangSua) return gui({ action: 'themLich', ma: bk.ma, hd: moi }, nut);
    const sua = {};
    ['ngay', 'gio', 'den', 'hd', 'team', 'an', 'uong', 'lieuTrinh', 'dau', 'ghiChu'].forEach((k) => { if (moi[k] !== (dangSua[k] || '')) sua[k] = moi[k]; });
    if (!Object.keys(sua).length) { hop.close(); return; }
    gui({ action: 'suaLich', id: dangSua.id, sua }, nut);
  });

  $('#nut-huy-hd').addEventListener('click', async (e) => {
    const nutHuy = e.currentTarget;
    if (!dangSua) return;
    if (dangNhap()) {
      if (!(await NaiaHoi.hoi('Xoá "' + dangSua.hd + '" khỏi bản nháp?', { nut: 'Xoá', nguy: true }))) return;
      banNhap.hoatDong = banNhap.hoatDong.filter((x) => x !== dangSua); hop.close(); ve(); return;
    }
    const huy = dangSua.tt !== 'Huỷ';
    if (huy && !(await NaiaHoi.hoi('Huỷ "' + dangSua.hd + '"? Team sẽ thấy hoạt động này bị gạch.', { nut: 'Huỷ hoạt động', huy: 'Giữ lại', nguy: true }))) return;
    gui({ action: 'suaLich', id: dangSua.id, sua: { tt: huy ? 'Huỷ' : 'Chưa làm' } }, nutHuy);
  });

  $('#nut-tai').addEventListener('click', tai);

  // ---------- Bắt đầu ----------
  if (K.DEMO) $('#bao-demo').hidden = false;
  // Mở từ "Lịch theo ngày" → nút quay lại về đó.
  if (sessionStorage.getItem('naia-lich-ve') === 'ngay.html') { const a = $('.quay-lai'); a.href = 'ngay.html'; a.textContent = '← Lịch theo ngày'; }
  try { bk = JSON.parse(sessionStorage.getItem('naia-lich-mo') || 'null'); } catch (e) { bk = null; }
  if (!bk || !bk.ma || !bk.vao) {
    $('#noi-dung').innerHTML = '<p class="trong">Mở trang này từ nút <b>Chốt lịch</b> trong app Naia Vận hành (Lễ tân).</p>';
    $('#nut-tai').hidden = true;
    return;
  }
  $('#tieu-de').textContent = bk.ten;
  tai();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
