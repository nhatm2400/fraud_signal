"""Đo tốc độ của cổng kiểm tra ở chế độ bộ luật (chưa gọi AI) và ghi kết quả cho trang "Độ chính xác".

    python -m eval.perf                  # chạy trên máy đang dùng; chạy lại trên máy chủ deploy để lấy số thật

Hai phép đo trên dữ liệu tổng hợp (seed 11) và 7 kịch bản mẫu:
- Chỉ phần chấm (analyzer.assess): che số, đọc QR, trích tín hiệu bằng bộ luật, quyết mức. Không ghi DB.
- Cả luồng (analyzer.check_and_store): như trên, cộng ghi SQLite và gom chiến dịch, một tiến trình ghi.
Lượt có gọi AI chậm hơn nhiều và tốn tiền theo token; số đó đo riêng sau khi chọn model Bedrock.
"""
import json
import os
import platform
import statistics
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

from app import analyzer, config, db, seed


def _pct(xs, p):
    return xs[min(len(xs) - 1, int(len(xs) * p))]


def run(repeat: int = 60, workspaces: int = 10) -> dict:
    events = seed.generate(11)
    msgs = [(text, "") for _, text, _ in events] + [(s["text"], s.get("qr", "")) for s in seed.SAMPLES]

    lat = []
    t0 = time.perf_counter()
    for _ in range(repeat):
        for text, qr in msgs:
            a = time.perf_counter()
            analyzer.assess(text, qr)
            lat.append((time.perf_counter() - a) * 1000)
    rules_rate = len(lat) / (time.perf_counter() - t0)
    lat.sort()

    tmp = str(Path(tempfile.mkdtemp()) / "perf.db")
    db.init(tmp)
    t0 = time.perf_counter()
    with db.connect(tmp) as c:
        for w in range(workspaces):
            for at, text, truth in events:
                analyzer.check_and_store(f"perf{w}", text, created_at=at, synthetic=True, truth=truth, c=c)
    full_n = workspaces * len(events)
    full_ms = (time.perf_counter() - t0) * 1000 / full_n

    machine = f"{platform.system()} {platform.machine()}, {os.cpu_count()} nhân, Python {platform.python_version()}"
    return {
        "kind": "perf", "dataset": "tong-hop-seed11+7-mau", "engine": "Bộ luật (chưa gọi AI), 1 tiến trình",
        "n": len(lat) + full_n, "run_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "metrics": {
            "Chỉ phần chấm: thời gian mỗi lượt": f"trung bình {statistics.mean(lat):.2f} ms, p50 {_pct(lat, .5):.2f} ms, "
                                                 f"p95 {_pct(lat, .95):.2f} ms, p99 {_pct(lat, .99):.2f} ms ({len(lat)} lượt)",
            "Chỉ phần chấm: thông lượng": f"khoảng {rules_rate:,.0f} lượt/giây trên 1 nhân CPU",
            "Cả luồng (ghi DB + gom chiến dịch)": f"{full_ms:.2f} ms mỗi lượt, khoảng {1000 / full_ms:,.0f} lượt/giây "
                                                  f"({full_n} lượt, {workspaces} tài khoản)",
            "10.000 lượt cả luồng": f"khoảng {full_ms * 10:.0f} giây",
            "Máy đo": machine,
        },
        "errors": [],
        "note": "Chỉ đo đường bộ luật. Số phụ thuộc máy: chạy lại trên máy chủ deploy trước khi đưa lên slide. "
                "Lượt có gọi AI cần đo riêng độ trễ và chi phí theo token.",
    }


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    out = run()
    config.RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    f = config.RESULTS_DIR / f"perf-{out['dataset']}.json"
    f.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out["metrics"], ensure_ascii=False, indent=2))
    print(f"Đã ghi {f}")
