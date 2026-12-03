# Naia 4D Retreat — app xem lịch retreat

App web (PWA) xem lịch tab **4D Retreat** trong Google Sheet, lưu được ra màn hình iPhone/Android như app thật.
Chỉ **đọc** Sheet, không sửa gì. Chỉ hiện: Status, Check in/out, Retreat, Nơi ở, Tên khách, Pax, Remark.
Email, số điện thoại, tiền **không** được gửi về app (số điện thoại/email lỡ ghi trong tên hoặc Remark cũng bị xoá).

## Bước 1 — Gắn Apps Script vào Google Sheet (làm 1 lần, ~5 phút)

1. Mở Google Sheet có tab **4D Retreat** (đúng file nhân viên đang cập nhật).
2. Menu **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Xoá hết chữ có sẵn trong `Code.gs`, dán toàn bộ nội dung file `apps_script/Code.gs` vào.
4. Tìm dòng `const MA_PIN_MOI = '000000';` → đổi `000000` thành mã PIN bạn muốn (4–8 chữ số). Bấm biểu tượng **Lưu** (đĩa mềm).
5. Ở ô chọn hàm phía trên (cạnh nút **Chạy / Run**), chọn `datPin` → bấm **Chạy**.
   - Google hỏi quyền: **Xem lại quyền** → chọn tài khoản → **Nâng cao (Advanced)** → **Đi tới … (không an toàn)** → **Cho phép**.
   - (Báo "không an toàn" vì script do bạn tự viết, chưa qua Google duyệt — bình thường.)
6. (Không bắt buộc) đổi lại `MA_PIN_MOI` thành `'000000'` rồi Lưu, để mã PIN không nằm trong code.
7. Bấm **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)** → bánh răng → **Ứng dụng web (Web app)**:
   - Thực thi với tư cách (Execute as): **Tôi (Me)**
   - Người có quyền truy cập (Who has access): **Bất kỳ ai (Anyone)**
   - Bấm **Triển khai** → chép **URL ứng dụng web** (kết thúc bằng `/exec`).
8. Gửi URL đó cho Claude (hoặc tự dán vào `config.js` trên GitHub, xem Bước 3).

Đổi PIN sau này: sửa `MA_PIN_MOI`, Lưu, chạy lại `datPin`. Không cần triển khai lại.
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
- **Tìm:** tìm theo tên khách, retreat, nơi ở, ghi chú (gõ không dấu cũng được).

Booking có chữ **HUỶ / HỦY** trong tên hoặc Remark bị gạch ngang và không tính vào số khách.

## Lưu ý

- Link app và link Apps Script là công khai: ai có link + đúng PIN là xem được. Sai PIN 10 lần → khoá 15 phút.
- Ngày trong Sheet nên nhập đúng dạng (ví dụ `7-Dec-2026` hoặc chọn ngày từ lịch). Ngày ghi sai (như `24-Oct-0206`) sẽ không hiện trên lịch.
- Sửa app (giao diện) thì tăng `PHIEN_BAN` trong `sw.js` để điện thoại tải bản mới.
