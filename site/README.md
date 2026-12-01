# FraudSignal: website giới thiệu và demo

Website tĩnh (React + Vite) giới thiệu FraudSignal cho MoMo Tech Contest 2026. Gồm 4 trang:

| Route | Nội dung |
|---|---|
| `/` | Trang chủ: hero, số liệu có nguồn, câu chuyện minh họa bằng Remotion |
| `/demo` | Ví mô phỏng với 4 tình huống, kết quả lấy từ bộ luật thật đã chạy sẵn |
| `/cach-hoat-dong` | Ba tầng tín hiệu, vòng duyệt chiến dịch, phần thật và phần mô phỏng |
| `/rieng-tu` | Quyền riêng tư, kiểm tra trực tiếp trên trình duyệt, ba mức đồng ý |

Website **độc lập với backend FastAPI**: không gọi API, không chuyển tiền, không gửi dữ liệu. Font và ảnh được lưu cùng website, không tải tài nguyên từ bên thứ ba.

---

## Mục lục

1. [Cần cài gì](#1-cần-cài-gì)
2. [Chạy local trong 5 phút](#2-chạy-local-trong-5-phút)
3. [Kiểm thử ở local](#3-kiểm-thử-ở-local)
4. [Kiểm thủ công trước khi deploy](#4-kiểm-thủ-công-trước-khi-deploy)
5. [Deploy lên Vercel](#5-deploy-lên-vercel)
6. [Cấu trúc thư mục](#6-cấu-trúc-thư-mục)
7. [Chuyển động và hiệu ứng](#7-chuyển-động-và-hiệu-ứng)
8. [Dữ liệu demo](#8-dữ-liệu-demo)
9. [Ảnh và giấy phép](#9-ảnh-và-giấy-phép)
10. [Xử lý sự cố](#10-xử-lý-sự-cố)

---

## 1. Cần cài gì

| Công cụ | Phiên bản | Kiểm tra |
|---|---|---|
| Node.js | **24.x** (khuyến nghị, nhóm đang dùng). Tối thiểu 20.19 hoặc 22.12 vì Vite 7 | `node -v` |
| npm | 10 trở lên (đi kèm Node) | `npm -v` |
| Git | bất kỳ | `git --version` |

Trên Windows có thể cài Node qua [nvm-windows](https://github.com/coreybutler/nvm-windows): `nvm install 24` rồi `nvm use 24`.

> Mọi lệnh bên dưới chạy **trong thư mục `site/`**, không phải thư mục gốc repo.

---

## 2. Chạy local trong 5 phút

```powershell
git clone https://github.com/nhatm2400/fraud_signal.git
cd fraud_signal
git checkout feat/site        # nhánh chứa website, đổi nếu đã merge vào main
cd site
npm ci                        # cài đúng phiên bản trong package-lock.json
npm run dev
```

Mở **http://127.0.0.1:5173**. Sửa file trong `src/`, trình duyệt tự cập nhật.

- Dùng `npm ci`, không dùng `npm install`, để không vô tình đổi `package-lock.json`.
- Muốn đổi cổng: `npm run dev -- --port 5180`.
- Muốn xem trên điện thoại cùng Wi-Fi: `npm run dev -- --host 0.0.0.0`, rồi mở `http://<IP máy tính>:5173` trên điện thoại. Xem IP bằng `ipconfig` (Windows) hoặc `ifconfig` (macOS/Linux).
- Dừng server: `Ctrl + C` trong terminal.

---

## 3. Kiểm thử ở local

Chạy theo thứ tự này trước khi mở PR hoặc deploy. Bước nào lỗi thì dừng lại sửa.

### 3.1 Unit test (Vitest)

```powershell
npm test
```

Kiểm tra mỗi route có đúng một `h1`, menu, luồng demo "Làm nhiệm vụ" và link nguồn số liệu. Chạy khoảng 2 giây.

### 3.2 Build production (kèm kiểm tra kiểu TypeScript)

```powershell
npm run build
```

`build` chạy `tsc -b` trước rồi mới `vite build`, nên lỗi kiểu dữ liệu sẽ làm build thất bại. Kết quả nằm ở `dist/`. **Vercel chạy đúng lệnh này**, nên build local qua thì build trên Vercel thường cũng qua.

### 3.3 Xem bản build như trên Vercel

```powershell
npm run preview -- --port 4173
```

Mở **http://127.0.0.1:4173**. Đây là bản đã tối ưu, gần với bản deploy nhất. Nhớ thử tải lại (F5) ở `/demo` và `/rieng-tu`.

### 3.4 Test end-to-end (Playwright)

Lần đầu cần tải trình duyệt cho Playwright (khoảng 300 MB, chỉ làm một lần):

```powershell
npx playwright install chromium firefox webkit
```

Sau đó:

```powershell
npx playwright test                       # cả 3 trình duyệt
npx playwright test --project=chromium    # chỉ Chrome, nhanh hơn
npx playwright test --ui                  # giao diện trực quan để xem từng bước
```

Test tự `build` rồi bật `preview` ở cổng 4173. Bao gồm: tải lại từng route, không tràn ngang ở 375px (nền tối và sáng), luồng demo chỉ bằng bàn phím, đủ 4 tình huống, giảm chuyển động.

> **Lưu ý:** nếu bạn đang để `npm run preview` chạy sẵn ở cổng 4173, Playwright sẽ **dùng lại server đó** và test bản build cũ. Tắt preview trước khi chạy e2e, hoặc chạy lại `npm run build`.

### 3.5 Tóm tắt một lệnh

```powershell
npm test; if ($?) { npm run build }; if ($?) { npx playwright test }
```

(Bash/macOS: `npm test && npm run build && npx playwright test`)

---

## 4. Kiểm thủ công trước khi deploy

Test tự động không thay được mắt người. Dành khoảng 20 phút:

- [ ] Đi hết 4 tình huống trong `/demo`: Bình thường, Làm nhiệm vụ, Lần sau tự động, Đặt cọc thật.
- [ ] Xem cả **nền tối và nền sáng**. Đổi trong cài đặt hệ điều hành, hoặc DevTools: `Ctrl+Shift+P` → "Rendering" → *Emulate CSS prefers-color-scheme*.
- [ ] Thử **giảm chuyển động**: DevTools Rendering → *Emulate prefers-reduced-motion: reduce*. Trang phải đứng yên, câu chuyện Remotion không tự chạy.
- [ ] Dùng **chỉ bàn phím** (Tab, Enter, mũi tên) đi hết một tình huống demo và chọn mức ở `/rieng-tu`.
- [ ] Thu hẹp cửa sổ xuống 375px: không có thanh cuộn ngang, chữ không bị cắt.
- [ ] Ở `/rieng-tu`, thẻ "Kiểm tra ngay trên trình duyệt của bạn" phải hiện **0 / 0 / 0**. Nếu khác 0, có tài nguyên bên thứ ba vừa được thêm vào.
- [ ] Bấm thử các link nguồn số liệu (VietNamNet, Vec2Text), đảm bảo còn hoạt động.
- [ ] Chạy Lighthouse (DevTools → Lighthouse) cho `/` và `/demo`. Mục tiêu: Accessibility ≥ 95, CLS < 0.1, LCP < 2.5s.
- [ ] Sau khi có link Preview của Vercel, mở trên **iPhone Safari thật**. Playwright WebKit không thay thế được bước này.

---

## 5. Deploy lên Vercel

File `vercel.json` đã cấu hình sẵn để mọi đường dẫn trả về `index.html` (cần cho React Router, nếu thiếu thì tải lại `/demo` sẽ ra 404).

> Trước khi deploy production, hỏi chủ repo. Không push lên `main`, merge hay promote production khi chưa được đồng ý.

### Cách A: kết nối Git (khuyến nghị)

1. Đăng nhập [vercel.com](https://vercel.com) bằng GitHub.
2. **Add New… → Project**, chọn repo `fraud_signal` (cần quyền truy cập repo, nhờ chủ repo mời nếu chưa có).
3. Ở màn hình cấu hình, điền đúng như bảng:

   | Mục | Giá trị |
   |---|---|
   | **Root Directory** | `site` (quan trọng nhất, bấm *Edit* để chọn) |
   | Framework Preset | Vite (tự nhận) |
   | Build Command | `npm run build` (mặc định) |
   | Output Directory | `dist` (mặc định) |
   | Install Command | `npm ci` |
   | Node.js Version | 24.x (Settings → Build and Deployment) |
   | Environment Variables | Không cần |

4. Bấm **Deploy**. Khoảng 1 phút sau có link `https://<tên-project>.vercel.app`.
5. Từ giờ:
   - Mỗi lần push lên nhánh khác `main` hoặc mở PR → Vercel tạo **Preview Deployment** (link riêng, dùng để nhóm kiểm).
   - Push/merge vào nhánh production (mặc định `main`) → cập nhật **Production**.

### Cách B: Vercel CLI (không cần kết nối Git)

```powershell
cd site
npx vercel login          # đăng nhập một lần
npx vercel                # tạo bản Preview, trả lời các câu hỏi:
                          #   Set up and deploy? → Y
                          #   In which directory is your code located? → ./
                          #   Override settings? → N (Vercel tự nhận Vite)
npx vercel --prod         # chỉ khi đã kiểm Preview xong và được đồng ý
```

Lần chạy đầu tạo thư mục `site/.vercel/` (đã nằm trong `.gitignore`, không commit).

### Kiểm tra sau khi deploy

- [ ] Mở 4 route trên link Vercel, **tải lại (F5)** ở từng route, không được ra 404.
- [ ] Ảnh ở trang chủ, demo và `/cach-hoat-dong` hiện đủ.
- [ ] Câu chuyện Remotion ở trang chủ tự chạy khi cuộn tới, có nút tạm dừng.
- [ ] `/rieng-tu` vẫn hiện 0 / 0 / 0.
- [ ] Làm lại checklist ở mục 4 trên điện thoại thật.

### Quay lại bản trước (rollback)

Vercel Dashboard → project → **Deployments** → chọn bản đang ổn → menu `⋯` → **Promote to Production** (hoặc **Instant Rollback**). Không cần build lại.

---

## 6. Cấu trúc thư mục

```text
site/
├── index.html               # khung HTML, nạp bộ chuyển động /taste/motion.css
├── vercel.json              # rewrite mọi route về index.html
├── vite.config.ts           # cấu hình Vite + Vitest
├── playwright.config.ts     # e2e: Chromium, Firefox, WebKit ở cổng 4173
├── e2e/site.spec.ts         # test end-to-end
├── public/
│   ├── photos/              # ảnh WebP tự host + CREDITS.md
│   ├── taste/               # bộ chuyển động (hero entrance, bộ đếm số)
│   └── favicon.svg
└── src/
    ├── main.tsx             # điểm vào, nạp font Inter tự host và CSS
    ├── App.tsx              # layout, thanh điều hướng, định tuyến
    ├── styles.css           # token màu, bố cục gốc, nền sáng/tối
    ├── experience.css       # tinh chỉnh chữ, khoảng cách, trạng thái nút
    ├── pages/               # mỗi trang một .tsx và một .css riêng
    │   ├── Home.tsx + home.css
    │   ├── Demo.tsx + demo.css
    │   ├── HowItWorks.tsx + how.css
    │   └── Privacy.tsx + privacy.css
    ├── story/               # câu chuyện Remotion ở trang chủ
    │   ├── SignalStory.tsx  # 3 cảnh, 360 khung hình, dữ liệu thật
    │   └── StoryPlayer.tsx  # Player, đồng bộ danh sách tầng, nút tạm dừng
    ├── demo/
    │   ├── flow.ts          # máy trạng thái của ví mô phỏng (hàm thuần)
    │   ├── scenarios.ts     # nhãn, câu trả lời, định dạng tiền
    │   └── JourneyTracker.tsx # thanh tiến trình 4 bước bên cạnh điện thoại
    ├── components/          # Icon (Phosphor), PageMeta, MotionLayer
    ├── glass/               # hiệu ứng kính ở thanh điều hướng
    ├── content/sources.ts   # link nguồn số liệu
    └── data/                # JSON dữ liệu demo (xem mục 8)
```

**Màu:** teal là màu nhấn duy nhất. Đỏ và vàng chỉ dùng cho mức cảnh báo. Token nằm ở đầu `styles.css`, nền sáng ghi đè trong `@media (prefers-color-scheme: light)`.

---

## 7. Chuyển động và hiệu ứng

| Ở đâu | Làm gì | Công nghệ |
|---|---|---|
| Hero trang chủ | Chữ hiện theo từ, ảnh thu về đúng cỡ | `public/taste/motion.js` (qua `MotionLayer`) |
| Trang chủ | Thẻ giao dịch rồi thẻ cảnh báo nổi lên trên ảnh | CSS keyframes trong `home.css` |
| Trang chủ | Câu chuyện 3 cảnh: nhìn giao dịch, hỏi một câu, đọc tin | **Remotion Player**, chỉ tải khi cần |
| Trang chủ, `/cach-hoat-dong` | Ảnh và các bước hiện dần khi cuộn | CSS `animation-timeline: view()` |
| `/demo` | Màn điện thoại trượt tới, banner "Dừng lại", gạch chân câu đáng ngờ | CSS trong `demo.css` |
| `/cach-hoat-dong` | Sơ đồ ghim bên trái sáng theo tầng đang đọc | `IntersectionObserver` + CSS |
| `/rieng-tu` | Dữ liệu chuyển giữa "Gửi đi" và "Ở lại trên máy" | CSS keyframes |

Quy tắc chung:

- Mọi chuyển động đều tắt khi người dùng bật **giảm chuyển động** (`prefers-reduced-motion`). Test e2e kiểm tra điều này.
- Chỉ animate `transform` và `opacity`.
- Câu chuyện Remotion tự dừng khi cuộn ra khỏi màn hình, có nút tạm dừng, không tự phát nếu giảm chuyển động.
- Không dùng `window.addEventListener("scroll")`.

Muốn sửa câu chuyện Remotion: chỉnh `src/story/SignalStory.tsx`. Mỗi cảnh dài `BEAT = 120` khung hình (4 giây ở 30 fps). Trên màn hình hẹp, canvas đổi sang 400×540 để chữ không quá nhỏ.

---

## 8. Dữ liệu demo

- `src/data/analysis.json`: **kết quả chạy bộ luật thật** trên dữ liệu giả lập, có commit. Không chứa khóa HMAC hay vector. Website chỉ đọc, không tính lại luật bằng JavaScript.
- `src/data/demoFixtures.json`: giao dịch và chiến dịch giả, có nhãn minh họa.
- `src/data/demoMessages.json`: tin mẫu. Tin đặt cọc là nội dung biên soạn. Tin nhiệm vụ đổi số tài khoản theo lịch sử `SCENARIOS.task`.

Không sửa tay `analysis.json`. Sinh lại từ **thư mục gốc repo** (cần môi trường Python của backend):

```powershell
.venv\Scripts\python -m pytest tests/test_export_demo.py -q
.venv\Scripts\python -m eval.export_demo
```

Script dùng `transfer.tier0`, `transfer.decide`, `analyzer.assess` ở chế độ offline, không mở DB hay gọi mạng. Mốc thời gian cố định trong fixture giúp kết quả tái lập được (trừ timestamp export).

---

## 9. Ảnh và giấy phép

- Ảnh trong `public/photos/` lấy từ Unsplash (Unsplash License, dùng miễn phí). Nguồn và tác giả ghi ở `public/photos/CREDITS.md`. Chú thích trên web mô tả **tình huống**, không gán câu chuyện cho người trong ảnh.
- Thêm ảnh mới: xuất WebP, chiều rộng tối đa khoảng 1200px, đặt vào `public/photos/`, ghi nguồn vào `CREDITS.md`. Không dùng link ảnh ngoài, để trang `/rieng-tu` vẫn đúng là 0 yêu cầu bên thứ ba.
- **Remotion** miễn phí cho cá nhân và nhóm/công ty từ 3 người trở xuống. Nếu dự án được một tổ chức lớn hơn dùng thương mại, cần xem lại [giấy phép Remotion](https://www.remotion.dev/license).
- Icon: Phosphor Icons (MIT). Font: Inter (SIL OFL), tự host qua `@fontsource-variable/inter`.

---

## 10. Xử lý sự cố

**`npx` hoặc `npm` báo "running scripts is disabled on this system" (PowerShell)**
Chạy một lần: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, hoặc dùng `npm.cmd` / `npx.cmd`, hoặc mở Command Prompt thay PowerShell.

**`npm ci` báo `EPERM: operation not permitted ... esbuild.exe`**
Còn tiến trình Node đang giữ file, thường là `npm run dev` hoặc `npm run preview` chưa tắt hẳn. Tắt hết terminal đang chạy server (hoặc Task Manager → kết thúc `node.exe`), rồi chạy lại `npm ci`.

**`npm warn install-scripts ... esbuild ... not yet covered by allowScripts`**
Cảnh báo của npm 11 về script cài đặt của esbuild (Vite dùng). Có thể bỏ qua: build và dev vẫn chạy bình thường. Vercel không bị ảnh hưởng.

**Cổng 5173 hoặc 4173 đã có chương trình khác dùng**
Đổi cổng: `npm run dev -- --port 5180`. Với e2e, tắt chương trình đang chiếm cổng 4173.

**Playwright báo thiếu trình duyệt (`Executable doesn't exist`)**
Chạy `npx playwright install chromium firefox webkit`.

**E2E báo lỗi nhưng mở web thấy đúng**
Có thể Playwright đang dùng lại một `preview` cũ ở cổng 4173 (xem lưu ý ở 3.4). Tắt preview rồi chạy lại.

**Deploy xong, tải lại `/demo` ra 404**
Kiểm tra `vercel.json` có nằm trong `site/` và Root Directory trên Vercel là `site`.

**Build trên Vercel lỗi nhưng local chạy được**
So phiên bản Node (Vercel: Settings → Build and Deployment → Node.js Version, nên chọn 24.x). Xem log build trong tab Deployments. Chạy lại `npm ci && npm run build` ở local từ đầu để tái hiện.

**Câu chuyện Remotion trống hoặc đứng yên**
Kiểm tra máy có bật giảm chuyển động không: khi đó câu chuyện cố ý không tự chạy, bấm từng tầng bên trái để xem. Mở Console (F12) xem có lỗi tải `StoryPlayer-*.js` không.
