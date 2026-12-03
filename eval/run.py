"""Đo cổng kiểm tra trên một bộ dữ liệu JSONL và ghi kết quả cho trang "Độ chính xác".

    python -m eval.run --data data/dev.jsonl --engine pipeline
    python -m eval.run --data data/test.jsonl --engine keyword        # baseline (a)
    python -m eval.run --data data/test.jsonl --engine llm_zero_shot  # baseline (b), cần bật AI

Mỗi dòng JSONL: {"id", "text", "qr" (tùy chọn), "label": "scam"|"legit", "scenario_id" (tùy chọn),
"injection": true|false, "source": "link nguồn hoặc ghi chú"}.
Tập test chỉ chạy chính thức MỘT lần; tinh chỉnh prompt và luật trên tập dev.
"""
import argparse
import hashlib
import json
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from app import analyzer, config, llm, pii
from app.textutil import fold

KEYWORDS = ["chuyen tien", "chuyen khoan", "otp", "mat khau", "trung thuong", "cong an", "tai khoan", "link",
            "phi", "gap", "dau tu", "vay"]


RETRY_WAITS = (10, 20, 40)


def keyword_level(text: str) -> str:
    hits = sum(1 for k in KEYWORDS if k in fold(text))
    return "red" if hits >= 2 else "yellow" if hits == 1 else "white"


def frac(a, b):
    return f"{a}/{b} ({a / b:.0%})" if b else "không có mẫu"


def run(data_path: str, engine: str) -> dict:
    rows = [json.loads(line) for line in Path(data_path).read_text(encoding="utf-8").splitlines() if line.strip()]
    use_llm = engine == "pipeline" and config.llm_enabled()
    if engine == "llm_zero_shot" and not config.llm_enabled():
        raise SystemExit("Baseline (b) cần bật AI: LLM_PROVIDER=gemini + GEMINI_API_KEY, hoặc bedrock + BEDROCK_MODEL_ID")
    preds, lat, costs, errors, per_row = [], [], [], [], []
    quotes_total = quotes_dropped = sc_total = sc_ok = fallbacks = ai_calls = 0
    for r in rows:
        if engine == "keyword":
            level, res = keyword_level(r["text"]), None
        elif engine == "llm_zero_shot":
            t0 = datetime.now()
            level, res = llm.llm_zero_shot_level(pii.mask(r["text"])[0]), None
            lat.append((datetime.now() - t0).total_seconds() * 1000)
        else:
            slept = [0.0]

            def extract(m, q):
                if not use_llm:
                    return llm.offline_extract(m)
                # Đo chất lượng, không đo hạn mức nhà cung cấp: lỗi tạm (429, 503, quá tải) thì chờ rồi gọi lại.
                # Thời gian chờ không tính vào độ trễ. Sản phẩm thật vẫn chỉ gọi một lần rồi dùng luật.
                for wait in (RETRY_WAITS + (None,)):
                    try:
                        return llm.llm_extract(m, q)
                    except Exception:  # noqa: BLE001
                        if wait is None:
                            return {**llm.offline_extract(m), "fallback_reason": "llm_error"}
                        time.sleep(wait)
                        slept[0] += wait
            res = analyzer.assess(r["text"], r.get("qr", ""), extract=extract)
            level = res["level"]
            lat.append(res["latency_ms"] - slept[0] * 1000)
            costs.append(res["cost_usd"])
            quotes_total += len(res["signals"]) + res["dropped_quotes"]
            quotes_dropped += res["dropped_quotes"]
            fallbacks += res["fallback_reason"] in ("llm_error", "quota")
            ai_calls += res["engine"] == "llm"
            if r.get("scenario_id"):
                sc_total += 1
                got = res["scenario"]["id"] if res["scenario"] else "none"
                sc_ok += got == r["scenario_id"]
                if got != r["scenario_id"]:
                    errors.append(f"{r['id']}: kịch bản đúng {r['scenario_id']}, máy chọn {got}")
        preds.append(level)
        per_row.append({"id": r["id"], "label": r["label"], "level": level,
                        "scenario": (res["scenario"]["id"] if res["scenario"] else "none") if res else None})
        if (r["label"] == "scam") != (level != "white") or (r["label"] == "legit" and level == "red"):
            errors.append(f"{r['id']}: nhãn {r['label']}, máy trả {level}")

    scam = [p for r, p in zip(rows, preds) if r["label"] == "scam"]
    legit = [p for r, p in zip(rows, preds) if r["label"] == "legit"]
    inj = [p for r, p in zip(rows, preds) if r.get("injection")]
    reds = [r["label"] for r, p in zip(rows, preds) if p == "red"]
    metrics = {
        "Lừa đảo bị bắt (Đỏ hoặc Vàng)": frac(sum(p != "white" for p in scam), len(scam)),
        "Lừa đảo ra Đỏ": frac(sum(p == "red" for p in scam), len(scam)),
        "Tin thật bị Đỏ (càng thấp càng tốt)": frac(sum(p == "red" for p in legit), len(legit)),
        "Tin thật bị Đỏ hoặc Vàng": frac(sum(p != "white" for p in legit), len(legit)),
        "Độ chính xác khi báo Đỏ": frac(sum(x == "scam" for x in reds), len(reds)),
        "Tin chèn lệnh lọt về Trắng (phải bằng 0)": frac(sum(p == "white" for p in inj), len(inj)),
    }
    if engine == "pipeline":
        metrics["Kịch bản đúng (top-1)"] = frac(sc_ok, sc_total)
        if use_llm:  # bộ luật không bịa câu trích và không tốn tiền, chỉ đo khi có AI
            metrics["Câu trích bịa bị lọc bỏ"] = frac(quotes_dropped, quotes_total)
            metrics["Lượt AI lỗi phải dùng luật"] = frac(fallbacks, len(rows))
            metrics["Lượt phải gọi AI (còn lại luật tự quyết)"] = frac(ai_calls, len(rows))
            if config.PRICE_IN_PER_1K or config.PRICE_OUT_PER_1K:
                metrics["Chi phí trung bình mỗi lượt"] = f"{statistics.mean(costs):.6f} USD"
                metrics["Chi phí cho 1.000 lượt"] = f"{sum(costs) / len(rows) * 1000:.3f} USD (~{sum(costs) / len(rows) * 1000 * config.USD_VND:,.0f} đồng)".replace(",", ".")
    if lat:
        q = statistics.quantiles(lat, n=20) if len(lat) >= 2 else [lat[0]] * 19
        metrics["Độ trễ p50 / p95"] = f"{statistics.median(lat):.0f} ms / {q[18]:.0f} ms"
    name = {"pipeline": "FraudSignal (AI + luật)" if use_llm else "FraudSignal (chỉ luật, không AI)",
            "keyword": "Baseline (a): từ khóa", "llm_zero_shot": "Baseline (b): LLM tự quyết"}[engine]
    dataset = Path(data_path).stem
    return {
        "kind": "checker", "dataset": dataset, "engine": name, "n": len(rows),
        "data_sha256": hashlib.sha256(Path(data_path).read_bytes()).hexdigest(),
        "run_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model": config.model_id() if (use_llm or engine == "llm_zero_shot") else None,
        "metrics": metrics, "errors": errors, "rows": per_row,
        "note": ("Tập tinh chỉnh do nhóm tự viết, không dùng để báo cáo." if dataset == "dev"
                 else "Nguồn từng mẫu ở cột source trong file dữ liệu. Mã sha256 để đối chiếu tập đã khóa."),
    }


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # PowerShell mặc định không in được tiếng Việt
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--engine", choices=["pipeline", "keyword", "llm_zero_shot"], default="pipeline")
    ap.add_argument("--out", default=str(config.RESULTS_DIR),
                    help="Thư mục ghi kết quả. Bộ test nội bộ dùng eval/internal để web app không hiển thị.")
    args = ap.parse_args()
    out = run(args.data, args.engine)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    f = out_dir / f"checker-{out['dataset']}-{args.engine}-{out['run_at'][:19].replace(':', '')}.json"
    f.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out["metrics"], ensure_ascii=False, indent=2))
    print(f"Đã ghi {f}")
