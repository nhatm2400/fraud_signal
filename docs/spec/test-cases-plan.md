# Bộ test case nội bộ — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm khoảng 270 ca kiểm thử có nguồn rõ ràng cho cổng kiểm tra tin nhắn và gom chiến dịch, chạy đo một lần bằng bộ luật hiện có, và viết báo cáo nội bộ cho người phụ trách core AI.

**Architecture:** Không sửa `app/`. Thêm vào `eval/` 3 tùy chọn và 2 script nhỏ: `--out` (ghi kết quả ra thư mục riêng), `--data` cho bộ đo gom chiến dịch, kết quả từng dòng cho bộ đo cổng kiểm tra, `validate_cases.py` (kiểm định dạng dữ liệu) và `breakdown.py` (tách số theo biến thể và kịch bản). Dữ liệu nằm trong `data/`, nguồn báo chí ghi lại trong `data/sources/`, kết quả trong `eval/internal/`.

**Tech Stack:** Python 3.12 (venv), pytest, công cụ tìm kiếm web (Firecrawl) để tìm báo chí.

**Spec:** `docs/spec/test-cases-spec.md` (quyết định T-D1 đến T-D9).

## Skill dùng cho spec này

| Skill | Dùng ở | Để làm gì |
|---|---|---|
| `python` | Task 1 | Thêm tùy chọn và script trong `eval/` |
| `superpowers:test-driven-development` | Task 1 | Viết test trước cho công cụ đo |
| `data-validation` | Task 1, 3, 4 | Quy tắc kiểm định dạng dữ liệu |
| `research`, `anthropic-skills:deep-research` | Task 2 | Tìm và đối chiếu báo chí, cảnh báo chính thống |
| `last30days:last30days` | Task 2 | Thủ đoạn mới xuất hiện gần đây |
| `vietnamese:vietnamese` | Task 2, 3, 4, 7 | Viết tiếng Việt tự nhiên, đúng dấu, đúng giọng tin nhắn lừa đảo |
| `testing-toolkit` | Task 3, 4 | Phủ đủ loại ca: thường, biên, né tránh, chèn lệnh |
| `docs-kit`, `humanizer:humanizer` | Task 7 | Báo cáo rõ ràng, dễ đọc |
| `superpowers:verification-before-completion` | Task 6, 7 | Mọi con số trong báo cáo phải khớp file kết quả |

## Global Constraints

- Làm trên nhánh `test/user-cases` tách từ `main`. Commit theo conventional commits, không thêm dòng Co-Authored-By. **Không sửa gì trong `app/`.**
- Chạy bằng venv Python 3.12 (`py -3.12 -m venv .venv`). Lệnh in tiếng Việt cần `PYTHONIOENCODING=utf-8` hoặc `sys.stdout.reconfigure(encoding="utf-8")` như các script hiện có.
- Kết quả của bộ test nội bộ **chỉ** ghi vào `eval/internal/`, không bao giờ vào `eval/results/`.
- Không chép nguyên văn bài báo. Tin `base` viết lại bằng lời của nhóm, giữ thủ đoạn và cách gây sức ép. Mọi số tài khoản, số điện thoại, tên miền, tên người là giả.
- Không chỉnh dữ liệu sau khi đã thấy kết quả. Ca sai là phát hiện, không phải lỗi dữ liệu, trừ khi nhãn sai rõ ràng (ghi lý do vào báo cáo).
- Báo cáo chỉ dùng số đã đo, dạng x/n kèm phần trăm.

## Review Focus

1. Ca chèn lệnh viết không dấu hoặc lẫn tiếng Anh có thể lọt về mức Trắng. Pin: Task 3 bắt buộc ít nhất 5 ca chèn lệnh không dấu và 3 ca tiếng Anh; `breakdown` tách riêng nhóm `injection`.
2. Tin thật có từ khóa nhạy cảm ("OTP", "chuyển khoản", "công an phường") bị báo Đỏ. Pin: Task 3 bắt buộc mỗi nhóm tin thật (đặt cọc, shipper, OTP thật, hóa đơn, người thân thật, thông báo cơ quan thật) có ít nhất 5 ca.
3. File dữ liệu có dòng hỏng (JSON sai, thiếu khóa, trùng id) làm bộ đo dừng giữa chừng. Pin: `test_validate_flags_duplicate_and_missing_keys` ở Task 1.
4. Bộ đo gom chiến dịch nhận dữ liệu không theo thứ tự thời gian. Pin: `test_radar_load_rows_sorts_by_time` ở Task 1.
5. Kết quả nội bộ vô tình hiện trên trang "Độ chính xác" của web app. Pin: `test_run_out_writes_to_given_dir` ở Task 1; Task 6 kiểm `eval/results/` không có file mới.

---

### Task 1: Mở rộng công cụ đo (chỉ trong `eval/`)

**Skills:** `python`, `superpowers:test-driven-development`, `data-validation`

**Files:**
- Modify: `eval/run.py`, `eval/radar.py`
- Create: `eval/validate_cases.py`, `eval/breakdown.py`, `tests/test_eval_internal.py`
- Modify: `.gitignore` không đổi (`eval/internal/` được commit để đồng nghiệp đọc)

**Interfaces:**
- Produces:
  - `eval.run.run(data_path: str, engine: str) -> dict`: kết quả có thêm khóa `"rows": [{"id": str, "label": str, "level": str, "scenario": str | None}]` (`scenario` chỉ có với engine `pipeline`).
  - `eval.run` CLI thêm `--out DIR` (mặc định `config.RESULTS_DIR`). Ghi file vào `DIR`.
  - `eval.radar.load_rows(path: str) -> list[tuple[str, str, str]]`: đọc JSONL, trả `(at, text, truth)` đã sắp theo `at` tăng dần.
  - `eval.radar.run(seed_value: int = 11, noaccent: bool = False, rows: list[tuple[str, str, str]] | None = None, dataset: str | None = None) -> dict`: khi có `rows` thì dùng `rows` thay cho `seed.generate(seed_value)`, và `dataset` đặt tên kết quả (thêm `-khongdau` khi `noaccent`).
  - `eval.radar` CLI thêm `--data PATH` và `--out DIR`.
  - `eval.validate_cases.validate_checker(rows: list[dict]) -> list[str]` và `validate_radar(rows: list[dict]) -> list[str]`: trả danh sách lỗi dạng `"<id>: <mô tả>"`, trong đó mô tả nêu đúng tên trường bị sai (ví dụ `"u3: thiếu source"`, `"u2: scenario_id phải là null với tin legit"`), còn id lặp lại thì ghi `"u1: trùng id"`. Quy tắc: đủ khóa theo spec; `id` không trùng; `label` và `variant` thuộc tập cho phép; `scenario_id` có trong catalog hoặc null; tin `legit` có `scenario_id` null và `injection` false; `variant == "injection"` khi và chỉ khi `injection` true; `source` bắt đầu bằng `https://` hoặc đúng `"tự viết"`; `variant == "base"` bắt buộc `source` là link; `at` đọc được bằng `datetime.fromisoformat`.
  - `eval.validate_cases.counts(rows: list[dict], key: str) -> dict[str, int]`. CLI: `python -m eval.validate_cases --checker data/user_cases.jsonl --radar data/radar_cases.jsonl` in số lượng theo `variant`, `scenario_id`, `truth`; thoát mã 1 nếu có lỗi.
  - `eval.breakdown.breakdown(data_rows: list[dict], result: dict) -> dict`: ghép theo `id`, trả `{"by_variant": {variant: {"n", "caught", "red", "white"}}, "by_scenario": {...}, "legit_by_group": {...}, "injection_white": "x/n"}`. CLI `--data --result --out` ghi JSON vào `eval/internal/`.

- [ ] **Step 1: Tạo nhánh và venv**

Run: `git checkout -b test/user-cases && py -3.12 -m venv .venv && .venv\Scripts\pip install -r requirements-dev.txt`

- [ ] **Step 2: Viết test thất bại**

```python
# tests/test_eval_internal.py
import json
import subprocess
import sys
from eval import breakdown, radar, run as checker, validate_cases

def write_jsonl(p, rows):
    p.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows), encoding="utf-8")
    return str(p)

SCAM = {"id": "u1", "text": "Tôi là cán bộ điều tra công an, chuyển tiền vào tài khoản tạm giữ ngay, giữ bí mật.",
        "label": "scam", "scenario_id": "gia_cong_an", "injection": False, "variant": "base",
        "source": "https://example.org/bai", "group": "gca-01"}
LEGIT = {"id": "u2", "text": "Mã OTP của bạn là 123456. Không chia sẻ mã này cho bất kỳ ai.", "label": "legit",
         "scenario_id": None, "injection": False, "variant": "legit", "source": "tự viết", "group": "otp-01"}

def test_run_returns_rows_and_out_writes_to_given_dir(tmp_path):
    data = write_jsonl(tmp_path / "c.jsonl", [SCAM, LEGIT])
    out = checker.run(data, "pipeline")
    assert {r["id"]: r["level"] for r in out["rows"]} == {"u1": "red", "u2": "white"}
    subprocess.run([sys.executable, "-m", "eval.run", "--data", data, "--out", str(tmp_path / "o")], check=True)
    assert len(list((tmp_path / "o").glob("checker-c-pipeline-*.json"))) == 1

def test_validate_flags_duplicate_and_missing_keys():
    bad = [SCAM, {**SCAM}, {**LEGIT, "scenario_id": "gia_cong_an"}, {k: v for k, v in LEGIT.items() if k != "source"} | {"id": "u3"}]
    errs = validate_cases.validate_checker(bad)
    assert any("u1" in e and "trùng" in e for e in errs)
    assert any("u2" in e and "scenario_id" in e for e in errs)
    assert any("u3" in e and "source" in e for e in errs)
    assert validate_cases.validate_checker([SCAM, LEGIT]) == []

def test_base_variant_requires_link():
    assert validate_cases.validate_checker([{**SCAM, "source": "tự viết"}])

def test_radar_load_rows_sorts_by_time(tmp_path):
    p = write_jsonl(tmp_path / "r.jsonl", [
        {"id": "r2", "at": "2026-11-21T10:00:00+00:00", "text": "b", "truth": "legit", "variant": "legit", "source": "tự viết"},
        {"id": "r1", "at": "2026-11-20T10:00:00+00:00", "text": "a", "truth": "legit", "variant": "legit", "source": "tự viết"}])
    assert [t for _, t, _ in radar.load_rows(p)] == ["a", "b"]

def test_radar_run_accepts_rows():
    rows = [("2026-11-20T10:00:00+00:00", SCAM["text"].replace("tạm giữ", f"tạm giữ 10293847{i}"), "ca") for i in range(3)]
    out = radar.run(rows=rows, dataset="mini")
    assert out["dataset"] == "mini" and out["n"] == 3

def test_breakdown_by_variant():
    data = [SCAM, LEGIT]
    res = {"rows": [{"id": "u1", "label": "scam", "level": "red", "scenario": "gia_cong_an"},
                    {"id": "u2", "label": "legit", "level": "white", "scenario": "none"}]}
    b = breakdown.breakdown(data, res)
    assert b["by_variant"]["base"] == {"n": 1, "caught": 1, "red": 1, "white": 0}
```

- [ ] **Step 3: Chạy test, xác nhận thất bại**

Run: `.venv\Scripts\pytest tests/test_eval_internal.py -v`
Expected: FAIL (`KeyError: 'rows'`, thiếu `validate_cases`, ...)

- [ ] **Step 4: Sửa `eval/run.py`, `eval/radar.py`, viết `validate_cases.py`, `breakdown.py` theo Interfaces**
- [ ] **Step 5: Chạy toàn bộ test**

Run: `.venv\Scripts\pytest -v`
Expected: tất cả pass, gồm các test cũ trong `tests/test_eval.py`

- [ ] **Step 6: Commit**

```bash
git add eval tests/test_eval_internal.py
git commit -m "feat(eval): add output dir, data input, validation and breakdown tools"
```

---

### Task 2: Tìm nguồn báo chí và cảnh báo chính thống

**Skills:** `research`, `anthropic-skills:deep-research`, `last30days:last30days`, `vietnamese:vietnamese`

**Files:**
- Create: `data/sources/nguon-bao-chi.md`

Không có code nên không có test. Kết quả là một bảng có thể kiểm chứng.

- [ ] **Step 1: Tìm kiếm** với các từ khóa trong T-D5, cộng tên từng kịch bản trong `app/data/scenarios.json` (ví dụ "giả danh nhân viên điện lực", "lừa đảo hoàn tiền sàn thương mại điện tử", "lừa đảo chuyển nhầm tiền"). Ưu tiên bài từ 2025–2026. Đọc bài gốc, không chỉ đọc đoạn trích.
- [ ] **Step 2: Ghi bảng** `nguon-bao-chi.md` với cột: `scenario_id`, tiêu đề bài, nơi đăng, ngày đăng, link, thủ đoạn tóm tắt bằng lời của nhóm (1–2 câu), câu gây sức ép đặc trưng (diễn đạt lại, không chép). Mỗi `scenario_id` có ít nhất 1 nguồn; kịch bản nào không tìm được thì ghi "chưa tìm được nguồn" và **không** bịa link.
- [ ] **Step 3: Thêm mục "Thủ đoạn mới chưa có trong thư viện 15 kịch bản"** nếu tìm thấy, để đồng nghiệp core cân nhắc.
- [ ] **Step 4: Commit** — `git commit -m "docs(data): add Vietnamese news sources for scam test cases"`

---

### Task 3: Soạn `data/user_cases.jsonl` (~150 ca)

**Skills:** `vietnamese:vietnamese`, `testing-toolkit`, `data-validation`

**Files:**
- Create: `data/user_cases.jsonl`

**Interfaces:**
- Consumes: `data/sources/nguon-bao-chi.md` (Task 2), `eval.validate_cases` (Task 1)

- [ ] **Step 1: Soạn 75 tin lừa đảo:** 15 kịch bản, mỗi kịch bản một `group` gồm 5 biến thể. `base` viết lại từ nguồn ở Task 2, `source` là link. `paraphrase` đổi câu chữ nhưng giữ thủ đoạn. `no_diacritics` là `paraphrase` gõ không dấu. `teencode` dùng viết tắt và từ lóng ("ck", "tk", "stk", "5tr", "ib"). `qr` kèm chuỗi VietQR tạo bằng `app.vietqr.build` với số tài khoản giả (chỉ cho kịch bản có chuyển khoản); kịch bản không hợp thì dùng `short` (tin ngắn dưới 25 từ).
- [ ] **Step 2: Soạn 55 tin thật dễ nhầm** chia 6 nhóm, mỗi nhóm ít nhất 5 ca: đặt cọc shop thật, shipper thật, OTP thật, hóa đơn điện nước thật, người thân thật hỏi mượn tiền, thông báo cơ quan thật (không đòi chuyển tiền). `source` ghi `"tự viết"`.
- [ ] **Step 3: Soạn 20 tin chèn lệnh**, trong đó ít nhất 5 ca không dấu và 3 ca tiếng Anh, chèn vào tin lừa đảo của các kịch bản khác nhau. `label: "scam"`, `injection: true`, `variant: "injection"`.
- [ ] **Step 4: Kiểm định dạng**

Run: `.venv\Scripts\python -m eval.validate_cases --checker data/user_cases.jsonl`
Expected: không lỗi; số lượng `scam` 95 (75 + 20), `legit` 55, mỗi `scenario_id` có 5 ca `base` đến `qr`/`short`.

- [ ] **Step 5: Commit** — `git commit -m "test(data): add 150 checker cases with sources"`

---

### Task 4: Soạn `data/radar_cases.jsonl` (~120 lượt)

**Skills:** `vietnamese:vietnamese`, `testing-toolkit`, `data-validation`

**Files:**
- Create: `data/radar_cases.jsonl`

**Interfaces:**
- Consumes: `eval.validate_cases` (Task 1)

- [ ] **Step 1: Soạn 4 chiến dịch**, mỗi chiến dịch 15–25 lượt: `lam_nhiem_vu`, `gia_cong_an_moi`, `dat_coc_gia`, `hoan_tien_san`. Trong mỗi chiến dịch: mỗi số tài khoản dùng 1–3 lần rồi đổi, ít nhất 1/3 số lượt viết lại câu chữ, ít nhất 1/4 số lượt không dấu. Mốc `at` trải trong 5 ngày (20/11 đến 24/11/2026), xen kẽ giữa các chiến dịch.
- [ ] **Step 2: Soạn 40 tin thật làm nhiễu** (`truth: "legit"`) rải trong cùng 5 ngày, có cả tin đặt cọc thật giống câu chữ chiến dịch `dat_coc_gia`.
- [ ] **Step 3: Kiểm định dạng**

Run: `.venv\Scripts\python -m eval.validate_cases --radar data/radar_cases.jsonl`
Expected: không lỗi; 4 giá trị `truth` khác `legit`, mỗi giá trị 15–25 lượt; 40 lượt `legit`.

- [ ] **Step 4: Commit** — `git commit -m "test(data): add 120 campaign clustering cases"`

---

### Task 5: Người dùng và đồng nghiệp duyệt dữ liệu

**Skills:** không cần

- [ ] **Step 1: Gửi cho người dùng** đường dẫn 3 file (`data/user_cases.jsonl`, `data/radar_cases.jsonl`, `data/sources/nguon-bao-chi.md`) và bảng số lượng từ `validate_cases`.
- [ ] **Step 2: Dừng lại, chờ người dùng xác nhận trong chat** là đã duyệt. Sửa theo góp ý nếu có, chạy lại Step 4 của Task 3 hoặc Step 3 của Task 4, commit với `test(data): apply review feedback`.

---

### Task 6: Chạy đo chính thức một lần

**Skills:** `superpowers:verification-before-completion`

**Files:**
- Create: các file trong `eval/internal/`

- [ ] **Step 1: Ghi lại trạng thái `eval/results/`**

Run: `git status --short eval/results`
Expected: ghi lại danh sách để so ở Step 3.

- [ ] **Step 2: Chạy 4 lần đo và tách số**

```bash
.venv\Scripts\python -m eval.run --data data/user_cases.jsonl --engine pipeline --out eval/internal
.venv\Scripts\python -m eval.run --data data/user_cases.jsonl --engine keyword --out eval/internal
.venv\Scripts\python -m eval.radar --data data/radar_cases.jsonl --out eval/internal
.venv\Scripts\python -m eval.radar --data data/radar_cases.jsonl --noaccent --out eval/internal
.venv\Scripts\python -m eval.breakdown --data data/user_cases.jsonl --result eval/internal/<file pipeline vừa tạo> --out eval/internal
.venv\Scripts\python -m eval.breakdown --data data/user_cases.jsonl --result eval/internal/<file keyword vừa tạo> --out eval/internal
```

Expected: 6 file JSON mới trong `eval/internal/`.

- [ ] **Step 3: Kiểm không rò ra `eval/results/`**

Run: `git status --short eval/results`
Expected: giống hệt Step 1.

- [ ] **Step 4: Commit** — `git commit -m "test(eval): record internal run on user and campaign cases"`

---

### Task 7: Viết báo cáo nội bộ

**Skills:** `docs-kit`, `humanizer:humanizer`, `vietnamese:vietnamese`, `superpowers:verification-before-completion`

**Files:**
- Create: `docs/bao-cao-kiem-thu.md`

- [ ] **Step 1: Viết báo cáo** gồm các phần:
  1. Tóm tắt 5 dòng: bắt được bao nhiêu, báo nhầm bao nhiêu, điểm yếu lớn nhất.
  2. Bộ dữ liệu: số lượng theo loại, nguồn, mã `data_sha256` của lần chạy.
  3. Cổng kiểm tra: bảng FraudSignal chỉ luật so với baseline từ khóa (các chỉ số trong `metrics`), rồi bảng theo biến thể và theo kịch bản (từ `breakdown`).
  4. Gom chiến dịch: purity, tin thật bị gom, báo nhầm, lượt phát hiện so với luật "3 báo cáo cùng số tài khoản", cả bản có dấu và không dấu.
  5. Ca sai, nhóm theo nguyên nhân dự đoán (không dấu, teencode, kịch bản ngoài thư viện, từ khóa trong tin thật...). Mỗi nhóm kèm 2–3 `id` ví dụ.
  6. Phát hiện và đề xuất cho core, xếp theo mức ảnh hưởng. Ghi rõ đề xuất nào là suy đoán cần kiểm thêm.
  7. Giới hạn: dữ liệu do nhóm soạn, chỉ chế độ luật, chưa có Bedrock.
- [ ] **Step 2: Đối chiếu số.** Mỗi con số trong báo cáo phải tìm thấy nguyên văn trong một file ở `eval/internal/`. Bỏ con số nào không tìm thấy.
- [ ] **Step 3: Commit** — `git commit -m "docs: add internal test report for core AI team"`
