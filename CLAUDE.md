# CLAUDE.md — Naia Retreat (ghi chú bàn giao cho Claude)

> Cập nhật 06/12/2026. Repo PUBLIC: không commit dữ liệu khách thật, ID Sheet, URL `/exec`, khoá hay mật khẩu nào ngoài `config.js` (URL + firebaseConfig công khai được).

## Người dùng và cách làm việc
- Trả lời **tiếng Việt**, hướng dẫn từng bước (người dùng chưa biết code).
- Không đưa thông tin khách (tên, SĐT, email) vào URL. Không tự nhập mật khẩu / mã OTP.
- **Không bao giờ nhận hay xem khoá service account Firebase (.json)**: người dùng tự dán vào Script Properties `FCM_SA` của Apps Script.
- Không ghi vào Sheet thật khi chưa hỏi.

## Dự án
PWA tĩnh trên GitHub Pages, dữ liệu qua Google Apps Script (`apps_script/Code.gs`) có PIN.
- App **Quản lý** (`quan-ly/` từ 06/12 naia-v71; link gốc `/`, `/lich.html`, `/ngay.html`, `/itinerary/` chỉ còn trang chuyển hướng; HTML + manifest + icons + itinerary ở `quan-ly/`, JS/CSS dùng chung vẫn ở gốc (`../`); lý do: scope gốc bao trùm `/van-hanh/` làm Chrome không cài được app Vận hành; màu nhấn đất nung; **kiểu iOS** từ 06/12: font hệ thống Apple, nền trắng + thẻ xám #f5f5f7 kiểu Apple Store (khối cuối style.css thắng các khối trước), thẻ phẳng, thanh dưới viên nhộng kính mờ; khối CSS "Kiểu iOS" + "Kiểu App Store" cuối style.css; dòng ngày nhỏ trên tiêu đề `.ngay-tren` do ket_noi.js gắn): sales + lễ tân. Màn Tổng quan (id `sap-toi`), Lịch tháng, Phòng, Itinerary, Tìm,
  **Báo cáo tháng** (nút 📊). **Lịch thực tế / Chốt lịch: từ 06/12 chuyển sang app Vận hành, team Lễ tân** (`van-hanh/lich.html` dùng chung `lich_thuc_te.js`, mở bằng sessionStorage `naia-lich-mo` có `khoaPin: 'naia_pin_vh'`; mục "Chốt lịch khách" ở màn Hôm nay của Lễ tân = `oChotLich`, dữ liệu `docVanHanh_` → `chotLich` (`docChotLich_`, có ghi chú booking + itinerary)). Code.gs: `docItin/chotLich/docLich/suaLich/themLich` dùng được cả 2 PIN. App Quản lý không chốt/sửa nữa: nút "Xem lịch" (khi đã chốt) mở `lich.html` gốc ở chế độ chỉ xem (`chiXem: true` trong `naia-lich-mo`), trong đó bấm hoạt động = bình luận cho team (`moBl`, lệnh `binhLuan` PIN QL; `docLich_` gửi kèm `binhLuan` của booking); ngay.html bỏ nút Chốt lịch.
- App **Vận hành** (`van-hanh/`, xanh lá dịu): team Spa / Bếp / Housekeeping / Lễ tân xem việc, bấm "Đã làm", nhận thông báo (Firebase Cloud Messaging).
  **Yoga không thuộc team vận hành** (giáo viên yoga riêng dạy). **Từ 07/12 (naia-v76): Lễ tân bấm "Đã làm" cho lớp yoga** (`cuaToi` van_hanh.js; `canDanhDau` chỉ loại `chung` → yoga tính vào tiến độ / quá giờ; Owner "Team hôm nay" có dòng Yoga). Code.gs vẫn không gửi thông báo khi sửa lớp yoga (TEAM_RIENG).
  Spa / Bếp chỉ thấy việc team mình (`hienCho`; "Khách ra ngoài" chỉ Lễ tân thấy + nhận thông báo). Thẻ việc: tên khách to, không phòng, món/uống to, "Đã làm" = nút tròn ✓ (`.nut-tick`) + 💬 (`.nut-bl-tron`) ở cột phải. Remark chia team: dòng `Remark Spa|Bếp|Lễ tân: …` trong thông tin khách (`NaiaLich.remarkTheoTeam/tachRemark/ghepRemark/luuYTeam`, ket_noi.js; 3 ô `#f-rm-*` ở lich.html); team chỉ thấy Remark của mình, Lễ tân thấy hết. Khung vàng `.remark` (`veLuuY`). **Nhãn đỏ (06/12):** thẻ việc Bếp / Spa hiện nhãn đỏ `.canh-bao-khach` cho dị ứng, ăn kiêng (Bếp) / sức khoẻ, đau, bầu, dị ứng (Spa) — `NaiaLich.canhBaoKhach` dò từ khoá `NGUY_CO` trong thông tin khách; dòng đã lên nhãn không lặp trong khung lưu ý.
- **Housekeeping** (team `hk`, 04/12, Code.gs đổi): việc dọn phòng KHÔNG lưu sẵn, tính từ booking (`NaiaLich.viecDonPhong`: `ra` sau check-out, `vao` trước check-in, `o` trong kỳ ở cần Lễ tân hỏi khách); `docVanHanh_` gửi `booking` (`docBookingVh_`, không remark/tiền) + `donPhong` (tab "Dọn phòng", ID `loai|ma|ngay`); lệnh `donPhong_` (cả 2 PIN). **06/12:** `xuLy_` cũng gửi `donPhong` → app Quản lý (Tổng quan) có mục "Dọn phòng hôm nay" (`donPhongHn`/`khungDonPhong`, app.js) + cảnh báo Cần xử lý (phòng chưa dọn khi khách sắp đến; chưa hỏi khách trong kỳ ở). **Báo trước 1 ngày:** `guiThongBaoDinhKy` từ `GIO_BAO_DP_MAI` (17h) gửi HK (+ Lễ tân) danh sách phòng sau check-out / trước check-in ngày mai (`donPhongMai_`, mốc `TB_DP_MAI`, gửi lại "Cập nhật" nếu đổi); app Vận hành HK có nút "Ngày mai: N phòng" (`data-sang-mai`), app Quản lý có khối "Ngày mai" (`.dp-mai`). Thông báo HK khi lễ tân chọn "Cần dọn" (`TB_DP_MOC`). **Nhắc dọn phòng (06/12):** nút "Nhắc HK" cạnh phòng chưa dọn ở app Quản lý (`data-nhac-dp`, lệnh QL `nhacDonPhong_` gửi thông báo ngay qua `guiTin_`, cách nhau ≥10 phút/phòng, giờ đã nhắc lưu Script Properties `NHAC_DP`, `xuLy_` gửi `nhacDp`); 12:00 tự nhắc HK các phòng khách đến hôm nay chưa dọn (`GIO_TU_NHAC_DP`, mốc `TB_DP_TU_NHAC`). **Lễ tân kiểm tra phòng (06/12):** phòng sau check-out / trước check-in sau khi HK bấm Đã dọn → Lễ tân (app Vận hành, mục "Kiểm tra phòng") bấm "Đạt" hoặc "Dọn lại" + lý do (`sua.kiem`, tab Dọn phòng cột 15–17 "Lễ tân kiểm tra / Kiểm lúc / Người kiểm"); Dọn lại = trả việc về HK (tt rỗng) + thông báo HK ngay; HK dọn lại xong thì chờ kiểm lần nữa. App Quản lý: "Đã dọn · chờ Lễ tân kiểm", "Lễ tân đã kiểm ✓", "Lễ tân yêu cầu dọn lại"; vòng xong chỉ tính phòng đã kiểm Đạt; Cần xử lý báo phòng chờ kiểm (đỏ nếu phòng khách đến sau 13h).
- **Lịch mẫu (06/12):** `NaiaLich.lichMau` (dùng khi chốt lịch mà booking chưa có itinerary) theo PDF "4-Day Wellness Retreat" của Naia: Day1 Arrival (14:00 Check-in, 14:20 massage, 16:00 Yoga/Sound Healing, 18:00 Dinner) · Day2 Refresh · Day3 Recovery · Day cuối Rebalance (… 12:00 Check-out); ở >3 đêm lặp Refresh/Recovery; 1 đêm = Arrival + Rebalance. **Sửa bản nháp trước khi chốt (06/12):** ở trang chốt (lich_thuc_te.js, `dangNhap()`), Lễ tân bấm hoạt động để sửa giờ/tên/team/món/liệu trình, xoá, + Thêm, sửa thông tin khách; chỉ sửa `banNhap` trong máy (id tạm `n#`), bấm Chốt lịch mới gửi `chotLich`. Bản nháp không hiện "Quá giờ".
- **Itinerary gửi khách (06/12):** phải gửi tối thiểu 10 ngày trước ngày đến (`HAN_ITIN`, `hanItin`, app.js). Tab Itinerary cột 8 "Đã gửi khách" (lệnh QL `guiItin_`, `mucLucItin_` → `itin.daGui`); thẻ khách có nút "Đã gửi khách" / "Bỏ đánh dấu" + dòng hạn; từ mốc 10 ngày mà chưa gửi → Cần xử lý (đỏ) + chip. Booking demo dùng chung `NaiaKetNoi.bookingDemo()`.
- 3 PIN: Quản lý, Vận hành (không mở được app Quản lý), Owner (= Quản lý + chế độ Owner).
- `config.js` trống (`NAIA_API_URL = ""`) = **chế độ DEMO** (`ket_noi.js` giả lập mọi lệnh bằng localStorage, khách giả).
- Mỗi lần đổi file web: tăng `PHIEN_BAN` trong `sw.js` (hiện `naia-v82`).
- Hướng dẫn cho người dùng: `HUONG_DAN.md`.

## Trạng thái 07/12/2026
**07/12 naia-v74: đã điền `NAIA_API_URL` (Sheet gốc, hết DEMO).** Phiên cloud không gọi được script.google.com (proxy chặn) → nhờ người dùng thử trên máy.
Trước đó mọi thứ chỉ thử ở DEMO. **Chờ người dùng:**
1. Dán `apps_script/Code.gs` vào Sheet GỐC (Extensions → Apps Script), chạy `datPin` + `datPinVanHanh` + `datPinChu` (3 PIN khác nhau),
   Deploy → Web app (Execute as: Me, Who has access: Anyone) → gửi URL `/exec`.
2. Firebase: dự án `naia-van-hanh` đã tạo, firebaseConfig + VAPID key ĐÃ điền vào `config.js` (04/12/2026).
   Còn: người dùng tự dán khoá .json vào `FCM_SA`; chạy `batThongBao` (sau khi đã dán Code.gs).

**Sau đó Claude:** điền `NAIA_API_URL` trong `config.js`, tăng `PHIEN_BAN`, commit + push;
thử dữ liệu thật; thử thông báo trên 1 iPhone (iOS 16.4+, mở từ màn hình chính) + 1 Android (`thuThongBao`).

**Đã thêm 04/12 (Code.gs đổi):** `xuLy_` gửi kèm `viec` (giờ, hoạt động, team, trạng thái) của booking chưa đi → app Quản lý tính
"quá giờ chưa Đã làm" bằng `NaiaLich.tienDo` / `chuaXongQuaGio` (ket_noi.js). Người dùng chưa dán Code.gs nên dán bản mới là đủ.

**Đưa đón (04/12, Code.gs đổi):** tab "Đưa đón" (`luuXe_` QL, `xongXe_` cả 2 PIN); `xuLy_` + `docVanHanh_` gửi kèm `duaDon`.
Không làm công nợ / tiền (người dùng bỏ). Thanh dưới app Quản lý: Tổng quan · Lịch (Tháng/Phòng) · Theo ngày (`ngay.html`, có thanh dưới riêng, quay về `./?man=`) · Thêm (Đưa đón, Itinerary, Báo cáo, Tìm); icon tự vẽ (svg.ve), không dùng thư viện icon.

**Máy tính Mac / PC (06/12, naia-v70):** cài như app (PWA): Safari Mac File → Add to Dock; Chrome / Edge "Install". manifest `id` phải là đường dẫn tuyệt đối riêng (`/naia-retreat/quan-ly/`, `/naia-retreat/van-hanh/`): `id` tính theo gốc domain, nên `"./"` ở 2 app = cùng 1 id `https://thangminhnghiem.github.io/` → Chrome coi là 1 app (lỗi naia-v70–71, sửa naia-v72); có `display_override`. Tự co giãn: ≥900px thanh dưới thành thanh bên trái (rộng 204px, `body:has(.thanh-duoi)` padding-left 236px, nội dung giữa tối đa 860px, ≥1280px 960px; ô Owner 4 cột); 600–899px nội dung giữa tối đa 720px; <600px như điện thoại. Lưu ý: `nav.thanh-duoi.icon[hidden]{display:none!important}` (không thì `#nav-chu` ẩn vẫn hiện và chặn bấm). Khối CSS "DESKTOP" cuối style.css.

**Giống app thật (06/12, naia-v73):** không zoom: meta viewport `maximum-scale=1, user-scalable=no` ở mọi trang `quan-ly/` + `van-hanh/`; `khongZoom` cuối ket_noi.js chặn chụm 2 ngón (gesture*, touchmove nhiều ngón), Ctrl/⌘ + lăn chuột, Ctrl/⌘ + - 0. CSS cuối style.css: `overscroll-behavior: none` + `overflow-x: clip` cho html/body (không nảy, không kéo ngang ra ngoài, tắt kéo xuống để tải lại), `touch-action: manipulation` (bỏ zoom chạm 2 lần), thanh cuộn ngang `.ke-ngang/.loc-bl/.bang-phong` `overscroll-behavior-x: contain`.

**Owner Today gộp Retreat (06/12, naia-v67):** thanh dưới Owner còn Today · Lịch · Bình luận · Báo cáo (Today mang icon logo Naia). `veChu` = vòng tiến độ + 4 ô + "Retreat đang chạy" (`#ds-rt`, cần để ý lên đầu, "Đang ổn" bên dưới). `data-chu-di="chu-rt"` = cuộn tới `#ds-rt`; `?man=chu-rt` tự về `chu`. `veChuRetreat` không còn dùng trong thanh dưới. **naia-v68:** thêm 2 khối gọn (`details.gon-chu`, 1 dòng tóm tắt, bấm mở): "Team hôm nay" (`khungTeamChu`: Spa/Bếp/Lễ tân x/y + trễ, Housekeeping theo phòng: chưa dọn / đổi khách gấp / chờ kiểm / dọn lại) và "7 ngày tới" (`khung7Ngay`: khách đến, chưa xếp phòng, itinerary đến hạn chưa gửi); lọc nhanh danh sách retreat (`chuLoc`, `data-chu-loc`: Tất cả / Cần để ý / Check-in / Check-out).

**Phòng đổi khách + tên app (06/12, naia-v65–v66):** phòng có khách cũ check-out + khách mới check-in cùng ngày (`gap`) hiện 1 dòng/1 thẻ "Đổi khách" (Đi / Đến): app Quản lý `nhomDoiKhach` + `mucXong` (app.js), app Vận hành `gopDoiKhach` (van_hanh.js, `x.cap` = [ra, vao]); HK bấm Đã dọn / Lễ tân Đạt / Dọn lại 1 lần → ghi `donPhong` cho cả 2 ID (tab Dọn phòng vẫn 2 dòng). Thông báo 17:00 ghi 1 dòng "đổi khách P (A → B) GẤP". Nút chọn Tháng | Phòng, Owner | Quản lý kiểu iOS segmented (`--seg-*`, khối cuối style.css). Tên app "Naia Retreat" (bỏ "4D"; Code.gs vẫn đọc tab cũ "4D Retreat").

**Bỏ trùng (06/12, naia-v64):** bỏ "Tìm booking" trong Thêm (đã có kính lúp), bỏ ô "việc quá giờ" ở Owner Today (vòng tròn đã ghi), bỏ tin Zalo cho Bếp/Spa/Lễ tân ở Theo ngày. **Hỏi lịch ngày mai chuyển sang app Vận hành (Lễ tân):** mục "Hỏi lịch ngày mai" (`oHoiLich`, `data-hoi-lich`) mở `van-hanh/ngay.html` (dùng chung `lich_ngay.js`, sessionStorage `naia-ds-ngay` có `khoaPin`; Code.gs `docNgay/xacNhanNgay` dùng được PIN VH). `ngay.html` của app Quản lý = chỉ xem + bình luận (`laVh()` false: không sửa, không "Đã hỏi").

**Lịch theo ngày (04/12, Code.gs đổi):** `ngay.html` + `lich_ngay.js`: mọi khách trong 1 ngày (mặc định mai), lễ tân hỏi lịch từ hôm trước,
bấm "Đã hỏi khách" (`xacNhanNgay_` → tab "Xác nhận lịch"; `docNgay_`), tin Zalo cho Bếp/Spa/Lễ tân. Tab Lịch thực tế thêm cột 17–19
"Món ăn", "Đồ uống" (`an`, `uong`) cho bữa ăn; cột 19 "Liệu trình" (`lieuTrinh`), cột 20 "Dầu massage" (`dau`, không bắt buộc) cho Spa. `xuLy_` + `docVanHanh_` gửi kèm `xacNhan`. App Quản lý mở trang qua sessionStorage `naia-ds-ngay`.

**Bình luận (04/12, Code.gs đổi):** tab "Bình luận" (`binhLuan_` cả 2 PIN; PIN QL ghi bộ phận `quan_ly`), `docVanHanh_` / `docNgay_` / `xuLy_` gửi kèm `binhLuan`.
Thông báo: tiêu đề theo team máy (`NHAN_TB`), bình luận mới báo team của việc + Lễ tân, bỏ qua máy vừa viết (`maMay_` = hash token). `NaiaLich.blChuaTraLoi`.

**Chế độ Owner (04/12, Code.gs đổi):** PIN thứ 3 `PIN_CHU` (`MA_PIN_CHU`, `datPinChu`), vai trò `chu` = quyền QL + `xuLy_` gửi `vaiTro` và bình luận 30 ngày. Chữ hiện ra là "Owner" (không dùng "Chủ"); tên hàm / biến vẫn `chu`.
App: **chế độ Owner riêng** (nút Owner | Quản lý ở header `#doi-che-do`, localStorage `naia_che_do`, `cheDoChu()`, body `.che-do-chu` màu vàng cát), thanh dưới `#nav-chu`:
Today (`veChu`), Retreat (icon logo Naia, `veChuRetreat`), Lịch (Tháng/Phòng như QL), Bình luận 30 ngày (`veChuBl`, Hay gặp `VAN_DE`, lọc `blLoc`; "chưa xem" = mốc `naia_bl_xem` trên máy, mở tab = đã xem, không ép trả lời). QL: Cần xử lý cũng "chưa xem" (bấm dòng = đã xem, `data-xem-bl`); ngay.html gắn "mới" theo `naia-bl-moc-cu` (sessionStorage), Báo cáo. Màn: `MAN_CHU`.
Gợi ý chưa làm cho Owner: doanh thu, hiệu suất team, khách hài lòng, sắp tới cần chuẩn bị.

**Để sau (người dùng chọn):** doanh thu trong Báo cáo tháng (cần PIN riêng cho chủ, vì app hiện không gửi cột tiền).

**Sheet (04/12, Sheet demo đã dọn):** tab booking đổi tên **"Retreat"** (Code.gs đọc "Retreat" hoặc "4D Retreat").
Status chỉ dùng Upcoming / Đang ở / Finished / Cancelled (app nhận huỷ qua Status). Tab "Tổng" là công thức tự tính. Tab "Naia Spa House" (từ hàng 31 = 8/2026): tiêu đề tháng là công thức, ô phòng do `capNhatLichPhong` (Code.gs, chạy qua onEdit khi sửa tab Retreat) ghi tên + GỘP ô theo số đêm. Trước khi dán Code.gs thì lịch phòng chỉ là ảnh chụp 04/12, không tự cập nhật.

**Menu Naia trên Sheet (07/12, Code.gs):** `onOpen` thêm menu Naia: `sapXepTheoNgayDen` (sort tab Retreat từ hàng 2 theo Check in rồi Check out, đánh lại STT, gọi `capNhatLichPhong`; Check in là chữ hoặc có ô gộp dọc → báo, không xếp; dòng ẩn được tạm hiện rồi ẩn lại đúng booking) + vẽ lại lịch phòng. Không tự xếp khi gõ (dòng nhảy lúc đang nhập).

**Đổi PIN (07/12, naia-v75):** Thêm → "Đổi PIN / Đăng xuất" (`data-them="doi-pin"` → `thoat()`, xoá `naia_che_do`); trước đó app QL không có nút thoát.

## Thử
- Chạy server tĩnh ở thư mục gốc (VD `python3 -m http.server 5173`), mở `http://127.0.0.1:5173/quan-ly/` và `/van-hanh/` ở khung 375×812, sáng + tối.
- Trước khi thử: gỡ service worker + xoá cache, không thì thấy bản cũ.

**Lỗi mã xe (07/12, naia-v77):** `luuXe_` dùng `chu_` (lọc SĐT ≥8 chữ số) cho mã booking → phần ngày "yyyy-mm-dd" bị xoá, mã xe thành "|tên khách" → app báo "Chưa tạo xe". Code.gs giờ lưu `ma` nguyên văn; app khớp xe qua `NaiaLich.xeKhop` (khớp mã, hoặc mã cũ "|tên" + ngày xe trong kỳ ở ±1 ngày). Đừng dùng `chu_` cho mã / ID.

**Thẻ món gọn (08/12, naia-v78):** van_hanh.js `tachMon`: bữa ăn team Bếp mà lễ tân gõ món chung vào tên hoạt động ("Breakfast 9am Grilled cheese Toast") → tên còn "Breakfast", phần còn lại (bỏ giờ) thành Món nếu `an` trống; "lễ tân chưa ghi" chỉ khi không có món. "Mới đổi" chỉ là chip nhỏ `.chip.moi-doi` (chi tiết ở tab Thay đổi, title), không lặp nội dung. Món / Uống chữ 19px đậm.

**Tăng tốc (08/12, Code.gs):** `nhoTam_` nhớ kết quả `xuLy_` (theo vai trò) + `docVanHanh_` 45 giây trong CacheService (chia mảnh 30.000 ký tự); mọi lệnh không thuộc `LENH_DOC` và `onEdit` gọi `doiPhienBanNho_` → bỏ bản nhớ. `NHO_` = mỗi tab lớn đọc 1 lần trong 1 lần gọi (xoá trong `voiKhoa_`). Thêm lệnh đọc mới thì nhớ thêm vào `LENH_DOC`.

**Dọn trong kỳ ở (08/12, naia-v79):** người dùng đổi quy tắc: 'o' bắt đầu từ ngày thứ 2 của retreat (hôm sau check-in), chỉ bỏ ngày check-in (`viecDonPhong`, ket_noi.js). Thay cho quy tắc naia-v52 (từ ngày thứ 3).

**Ẩn thông tin cũ (08/12, naia-v80):** người dùng muốn thông tin cũ không hiện thẳng trên màn hình, chỉ xem khi tìm / bấm mở. Lịch tháng: booking đã đi / huỷ gập vào `details.gap-lai` "Đã đi · đã huỷ"; Owner Bình luận: chuỗi quá 7 ngày (đã xem) gập "Cũ hơn 7 ngày"; Tìm (kính lúp) tìm cả chuyến xe (`dsXe`, tên khách / tài xế / chuyến bay). App Vận hành vốn chỉ có hôm qua → 7 ngày tới.

**Owner · Nhân sự (09/12, naia-v81):** tab thứ 5 `chu-ns` ở thanh dưới Owner (`nhan_su.js`, `window.NaiaNhanSu.html/gan/soCho`, số đỏ `#so-ns` = yêu cầu chờ duyệt). Owner (chủ Naia) xem/sửa lịch làm (Theo ngày · Tháng), duyệt / từ chối nghỉ phép + đổi ca, gửi thông báo lên Bảng tin của app Lịch làm việc (repo naia-lich-lam-viec) theo team, bắt bấm "Đã đọc", xem ai chưa đọc, nhắc (≤1 lần/giờ), bình luận. Sửa ca → thông báo nhân viên + Admin ('mgr') + lịch sử (byName 'Owner'). BẢN DÙNG THỬ: đọc/ghi localStorage `naia-lich-demo-v1` của app Lịch (cùng origin github.io, cùng trình duyệt); khi app Lịch nối Firebase (dự án naia-van-hanh, Owner đăng nhập Google) thì thay phần KHO đầu nhan_su.js. Trong style.css của repo này `.nut-phu` là nút đậm, `.nut-chinh` là nút nhạt. Thiết kế: https://claude.ai/artifact/2c3DEjLavxRiWvegssUFLM
**Nhân sự nối Firestore (09/12, naia-v82):** có `window.NAIA_FIREBASE` và không `?demo` → nhan_su.js dùng Firestore (app Firebase tên 'nhan-su', SDK 10.12.2), Owner đăng nhập Google; quyền = email trong `config/access.owners` (Admin app Lịch nhập ở Cài đặt). `sua(fn)` sửa bản sao rồi `ghiFs` ghi phần khác (setDoc/deleteDoc); lịch tháng tải theo nhu cầu (`canThang`), sửa ô khi tháng chưa tải → báo chờ. `?demo` vẫn dùng localStorage.
**Owner gửi riêng (09/12, naia-v83):** khung "Gửi thông báo" có nút chọn Theo team | Chọn người (`data-kieu`, `data-nguoi`); gửi riêng ghi `people[]` + `teams: []`, `nguoiNhan`/`riengNguoi` tính người nhận. App Lịch đổi tên "Lịch làm việc và Thông báo".
**Việc Owner ↔ thư ký (09/12, naia-v84):** `viec_owner.js` (`window.NaiaViec`). Thắng (Sale online, thư ký Owner, Admin app Lịch) tạo nhắc việc cho Owner, Owner giao việc cho Thắng. Firestore `viec` (rules repo naia-lich-lam-viec: chỉ Admin/Owner), đăng nhập Google dùng chung app Firebase 'nhan-su'. Owner: khung đầu Today (`khungOwner`, Thắng nhắc · Đã giao cho Thắng); chế độ Quản lý: Thêm → "Việc với Owner" (man `viec`, `manAdmin`) + dòng báo đầu Tổng quan (`dongBaoAdmin`). Nhắc: han/lap (tuần/tháng)/hoanDen (1 giờ, sáng mai); giao: tt moi/nhan/xong; trao đổi `bl[]`. ?demo: localStorage `naia-viec-demo-v1`. Chưa có thông báo đẩy khi app tắt.
