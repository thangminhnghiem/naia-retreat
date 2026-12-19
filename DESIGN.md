# DESIGN.md — phong cách "Native" (bản thử cho app Quản lý)

> Nguồn: https://stringers.io/styles/cards/native.md (ảnh mẫu: https://stringers.io/styles/refs/native.jpg).
> File này chép lại các giá trị của spec đó. Phiên làm việc 19/12 không tải được nguyên văn file gốc
> (mạng chặn), nên đây là bản ghi lại đầy đủ các con số và quy tắc đọc được từ trang; nếu có bản gốc thì thay bằng bản gốc.
> Áp dụng: `native-tokens.css` (token tập trung) + `native.css` (áp vào app). Chỉ bật khi mở app Quản lý với `?native`.

## Tinh thần
Giao diện như ứng dụng có sẵn của điện thoại: nền trắng ấm có lớp sương xanh xám và một quầng sáng hổ phách
ở đỉnh màn; nội dung nằm trên các tấm kính mờ bo góc lớn, viền trắng mảnh, bóng rất nhẹ; chữ hệ thống;
một màu nhấn hổ phách duy nhất, dùng ít.

## Màu
| Token | Sáng | Tối |
|---|---|---|
| canvas | #F6F6F4 | #0B0B0D |
| well | #ECECE9 | #2A2A2E |
| hairline | #DCDCD8 | #303034 |
| ink | #111113 | #F5F5F7 |
| ink-2 | #6E6E73 | #98989F |
| ink-3 | #B4B4B9 | #4A4A50 |
| tint (nhấn) | #B4791F | #E9B45C |
| glow | #F2C97A | #F3CB84 |
| mist | #DCE5EB | #141A20 |
| glass | rgba(255,255,255,.72) | rgba(44,44,48,.60) |
| glass-clear | rgba(255,255,255,.50) | rgba(44,44,48,.40) |
| rim | #FFFFFF (95% → 25%) | trắng 18% → 4% |

Khác: haze #F7EAD7, dusk #F4E2C8, scenic mid #F3EFE8, cream disc #FFFBF0, band #AEBDBC, error #C2452D, success #3F7D58.

## Nền (atmosphere)
- Màn thường: canvas #F6F6F4; sương #DCE5EB dọc từ 90% → 0% trong 330pt đầu; quầng sáng tròn #F2C97A 34% → 0%, bán kính 250pt, tâm 92% bề ngang, 85pt từ trên.
- Không bao giờ dùng ảnh, hình vẽ hay hoa văn làm nền.
- Tối: quầng sáng còn khoảng nửa độ đậm, không có bóng đổ.

## Bề mặt
- Kính: rgba(255,255,255,.72), làm mờ 20–30pt (mặc định 24px). Viền 0.5pt trắng nhạt dần từ trên xuống.
- Bóng duy nhất: `0 10pt 30pt rgba(17,17,19,.07)`. Ô đang chọn trong nút chia đoạn: `0 1pt 3pt rgba(0,0,0,.08)`.
- Bo góc: ribbon 8, tile 24, panel 26, hero 28, full 9999. Không dùng bo giữa 8 và 24.
- Không làm mờ được: kính .78. Không có gradient: sương = 6–8 dải ngang, quầng sáng = 4–5 vòng tròn nhạt.

## Khoảng cách
page-hero 20 · page-list 16 · panel-gap 14 · panel-pad 18 · row 54 · row hai dòng 66 · hero → panel đầu 46 (30 khi chật)
· cặp liên quan 12 · nhãn → danh sách 8 · nhãn cách lề 18 · chừa dưới thanh tab 100.

## Chữ (cỡ / độ đậm / giãn chữ)
- Số lớn: hero 96/500/-2.4 (đơn vị 38/500) · panel 64/500/-1.6 (đơn vị 26) · tile 36/500/-0.9 (đơn vị 17).
- Large title 34/700 · key word 26/600/-0.4 · statement 20/600 · eyebrow 17/600.
- Dòng: tiêu đề 17/400, giá trị 17/400 · nhãn 15/600 · tiêu đề khối 15–17/600 · dòng phụ 15/400.
- Stamp 13/400 (giá trị 17/600) · chú thích biểu đồ 13/600 · caption 12/400 · trục 12/400 (hiện tại 700).
- Tab 10/600 · chip 13/500 · nút chia đoạn 13 (600 chọn, 500 còn lại).
- Không viết hoa toàn bộ, không giãn chữ cho nhãn. Số dùng tabular, không dùng font tròn / mono / serif, không in đậm.

## Thành phần
- **Thanh tab:** viên kính nổi cao 62, cách 2 bên 20, cách đáy 20; glyph 24, nhãn 10/600; mục chọn = viên #ECECE9 lõm vào 4, glyph + nhãn hổ phách; vùng chạm ≥ 60×54.
- **Dòng danh sách:** cao 54 (66 nếu có dòng phụ), lề 18; icon 18 trong cột 30, cách chữ 12; tiêu đề 17/400 ink; dòng phụ 15/400 ink-2; giá trị bên phải 17/400 ink-2; mũi tên › 13/600 ink-3; kẻ 0.5 hairline lùi 60, không kẻ sau dòng cuối.
- **Nút chính:** viên nhộng full-width cao 50, nền #F2C97A, chữ 17/600 #111113. Phụ: viên kính chữ mực, hoặc chữ 17/400 + › ink-3. Nút tròn thanh công cụ 44 (glyph 20). Nhấn: mờ .7, co .97. Tắt: chữ ink-3, nền well.
- **Nút chia đoạn:** cao 32, nền well, viên trắng lõm 2 + bóng nhỏ; chữ 13.
- **Ô thống kê:** 2 ô kính bằng nhau, cách 14, bo 24, đệm 18×16; nhãn 15/600 ink-2; số 36, cách nhãn 6; ghi chú 15/400 ink-2.
- **Khối 1 dòng:** bo 24, cao 72, đệm 18; glyph hổ phách 22 trong cột 30; tiêu đề 17/600; dòng phụ 15/400 ink-2.
- **Chip:** cao 28, lề 12, nền well. **Ô tìm:** viên kính 44. **Ribbon:** cao 16, bo 8. **Thanh tiến độ:** cao 8, bo 4.
- **Bảng trượt:** đỉnh bo 28, thanh kéo 36×5 ink-3. **Điểm "bây giờ":** chấm hổ phách 12–14 trong đĩa trắng 18–22, quầng sáng 26–38.

## Màu nhấn hổ phách
- Chỉ 2–4 dấu nhỏ mỗi màn: tab đang chọn, icon + dòng phụ của 1 dòng "hiện tại", đoạn đã qua trên biểu đồ, điểm "bây giờ", glyph nhỏ trong viên ngữ cảnh.
- Không dùng cho chữ thân, con số, nền khối. Không chữ trắng trên nền hổ phách.
- Glow chỉ cho hiệu ứng ánh sáng + 1 nút chính (chữ mực). Mỗi màn tối đa 1 dòng hiện tại và 1 nút glow.

## Nên / Không nên
- Nên: giữ nền trắng ấm có sương + sáng ở đỉnh; gom nội dung vào tấm kính; mỗi màn 1 con số chính + đơn vị xám; số tabular; chrome nổi.
- Không: nền xám phẳng kiểu grouped hay ô trắng đặc; màu thứ hai hoặc xanh/đỏ tăng giảm; số màu hổ phách; viền quanh khối; bo 12–16; icon trong ô màu; lưới kẻ, chú giải, biểu đồ nhiều màu.

## Kiểm tra mỗi lần sửa
Nền có sương + sáng (không phẳng, không vàng) · nội dung nằm trong kính · 1 con số chính · hổ phách đúng vai · chỉ mực + 2 xám · chrome nổi · nhu cầu mới dựng từ thành phần có sẵn · màn chật thì chia khối và cho cuộn.

## Ghi chú khi áp vào Naia (app Quản lý)
- Màu đất nung (Quản lý) và vàng cát (chế độ Hương) đều thay bằng hổ phách của spec.
- Cảnh báo thật (quá giờ, trùng phòng, gấp, số chưa xem) giữ màu lỗi #C2452D, vì đó là thông tin vận hành, không phải trang trí.
- Chữ viết tắt tên khách và icon trong "Thêm" bỏ nền màu (spec không cho icon trong ô màu, không thêm màu thứ hai).
