# Naia 4D Retreat — app Quản lý + app Vận hành

Hai app web (PWA), lưu được ra màn hình iPhone/Android như app thật, dùng chung 1 Google Sheet và 1 Apps Script:

| App | Link | Ai dùng | Làm được gì |
|---|---|---|---|
| **Naia 4D Retreat** (Quản lý, màu coral) | `…/naia-retreat/` | sales + lễ tân | lịch retreat, phòng, itinerary, **chốt / sửa lịch thực tế** |
| **Naia Vận hành** (màu xanh ngọc) | `…/naia-retreat/van-hanh/` | Spa, Yoga, Bếp, Lễ tân | xem việc hôm nay / ngày mai, lịch từng khách, thay đổi, bấm **"Đã làm"** |

Mỗi app có **mã PIN riêng**. PIN Vận hành không mở được app Quản lý.
Tab **4D Retreat** chỉ được **đọc**, app không sửa. Chỉ hiện: Status, Check in/out, Retreat, Nơi ở, Tên khách, Pax, Remark.
Email, số điện thoại, tiền **không** được gửi về app (số điện thoại/email lỡ ghi trong tên hoặc Remark cũng bị xoá).

## Bước 1 — Gắn Apps Script vào Google Sheet (làm 1 lần, ~5 phút)

1. Mở Google Sheet có tab **4D Retreat** (đúng file nhân viên đang cập nhật).
2. Menu **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Xoá hết chữ có sẵn trong `Code.gs`, dán toàn bộ nội dung file `apps_script/Code.gs` vào.
4. Tìm dòng `const MA_PIN_MOI = '000000';` → đổi `000000` thành mã PIN bạn muốn (4–8 chữ số). Bấm biểu tượng **Lưu** (đĩa mềm).
5. Ở ô chọn hàm phía trên (cạnh nút **Chạy / Run**), chọn `datPin` → bấm **Chạy**.
   - Google hỏi quyền: **Xem lại quyền** → chọn tài khoản → **Nâng cao (Advanced)** → **Đi tới … (không an toàn)** → **Cho phép**.
   - (Báo "không an toàn" vì script do bạn tự viết, chưa qua Google duyệt — bình thường.)
   Làm tương tự với **PIN Vận hành**: sửa dòng `const MA_PIN_VAN_HANH = '000000';` (phải khác PIN Quản lý),
   Lưu, chọn hàm `datPinVanHanh` → **Chạy**. Đưa PIN này cho team Spa / Yoga / Bếp / Lễ tân.
6. (Không bắt buộc) đổi lại `MA_PIN_MOI`, `MA_PIN_VAN_HANH` thành `'000000'` rồi Lưu, để mã PIN không nằm trong code.
7. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)** → bánh răng → **Ứng dụng web (Web app)**:
   - Thực thi với tư cách (Execute as): **Tôi (Me)**
   - Người có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)**
   - Bấm **Triển khai** → chép **URL ứng dụng web** (kết thúc bằng `/exec`).
8. Gửi URL đó cho Claude (hoặc tự dán vào `config.js` trên GitHub, xem Bước 3).

Đổi PIN sau này: sửa `MA_PIN_MOI` (hoặc `MA_PIN_VAN_HANH`), Lưu, chạy lại `datPin` (hoặc `datPinVanHanh`). Không cần triển khai lại.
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

- **Sắp tới** (màn mở đầu): số khách đến ngày mai, số booking 7 ngày tới, số khách đang ở. Booking xếp theo
  ngày khách đến, mỗi ngày có nhãn đếm ngược (đỏ = hôm nay / ngày mai, vàng = còn ≤ 3 ngày).
  Cuối trang: danh sách khách đang ở (bấm để mở). Báo các dòng có ngày ghi sai trong Sheet.
- **Lịch tháng:** ô viền xanh + số `+2` = ngày có khách đến; số nhỏ màu xanh dương = số khách ở đêm đó;
  chấm cam = có khách đi. Bấm một ngày → xem khách đến / đang ở / đi ngày đó. Dưới cùng: mọi booking đến trong tháng.
- **Phòng** (thay cho tab Naia Spa House, tính từ cột **Nơi ở** của tab 4D Retreat):
  - Bảng: mỗi phòng 1 hàng, thanh tên khách kéo từ ngày đến tới ngày đi; vuốt ngang hoặc ‹ › để xem tiếp.
    Bấm thanh → xem chi tiết booking.
  - **Trùng phòng:** 2 booking cùng phòng `SPA - LÚA` hoặc `SPA - TRƯỚC` chồng đêm nhau → thanh đỏ + cảnh báo
    (màn Sắp tới cũng báo). KA, NAIA MỚI có nhiều phòng nên không báo trùng.
  - **Chưa xếp phòng:** booking sắp tới chỉ ghi `SPA` (chưa rõ LÚA hay TRƯỚC) hoặc để trống Nơi ở.
  - **Phòng trống 60 ngày tới** của SPA - LÚA và SPA - TRƯỚC.
  - Cách ghi Nơi ở: `SPA - LÚA`, `SPA - TRƯỚC` (viết `SPA-LÚA`, `SPA- LÚA` cũng được).
    Thêm phòng đơn mới: sửa dòng `PHONG_DON` đầu file `app.js`.
- **Itinerary** (app Naia Itinerary gộp vào, thư mục `itinerary/`): tạo lịch trình cho khách, xuất PNG/PDF,
  copy tin nhắn Zalo cho team Spa / Yoga / Bếp / Lễ tân. Trên mỗi thẻ khách chưa kết thúc có nút
  **✎ Tạo itinerary** → mở itinerary đã điền sẵn tên, ngày (Day 1 · Mon 7 Dec…), số ngày, số khách, phòng,
  Remark.
  - Trong trang itinerary có khung **"Lưu lên Google"**: bấm để lưu itinerary vào tab **Itinerary** của Google Sheet
    (tự tạo lần đầu, mỗi booking 1 dòng; lưu lại thì ghi đè). Khung báo "Chưa lưu" / "Có thay đổi chưa lưu" / "Đã lưu lúc…".
  - Thẻ khách hiện **✓ Có itinerary · lưu lúc…** + nút **Mở itinerary** (ai trong team cũng mở được, trên máy nào cũng được),
    hoặc **⚠ Chưa có itinerary** (đỏ nếu khách đến trong 7 ngày tới). Màn Sắp tới báo booking 7 ngày tới chưa có itinerary.
  - Itinerary nối với booking bằng **ngày đến + tên khách**; đổi tên khách trong Sheet vẫn khớp (dò thêm theo số hàng + ngày đến).
  - Đừng sửa tay cột "Dữ liệu itinerary" trong tab Itinerary.
- **Lịch thực tế** (cho team vận hành): itinerary gửi khách chỉ là lịch mẫu trước khi đến; lịch thật đổi nhiều sau khi khách tới.
  - Thẻ khách (từ 1 ngày trước khi đến tới lúc đi) có nút **Chốt lịch**. Bấm lúc khách check-in → app chép itinerary đã lưu
    (chưa có itinerary thì dùng lịch mẫu theo số đêm) thành lịch thực tế, mỗi hoạt động 1 dòng ở tab **Lịch thực tế** (tự tạo).
    Itinerary gửi khách vẫn giữ nguyên.
  - Sau khi chốt, nút đổi thành **Sửa lịch thực tế**: bấm vào hoạt động để **dời giờ / đổi ngày / đổi dịch vụ / chuyển team / ghi chú /
    huỷ**, hoặc **+ Thêm** hoạt động mới. Mỗi lần sửa ghi lại **ai sửa, lúc nào, sửa gì** (lần đầu app hỏi tên bạn).
  - Ô **Thông tin khách cho team**: ăn uống, sức khoẻ, yêu cầu (lấy từ phần Team briefing của itinerary; không lấy số điện thoại).
  - Team được xếp tự động theo từ khoá: massage, scrub, foot bath… → Spa; yoga, meditation, sound healing… → Yoga;
    breakfast, lunch, dinner… → Bếp; còn lại → Lễ tân. Sai thì sửa team trong hộp sửa.
  - Màn Sắp tới báo khách đã check-in mà chưa chốt lịch. Khách đang ở hiện đủ thẻ ở mục **Đang ở**.
  - Đừng sửa tay tab **Lịch thực tế** trong Sheet (cột ID, Ngày dạng `2026-12-07`, Giờ dạng `14:30`).
- **Tìm:** tìm theo tên khách, retreat, nơi ở, ghi chú (gõ không dấu cũng được).

Booking có chữ **HUỶ / HỦY** trong tên hoặc Remark bị gạch ngang và không tính vào số khách.

## App Naia Vận hành (link `van-hanh/`)

Lưu ra màn hình giống Bước 2, nhưng mở link có `/van-hanh/` ở cuối. Lần đầu: nhập **PIN Vận hành**, chọn team (đổi lại bằng nút team trên cùng).

- **Hôm nay / Ngày mai:** việc của team mình theo giờ; mỗi việc có tên khách, phòng, số khách, lưu ý (Spa/Yoga: sức khoẻ; Bếp: ăn uống),
  ghi chú của lễ tân. Việc vừa bị đổi có viền cam + dòng **↻ Mới đổi**; việc bị huỷ bị gạch; quá giờ chưa làm có nhãn đỏ **Quá giờ**.
  Làm xong bấm **"Bấm khi đã làm xong"** → lễ tân / quản lý thấy ✓ Đã làm trong app Quản lý.
- **Bếp:** đầu trang có số suất từng bữa (sáng / trưa / tối) + ăn kiêng của từng khách.
- **Lễ tân** thấy việc của mọi team.
- **Khách:** danh sách khách đã chốt lịch + tiến độ; bấm để xem dòng thời gian từng ngày.
- **Thay đổi:** mọi thay đổi trong 24 giờ qua (chấm đỏ trên thanh dưới = có thay đổi mới chưa xem). Nút **Copy tin nhắn Zalo**
  để dán vào nhóm Zalo của team.
- App tự tải lại mỗi 3 phút khi đang mở. Team **không sửa được lịch**, chỉ đánh dấu Đã làm.

## Lưu ý

- Link app và link Apps Script là công khai: ai có link + đúng PIN là xem được. Sai PIN 10 lần → khoá 15 phút.
- Ngày trong Sheet nên nhập đúng dạng (ví dụ `7-Dec-2026` hoặc chọn ngày từ lịch). Ngày ghi sai (như `24-Oct-0206`) sẽ không hiện trên lịch.
- Sửa app (giao diện) thì tăng `PHIEN_BAN` trong `sw.js` để điện thoại tải bản mới.
- Chế độ DEMO (chưa có URL Apps Script): khách giả, mọi thao tác lưu trong máy đang dùng; sang ngày mới khách giả được tạo lại.
