// ===================================================================
//  BẢN THỬ "KIỂU APPLE" cho app Quản lý + app Vận hành
//  Chỉ bật khi mở link có ?apple (máy nhớ), tắt bằng ?apple=0. Nạp từ cuối ket_noi.js.
//  Theo skill apple-design (emilkowalski): lò xo (spring) bắt đầu từ vị trí + vận tốc hiện tại,
//  kéo 1:1 theo ngón tay, ném theo quán tính, ngắt được giữa chừng, phản hồi ngay khi chạm xuống,
//  tôn trọng "giảm chuyển động". Không đổi dữ liệu hay logic: chỉ thêm lớp giao diện lên app cũ.
// ===================================================================
(function () {
  if (window.__naiaApple) return; window.__naiaApple = true;
  const $ = (s, r = document) => r.querySelector(s);
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = () => RM.matches;
  const VH = /\/van-hanh\//.test(location.pathname);

  /* ---------- Lò xo ---------- response = chu kỳ (giây), damping 1 = không nảy, < 1 = nảy nhẹ */
  function spring({ from, to, v = 0, response = 0.4, damping = 1, eps = 0.5, onUpdate, onDone, until }) {
    const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response;
    let x = from, vel = v, last = performance.now(), raf = 0, done = false;
    const step = (now) => {
      const dt = Math.min(0.064, (now - last) / 1000); last = now;
      const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
      for (let i = 0; i < n; i++) { vel += (-k * (x - to) - c * vel) * h; x += vel * h; }
      const rest = Math.abs(x - to) < eps && Math.abs(vel) < eps * 10;
      if (rest) x = to;
      onUpdate(x);
      if (rest || (until && until(x))) { done = true; if (onDone) onDone(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return { stop() { cancelAnimationFrame(raf); done = true; }, get v() { return done ? 0 : vel; }, get done() { return done; } };
  }
  // Lò xo → đường cong CSS linear() cho transition thường
  function springCss(response = 0.4, damping = 1) {
    const k = (2 * Math.PI / response) ** 2, c = 4 * Math.PI * damping / response, pts = [];
    let x = 0, v = 0, t = 0; const h = 1 / 600;
    while (t < 2) { for (let i = 0; i < 10; i++) { v += (-k * (x - 1) - c * v) * h; x += v * h; } t += 10 * h; pts.push(x); if (Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01) break; }
    const st = Math.max(1, Math.round(pts.length / 40));
    return { easing: 'linear(' + ['0', ...pts.filter((_, i) => i % st === 0).map((p) => p.toFixed(4)), '1'].join(', ') + ')', ms: Math.round(t * 1000) };
  }
  function tracker() {
    const s = [];
    return {
      add(p) { const t = performance.now(); s.push([p, t]); while (s.length > 2 && t - s[0][1] > 100) s.shift(); },
      v() { if (s.length < 2) return 0; const [p0, t0] = s[0], [p1, t1] = s[s.length - 1]; if (performance.now() - t1 > 60) return 0; return t1 > t0 ? (p1 - p0) / ((t1 - t0) / 1000) : 0; }
    };
  }
  const project = (v, rate = 0.998) => (v / 1000) * rate / (1 - rate);   // điểm dừng nếu thả tay (như UIScrollView)
  const rubber = (x, d, c = 0.55) => (1 - 1 / (x * c / d + 1)) * d;        // kéo quá mép: nặng dần

  const ease = springCss(0.42, 1), bounce = springCss(0.45, 0.8);
  const R = document.documentElement;
  R.style.setProperty('--ap-spring', ease.easing); R.style.setProperty('--ap-spring-ms', ease.ms + 'ms');
  R.style.setProperty('--ap-bounce', bounce.easing); R.style.setProperty('--ap-bounce-ms', bounce.ms + 'ms');
  R.classList.add('apple', VH ? 'ap-vh' : 'ap-ql');

  /* ======================= 1. Mọi hộp trượt (dialog.hop): lò xo + vuốt xuống để đóng ======================= */
  (() => {
    const DP = HTMLDialogElement.prototype;
    const openD = Object.getOwnPropertyDescriptor(DP, 'open');
    const rOpen = (d) => openD.get.call(d), rShow = DP.showModal, rClose = DP.close;
    const st = new WeakMap();
    const S = (d) => { let s = st.get(d); if (!s) { s = { y: 0, H: 1, anim: null, closing: false }; st.set(d, s); } return s; };
    const la = (d) => d.classList.contains('hop');
    const setY = (d, v) => { const s = S(d); s.y = v; d.style.transform = 'translate3d(0,' + v + 'px,0)'; d.style.setProperty('--ap-nen', Math.max(0, Math.min(1, 1 - v / s.H)).toFixed(3)); };
    const toRest = (d, v) => {
      const s = S(d); if (s.anim) s.anim.stop();
      s.anim = spring({ from: s.y, to: 0, v, response: 0.42, damping: Math.abs(v) > 500 ? 0.8 : 1, onUpdate: (x) => setY(d, x) });
    };
    const finish = (d) => { const s = S(d); s.closing = false; if (s.anim) s.anim.stop(); s.anim = null; rClose.call(d); d.style.transform = ''; d.style.opacity = ''; s.y = 0; };
    const dismiss = (d, v) => {
      const s = S(d); s.closing = true; if (s.anim) s.anim.stop();
      if (reduce()) { d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180 }).onfinish = () => { if (s.closing) finish(d); }; return; }
      s.H = d.offsetHeight || 1;
      s.anim = spring({ from: s.y, to: s.H + 60, v: Math.max(v, 0), response: 0.36, onUpdate: (x) => setY(d, x), until: (x) => x >= s.H, onDone: () => { if (s.closing) finish(d); } });
    };
    Object.defineProperty(DP, 'open', {
      configurable: true, enumerable: openD.enumerable,
      get() { return rOpen(this) && !(la(this) && S(this).closing); },
      set(v) { openD.set.call(this, v); }
    });
    DP.showModal = function () {
      if (!la(this)) return rShow.call(this);
      const s = S(this);
      if (rOpen(this)) { if (s.closing) { s.closing = false; this.getAnimations().forEach((a) => a.cancel()); this.style.opacity = ''; toRest(this, s.anim ? s.anim.v : 0); } return; }
      rShow.call(this); s.H = this.offsetHeight || 1;
      if (reduce()) { setY(this, 0); this.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return; }
      setY(this, s.H); toRest(this, 0);
    };
    DP.close = function (rv) {
      if (!la(this)) return rClose.call(this, rv);
      const s = S(this); if (rOpen(this) && !s.closing) dismiss(this, s.anim ? s.anim.v : 0);
    };
    // Form method="dialog" (nút Lưu/Đóng) đóng hộp không qua .close(): app xử lý xong (pha nổi bọt) thì đóng bằng lò xo
    document.addEventListener('submit', (e) => {
      const f = e.target, d = f.closest && f.closest('dialog.hop');
      if (!d || e.defaultPrevented || (f.getAttribute('method') || '').toLowerCase() !== 'dialog') return;
      e.preventDefault(); d.close();
    });
    document.addEventListener('cancel', (e) => { if (la(e.target) && rOpen(e.target)) { e.preventDefault(); e.target.close(); } }, true);

    // Vuốt xuống để đóng: kéo ở mép trên (44px) hoặc kéo xuống khi nội dung đang ở đầu
    let t0 = null, drag = null, cur = null;
    const start = (d, py) => { const s = S(d); if (s.anim) s.anim.stop(); s.anim = null; s.H = d.offsetHeight || 1; drag = { y0: py, base: s.y, t: tracker() }; drag.t.add(s.y); d.classList.add('ap-keo'); };
    const move = (d, py) => { const raw = drag.base + py - drag.y0; const v = raw < 0 ? -rubber(-raw, 120) : raw; setY(d, v); drag.t.add(v); };
    const end = (d) => { if (!drag) return; const v = drag.t.v(), s = S(d); drag = null; d.classList.remove('ap-keo'); if (s.y + project(v) > s.H * 0.5 && v > -100) dismiss(d, v); else toRest(d, v); };
    document.addEventListener('touchstart', (e) => {
      const d = e.target.closest && e.target.closest('dialog.hop'); t0 = null;
      if (!d || !rOpen(d) || S(d).closing || e.touches.length > 1) return;
      const tc = e.touches[0], r = d.getBoundingClientRect();
      if (e.target.closest('input, textarea, select')) return;
      t0 = { d, x: tc.clientX, y: tc.clientY, head: tc.clientY - r.top < 44, top: d.scrollTop <= 0, on: false, off: false };
      if (S(d).anim && !S(d).anim.done) { start(d, tc.clientY); t0.on = true; }   // chạm lúc đang chạy → bắt lấy ngay
    }, { passive: true });
    document.addEventListener('touchmove', (e) => {
      if (!t0 || t0.off) return; const tc = e.touches[0], dx = tc.clientX - t0.x, dy = tc.clientY - t0.y, d = t0.d;
      if (!t0.on) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (Math.abs(dy) > Math.abs(dx) && (t0.head || (dy > 0 && t0.top && d.scrollTop <= 0))) { t0.on = true; start(d, t0.y); }
        else { t0.off = true; return; }
      }
      e.preventDefault(); move(d, tc.clientY);
    }, { passive: false });
    const tEnd = () => { if (t0 && t0.on) end(t0.d); t0 = null; };
    document.addEventListener('touchend', tEnd); document.addEventListener('touchcancel', tEnd);
    // Chuột: kéo ở thanh kéo phía trên
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      const d = e.target.closest && e.target.closest('dialog.hop'); if (!d || !rOpen(d) || e.target.closest('button, input, select, textarea, a, label')) return;
      if (e.clientY - d.getBoundingClientRect().top > 30) return;
      cur = d; start(d, e.clientY);
      const mv = (ev) => move(d, ev.clientY), up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); end(d); cur = null; };
      addEventListener('pointermove', mv); addEventListener('pointerup', up);
    });
  })();

  /* ======================= 2. Phản hồi ngay khi chạm xuống ======================= */
  (() => {
    const SEL = 'button, a, summary, .the, .dong-gon';
    let el = null, x0 = 0, y0 = 0;
    const off = () => { if (el) el.classList.remove('ap-nhan'); el = null; };
    document.addEventListener('pointerdown', (e) => {
      const t = e.target.closest(SEL); if (!t || t.disabled || t.closest('.thanh-duoi') && !t.matches('.thanh-duoi button')) return;
      off(); el = t; x0 = e.clientX; y0 = e.clientY; t.classList.add('ap-nhan');
    }, { passive: true, capture: true });
    document.addEventListener('pointermove', (e) => { if (el && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) off(); }, { passive: true, capture: true });
    ['pointerup', 'pointercancel', 'scroll', 'dragstart'].forEach((n) => document.addEventListener(n, off, { passive: true, capture: true }));
    // Nút ✓ "Đã làm": nảy lò xo một nhịp khi chuyển sang xong
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.nut-tick'); if (!b || reduce()) return;
      b.animate([{ transform: 'scale(.78)' }, { transform: 'scale(1)' }], { duration: bounce.ms, easing: bounce.easing });
    }, true);
  })();

  /* ======================= 3. Thanh dưới: viên kính trượt + rê ngón tay để chọn ======================= */
  function lensFor(nav) {
    if (nav.__ap) return; nav.__ap = true;
    const lens = document.createElement('i'); lens.className = 'ap-kinh'; lens.setAttribute('aria-hidden', 'true'); nav.prepend(lens);
    const items = () => [...nav.querySelectorAll('button, a')].filter((a) => !a.hidden && a.offsetWidth);
    let x = 0, w = 0, ax = null, aw = null, scrub = null, eat = false;
    const draw = () => { lens.style.transform = 'translate3d(' + x + 'px,0,0)'; lens.style.width = w + 'px'; };
    const box = (a) => ({ x: a.offsetLeft, w: a.offsetWidth, top: a.offsetTop, h: a.offsetHeight });
    const go = (tx, tw, v = 0) => {
      if (ax) ax.stop(); if (aw) aw.stop();
      if (reduce()) { x = tx; w = tw; draw(); return; }
      ax = spring({ from: x, to: tx, v, response: 0.42, damping: 0.78, eps: 0.2, onUpdate: (val) => { x = val; draw(); } });
      aw = spring({ from: w, to: tw, response: 0.42, eps: 0.2, onUpdate: (val) => { w = val; draw(); } });
    };
    const sync = (anim = true) => {
      if (nav.hidden || scrub) return; const a = nav.querySelector('.dang-chon');
      if (!a) { lens.style.opacity = '0'; return; }
      const r = box(a); lens.style.top = r.top + 'px'; lens.style.height = r.h + 'px';
      if (!anim || lens.style.opacity === '0' || !w) { lens.style.opacity = '1'; if (ax) ax.stop(); if (aw) aw.stop(); x = r.x; w = r.w; draw(); return; }
      if (Math.abs(r.x - x) > 0.5 || Math.abs(r.w - w) > 0.5) go(r.x, r.w);
    };
    new MutationObserver(() => requestAnimationFrame(() => sync())).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    addEventListener('resize', () => sync(false));
    lens.style.opacity = '0'; requestAnimationFrame(() => sync(false));
    const nearest = (cx) => { let best = null, d = 1e9; for (const a of items()) { const r = box(a), dd = Math.abs(r.x + r.w / 2 - cx); if (dd < d) { d = dd; best = a; } } return best; };
    nav.addEventListener('pointerdown', (e) => { if (e.button || !e.target.closest('button, a')) return; scrub = { x0: e.clientX, base: x, on: false, t: tracker(), id: e.pointerId }; });
    nav.addEventListener('pointermove', (e) => {
      if (!scrub || e.pointerId !== scrub.id) return; const dx = e.clientX - scrub.x0;
      if (!scrub.on) { if (Math.abs(dx) < 8) return; scrub.on = true; nav.setPointerCapture(e.pointerId); if (ax) ax.stop(); if (aw) aw.stop(); scrub.base = x; scrub.x0 = e.clientX; nav.classList.add('ap-re'); return; }
      const ls = items(), r0 = box(ls[0]), r1 = box(ls[ls.length - 1]);
      let nx = scrub.base + dx;
      if (nx < r0.x) nx = r0.x - rubber(r0.x - nx, 60); else if (nx > r1.x) nx = r1.x + rubber(nx - r1.x, 60);
      x = nx; const a = nearest(x + w / 2); if (a) { w += (box(a).w - w) * 0.25; items().forEach((l) => l.classList.toggle('ap-duoi', l === a)); }
      draw(); scrub.t.add(x);
    });
    const up = (e) => {
      if (!scrub || e.pointerId !== scrub.id) return; const s = scrub; scrub = null; nav.classList.remove('ap-re');
      items().forEach((l) => l.classList.remove('ap-duoi'));
      if (!s.on) return; eat = true; setTimeout(() => { eat = false; }, 0);
      const v = s.t.v(), a = nearest(x + w / 2 + project(v, 0.99)); if (!a) return;
      const r = box(a); go(r.x, r.w, v);
      if (!a.classList.contains('dang-chon')) { eat = false; a.click(); }
    };
    nav.addEventListener('pointerup', up); nav.addEventListener('pointercancel', up);
    nav.addEventListener('click', (e) => { if (eat) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  const ganNav = () => document.querySelectorAll('nav.thanh-duoi').forEach(lensFor);

  /* ======================= 4. Tiêu đề lớn thu nhỏ liền theo ngón tay ======================= */
  (() => {
    let q = false;
    const upd = () => { q = false; const p = Math.max(0, Math.min(1, scrollY / 64)); R.style.setProperty('--ap-tieu', (34 - 14 * p).toFixed(2) + 'px'); R.style.setProperty('--ap-mo', (1 - p).toFixed(3)); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  })();

  /* ======================= 5. Đổi tháng: vuốt ngang lịch tháng, bấm ‹ › cũng trượt ======================= */
  (() => {
    let pass = false, busy = false;
    const PAIRS = [['.luoi', '[data-thang]', 'thang'], ['.bang-phong', '[data-phong-thang]', 'phongThang']];
    const boxOf = (sel) => document.querySelector('#noi-dung ' + sel);
    const setX = (el, v) => { el.style.transform = v ? 'translate3d(' + v + 'px,0,0)' : ''; el.style.opacity = String(1 - Math.min(0.6, Math.abs(v) / el.offsetWidth)); };
    function turn(pair, dir, fromX = 0, v = 0) {
      const el = boxOf(pair[0]); const btn = document.querySelector('#noi-dung ' + pair[1].replace(']', '="' + dir + '"]'));
      if (!btn) return;
      if (!el || reduce()) { pass = true; btn.click(); pass = false; return; }
      busy = true; const W = el.offsetWidth;
      spring({ from: fromX, to: -dir * W, v, response: 0.3, onUpdate: (val) => setX(el, val), until: (val) => Math.abs(val) >= W * 0.98,
        onDone: () => {
          pass = true; btn.click(); pass = false;
          const n = boxOf(pair[0]); if (!n) { busy = false; return; }
          spring({ from: dir * W * 0.6, to: 0, v, response: 0.42, onUpdate: (val) => setX(n, val), onDone: () => { setX(n, 0); busy = false; } });
        } });
    }
    document.addEventListener('click', (e) => {
      if (pass) return;
      for (const p of PAIRS) {
        const b = e.target.closest('#noi-dung ' + p[1]); if (!b) continue;
        const dir = Number(b.dataset[p[2]]); if (dir !== 1 && dir !== -1 || !boxOf(p[0])) return;
        e.preventDefault(); e.stopImmediatePropagation(); if (!busy) turn(p, dir); return;
      }
    }, true);
    // Vuốt ngang trên lưới tháng
    let g = null, eat = false;
    document.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('#noi-dung .luoi'); if (!el || e.button || busy) return;
      g = { el, x0: e.clientX, y0: e.clientY, on: false, t: tracker(), id: e.pointerId };
    });
    document.addEventListener('pointermove', (e) => {
      if (!g || e.pointerId !== g.id) return; const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
      if (!g.on) { if (Math.abs(dx) < 10) { if (Math.abs(dy) > 10) g = null; return; } if (Math.abs(dx) < Math.abs(dy)) { g = null; return; } g.on = true; g.x0 = e.clientX; g.el.setPointerCapture(e.pointerId); return; }
      const v = e.clientX - g.x0; setX(g.el, v); g.t.add(v);
    });
    const up = (e) => {
      if (!g || e.pointerId !== g.id) return; const s = g; g = null; if (!s.on) return;
      eat = true; setTimeout(() => { eat = false; }, 0);
      const m = s.el.style.transform.match(/translate3d\((-?[\d.]+)px/), cur = m ? Number(m[1]) : 0, v = s.t.v(), W = s.el.offsetWidth;
      const p = cur + project(v, 0.995);
      if (Math.abs(p) > W * 0.35) turn(PAIRS[0], p < 0 ? 1 : -1, cur, v);
      else spring({ from: cur, to: 0, v, response: 0.4, onUpdate: (val) => setX(s.el, val) });
    };
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', (e) => { if (g && g.on) up(e); else g = null; });
    document.addEventListener('click', (e) => { if (eat) { e.preventDefault(); e.stopPropagation(); } }, true);
  })();

  /* ======================= 6. Đổi màn ở thanh dưới: nội dung mới trồi lên nhẹ ======================= */
  let doiMan = 0;
  document.addEventListener('click', (e) => { if (e.target.closest('nav.thanh-duoi button, [data-man-con]')) doiMan = performance.now(); }, true);

  /* ======================= 7. Làm đẹp màn hình (chạy lại sau mỗi lần vẽ) ======================= */
  const BANG_MAU = [18, 150, 36, 205, 330, 265, 95, 180];   // sắc độ (hue) cho thanh khách ở bảng phòng
  const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return BANG_MAU[h % BANG_MAU.length]; };
  const TEAM_TEN = { spa: 'Spa', bep: 'Bếp', le_tan: 'Lễ tân', yoga: 'Yoga', hk: 'Housekeeping', ngoai: 'Ra ngoài' };
  function lam() {
    const nd = $('#noi-dung'); if (!nd) return;
    // --- Lịch tháng: dải "khách ở" liền mạch, đậm theo số khách
    const ns = [...nd.querySelectorAll('.luoi .ngay:not(.ap-xong)')];
    if (ns.length) {
      const so = (n) => { const o = n.querySelector('.o-dem'); return o ? Number(o.textContent) || 0 : 0; };
      const max = Math.max(1, ...[...nd.querySelectorAll('.luoi .ngay')].map(so));
      ns.forEach((n, i) => {
        n.classList.add('ap-xong'); const k = so(n);
        n.style.setProperty('--muc', k ? (0.35 + 0.65 * k / max).toFixed(2) : 0);
        if (k) n.classList.add('ap-o');
      });
      const all = [...nd.querySelectorAll('.luoi .ngay')];
      all.forEach((n, i) => {
        const col = i % 7, prev = all[i - 1], next = all[i + 1];
        if (!n.classList.contains('ap-o')) return;
        if (col === 0 || !prev || !prev.classList.contains('ap-o')) n.classList.add('ap-dau');
        if (col === 6 || !next || !next.classList.contains('ap-o')) n.classList.add('ap-cuoi');
      });
    }
    // --- Bảng phòng: mỗi khách một màu, chữ cái đầu trong vòng tròn
    nd.querySelectorAll('.bp-thanh:not(.ap-xong)').forEach((b) => {
      b.classList.add('ap-xong'); const ten = b.textContent.trim();
      b.style.setProperty('--h', hue(ten));
      const chu = ten.split(/[\s&]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
      b.innerHTML = '<i class="ap-avt">' + chu.replace(/[<>&"]/g, '') + '</i><span>' + b.innerHTML + '</span>';
    });
    // --- Vận hành: thẻ việc mang màu team + đường thời gian + vạch "Bây giờ"
    if (VH) {
      const the = [...nd.querySelectorAll(':scope > article.viec, :scope > details > article.viec')];
      the.forEach((a) => {
        if (a.classList.contains('ap-xong')) return; a.classList.add('ap-xong');
        const t = a.dataset.team || (a.classList.contains('don') ? 'hk' : (a.querySelector('[class*="chip team-"]') || { className: '' }).className.replace(/.*team-(\w+).*/, '$1')) || 'le_tan';
        a.classList.add('ap-t-' + (TEAM_TEN[t] ? t : 'le_tan'));
      });
      const homNay = /Hôm nay/.test((nd.querySelector('.tt-dau') || {}).textContent || '');
      if (homNay && !nd.querySelector('.ap-bay-gio')) {
        const d = new Date(), phut = d.getHours() * 60 + d.getMinutes();
        const ds = [...nd.querySelectorAll(':scope > article.viec')];
        const sau = ds.find((a) => { const g = (a.querySelector('.gio') || {}).textContent || ''; const m = g.match(/(\d{1,2}):(\d{2})/); return m && +m[1] * 60 + +m[2] > phut; });
        if (sau && ds.indexOf(sau) > 0) {
          const v = document.createElement('div'); v.className = 'ap-bay-gio'; v.setAttribute('aria-hidden', 'true');
          v.innerHTML = '<b>' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '</b><i></i>';
          sau.before(v);
        }
      }
    }
    // --- Nội dung mới sau khi bấm thanh dưới: trồi lên + hiện dần
    if (performance.now() - doiMan < 600 && !reduce()) { doiMan = 0; nd.animate([{ opacity: 0, transform: 'translate3d(0,14px,0)' }, { opacity: 1, transform: 'none' }], { duration: ease.ms, easing: ease.easing }); }
    ganNav();
  }
  const bat = () => {
    const nd = $('#noi-dung'); if (nd) new MutationObserver(lam).observe(nd, { childList: true });
    lam(); ganNav();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bat); else bat();
})();
