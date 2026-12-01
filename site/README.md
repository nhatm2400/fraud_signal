# FraudSignal — website giới thiệu

Website tĩnh độc lập với FastAPI, gồm 4 route. Không gọi API FraudSignal hay thực hiện giao dịch thật.

## Chạy local (Node 24)

```powershell
cd site
npm ci
npm run dev
```

Mở URL Vite in ra, mặc định http://127.0.0.1:5173. Sửa file trong `src/`, trình duyệt cập nhật ngay.

```powershell
npm run build
npm run preview -- --port 4173
npm test
npx playwright install chromium firefox webkit
npx playwright test
```

Preview bản build ở http://127.0.0.1:4173. Test e2e tự build và chạy preview nếu chưa có server trên cổng đó.

## Cấu trúc

- `src/pages/`: nội dung bốn trang.
- `src/styles.css`, `src/styles/glass.css`: token màu, bố cục, fallback kính và responsive.
- `src/demo/flow.ts`: máy trạng thái thuần. Mức cảnh báo đọc từ JSON, không viết lại luật bằng JavaScript.
- `src/data/demoFixtures.json`: giao dịch và chiến dịch giả có nhãn minh họa.
- `src/data/demoMessages.json`: tin mẫu. Tin đặt cọc là nội dung biên soạn; tin nhiệm vụ đổi tài khoản theo lịch sử `SCENARIOS.task`.
- `src/data/analysis.json`: kết quả chạy luật thật trên fixture, có commit. Không chứa khóa HMAC hay vector.

Sinh lại dữ liệu từ thư mục gốc repo:

```powershell
.venv\Scripts\python -m pytest tests/test_export_demo.py -q
.venv\Scripts\python -m eval.export_demo
```

Script dùng `transfer.tier0`, `transfer.decide`, `analyzer.assess` offline; không mở DB hay gọi mạng. Mốc thời gian cố định trong fixture giúp tái lập kết quả (trừ timestamp export). Dán tin trong UI chỉ nạp mẫu, không đọc clipboard.

## Kiểm thủ công trước khi triển khai

- Đọc và thử đủ 4 kịch bản trên Chrome, Edge, Firefox; cả nền tối và sáng.
- Kiểm focus bàn phím, giảm chuyển động, giảm trong suốt và tăng tương phản. Nếu hệ điều hành/trình duyệt không ánh xạ tùy chọn giảm trong suốt sang media query, kiểm bằng DevTools thay vì coi thao tác hệ điều hành là bằng chứng đủ.
- Chạy Lighthouse cho `/` và `/demo`: mục tiêu Accessibility ≥ 95, CLS < 0.1, LCP < 2.5s. Chưa coi mục tiêu là kết quả đo.
- Kiểm Safari thật trên iPhone khi có Preview Deployment. Playwright WebKit không thay thế kiểm này.
- Xác minh link nguồn, nội dung quyền riêng tư và duyệt tin đặt cọc trước khi công khai.

## Deploy — chưa thực hiện

Chủ repo kết nối Git với Vercel, Root Directory `site`, framework Vite. PR tạo bản Preview để nhóm kiểm, kiểm reload `/demo` và `/rieng-tu`. Không push, merge main hoặc promote production khi chưa có yêu cầu/đồng ý rõ ràng. Website hiện dùng Google Fonts; nhà cung cấp font nhận yêu cầu tải font, không được mô tả là hoàn toàn không có kết nối mạng.
