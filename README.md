# FraudSignal

Phát hiện sớm chiến dịch lừa đảo từ chính câu hỏi của người dùng.

Chỗ làm việc của chuyên viên chống gian lận, nơi AI đọc hàng nghìn lượt người dùng hỏi, đề xuất chiến dịch và soạn nháp cảnh báo, còn con người quyết định và chịu trách nhiệm. AI không bao giờ tự phát cảnh báo ra ngoài.

Hai phía của cùng một hệ thống:

- **Cổng kiểm tra** (người dùng): dùng trước khi chuyển tiền. Hệ thống chỉ ra câu thao túng trong tin nhắn, kiểm người nhận trong mã VietQR có khớp với người đang xưng danh không, rồi trả 1 trong 3 mức (Dừng lại, Cẩn thận, Chưa thấy dấu hiệu).
- **Bàn chiến dịch** (chuyên viên rủi ro): mỗi lượt hỏi được gom thành chiến dịch, kể cả khi kẻ gian đổi số tài khoản liên tục. Chuyên viên duyệt một lần, cảnh báo hiện lại cho mọi người hỏi cùng kịch bản, mọi thao tác có nhật ký.

## Chạy thử trên máy (Windows, PowerShell)

Cần Python 3.10 trở lên.

```powershell
cd fraudsignal
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env      # rồi sửa .env: đổi SECRET_KEY, HASH_KEY, mật khẩu DEMO_ACCOUNTS
uvicorn app.main:app --reload --port 8000
```

Mở http://localhost:8000/vi để chạy mô phỏng ví (màn điện thoại chuyển tiền và bảng hậu trường), hoặc http://localhost:8000 cho bàn chiến dịch và trang độ chính xác.

Mở http://localhost:8000, đăng nhập bằng một tài khoản trong `DEMO_ACCOUNTS`. Không có `.env` thì tài khoản mặc định là `demo`/`demo`, chỉ để chạy trên máy.

Chạy test: `python -m pytest -q`

Nếu PowerShell in tiếng Việt bị lỗi font, đặt `$env:PYTHONUTF8=1` trước khi chạy.

Dữ liệu mẫu trên bàn chiến dịch tự nạp khi đăng nhập lần đầu, và tự nạp lại khi tài khoản không có lượt hỏi nào trong `RESEED_AFTER_DAYS` (3) ngày, để mốc thời gian luôn mới khi giám khảo vào. Nút "Đặt lại" xóa toàn bộ dữ liệu của tài khoản đó rồi nạp lại dữ liệu mẫu. Đăng nhập sai 5 lần trong 1 phút thì bị chặn 1 phút.

Mặc định `LLM_PROVIDER=offline`: hệ thống chỉ dùng bộ luật từ khóa, không gọi AI, không tốn tiền. Giao diện ghi rõ "Bộ luật dự phòng, không dùng AI" để không ai nhầm.

## Bật AI

Dùng Gemini qua key Google AI Studio: trong `.env` đặt `LLM_PROVIDER=gemini`, `GEMINI_API_KEY=<key>`, và giá `PRICE_IN_PER_1K`, `PRICE_OUT_PER_1K` của model để trang Độ chính xác tính được chi phí. Model mặc định `gemini-3.1-flash-lite`, đổi bằng `GEMINI_MODEL`. Vẫn còn nhánh Amazon Bedrock (`LLM_PROVIDER=bedrock`, `BEDROCK_MODEL_ID`) nếu sau này có tài khoản AWS.

Đưa lên mạng: xem [DEPLOY.md](DEPLOY.md).

Hạn mức: mỗi tài khoản `LLM_DAILY_PER_ACCOUNT` lượt AI mỗi ngày, toàn hệ thống `LLM_DAILY_GLOBAL`. Hết hạn mức thì tự chuyển sang bộ luật và ghi rõ trên kết quả. Kết quả AI được lưu đệm theo nội dung đã che, nên bấm lại kịch bản mẫu không tốn thêm lượt.

## Kiểm người nhận trong mã VietQR

- Giải mã VietQR (chuẩn EMVCo, có kiểm CRC) chạy hoàn toàn offline: `app/vietqr.py`.
- Tra tên chủ tài khoản: tài khoản trong `app/data/demo_accounts.json` là **dữ liệu mẫu giả lập**, không bao giờ gọi API thật, và giao diện gắn nhãn "dữ liệu mẫu".
- Muốn tra thật, điền `VIETQR_LOOKUP_URL`, `VIETQR_CLIENT_ID`, `VIETQR_API_KEY` theo tài liệu của nhà cung cấp (ví dụ vietqr.io). Kiểm lại endpoint và hạn mức trên trang tài liệu trước khi dùng. Code gửi `{"bin", "accountNumber"}` và đọc `data.accountName`; nếu nhà cung cấp trả khác thì sửa `lookup_name` trong `app/recipient.py`.
- Hệ thống chỉ trả khớp, không khớp và loại chủ tài khoản (cá nhân hay tổ chức). Không trả, không lưu tên chủ tài khoản. QR demo dùng tài khoản thật thì chỉ dùng tài khoản của thành viên đã đồng ý.

## Đo số cho trang "Độ chính xác"

Trang Độ chính xác chỉ hiện số đã đo, đọc từ `eval/results/*.json`.

```powershell
python -m eval.run --data data/dev.jsonl --engine pipeline       # tinh chỉnh trên tập dev
python -m eval.run --data data/test.jsonl --engine pipeline      # chạy chính thức MỘT lần
python -m eval.run --data data/test.jsonl --engine keyword       # baseline (a): danh sách từ khóa
python -m eval.run --data data/test.jsonl --engine llm_zero_shot # baseline (b): LLM tự quyết, cần Bedrock
python -m eval.radar                                             # gom chiến dịch trên dữ liệu tổng hợp (seed 11)
python -m eval.radar --noaccent                                  # cùng dữ liệu, gõ không dấu
python -m eval.perf                                              # tốc độ bộ luật; chạy trên máy chủ deploy
```

- Mỗi file kết quả ghi mã sha256 của tập dữ liệu để đối chiếu đúng tập đã khóa. Kết quả trên tập dev được gắn chú thích "không dùng để báo cáo".

- `data/dev.jsonl` là 22 mẫu khởi đầu do nhóm tự viết để chạy thử luồng, không phải tập test.
- `data/test.jsonl` chưa có. Người không viết prompt soạn và khóa tập này (khoảng 200 mẫu: 100 lừa đảo viết lại từ cảnh báo công khai có link nguồn, 80 tin thật dễ nhầm, 20 tin chèn lệnh). Định dạng mỗi dòng giống `data/dev.jsonl`.
- Số đo bàn chiến dịch chạy trên dữ liệu tổng hợp do chính nhóm sinh (seed khác bản demo) nên chỉ chứng minh cơ chế, không phải hiệu quả ngoài đời. Mốc "phát hiện" được ghi ngay lúc chạy, và có đếm cụm báo nhầm.

## Luồng chuyển tiền trong ví (`/vi`, `app/transfer.py`)

Ví gọi `POST /api/transfer/assess` khi người dùng bấm Tiếp tục. Bảng hậu trường hiện đúng kết quả máy chủ trả về.

- Tầng 0, luật giao dịch (không AI): người nhận mới hay quen (từ 3 lần), số tiền so với trung vị lịch sử, chuỗi chuyển dồn dập cho cùng tài khoản trong 60 phút với số tiền tăng dần, lời nhắn kiểu "NAP NV", tài khoản nằm trong chiến dịch đã duyệt. Không vượt ngưỡng thì không hỏi gì.
- Tầng 1, một câu hỏi (không AI): "Ai yêu cầu bạn chuyển khoản này?". Việc làm, công an/ngân hàng, người thân đổi số thì ra Dừng lại.
- Tầng 2, đọc tin nhắn (AI): người dùng dán tin của người yêu cầu chuyển tiền; dùng lại toàn bộ luồng kiểm tra bên dưới và gom vào bàn chiến dịch theo cả số tài khoản nhận.
- Luật gộp 3 tầng; AI chỉ nâng mức. Chuỗi chuyển dồn dập hoặc tài khoản trong chiến dịch đã duyệt thì Dừng lại dù người dùng trả lời gì.
- Mỗi kịch bản nạp sẵn lịch sử của một ví giả (`SCENARIOS` trong `app/transfer.py`). Giao dịch hoàn tất được ghi vào lịch sử, nên chuyển tiếp cho cùng người sẽ thấy tầng 0 đổi.

## Cách hệ thống quyết định

1. Che số điện thoại, số tài khoản, email (`app/pii.py`). Chỉ lưu mã băm có khóa (HMAC) và 4 số cuối.
2. Trích tín hiệu: LLM (hoặc bộ luật) trả từng tín hiệu kèm câu trích nguyên văn, chọn kịch bản trong thư viện 15 kịch bản (`app/data/scenarios.json`), nhận danh tính tự xưng. Sai định dạng thì gọi lại một lần, vẫn sai thì dùng bộ luật.
3. Code kiểm từng câu trích có thật trong tin không; câu bịa bị bỏ và được đếm.
4. Câu chèn lệnh nhắm vào công cụ kiểm tra được bắt bằng luật, không phụ thuộc LLM.
5. Luật cố định quyết định mức (`decide` trong `app/analyzer.py`). LLM không thể tự hạ mức. Không bao giờ trả lời "an toàn".
6. Bàn chiến dịch (`app/radar.py`): hai lượt được nối khi dùng chung số tài khoản, số điện thoại hoặc tên miền lạ, hoặc cùng kịch bản và câu chữ giống nhau. Cụm có lượt Đỏ hoặc Vàng thành chiến dịch; đủ 3 lượt thì "Cần duyệt". Chỉ gộp các cụm cùng kịch bản; cụm đã "Bỏ qua" không nhận lượt mới. Chiến dịch đã duyệt sẽ hiện cảnh báo cho các lượt hỏi sau cùng kịch bản, và nâng lên Đỏ nếu trùng số tài khoản. Nháp cảnh báo do AI soạn cũng tính vào hạn mức.

## Deploy

Có sẵn `Dockerfile`, dữ liệu SQLite nằm ở volume `/data`:

```bash
docker build -t fraudsignal .
docker run -d --restart unless-stopped -p 8000:8000 --env-file .env -v fraudsignal-data:/data fraudsignal
```

Chạy sau HTTPS (ví dụ một reverse proxy) và đặt `HTTPS_ONLY=1`. Khi `HTTPS_ONLY=1`, ứng dụng từ chối khởi động nếu còn `SECRET_KEY` trống, `HASH_KEY` mặc định hoặc tài khoản `demo`. Chạy 1 tiến trình uvicorn (bộ đếm đăng nhập sai nằm trong bộ nhớ). Một máy nhỏ là đủ cho demo; giá cụ thể chưa kiểm. Từ 03/12 đến hết 11/12 không deploy lại; nếu máy sập chỉ khởi động lại đúng bản đã nộp.

## Cấu trúc

```
app/main.py         API và trang web
app/analyzer.py     luồng kiểm tra và luật quyết mức
app/llm.py          trích tín hiệu bằng Bedrock hoặc bộ luật
app/radar.py        gom chiến dịch, duyệt, nhật ký
app/recipient.py    kiểm người nhận
app/vietqr.py       giải mã VietQR
app/pii.py          che dữ liệu cá nhân
app/seed.py         dữ liệu tổng hợp và kịch bản mẫu
app/static/         giao diện (HTML, CSS, JS thuần)
eval/               script đo số
tests/              test
```

## Tài sản có sẵn

Mã nguồn mở dùng trong dự án:

| Thư viện | Dùng để | Giấy phép |
| --- | --- | --- |
| FastAPI, Starlette, Pydantic | API web | MIT, BSD-3, MIT |
| Uvicorn | máy chủ ASGI | BSD-3 |
| httpx | gọi API tra tài khoản | BSD-3 |
| itsdangerous | ký cookie phiên đăng nhập | BSD-3 |
| boto3 | gọi Amazon Bedrock | Apache-2.0 |
| jsQR 1.4.0 (đóng gói sẵn ở `app/static/vendor`, kèm giấy phép) | đọc ảnh mã QR trên trình duyệt | Apache-2.0 |
| pytest | test | MIT |

Dịch vụ bên ngoài: Amazon Bedrock (LLM, khi bật), API tra tên chủ tài khoản (khi cấu hình).

Dữ liệu: toàn bộ tin nhắn, số tài khoản, số điện thoại, tên miền trong `app/seed.py`, `app/data/demo_accounts.json` và `data/dev.jsonl` là giả lập do nhóm viết.

Công cụ AI dùng khi phát triển: Claude (Anthropic) hỗ trợ dựng khung mã nguồn và tài liệu; nhóm đọc lại, chạy test và chịu trách nhiệm toàn bộ mã.

## Việc còn lại

- [ ] Soạn và khóa `data/test.jsonl` (Người 2), chạy đo chính thức ngày 30/11.
- [ ] Chọn model Bedrock, đo chi phí mỗi lượt, đặt hạn mức.
- [ ] Thử API tra tên chủ tài khoản thật hoặc giữ chế độ dữ liệu mẫu.
- [ ] Nên có: đọc ảnh chụp đoạn chat (OCR), Google Safe Browsing cho link, bảng tin người thân.
- [ ] Deploy, tạo tài khoản giám khảo, viết PDF 1 trang.
