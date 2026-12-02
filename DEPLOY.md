# Đưa FraudSignal lên mạng

Chạy trên một máy chủ Ubuntu bất kỳ (VPS, máy ảo của Azure for Students, DigitalOcean...). Hai container: `app` (FastAPI) và `caddy` (tự xin chứng chỉ HTTPS). Không cần AWS.

## 1. Chuẩn bị

- **Máy chủ:** Ubuntu 22.04 hoặc 24.04, 1 vCPU, 1 GB RAM là đủ (bộ luật chạy khoảng 1,5 ms mỗi lượt). Mở cổng 22, 80, 443 trong tường lửa của nhà cung cấp. Ghi lại IP công khai, và chọn IP tĩnh nếu nhà cung cấp cho chọn, để IP không đổi khi khởi động lại.
- **Tên miền:** vào duckdns.org, đăng nhập, tạo một tên (ví dụ `fraudsignal.duckdns.org`) và trỏ về IP máy chủ. Caddy cần tên miền trỏ đúng thì mới xin được chứng chỉ.
- **Key Gemini:** vào aistudio.google.com/apikey, tạo key.
  - Gói miễn phí: Google ghi rõ nội dung gửi lên có thể được dùng để cải thiện sản phẩm của họ. Hệ thống đã che số điện thoại, số tài khoản, email trước khi gửi, nhưng tên người trong tin vẫn đi qua. Nên gắn tài khoản thanh toán (lên Tier 1) trước khi mở cho giám khảo, rồi đặt cảnh báo ngân sách trong Google Cloud Billing.
  - Xem hạn mức thật của key ở aistudio.google.com/rate-limit, rồi đặt `LLM_DAILY_GLOBAL` thấp hơn số lượt mỗi ngày (RPD) ở đó. Hết hạn mức thì app tự chuyển sang bộ luật.

## 2. Cài Docker và lấy code

```bash
ssh <user>@<ip-may-chu>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && exit      # đăng nhập lại để có quyền docker
ssh <user>@<ip-may-chu>
git clone https://github.com/nhatm2400/fraud_signal.git && cd fraud_signal
```

Repo để private thì `git clone` cần token GitHub (Settings > Developer settings > Fine-grained token, chỉ quyền đọc repo này).

## 3. Tạo file .env trên máy chủ

```bash
cp .env.example .env
echo "SECRET_KEY=$(openssl rand -hex 32)"
echo "HASH_KEY=$(openssl rand -hex 32)"
for i in $(seq 1 10); do printf "giamkhao$i:%s," "$(openssl rand -hex 6)"; done; echo
nano .env
```

Dán các giá trị vừa in vào `.env` (bỏ dấu phẩy cuối dòng tài khoản), rồi đặt:

```
HTTPS_ONLY=1
DOMAIN=fraudsignal.duckdns.org
LLM_PROVIDER=gemini
GEMINI_API_KEY=<key>
GEMINI_MODEL=gemini-3.1-flash-lite
PRICE_IN_PER_1K=0.00025
PRICE_OUT_PER_1K=0.0015
```

Giá trên là giá gói trả phí của `gemini-3.1-flash-lite` (0,25 và 1,50 USD cho 1 triệu token vào, ra) tại thời điểm viết; kiểm lại trên ai.google.dev/gemini-api/docs/pricing. Đổi model thì đổi cả giá, và kiểm model đó nhận `GEMINI_THINKING=minimal` (dòng Gemini 2.5 không nhận).

`HTTPS_ONLY=1` làm app từ chối chạy nếu còn khóa mặc định. Không commit `.env`, không gửi file này qua chat.

## 4. Chạy

```bash
docker compose up -d --build
docker compose ps                         # app phải là healthy
curl https://fraudsignal.duckdns.org/api/health     # {"ok":true,"llm":true}
```

Caddy phục vụ cả web (build từ `site/` trong lúc `docker compose up --build`) và API, nên https://fraudsignal.duckdns.org mở ra web đầy đủ. Bản trên Amplify (`amplify.yml` ở gốc repo) là cùng web đó, gọi API ở địa chỉ này.

`"llm": false` nghĩa là thiếu `LLM_PROVIDER=gemini` hoặc `GEMINI_API_KEY`.

Cả hai container tự chạy lại khi máy chủ khởi động lại. Dữ liệu nằm trong volume `app-data`, không mất khi build lại.

## 5. Kiểm AI chạy thật và đo chi phí

```bash
docker compose exec app python -m eval.run --data data/dev.jsonl --engine pipeline
docker compose exec app python -m eval.perf
```

Lệnh đầu gọi Gemini cho 22 mẫu dev, in độ trễ và chi phí mỗi lượt. Không thấy lượt nào chạy bằng AI thì xem `docker compose logs app`. Kết quả ghi vào `eval/results/` trên máy chủ và hiện ở trang Độ chính xác. Số trên tập dev chỉ để kiểm, không đưa lên slide.

## 6. Việc thường ngày

| Việc | Lệnh |
|---|---|
| Xem log | `docker compose logs -f app` |
| Cập nhật code (trước 22:00 30/11) | `git pull && docker compose up -d --build` |
| Sao lưu dữ liệu | `docker compose exec app python -c "import sqlite3; sqlite3.connect('/data/fraudsignal.db').backup(sqlite3.connect('/data/backup.db'))"` |
| Dừng | `docker compose down` (không xóa dữ liệu; thêm `-v` mới xóa) |

Sau 3/12 không `git pull` nữa: sản phẩm phải giữ nguyên đến 11/12.

## 7. Cho người làm test

- Link: `https://<DOMAIN>`, tài khoản là một cặp `giamkhaoN:matkhau` trong `.env`. Mỗi tài khoản có dữ liệu riêng, nút "Đặt lại" chỉ xóa dữ liệu của tài khoản đó.
- Chạy bộ test tự động trên máy mình: `pip install -r requirements-dev.txt` rồi `python -m pytest -q`.
- Tập test chính thức: chép `data/test.jsonl` lên máy chủ (`scp data/test.jsonl <user>@<ip>:fraud_signal/data/`), không cần build lại vì thư mục `data/` được gắn thẳng vào container. Chạy MỘT lần vào ngày đánh giá:

```bash
docker compose exec app python -m eval.run --data data/test.jsonl --engine pipeline
docker compose exec app python -m eval.run --data data/test.jsonl --engine keyword
docker compose exec app python -m eval.run --data data/test.jsonl --engine llm_zero_shot
```

## Khi có lỗi

- **Không vào được HTTPS:** kiểm tên miền đã trỏ đúng IP (`ping <DOMAIN>`), cổng 80 và 443 đã mở, rồi xem `docker compose logs caddy`.
- **502 Bad Gateway:** app chưa chạy, xem `docker compose logs app`. Hay gặp nhất là app từ chối chạy vì `.env` còn giá trị mặc định.
- **Đăng nhập xong vẫn bị đẩy ra:** đang vào bằng `http://` hoặc IP. Phải vào bằng `https://<DOMAIN>` vì cookie chỉ gửi qua HTTPS.
