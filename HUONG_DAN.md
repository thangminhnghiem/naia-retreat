# Naia Retreat — app Quản lý + app Vận hành

Hai app web (PWA), lưu được ra màn hình iPhone/Android như app thật, dùng chung 1 Google Sheet và 1 Apps Script:

| App | Link | Ai dùng | Làm được gì |
|---|---|---|---|
| **Naia Retreat** (Quản lý, màu coral) | `…/naia-retreat/quan-ly/` | sales + lễ tân | lịch retreat, phòng, itinerary, **chốt / sửa lịch thực tế** |
| **Naia Vận hành** (màu xanh ngọc) | `…/naia-retreat/van-hanh/` | Spa, Bếp, Lễ tân | xem việc hôm nay / ngày mai, lịch từng khách, thay đổi, bấm **"Đã làm"** |

Mỗi app có **mã PIN riêng**. PIN Vận hành không mở được app Quản lý.
Tab **Retreat** (tên cũ "4D Retreat") chỉ được **đọc**, app không sửa. Chỉ hiện: Status, Check in/out, Retreat, Nơi ở, Tên khách, Pax, Remark.
Email, số điện thoại, tiền **không** được gửi về app (số điện thoại/email lỡ ghi trong tên hoặc Remark cũng bị xoá).

## Bước 1 — Gắn Apps Script vào Google Sheet (làm 1 lần, ~5 phút)

1. Mở Google Sheet có tab **Retreat** (đúng file nhân viên đang cập nhật).
2. Menu **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Xoá hết chữ có sẵn trong `Code.gs`, dán toàn bộ nội dung file `apps_script/Code.gs` vào.
4. Tìm dòng `const MA_PIN_MOI = '000000';` → đổi `000000` thành mã PIN bạn muốn (4–8 chữ số). Bấm biểu tượng **Lưu** (đĩa mềm).
5. Ở ô chọn hàm phía trên (cạnh nút **Chạy / Run**), chọn `datPin` → bấm **Chạy**.
   - Google hỏi quyền: **Xem lại quyền** → chọn tài khoản → **Nâng cao (Advanced)** → **Đi tới … (không an toàn)** → **Cho phép**.
   - (Báo "không an toàn" vì script do bạn tự viết, chưa qua Google duyệt — bình thường.)
   Làm tương tự với **PIN Vận hành**: sửa dòng `const MA_PIN_VAN_HANH = '000000';` (phải khác PIN Quản lý),
   Lưu, chọn hàm `datPinVanHanh` → **Chạy**. Đưa PIN này cho team Spa / Bếp / Lễ tân.
   **PIN Owner** (chỉ Owner giữ): sửa dòng `const MA_PIN_CHU = '000000';` (khác 2 PIN trên), Lưu, chọn hàm `datPinChu` → **Chạy**.
   PIN Owner làm được mọi thứ như PIN Quản lý, thêm **chế độ Owner** (xem dưới).
6. (Không bắt buộc) đổi lại `MA_PIN_MOI`, `MA_PIN_VAN_HANH`, `MA_PIN_CHU` thành `'000000'` rồi Lưu, để mã PIN không nằm trong code.
7. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)** → bánh răng → **Ứng dụng web (Web app)**:
   - Thực thi với tư cách (Execute as): **Tôi (Me)**
   - Người có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)**
   - Bấm **Triển khai** → chép **URL ứng dụng web** (kết thúc bằng `/exec`).
8. Gửi URL đó cho Claude (hoặc tự dán vào `config.js` trên GitHub, xem Bước 3).

Đổi PIN sau này: sửa `MA_PIN_MOI` (hoặc `MA_PIN_VAN_HANH`, `MA_PIN_CHU`), Lưu, chạy lại `datPin` (hoặc `datPinVanHanh`, `datPinChu`). Không cần triển khai lại.
Từ bản có itinerary (chặng 2), script dùng cả `doGet` (đọc lịch) và `doPost` (lưu / mở itinerary) — chỉ cần 1 lần triển khai, 1 URL.
Sửa code Apps Script thì phải **Triển khai → Quản lý triển khai → bút chì → Phiên bản: Phiên bản mới → Triển khai** (URL giữ nguyên).

## Bước 2 — Lưu app ra màn hình điện thoại

Mở link app (GitHub Pages) rồi:

- **iPhone (Safari):** bấm nút **Chia sẻ** (ô vuông có mũi tên lên) → **Thêm vào MH chính (Add to Home Screen)** → **Thêm**.
  Phải dùng **Safari** (Chrome trên iPhone cũng có mục này ở menu Chia sẻ từ iOS 16.4).
- **Android (Chrome):** bấm **⋮** góc phải → **Thêm vào màn hình chính / Cài đặt ứng dụng** → **Cài đặt**.

Lần đầu mở app: nhập mã PIN. App nhớ PIN trên máy đó. Mất mạng vẫn xem được bản lưu gần nhất.

## Bước 3 — Sửa link Apps Script trên GitHub (nếu tự làm)

Vào repo trên github.com → mở file `config.js` → bấm biểu tượng bút chì → dán URL vào giữa hai dấu `""` →
**Commit changes**. Khoảng 1–2 phút sau app cập nhật.

## Các màn trong app

Thanh dưới (app Quản lý) có 4 icon: **Tổng quan · Lịch** (trong đó chuyển *Tháng / Phòng*) **· Theo ngày · Thêm**
(Đưa đón, Itinerary, Báo cáo tháng, Tìm booking). Nút **kính lúp** góc trên = tìm booking nhanh.

- **Đưa đón** (Thêm → Đưa đón; khung Cần xử lý cũng bấm vào được): mỗi chuyến xe 1 dòng ở tab **Đưa đón** của Google Sheet (tự tạo, đừng sửa tay).
  - Tạo: nút **Thêm chuyến** ở màn Đưa đón, hoặc **Thêm xe** trên thẻ khách (điền sẵn khách, ngày đến/đi, số khách).
    Ghi: Đón / Tiễn, ngày, giờ, chuyến bay, điểm đón, số khách, hành lý, xe, tài xế (mặc định anh Hiệu), ghi chú.
  - **Copy tin cho tài xế** → dán vào Zalo; chuyến tự chuyển sang "Đã báo".
  - Lễ tân (app Vận hành) thấy chuyến trong Hôm nay / Ngày mai, bấm **Đã đón / Đã tiễn**.
  - Khung **Cần xử lý** báo: chuyến 48 giờ tới chưa báo tài xế; chuyến qua giờ 60 phút chưa bấm xong;
    khách đi ngày mai chưa có xe tiễn (bấm **Tự đi** nếu khách không cần xe).
  - Không lưu số điện thoại, không tính tiền.

- **Tổng quan** (màn mở đầu): khung **Cần xử lý** hiện 3 việc gấp nhất, bấm "Xem thêm" để thấy hết. Một dòng số liệu
  (khách đang ở · đến mai · booking 7 ngày tới). Booking xếp theo ngày khách đến, mỗi ngày có nhãn đếm ngược.
  Mỗi thẻ khách **gọn**: tên, ngày, phòng + chip việc còn thiếu (Chưa chốt lịch, Chưa báo xe, Chưa có itinerary…).
  **Bấm vào thẻ** để mở chi tiết: remark, chuyến xe và các nút Thêm xe / Tạo itinerary / Chốt lịch / Xem lịch.
- **Lịch tháng:** ô viền xanh + số `+2` = ngày có khách đến; số nhỏ màu xanh dương = số khách ở đêm đó;
  chấm cam = có khách đi. Bấm một ngày → xem khách đến / đang ở / đi ngày đó. Dưới cùng: mọi booking đến trong tháng.
- **Phòng** (thay cho tab Naia Spa House, tính từ cột **Nơi ở** của tab Retreat):
  - Bảng **theo từng tháng** (1 → cuối tháng, dùng chung tháng với màn Tháng): mỗi phòng 1 hàng, thanh tên khách kéo từ ngày đến tới ngày đi;
    ‹ › đổi tháng, vuốt ngang để xem cả tháng (tháng này tự cuộn tới hôm qua).
    Bấm thanh → xem chi tiết booking.
  - **Trùng phòng:** 2 booking cùng phòng `SPA - LÚA` hoặc `SPA - TRƯỚC` chồng đêm nhau → thanh đỏ + cảnh báo
    (màn Tổng quan cũng báo). KA, NAIA MỚI có nhiều phòng nên không báo trùng.
  - **Chưa xếp phòng:** booking sắp tới chỉ ghi `SPA` (chưa rõ LÚA hay TRƯỚC) hoặc để trống Nơi ở.
  - **Phòng trống 60 ngày tới** của SPA - LÚA và SPA - TRƯỚC (đã trừ những ngày đang giữ phòng).
  - **Giữ phòng** (từ naia-v123): phòng dùng cho việc khác, không phải retreat (VD TTC). Bấm **Giữ phòng** dưới bảng → chọn phòng, từ ngày giờ,
    đến ngày giờ, lý do → **Lưu**. Bảng hiện thanh xám. Bấm thanh xám (hoặc dòng trong mục Giữ phòng) để sửa hoặc **Bỏ giữ phòng**.
    Trùng với booking retreat thì app báo đỏ ở Cần xử lý. Không tính vào công suất, báo cáo, itinerary, dọn phòng.
    Lưu ở tab **Giữ phòng** của Sheet Retreat (tự tạo); tab **Naia Spa House** tô xám những ngày đó. Cần dán `Code.gs` mới + triển khai Phiên bản mới.
  - Cách ghi Nơi ở: `SPA - LÚA`, `SPA - TRƯỚC` (viết `SPA-LÚA`, `SPA- LÚA` cũng được).
    Thêm phòng đơn mới: sửa dòng `PHONG_DON` đầu file `app.js`.
- **Itinerary** (app Naia Itinerary gộp vào, thư mục `itinerary/`): tạo lịch trình cho khách, xuất PNG/PDF,
  copy tin nhắn Zalo cho team Spa / Yoga / Bếp / Lễ tân. Trên mỗi thẻ khách chưa kết thúc có nút
  **✎ Tạo itinerary** → mở itinerary đã điền sẵn tên, ngày (Day 1 · Mon 7 Dec…), số ngày, số khách, phòng,
  Remark.
  - Trong trang itinerary có khung **"Lưu lên Google"**: bấm để lưu itinerary vào tab **Itinerary** của Google Sheet
    (tự tạo lần đầu, mỗi booking 1 dòng; lưu lại thì ghi đè). Khung báo "Chưa lưu" / "Có thay đổi chưa lưu" / "Đã lưu lúc…".
  - Thẻ khách hiện **✓ Có itinerary · lưu lúc…** + nút **Mở itinerary** (ai trong team cũng mở được, trên máy nào cũng được),
    hoặc **⚠ Chưa có itinerary** (đỏ nếu khách đến trong 7 ngày tới). Màn Tổng quan báo booking 7 ngày tới chưa có itinerary.
  - Itinerary nối với booking bằng **ngày đến + tên khách**; đổi tên khách trong Sheet vẫn khớp (dò thêm theo số hàng + ngày đến).
  - Đừng sửa tay cột "Dữ liệu itinerary" trong tab Itinerary.
- **Lịch thực tế** (cho team vận hành): itinerary gửi khách chỉ là lịch mẫu trước khi đến; lịch thật đổi nhiều sau khi khách tới.
  - Thẻ khách (từ 1 ngày trước khi đến tới lúc đi) có nút **Chốt lịch**. Bấm lúc khách check-in → app chép itinerary đã lưu
    (chưa có itinerary thì dùng lịch mẫu theo số đêm) thành lịch thực tế, mỗi hoạt động 1 dòng ở tab **Lịch thực tế** (tự tạo).
    Itinerary gửi khách vẫn giữ nguyên.
  - **Theo dõi team đã làm chưa:** thẻ khách hiện "Team đã làm 7/14 việc" + thanh tiến độ. Việc đã **quá giờ kết thúc 15 phút**
    (không ghi giờ kết thúc thì tính 60 phút) mà team chưa bấm "Đã làm" → thẻ đỏ, liệt kê từng việc, và khung **Cần xử lý**
    ở màn Tổng quan báo "N việc quá giờ, team chưa bấm Đã làm". Trang lịch của khách cũng gắn nhãn đỏ "Quá giờ" cho việc đó.
    Không tính: bữa ăn và đồ uống của Bếp (tự tính là xong), lịch riêng của khách, việc đã huỷ.
  - App Vận hành: màn **Hôm nay** có mục "Hôm qua quên bấm" để team bấm bù việc hôm qua quên bấm.
  - Sau khi chốt, nút đổi thành **Sửa lịch thực tế**: bấm vào hoạt động để **dời giờ / đổi ngày / đổi dịch vụ / chuyển team / ghi chú /
    huỷ**, hoặc **+ Thêm** hoạt động mới. Mỗi hoạt động có **Từ giờ** và **Đến giờ** (Đến giờ không bắt buộc). Mỗi lần sửa ghi lại **ai sửa, lúc nào, sửa gì** (lần đầu app hỏi tên bạn).
  - **Lịch theo ngày** (nút **Theo ngày** ở thanh dưới): tất cả khách ở trong 1 ngày, mặc định **ngày mai**.
    Mỗi khách là 1 thẻ gọn (tên, phòng, Chưa hỏi / Đã hỏi, số hoạt động, bữa chưa hỏi món). **Bấm tên khách** để mở lịch;
    bấm "Đã hỏi khách" thì thẻ tự thu lại. Phần **Bếp · ăn uống** cũng bấm để mở.
    Cách làm hằng ngày của lễ tân:
    1. Chiều hôm trước, hỏi từng khách lịch ngày mai: giờ spa, có ra ngoài không, **món ăn và đồ uống** từng bữa.
    2. Bấm vào hoạt động để sửa. Bữa ăn (team Bếp) có ô **Món ăn** và **Đồ uống**; việc Spa có ô **Liệu trình** (lực, vùng tránh…) và **Dầu massage** khách chọn (không bắt buộc, gõ hoặc chọn gợi ý).
       Nhãn "chưa hỏi món" nghĩa là chưa ghi món. App Vận hành: Bếp thấy món + đồ uống, Spa thấy liệu trình + sức khoẻ, ngay trên thẻ việc.
    3. Hỏi xong khách nào thì bấm **Đã hỏi khách** của khách đó (lưu ở tab **Xác nhận lịch**, tự tạo).
    4. Team Spa, Bếp, Lễ tân thấy ngay trong app Vận hành, kèm dòng "Lễ tân đã hỏi lịch 2/3 khách". Cần nhắn nhóm Zalo thì bấm
       **Tin cho Bếp / Spa / Lễ tân** để copy tin (Bếp: số suất từng bữa, món, đồ uống, dị ứng).
    - Từ 12h trưa, khung Cần xử lý báo "N khách chưa hỏi lịch ngày mai".
    - Khách chưa chốt lịch hiện nút **Chốt lịch** ngay trong trang này.
  - Ô **Thông tin khách cho team**: ăn uống, sức khoẻ, yêu cầu (lấy từ phần Team briefing của itinerary; không lấy số điện thoại).
  - Team được xếp tự động theo từ khoá: massage, scrub, foot bath… → Spa; yoga, meditation, sound healing… → Yoga;
    breakfast, lunch, dinner… → Bếp; còn lại → Lễ tân. Sai thì sửa team trong hộp sửa.
  - **Khách ra ngoài** (lịch riêng của khách, không có trong itinerary mẫu — VD 16:00–17:00 đi phố cổ): bấm **+ Thêm** ở ngày đó →
    ghi Từ giờ, **Đến giờ** (bắt buộc), tên (VD `Đi phố cổ`) → team tự chọn **🚶 Khách ra ngoài** (gõ phố cổ, old town, free time,
    tự do, đi chợ, shopping, tham quan, biển… là tự nhận; không thì chọn tay) → **Thêm**.
    - **Lễ tân** thấy thẻ sọc xám "🚶 Khách ra ngoài 16:00–17:00", nhận thông báo khi thêm / đổi / huỷ (Spa / Bếp không thấy, chỉ xem việc của team mình).
      Không có nút "Đã làm", không tính vào số việc.
    - Hoạt động nào của khách nằm trong giờ khách vắng (VD massage 16:30) bị đánh dấu đỏ **⚠ Trùng giờ khách vắng** ở cả 2 app;
      lúc lưu, app Quản lý hỏi lại "Vẫn lưu?". Bếp thấy "⚠ vắng 16:00–17:00" cạnh tên khách nếu trùng bữa.
    - Biết trước khi khách đến thì ghi luôn vào itinerary (giờ dạng `4:00-5:00pm`), lúc Chốt lịch sẽ tự chép sang kèm giờ kết thúc.
  - **Yoga** (yoga, meditation, sound healing, breathwork…): lớp yoga xếp theo lịch tháng, do team giáo viên yoga riêng phụ trách,
    **không thuộc app Vận hành**. Hoạt động yoga vẫn nằm trong lịch thực tế của khách (để lễ tân biết khách có lớp lúc mấy giờ),
    nhưng không có nút "Đã làm", không tính vào số việc, không gửi thông báo.
  - Màn Tổng quan báo khách đã check-in mà chưa chốt lịch. Khách đang ở hiện đủ thẻ ở mục **Đang ở**.
  - Đừng sửa tay tab **Lịch thực tế** trong Sheet (cột ID, Ngày dạng `2026-12-07`, Giờ / Đến giờ dạng `14:30`).
- **Chế độ Owner** (chỉ khi mở app bằng **PIN Owner**): đầu trang có nút **Owner | Quản lý** để chuyển (máy nhớ lựa chọn).
  Chế độ Owner có màu vàng cát nhạt và thanh dưới riêng: **Today (chỉ chữ) · Retreat (logo Naia) · Lịch · Bình luận · Báo cáo**.
  Chế độ Quản lý là app như bình thường (Tổng quan, Lịch, Theo ngày, Thêm).
  - **Today**: 6 ô — khách đang ở, khách đến / đi, việc team đã làm x/y, việc quá giờ, bình luận chưa xem,
    xe chưa báo / lịch chưa chốt. Ô đỏ nhạt = cần để ý, bấm ô để mở chi tiết. Dưới là **Retreat cần để ý** (chỉ booking có vấn đề).
  - **Retreat**: mọi booking đang ở — Ngày 2/4, thanh tiến độ việc team, nhãn vấn đề (quá giờ, chưa hỏi lịch mai,
    chưa chốt lịch, bình luận mới). Bấm thẻ → việc hôm nay (✓ đã làm, đỏ = quá giờ) + nút **Mở lịch theo ngày**.
  - **Bình luận**: bình luận nhân viên 30 ngày. Dòng **Hay gặp** đếm vấn đề lặp lại (khách đến muộn, hết dầu / đồ dùng, khách khen…).
    Lọc **Chưa xem / Tất cả / Spa / Bếp / Lễ tân**; bình luận chưa xem có nhãn **Mới**. Mở tab Bình luận là tính đã xem (nhớ trên máy). Không bắt buộc trả lời; muốn trả lời thì bấm **Mở ngày này ›** rồi trả lời ngay trên việc
    (team thấy tên kèm "Owner").
  - **Lịch**: lịch Tháng / Phòng giống chế độ Quản lý.
  - **Báo cáo**: Báo cáo tháng.
- **Tìm:** tìm theo tên khách, retreat, nơi ở, ghi chú (gõ không dấu cũng được).
- **Báo cáo tháng** (nút biểu đồ 📊 góc trên phải, cho chủ doanh nghiệp): ‹ › để đổi tháng.
  - Ô số: **retreat đến trong tháng** (kèm số khách ở tiếp từ tháng trước), **khách đến**, **đêm khách**,
    **công suất Spa House** (SPA - LÚA + SPA - TRƯỚC), **số đêm trung bình / retreat**, **booking huỷ** —
    mỗi ô so với tháng trước (▲ / ▼).
  - Biểu đồ **khách ở mỗi đêm** (bấm cột để xem số), **retreat đến theo tháng** (6 tháng trước → 2 tháng sau; cột nhạt = tháng
    chưa tới, còn tăng), **theo loại retreat**, **công suất từng phòng**, và bảng **chuẩn bị** (bao nhiêu booking đã có itinerary,
    đã chốt lịch, chưa xếp phòng, trùng phòng).
  - Tháng hiện tại tính cả booking sắp đến trong tháng. Booking huỷ không tính vào khách / đêm.
  - **Chưa có doanh thu:** app không gửi cột tiền từ Sheet (vì người có PIN Quản lý đều xem được).

Booking có chữ **HUỶ / HỦY** trong tên hoặc Remark bị gạch ngang và không tính vào số khách.

## App Naia Vận hành (link `van-hanh/`)

Lưu ra màn hình giống Bước 2, nhưng mở link có `/van-hanh/` ở cuối. Lần đầu: nhập **PIN Vận hành**, chọn team (đổi lại bằng nút team trên cùng).

- **Remark theo team:** trong app Quản lý → Lịch thực tế → **Sửa thông tin khách** có 3 ô **Remark cho Spa / Bếp / Lễ tân**.
  Lúc chốt lịch, Remark trong Sheet được tự chia nếu ghi kiểu `Spa: lực nhẹ; Bếp: ăn chay; đón sân bay 10:30`
  (phần không ghi team → Lễ tân). Dòng "Ăn uống: …" → Bếp, "Sức khoẻ: …" → Spa, "Yêu cầu: …" → chỉ Lễ tân.
- **Spa / Bếp chỉ thấy việc của team mình** (không thấy việc team khác, không thấy "Khách ra ngoài").
- **Hôm nay / Ngày mai:** việc của team mình theo giờ; mỗi việc có **tên khách (chữ to)**, số khách nếu từ 2 người, **món ăn / đồ uống (chữ to)**,
  lưu ý (Spa: sức khoẻ; Bếp: ăn uống), **Remark và Ghi chú của lễ tân nằm trong khung vàng nổi bật**. Remark chia theo team: Spa chỉ thấy Remark Spa, Bếp chỉ thấy Remark Bếp, Lễ tân thấy tất cả. Không hiện phòng. Việc vừa bị đổi có viền + dòng **↻ Mới đổi**; việc bị huỷ bị gạch; quá giờ chưa làm có nhãn đỏ **Quá giờ**.
  Làm xong bấm **nút tròn ✓** bên phải thẻ → lễ tân / quản lý thấy ✓ Đã làm trong app Quản lý (bấm lại để bỏ).
  **Bếp không phải bấm:** qua giờ ăn (giờ kết thúc + 15 phút; không ghi giờ kết thúc thì tính 60 phút) thì bữa tự tính là **Đã xong**, không bị báo quá giờ. Khách không ăn hay đổi món thì Bếp bấm nút bình luận.
  Đầu trang: **Đã làm x/y** + thanh tiến độ. Việc còn phải làm ở trên; việc đã làm gom xuống cuối (**Đã làm (n)**, bấm để mở).
  Dòng đỏ "Lễ tân chưa hỏi lịch: …" chỉ hiện khi còn khách chưa hỏi.
- **Bếp:** việc chia theo bữa, đầu mỗi bữa ghi tổng **số suất**; từng thẻ có món, đồ uống, ăn kiêng của khách.
- **💬 Bình luận:** mỗi thẻ việc có nút tròn 💬 dưới nút ✓. Bấm vào → chọn câu gợi ý (Khách đến muộn, Hết dầu…)
  hoặc tự viết → **Gửi** (lần đầu ghi tên). Lễ tân / quản lý trả lời ngay dưới; câu trả lời mới nhất hiện trên thẻ việc.
  App Quản lý: khung Cần xử lý báo "N bình luận mới của team (chưa xem)" — bấm dòng đó là mở Theo ngày và tính đã xem (nhớ trên máy). Bình luận mới có chữ **mới**; không bắt buộc trả lời. Ở **Theo ngày** bấm vào hoạt động → phần **Bình luận của team** để trả lời.
  Bình luận lưu ở tab **"Bình luận"** trong Sheet (chỉ chữ, rất nhẹ). Có thông báo điện thoại cho team của việc + Lễ tân.
- **Thông báo** ghi tên bộ phận ở tiêu đề: 🧖 SPA · …, 🍳 BẾP · …, 🛎 LỄ TÂN · … (máy Lễ tân có thêm [Spa] / [Bếp] đầu dòng).
- **Lễ tân** thấy việc của mọi team (trừ lớp yoga). Màn **Khách** vẫn hiện lớp yoga của khách để xem, ghi "giáo viên phụ trách".
- **Khách:** danh sách khách đã chốt lịch + tiến độ; bấm để xem dòng thời gian từng ngày.
- **🧹 Housekeeping (dọn phòng):** chọn team **Housekeeping**. App tự tạo lịch dọn từ tab Retreat (cột Check in, Check out, Nơi ở), không cần nhập tay:
  1. **Sau check-out**: ngày khách đi, sau **12:00** (có ghi giờ xe tiễn nếu đã tạo chuyến Đưa đón).
  2. **Trước check-in**: ngày khách đến, xong trước **14:00**.
     Cùng phòng vừa có khách trả vừa có khách đến trong ngày → thẻ viền đỏ **dọn gấp**.
  3. **Trong kỳ ở**: mỗi ngày giữa kỳ ở. **Lễ tân hỏi khách trước** → trong app Vận hành (team Lễ tân), mục
     **Hỏi khách dọn phòng**: ghi giờ khách muốn (không bắt buộc) → bấm **Cần dọn** hoặc **Không cần**.
     Housekeeping thấy "Chờ lễ tân hỏi khách" cho tới khi lễ tân chọn; chọn "Cần dọn" thì máy Housekeeping nhận thông báo.
  Dọn xong bấm **nút tròn ✓**. Lễ tân xem tiến độ ở mục **Housekeeping · đã dọn x/y phòng**. Tab **Khách** của Housekeeping = phòng nào có khách 7 ngày tới.
  Trạng thái lưu ở tab **"Dọn phòng"** trong Sheet (tự tạo lần đầu). Giờ check-in / check-out mặc định: sửa `GIO_CHECK_IN`, `GIO_CHECK_OUT` trong `ket_noi.js`.
  Việc dọn thêm (thay khăn, turn-down…) thì thêm hoạt động ở Lịch thực tế, chọn team **Housekeeping**.
- **Thay đổi:** mọi thay đổi trong 24 giờ qua (chấm đỏ trên thanh dưới = có thay đổi mới chưa xem). Nút **Copy tin nhắn Zalo**
  để dán vào nhóm Zalo của team.
- App tự tải lại mỗi 3 phút khi đang mở. Team **không sửa được lịch**, chỉ đánh dấu Đã làm.
- **Thông báo điện thoại** 🔔 (dùng được trên cả iPhone và Android): khi lễ tân / sales đổi lịch, điện thoại của team đó tự báo (không cần mở app).
  Bật ở ô **"Bật thông báo"** đầu màn Hôm nay (hoặc nút 🔕 trên cùng) → **Cho phép**. Cần làm phần
  "Cài thông báo (Firebase)" bên dưới một lần trước.
  - **iPhone:** cần iOS 16.4 trở lên và phải mở app **từ icon trên màn hình chính** (mở trong Safari không nhận được).
  - **Android:** dùng Chrome.
  - Báo gì: việc của **hôm nay → 2 ngày tới** bị dời giờ / đổi / huỷ / thêm, việc bị đổi sang ngày khác, khách mới chốt lịch,
    sửa thông tin khách. Team nào nhận việc của team đó; **Lễ tân nhận tất cả**. Bấm "Đã làm" thì không báo.
  - Thông báo đến chậm nhất khoảng **5 phút** (Apps Script gom các thay đổi 5 phút một lần → 1 thông báo).
  - Bấm vào thông báo → mở màn **Thay đổi**. Tắt trên 1 máy: bấm 🔔 trên cùng.

## Cài thông báo (Firebase) — làm 1 lần, ~15 phút

Firebase là dịch vụ miễn phí của Google dùng để gửi thông báo tới điện thoại. Làm bằng máy tính.

**A. Tạo dự án Firebase**
1. Mở <https://console.firebase.google.com>, đăng nhập Gmail (nên dùng tài khoản đang giữ Google Sheet).
2. Bấm **Tạo dự án (Create a project)** → đặt tên, ví dụ `naia-van-hanh` → tắt **Google Analytics** (không cần) → **Tạo**.

**B. Lấy mã cấu hình web (công khai — gửi cho Claude được)**
3. Trong dự án, bấm biểu tượng **`</>`** (Web) → đặt tên `Naia Vận hành` → **không** tick Firebase Hosting → **Register app**.
4. Màn hình hiện đoạn `const firebaseConfig = { apiKey: "...", ... };` → chép **phần trong ngoặc `{ … }`**.
5. Bấm bánh răng ⚙ (cạnh "Project Overview") → **Project settings** → tab **Cloud Messaging** → mục **Web Push certificates** →
   **Generate key pair** → chép chuỗi dài ở cột **Key pair**.
6. Gửi 2 thứ ở bước 4 và 5 cho Claude (hoặc tự dán vào `config.js`: `window.NAIA_FIREBASE = { … };` và `window.NAIA_VAPID_KEY = "…";`).

**C. Khoá gửi thông báo (BÍ MẬT — không gửi cho ai, kể cả Claude)**
7. Vẫn trong **Project settings** → tab **Service accounts** → **Generate new private key** → **Generate key** → máy tải về 1 file `.json`.
8. Mở file đó bằng **Notepad** → `Ctrl + A` → `Ctrl + C`.
9. Mở **Apps Script** của Google Sheet → bánh răng ⚙ **Cài đặt dự án (Project Settings)** bên trái → kéo xuống cuối,
   **Thuộc tính tập lệnh (Script properties)** → **Thêm thuộc tính tập lệnh** → Thuộc tính: `FCM_SA` → Giá trị: `Ctrl + V` →
   **Lưu thuộc tính tập lệnh**.
10. Xoá file `.json` vừa tải (đã nằm trong Apps Script rồi), rồi dọn cả Thùng rác.

**D. Bật**
11. Dán bản `apps_script/Code.gs` mới vào Apps Script → Lưu → **Triển khai → Quản lý triển khai → bút chì → Phiên bản mới → Triển khai**.
12. Chọn hàm `batThongBao` → **Chạy** → Google hỏi thêm quyền ("kết nối với dịch vụ bên ngoài", "chạy khi bạn không có mặt") → **Cho phép**.
    Nhật ký báo "Đã bật thông báo…" là xong. (Lỗi "Firebase Cloud Messaging API has not been used…": mở đường link trong lỗi → **Bật (Enable)** → chạy lại.)
13. Từng nhân viên mở app Vận hành → **Bật thông báo** → **Cho phép**. Mỗi máy bật sẽ thêm 1 dòng ở tab **Thiết bị** (tự tạo, đừng sửa tay).
14. Thử: chạy hàm `thuThongBao` → mọi máy đã bật nhận "Naia · Thử thông báo".

Tắt thông báo cho cả team: chạy hàm `tatThongBao`. Máy nào gỡ app / chặn thông báo sẽ tự bị xoá khỏi tab Thiết bị.

## Mini-retreat (gói theo khung giờ, không lưu trú) — cài 1 lần, ~5 phút

Dữ liệu Mini-retreat nằm ở file Google Sheet RIÊNG "Naia Mini-retreat" (không chung file Retreat). Phần đọc / ghi nằm trong CÙNG Apps Script của file Retreat (tệp `Mini.gs`), nên dùng chung PIN, chung link /exec, chung thông báo.

1. Mở file **Retreat** → **Tiện ích mở rộng → Apps Script**.
2. Mở tệp `Code.gs`, xoá hết, dán toàn bộ `apps_script/Code.gs` mới.
3. Bấm **+** cạnh chữ "Tệp" → **Tập lệnh** → đặt tên `Mini` → xoá hết, dán toàn bộ `apps_script/Mini.gs`.
4. Trong tệp Mini, dòng `const MINI_ID_MOI = '';`: dán link file "Naia Mini-retreat" vào giữa 2 dấu `'` → bấm 💾 Lưu.
5. Ở ô chọn hàm phía trên, chọn **datFileMini** → **Chạy** → cho phép quyền (lần đầu Google hỏi quyền mở file khác). Nhật ký ghi "Đã nối file Mini-retreat …" là xong.
   - Hàm này: nhớ ID file, đặt khu vực / múi giờ Việt Nam, cài ô chọn trong tab Booking, sửa tab Hướng dẫn, bật chạy tự động mỗi 5 phút.
6. Xoá link vừa dán ở bước 4 (để trống lại `''`) → Lưu. (Chạy lại datFileMini sau này không cần dán lại.)
7. **Triển khai → Quản lý bản triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai** (link /exec giữ nguyên).

### Dùng
- **App Quản lý:** Tổng quan có nút chọn **Retreat | Mini-retreat**. Ở Mini-retreat: Cần xử lý (vượt chỗ, việc quá giờ, bình luận mới), Hôm nay theo khung giờ (x/tối đa khách), Sắp tới. Nút **+** ở trên = thêm booking (chọn gói, thấy còn bao nhiêu chỗ). Bấm 1 booking = xem dịch vụ con, team đã làm chưa, bình luận, Sửa / Huỷ. **Thêm → Gói Mini-retreat** = xem gói (chỉ xem; sửa trong tab Gói).
- **Chế độ Hương:** Today cũng có nút chọn **Retreat | Mini-retreat** (giống Quản lý, có nút + thêm booking).
- **Báo cáo riêng:** màn Báo cáo (Hương: thanh dưới; Quản lý: Thêm → Báo cáo tháng) có nút chọn **Retreat | Mini-retreat**. Báo cáo Mini: số booking, khách, huỷ (so với tháng trước), khung hết chỗ, % việc team làm xong, khách mỗi ngày, booking theo tháng, theo gói, theo nguồn. Không có tiền (doanh thu xem tab Tổng trong Sheet).
- **Nhập booking thẳng trên Sheet:** tab Booking, chỉ cần **Ngày, Gói, Tên khách** (Số khách trống = 1). Mã, Nhóm, Bắt đầu, Kết thúc, Người nhập, Lúc nhập để trống, script tự điền; Lịch thực tế cho team tự tạo trong vòng 5 phút (có người mở app thì có ngay). Gói có 2 khung giờ cùng tên → chọn thêm Bắt đầu. Dòng thiếu / gói không rõ → ô Gói có ghi chú (tam giác đen ở góc ô) nói thiếu gì.
- **Trạng thái:** Sắp tới → Đang diễn ra → Done tự đổi theo giờ của gói (chọn tay được). Chọn **Huỷ** = team thấy việc bị huỷ. Xoá hẳn dòng booking cũng huỷ các việc chưa tới.
- **Đổi ngày / đổi gói** trên Sheet: lịch tự tạo lại nếu chưa việc nào "Đã làm" (món / liệu trình đã ghi được giữ lại).
- **Tiền:** cột Thành tiền (cuối tab Booking) Thắng tự nhập; tab Gói có giá. App KHÔNG đọc, KHÔNG hiện, KHÔNG ghi đè các cột này.
- **Thanh toán (từ naia-v114):** tab Booking có thêm cột 18 **Thanh toán** (Đã trả trước / Trả khi đến / Đã thu tại Naia) và cột 19 **Thu tiền lúc** (app tự ghi). Cột tự thêm khi chạy `datFileMini` (hoặc trong vòng 5 phút). Khi thêm booking trên app phải chọn Đã trả trước hoặc Trả khi đến. **App Vận hành (Lễ tân):** thẻ việc đầu tiên của booking (thường là Welcome) hiện "Khách đã trả trước" (xanh) hoặc "Thu tiền khi khách đến" (đỏ) + nút **Đã thu**; bấm dòng "Đã thu tiền" để bỏ. Spa / Bếp không thấy. **App Quản lý:** chip trên thẻ booking, nút Đã thu trong chi tiết; Cần xử lý báo booking trả khi đến đã qua giờ kết thúc mà chưa thu, và booking 3 ngày tới chưa ghi thanh toán. Chỉ trạng thái, KHÔNG có số tiền.
- **Khách không đến / đến muộn (từ naia-v115):** Lễ tân (app Vận hành) trên thẻ việc đầu tiên của booking (thường là Welcome): **Khách không đến** (chỉ hiện từ giờ bắt đầu gói, hỏi lại trước khi lưu) → các việc chưa làm dừng lại, Bếp / Spa nhận thông báo "dừng chuẩn bị"; bấm **Khách đã đến** để mở lại. **N khách · Sửa** = sửa số khách (nhóm chỉ vài người đến), Bếp / Spa nhận thông báo. **Sửa giờ** trên từng việc (khách đến muộn) → team của việc nhận giờ mới; tab Lịch thực tế cột 17 "Sửa giờ" = x để script không đặt lại giờ theo tab Gói. App Quản lý: Cần xử lý báo "Khách chưa đến?" khi quá giờ bắt đầu 15 phút mà Welcome chưa bấm; chi tiết booking có nút Khách không đến / đã đến. Sheet: Trạng thái thêm **Không đến** (chọn tay cũng được, script không tự đổi). Báo cáo: ô "Huỷ · không đến", khách không đến không tính vào số khách.
- **Ăn uống / Sức khoẻ của khách (từ naia-v116):** khi thêm / sửa booking có 2 ô **Ăn uống** (Bếp thấy) và **Sức khoẻ** (Spa + lớp Yoga thấy), có nút gợi ý (Ăn chay, Dị ứng đậu phộng, Mang thai, Đau lưng…). Trên app Vận hành các ghi chú này hiện **nhãn đỏ** trên thẻ việc của đúng team; Lễ tân thấy cả 2. Trên Sheet: tab Booking cột 20 **Ăn uống**, cột 21 **Sức khoẻ** (gõ tay cũng được; script tự thêm 2 cột). Lớp Yoga của Retreat cũng hiện nhãn đỏ sức khoẻ từ thông tin khách.
- **App Vận hành:** việc Mini-retreat nằm chung dòng thời gian, có nhãn xanh "Mini · nhóm gói". Lễ tân bấm Đã làm cho Welcome, Yoga, Sound healing; Bếp / Spa bấm việc của mình. Nút **Ghi món / Ghi liệu trình** ngay trên thẻ (Lễ tân hoặc chính team đó).
- Chưa cài các bước trên: app Quản lý báo "Chưa nối file Mini-retreat" hoặc "Apps Script chưa có phần Mini-retreat"; app Vận hành chạy như cũ.

## Báo cáo F&B (chế độ Hương) — cài 1 lần, ~5 phút

Số liệu lấy từ file Google Sheet "Naia F&B" của app bán hàng. App Quản lý chỉ đọc, không sửa gì trong file đó. Cần cài app F&B trước (file phải có tab **Đơn hàng**), và tài khoản chạy Apps Script của file Retreat phải mở được file Naia F&B.

1. Mở file **Retreat** → **Tiện ích mở rộng → Apps Script**.
2. Mở tệp `Code.gs`, xoá hết, dán toàn bộ `apps_script/Code.gs` mới.
3. Bấm **+** cạnh chữ "Tệp" → **Tập lệnh** → đặt tên `Fnb` → xoá hết, dán toàn bộ `apps_script/Fnb.gs`.
4. Trong tệp Fnb, dòng `const FNB_ID_MOI = '';`: dán link file "Naia F&B" vào giữa 2 dấu `'` → bấm 💾 Lưu.
5. Ở ô chọn hàm phía trên, chọn **datFileFnb** → **Chạy**. Nhật ký ghi "Đã nối file …" là xong.
6. Xoá link vừa dán ở bước 4 (để trống lại `''`) → Lưu.
7. **Triển khai → Quản lý bản triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai** (link /exec giữ nguyên).

Dùng: vào app Quản lý bằng PIN Hương → **Báo cáo** → **F&B** → chọn Ngày, Tuần hoặc Tháng. PIN Quản lý và PIN Vận hành không xem được phần này.

## Lưu ý

- Link app và link Apps Script là công khai: ai có link + đúng PIN là xem được. Sai PIN 10 lần → khoá 15 phút.
- **Đổi PIN / vào chế độ Owner:** app Quản lý → **Thêm** → **Đổi PIN / Đăng xuất** → nhập PIN Owner. Đang ở chế độ Owner thì bấm **Quản lý** (nút trên đầu) để thấy thanh Thêm.
- **Sắp xếp booking theo ngày đến:** thêm dòng mới ở cuối tab Retreat, rồi bấm menu **Naia → Sắp xếp theo ngày đến** (menu hiện sau khi dán Code.gs và tải lại Sheet; lần đầu Google hỏi quyền → Cho phép). Cả dòng đi cùng nhau, STT được đánh lại 1, 2, 3…, lịch phòng Spa House vẽ lại.
- Ngày trong Sheet nên nhập đúng dạng (ví dụ `7-Dec-2026` hoặc chọn ngày từ lịch). Ngày ghi sai (như `24-Oct-0206`) sẽ không hiện trên lịch.
- Sửa app (giao diện) thì tăng `PHIEN_BAN` trong `sw.js` để điện thoại tải bản mới.
- Chế độ DEMO (chưa có URL Apps Script): khách giả, mọi thao tác lưu trong máy đang dùng; sang ngày mới khách giả được tạo lại.
