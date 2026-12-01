# Spec: Website giới thiệu FraudSignal

Ngày chốt: 28/11/2026. Phạm vi: không đụng tới core model (`app/`).
Kế hoạch triển khai: `docs/spec/website-plan.md`.

## Mục tiêu

Một website tĩnh, công khai, giới thiệu FraudSignal cho giám khảo MoMo Tech Contest 2026 và người xem. Website không cần đăng nhập.

## Quyết định đã chốt

| # | Quyết định |
|---|---|
| W-D1 | Web tĩnh nằm trong thư mục `site/` của repo, tách hẳn khỏi web app FastAPI |
| W-D2 | Vite + React + TypeScript, router phía trình duyệt |
| W-D3 | Phong cách Liquid Glass. Lớp 1 (mọi trình duyệt): `backdrop-filter: blur() saturate()` kèm tiền tố `-webkit-`, viền sáng bằng `box-shadow` inset, gradient bóng sáng. Lớp 2 (chỉ Chromium): khúc xạ bằng SVG `feDisplacementMap` qua `backdrop-filter: url()`, **chỉ** ở thanh điều hướng và hero |
| W-D4 | Theo HIG của Apple: kính chỉ dùng cho lớp điều khiển và điều hướng, không dùng cho khối nội dung. Phải đọc được khi bật giảm trong suốt, tăng tương phản, giảm chuyển động. Không dùng font SF Pro, không dùng logo Apple |
| W-D5 | 4 trang: Trang chủ `/`, Demo `/demo`, Cách hoạt động `/cach-hoat-dong` (gồm Bàn chiến dịch), Quyền riêng tư `/rieng-tu`. Không có trang kết quả kiểm thử |
| W-D6 | Demo chạy hoàn toàn trên trình duyệt, không gọi máy chủ. Ô "Thử tin của bạn" gọi API thật để làm sau |
| W-D7 | Demo dùng kết quả thật chạy sẵn từ `transfer.tier0()`, `transfer.decide()` và `analyzer.assess()` (offline), xuất ra JSON; không gọi API hay ghi DB. Lịch sử ví là dữ liệu mô phỏng từ `transfer.SCENARIOS`, dùng mốc thời gian cố định. Xuất kết quả cho cả 7 câu trả lời để máy trạng thái đọc từ JSON. Xin quyền, embedding và tín hiệu cộng đồng vẫn là thiết kế mô phỏng. Kịch bản tự động dùng chiến dịch giả đã duyệt làm đầu vào cho luật thật, ghi rõ nguồn giả lập |
| W-D8 | Điện thoại trong Demo giữ luồng 4 → 3 → 2 → 1 (Đến ngân hàng → Thanh toán an toàn → OTP → Thành công) nhưng dùng nhận diện riêng của FraudSignal, ghi "Ví mô phỏng". Không dùng màu, bố cục, tên hay logo của ví thật |
| W-D9 | Deploy lên Vercel. Trình tự bắt buộc: kiểm kỹ ở `npm run dev` và `npm run preview` trên máy → bản xem trước trên Vercel → production, chỉ khi người dùng đồng ý rõ ràng |
| W-D10 | Giao diện tối làm chủ đạo, màu nhấn teal; vẫn hỗ trợ chế độ sáng. Chủ repo kết nối Vercel với Git, Root Directory là `site/`; PR tạo bản xem trước, không tự động lên production khi chưa có đồng ý |

## Nội dung từng trang

**Trang chủ.** Vấn đề: 592.000 tài khoản bị đánh dấu nghi gian lận tới 11/12/2025 ([VietNamNet](https://vietnamnet.vn/en/nearly-600-000-bank-accounts-flagged-for-suspicious-activity-in-vietnam-2472043.html)); SIMO cảnh báo 3,5 triệu lượt, hơn 1,1 triệu khách dừng giao dịch ([VietNamNet](https://vietnamnet.vn/suyt-mat-4-000-ty-dong-vi-lua-dao-he-thong-ngan-hang-da-kip-phanh-gap-2502573.html)). Hai nhóm số liệu đều có link nguồn; bỏ số 8.000 tỷ vì chưa có URL nguồn. Chỗ hở: chưa có báo cáo không có nghĩa là an toàn. Giải pháp trong một câu, nút "Xem demo".

**Demo.** Bốn kịch bản theo thứ tự video: Bình thường, Làm nhiệm vụ (lần đầu, dán tay), Lần sau tự động, Đặt cọc thật. Bỏ kịch bản Người lớn tuổi. Mỗi kịch bản có điện thoại mô phỏng và bảng hậu trường. Hai khối: "Kết quả thật của bộ luật (chạy sẵn, chế độ offline)" (tầng 0, ánh xạ câu trả lời tầng 1, phân tích tin nhắn, mức cuối từ JSON) và "Thiết kế mô phỏng" (xin quyền, embedding, cộng đồng, chiến dịch giả). Kết quả luật thật không biến dữ liệu đầu vào mô phỏng thành dữ liệu thực tế. Số liệu 14 người, 41 người, độ giống 0,89 chỉ được giữ khi gắn nhãn minh họa.

Làm nhiệm vụ dùng lịch sử `transfer.SCENARIOS["task"]` và tài khoản `6629104837`: sau 200.000đ → 800.000đ, giao dịch mới 3.000.000đ tạo mức tầng 0 `strong`. Vẫn hỏi khi chưa có chiến dịch đã duyệt, sau đó đỏ với mọi câu trả lời. Dán tin là bước tùy chọn, không phải điều kiện để cảnh báo. Kịch bản tự động dùng chiến dịch giả đã duyệt để bỏ qua câu hỏi; không tuyên bố thông báo/embedding thực sự chạy trên thiết bị người xem.

**Cách hoạt động.** 3 tầng, ai quyết mức (bộ luật cố định; AI và embedding chỉ đề xuất), vòng chuyên viên duyệt chiến dịch (mock Bàn chiến dịch dựng bằng HTML/CSS trong `site/`, có nhãn "minh họa", không sửa `app/`), dữ kiện cộng đồng chưa duyệt không nâng mức.

**Quyền riêng tư.** Các mức đồng ý (Mức 0, 1, 2), "Những gì rời khỏi máy bạn", giới hạn iOS, lý do không gửi vector embedding (nghiên cứu Vec2Text, [arXiv 2310.06816](https://arxiv.org/abs/2310.06816)).

## Ngoài phạm vi

Đăng nhập; gọi API thật; trang so sánh đối thủ; trang kết quả kiểm thử; đa ngôn ngữ; WebGL.

## Tiêu chí xong

- Mọi route render đúng ở Chrome, Edge, Firefox trên máy; Safari được nhóm kiểm trên iPhone qua bản xem trước Vercel.
- Không cuộn ngang ở chiều rộng 375 px.
- Bật "giảm trong suốt" thì kính thành nền đục, chữ vẫn đạt tương phản 4.5:1.
- Kịch bản "Làm nhiệm vụ" chạy hết từ màn 4 tới màn Dừng lại bằng bàn phím.
- `npm run build`, `npm test`, `npx playwright test` đều pass trước khi deploy.
