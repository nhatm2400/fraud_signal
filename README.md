# FraudSignal

**Dừng một nhịp. Giữ an tâm.** Kiểm tra tin nhắn và mã QR ngay trước khi chuyển tiền, rồi gom các tin giống nhau thành chiến dịch lừa đảo cho đội rủi ro.

Hai phía của cùng một hệ thống:

- **Cổng kiểm tra** (người dùng): dùng trước khi chuyển tiền. Hệ thống chỉ ra câu gây sức ép trong tin nhắn, kiểm người nhận trong mã VietQR có khớp với người đang xưng danh không, rồi trả 1 trong 3 mức: Dừng lại, Cẩn thận, Chưa thấy dấu hiệu. Không bao giờ trả lời "an toàn".
- **Bàn chiến dịch** (đội rủi ro): các lượt hỏi dùng chung số tài khoản, số điện thoại, tên miền hoặc kịch bản được gom thành một chiến dịch, kể cả khi kẻ gian đổi số liên tục. AI soạn nháp cảnh báo, con người quyết định. AI không bao giờ tự phát cảnh báo ra ngoài.

## Dùng thử

- Link sản phẩm: https://main.d26krl9ya5b4wy.amplifyapp.com/
- Dự phòng: https://fraudsignal.duckdns.org
- Tài khoản thử và mật khẩu: xem file PDF hướng dẫn trong bài nộp (không ghi trong repo công khai).

Các trang: Demo ví (`/demo`), Kiểm tra tin (`/kiem-tra`), Chiến dịch (`/chien-dich`), Độ chính xác (`/do-chinh-xac`).

## Công nghệ

| Phần | Công nghệ |
| --- | --- |
| Giao diện | React 19, TypeScript, Vite, React Router; build tĩnh lên AWS Amplify Hosting |
| API | Python 3.12, FastAPI, Uvicorn |
| Lưu trữ | SQLite (chế độ WAL) trên ổ đĩa máy chủ |
| AI | Google Gemini (`gemini-3.5-flash-lite`, tự chuyển sang model dự phòng khi quá tải) qua Google AI Studio; nhánh Amazon Bedrock dự phòng |
| Hạ tầng | Docker Compose trên AWS Lightsail (Singapore), Caddy tự cấp HTTPS, tên miền DuckDNS |

Kiến trúc: trình duyệt tải web từ Amplify, gọi API `/api/*` trên Lightsail. Trang dự phòng DuckDNS phục vụ cả web lẫn API từ cùng máy chủ, nên vẫn dùng được nếu Amplify gặp sự cố.

## Chạy trên máy (Windows, PowerShell)

Cần Python 3.10 trở lên và Node.js 20.19 trở lên. Mở PowerShell ở thư mục gốc của repo (thư mục có `requirements.txt`).

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env      # rồi sửa .env: đổi SECRET_KEY, HASH_KEY, mật khẩu DEMO_ACCOUNTS
uvicorn app.main:app --reload --port 8000
```

Mở PowerShell thứ hai cho giao diện:

```powershell
cd site
npm install
npm run dev
```

Mở http://127.0.0.1:5173 (Vite tự chuyển `/api` tới cổng 8000) và đăng nhập bằng một tài khoản trong `DEMO_ACCOUNTS`. Máy chủ cấp mã ký số hạn 12 giờ, web gửi kèm mỗi lần gọi API. Chưa đăng nhập thì Demo ví dùng kết quả chạy sẵn.

Trên Linux hoặc macOS thì thay hai dòng đầu bằng `python3 -m venv .venv && source .venv/bin/activate` và `cp .env.example .env`. Chạy bằng Docker: `docker compose up -d --build`, xem [DEPLOY.md](DEPLOY.md).

Chạy test:

```powershell
python -m pytest -q          # API
cd site; npm test            # giao diện
```

Nếu PowerShell in tiếng Việt bị lỗi font, đặt `$env:PYTHONUTF8=1` trước khi chạy.

Dữ liệu mẫu trên bàn chiến dịch tự nạp khi đăng nhập lần đầu, và tự nạp lại khi tài khoản không có lượt hỏi nào trong `RESEED_AFTER_DAYS` (3) ngày, để mốc thời gian luôn mới. Nút "Đặt lại" xóa dữ liệu của tài khoản đó rồi nạp lại dữ liệu mẫu. Đăng nhập sai 5 lần trong 1 phút thì bị chặn 1 phút.

Mặc định `LLM_PROVIDER=offline`: chỉ dùng bộ luật, không gọi AI, không tốn tiền. Giao diện ghi rõ "Bộ luật dự phòng, không dùng AI".

## Bật AI
Khi model chính quá tải (lỗi 503, 429, hết giờ), hệ thống thử lần lượt các model trong `GEMINI_FALLBACK_MODELS` (cách nhau dấu phẩy) trước khi dùng bộ luật.
Trong `.env` đặt `LLM_PROVIDER=gemini`, `GEMINI_API_KEY=<key>`, và giá `PRICE_IN_PER_1K`, `PRICE_OUT_PER_1K` để trang Độ chính xác tính được chi phí. Đổi model bằng `GEMINI_MODEL`. Nhánh Amazon Bedrock: `LLM_PROVIDER=bedrock`, `BEDROCK_MODEL_ID`, `AWS_REGION`.

- Hệ thống chỉ gửi cho AI bản tin đã che số điện thoại, số tài khoản, email.
- Hạn mức: mỗi tài khoản `LLM_DAILY_PER_ACCOUNT` lượt AI mỗi ngày, toàn hệ thống `LLM_DAILY_GLOBAL`. Bản đang chạy đặt 150 và 300, đặt lại lúc 7:00 sáng giờ Việt Nam.
- Hết hạn mức, AI lỗi hoặc quá thời gian thì tự dùng bộ luật và ghi rõ lý do trên kết quả.
- Kết quả AI được lưu đệm theo nội dung đã che, nên bấm lại tin mẫu không tốn thêm lượt.

## Cách hệ thống quyết định

1. Che số điện thoại, số tài khoản, email (`app/pii.py`). Chỉ lưu mã băm có khóa (HMAC) và 4 số cuối.
2. Chuẩn hóa chữ: bỏ ký tự ẩn, chữ kiểu, chữ Cyrillic giả, cách viết tách như `c.h.u.y.e.n`, teencode.
3. Bộ luật chạy trước (khoảng 2 ms một lượt). Tin rõ là Đỏ thì dừng ở đây, không tốn lượt AI.
4. AI trích tín hiệu kèm câu trích nguyên văn, chọn kịch bản trong thư viện 17 kịch bản (`app/data/scenarios.json`). Sai định dạng thì gọi lại một lần, vẫn sai thì dùng bộ luật.
5. Code kiểm từng câu trích có thật trong tin không; câu bịa bị bỏ.
6. Câu lệnh chèn trong tin nhắn nhắm vào công cụ kiểm tra được bắt bằng luật. AI không có quyền quyết mức nên lệnh chèn không đổi được kết quả.
7. Luật cố định quyết định mức (`decide` trong `app/analyzer.py`). AI chỉ đề xuất tín hiệu, không tự hạ mức.
8. Mỗi lần kiểm tra lưu một bản "chi tiết kỹ thuật" ghi từng bước trên, xem được trên giao diện.

## Kiểm người nhận trong mã VietQR

- Giải mã VietQR (chuẩn EMVCo, có kiểm CRC) chạy offline: `app/vietqr.py`. Ảnh QR được đọc ngay trên trình duyệt bằng jsQR.
- Tra tên chủ tài khoản: bản demo dùng **dữ liệu mẫu** trong `app/data/demo_accounts.json`, không gọi API thật, và giao diện gắn nhãn "dữ liệu mẫu".
- Muốn tra thật, điền `VIETQR_LOOKUP_URL`, `VIETQR_CLIENT_ID`, `VIETQR_API_KEY` theo tài liệu nhà cung cấp. Code gửi `{"bin", "accountNumber"}` và đọc `data.accountName`; nhà cung cấp trả khác thì sửa `lookup_name` trong `app/recipient.py`.
- Hệ thống chỉ trả khớp, không khớp và loại chủ tài khoản (cá nhân hay tổ chức). Không trả, không lưu tên chủ tài khoản.

## Bàn chiến dịch (`app/radar.py`)

- Hai lượt hỏi được nối khi dùng chung số tài khoản, số điện thoại hoặc tên miền lạ, hoặc cùng kịch bản và câu chữ giống nhau. Chỉ gộp các cụm cùng kịch bản.
- Cụm có lượt Đỏ hoặc Vàng thành chiến dịch; đủ 3 lượt thì "Cần duyệt".
- AI soạn nháp cảnh báo cho chiến dịch. Chuyên viên duyệt, bỏ qua hoặc thu hồi qua API (`POST /api/campaigns/{id}/approve`, `/dismiss`, `/revoke`); bản demo chưa có nút duyệt trên giao diện. Mọi thao tác có nhật ký.
- Chiến dịch đã duyệt hiện cảnh báo cho các lượt hỏi sau cùng kịch bản, và nâng lên Đỏ nếu trùng số tài khoản.

## Luồng chuyển tiền trong ví (`/demo`, `app/transfer.py`)

Ví mô phỏng gọi `POST /api/transfer/assess` khi người dùng bấm Tiếp tục. Không có giao dịch thật.

- Tầng 0, luật giao dịch (không AI): người nhận mới hay quen, số tiền so với lịch sử, chuỗi chuyển dồn dập cho cùng tài khoản trong 60 phút, lời nhắn đáng ngờ, tài khoản nằm trong chiến dịch đã duyệt. Không vượt ngưỡng thì không hỏi gì.
- Tầng 1, một câu hỏi (không AI): "Ai yêu cầu bạn chuyển khoản này?".
- Tầng 2, đọc tin nhắn (có AI): người dùng dán tin của người yêu cầu chuyển tiền, dùng lại luồng kiểm tra ở trên và gom vào bàn chiến dịch.
- Luật gộp 3 tầng; AI chỉ nâng mức, không hạ được.

## Đo số

Trang Độ chính xác chỉ hiện số đã đo, đọc từ `eval/results/*.json` trên máy chủ. Mỗi file kết quả ghi mã sha256 của tập dữ liệu.

```powershell
python -m eval.run --data data/test.jsonl --engine pipeline       # chạy chính thức
python -m eval.run --data data/test.jsonl --engine keyword        # so sánh: danh sách từ khóa
python -m eval.radar                                              # gom chiến dịch trên dữ liệu tổng hợp (seed 11)
python -m eval.perf                                               # tốc độ bộ luật
```

**Tập test chính thức** `data/test.jsonl`: 69 tin (45 lừa đảo, 24 tin thật). 34 tin là tin nhắn thật trên điện thoại thành viên, đã che số điện thoại, số tài khoản, mã OTP và tên; 35 tin do nhóm tự viết. Tập này không dùng để tinh chỉnh.

| Chỉ số | Kết quả |
| --- | --- |
| Tin lừa đảo bị báo Đỏ hoặc Vàng | 38/45 |
| Tin lừa đảo bị báo Đỏ | 23/45 |
| Tin thật bị báo Đỏ | 5/24 |
| Tin thật bị báo Đỏ hoặc Vàng | 12/24 |

Tập test đã chạy 3 lần vì nhà cung cấp AI quá tải. Số trên là lần chạy cuối, sau khi thêm cơ chế chờ rồi gọi lại khi AI lỗi tạm; 15/69 lượt AI vẫn lỗi và được bộ luật xử lý. Hai lần chạy trước được giữ lại để đối chiếu.

**Bàn chiến dịch** (`eval.radar`, dữ liệu tổng hợp do nhóm sinh): 150 lượt hỏi gom còn 7 chiến dịch cần duyệt. Chiến dịch giả công an dùng 8 số tài khoản lên bàn duyệt từ lượt 3, trong khi luật "3 báo cáo cùng một số tài khoản" phải chờ tới lượt 5. Số này chỉ chứng minh cơ chế, không phải hiệu quả ngoài đời.

Các tập khác trong `data/` (`dev.jsonl`, `user_cases.jsonl`, `radar_cases.jsonl`, `news_2026.jsonl`) đã dùng để tinh chỉnh, không dùng để báo cáo.

## Deploy

Bản đưa lên mạng dùng Docker Compose kèm Caddy để có HTTPS, các bước ở [DEPLOY.md](DEPLOY.md). Giao diện build lên AWS Amplify theo `amplify.yml`. Đặt `HTTPS_ONLY=1` khi chạy thật; khi đó ứng dụng từ chối khởi động nếu còn `SECRET_KEY` trống, `HASH_KEY` mặc định hoặc tài khoản `demo`. Chạy 1 tiến trình uvicorn (bộ đếm đăng nhập sai nằm trong bộ nhớ).

Từ 03/12 đến hết 11/12/2026 sản phẩm giữ nguyên bản đã nộp; nếu máy chủ sập chỉ khởi động lại đúng bản đó.

## Cấu trúc

```
app/main.py         API
app/analyzer.py     luồng kiểm tra và luật quyết mức
app/llm.py          trích tín hiệu bằng Gemini (hoặc Bedrock) hoặc bộ luật
app/transfer.py     luồng chuyển tiền trong ví
app/radar.py        gom chiến dịch, duyệt, nhật ký
app/recipient.py    kiểm người nhận
app/vietqr.py       giải mã VietQR
app/pii.py          che dữ liệu cá nhân
app/seed.py         dữ liệu tổng hợp và tin mẫu
app/data/           thư viện kịch bản, tài khoản mẫu
data/               tập test, các tập tinh chỉnh, nguồn tham khảo
eval/               script đo số
site/               giao diện React
tests/              test API
```

## Tài sản có sẵn

Mã nguồn mở và tài nguyên dùng trong dự án:

| Thư viện | Dùng để | Giấy phép |
| --- | --- | --- |
| FastAPI, Starlette, Pydantic | API web | MIT, BSD-3, MIT |
| Uvicorn | máy chủ ASGI | BSD-3 |
| httpx | gọi Gemini và API tra tài khoản | BSD-3 |
| itsdangerous | ký mã đăng nhập | BSD-3 |
| boto3 | gọi Amazon Bedrock (nhánh dự phòng) | Apache-2.0 |
| pytest | test API | MIT |
| React, React DOM | giao diện | MIT |
| React Router | điều hướng trang | MIT |
| Vite, TypeScript | build giao diện | MIT, Apache-2.0 |
| Phosphor Icons | biểu tượng | MIT |
| Inter (`@fontsource-variable/inter`) | phông chữ | SIL OFL 1.1 |
| Remotion, `@remotion/player` | đoạn hoạt hình minh họa trên trang giới thiệu | Remotion License (miễn phí cho cá nhân và nhóm nhỏ) |
| jsQR 1.4.0 (đóng gói ở `site/public/vendor`, kèm giấy phép) | đọc ảnh mã QR trên trình duyệt | Apache-2.0 |
| Vitest, Testing Library, jsdom, Playwright, axe-core | test giao diện và khả năng truy cập | MIT, MIT, MIT, Apache-2.0, MPL-2.0 |
| Caddy (ảnh Docker `caddy:2`) | HTTPS khi deploy | Apache-2.0 |

Dịch vụ bên ngoài: Google Gemini API (chỉ nhận văn bản đã che số), Amazon Bedrock (nhánh dự phòng), AWS Amplify Hosting, AWS Lightsail, DuckDNS.

Dữ liệu: tin nhắn, số tài khoản, số điện thoại, tên miền trong `app/seed.py`, `app/data/demo_accounts.json` và các tập tinh chỉnh là giả lập do nhóm viết. 34 tin trong `data/test.jsonl` là tin thật trên điện thoại thành viên, đã che thông tin cá nhân. Nguồn báo chí và cảnh báo chính thống dùng khi viết tin thử ở `data/sources/nguon-bao-chi.md`.

Công cụ AI dùng khi phát triển: Claude (Anthropic) hỗ trợ viết mã, tài liệu và rà soát; nhóm đọc lại, chạy test và chịu trách nhiệm toàn bộ mã.

## Giới hạn đã biết

- Tra tên chủ tài khoản trong mã QR dùng dữ liệu mẫu, chưa nối API thật.
- Chưa có nút duyệt chiến dịch trên giao diện; chuyên viên duyệt qua API.
- Màn "Nhờ người thân xem giúp" trong Demo ví là mô phỏng.
- Tin thật bị báo nhầm còn cao (12/24 bị Đỏ hoặc Vàng).
- Chưa đọc được ảnh chụp đoạn chat (OCR) và chưa kiểm link qua dịch vụ như Google Safe Browsing.
