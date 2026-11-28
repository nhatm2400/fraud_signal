# Spec: Bộ test case nội bộ cho model FraudSignal

Ngày chốt: 28/11/2026. Phạm vi: không sửa core model (`app/`). Chỉ thêm dữ liệu và thêm tùy chọn cho công cụ đo trong `eval/`.
Kế hoạch triển khai: `docs/spec/test-cases-plan.md`.

## Mục tiêu

Kiểm thử bộ luật hiện có trên nhiều ca hơn, giống thực tế hơn, rồi báo cáo điểm mạnh, điểm yếu cho người phụ trách core AI.
Người đọc báo cáo: người dùng và đồng nghiệp phụ trách core AI. **Không** dành cho giám khảo hay ai khác.

## Quyết định đã chốt

| # | Quyết định |
|---|---|
| T-D1 | Kiểm 2 phần: cổng kiểm tra tin nhắn (`eval/run.py`, chế độ `pipeline` chỉ luật, so với baseline `keyword`) và gom chiến dịch (`eval/radar.py`). Không gọi Bedrock |
| T-D2 | Bộ cổng kiểm tra `data/user_cases.jsonl` khoảng 150 ca: 75 tin lừa đảo (15 kịch bản × 5 biến thể: `base`, `paraphrase`, `no_diacritics`, `teencode`, `qr` khi hợp lý, nếu không thì `short`), 55 tin thật dễ nhầm, 20 tin chèn lệnh |
| T-D3 | Bộ gom chiến dịch `data/radar_cases.jsonl` khoảng 120 lượt: 4 chiến dịch, mỗi chiến dịch 15–25 lượt có đổi số tài khoản liên tục, viết lại câu chữ, lẫn có dấu và không dấu; 40 tin thật làm nhiễu; mốc thời gian trải trong 5 ngày |
| T-D4 | Nguồn kết hợp: tin `base` của mỗi kịch bản viết lại bằng lời của nhóm từ báo chí hoặc cảnh báo chính thống Việt Nam, có link trong cột `source`. Biến thể và tin thật dễ nhầm do Claude soạn, `source` ghi `"tự viết"`. Không chép nguyên văn bài báo |
| T-D5 | Từ khóa tìm kiếm tối thiểu: "lừa đảo chuyển tiền", "phương thức lừa đảo", "thủ đoạn lừa đảo mới", "cảnh báo lừa đảo", "giả danh công an", "việc nhẹ lương cao", "lừa đảo đặt cọc", "giả mạo ngân hàng". Ưu tiên nguồn: Bộ Công an, công an tỉnh/thành, ngân hàng, báo lớn |
| T-D6 | Người dùng và đồng nghiệp duyệt toàn bộ dữ liệu **trước** khi chạy đo. Sau khi duyệt, chỉ chạy chính thức một lần, không chỉnh dữ liệu theo kết quả |
| T-D7 | Kết quả ghi vào `eval/internal/`, không vào `eval/results/`, vì trang "Độ chính xác" của web app (giám khảo xem được) tự đọc `eval/results/` |
| T-D8 | Báo cáo `docs/bao-cao-kiem-thu.md`: số đo dạng x/n, tách theo biến thể và kịch bản, so với baseline, ca sai theo nhóm, phát hiện và đề xuất cho core. Không đưa con số nào chưa đo |
| T-D9 | Công cụ đo chỉ được thêm tùy chọn: `--out` cho `eval/run.py` và `eval/radar.py`, `--data` cho `eval/radar.py`, kết quả từng dòng cho `eval/run.py`; thêm script kiểm định dạng dữ liệu và script tách số theo nhóm. Không sửa `app/` |

## Định dạng dữ liệu

`data/user_cases.jsonl`, mỗi dòng:
`{"id": "u001", "text": str, "qr": str (tùy chọn), "label": "scam" | "legit", "scenario_id": str | null, "injection": bool, "variant": "base" | "paraphrase" | "no_diacritics" | "teencode" | "qr" | "short" | "legit" | "injection", "source": "https://..." | "tự viết", "group": str}`
`group` nối các biến thể của cùng một tin gốc (ví dụ `viec_nhe-01`). `scenario_id` phải có trong `app/data/scenarios.json`.

`data/radar_cases.jsonl`, mỗi dòng:
`{"id": "r001", "at": "2026-11-20T09:15:00+00:00", "text": str, "truth": "<tên chiến dịch>" | "legit", "variant": str, "source": str}`

Mọi số tài khoản, số điện thoại, tên miền, tên người trong dữ liệu là giả.

## Tiêu chí xong

- Hai file dữ liệu qua `eval/validate_cases.py` không lỗi, đủ số lượng theo T-D2 và T-D3.
- Người dùng xác nhận trong chat là đã duyệt dữ liệu.
- Có kết quả trong `eval/internal/` cho: `user_cases` × `pipeline`, `user_cases` × `keyword`, `radar_cases`, `radar_cases --noaccent`.
- `docs/bao-cao-kiem-thu.md` có đủ các phần theo T-D8.
