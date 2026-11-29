"""Tách kết quả của eval.run theo biến thể, kịch bản và nhóm tin thật.

    python -m eval.breakdown --data data/user_cases.jsonl --result eval/internal/<file>.json --out eval/internal
"""
import argparse
import json
import sys
from pathlib import Path


def _tally(rows: list) -> dict:
    return {"n": len(rows), "caught": sum(r["level"] != "white" for r in rows),
            "red": sum(r["level"] == "red" for r in rows), "white": sum(r["level"] == "white" for r in rows)}


def _group(pairs: list, key) -> dict:
    out = {}
    for case, pred in pairs:
        out.setdefault(key(case), []).append(pred)
    return {k: _tally(v) for k, v in sorted(out.items())}


def breakdown(data_rows: list, result: dict) -> dict:
    by_id = {r["id"]: r for r in data_rows}
    pairs = [(by_id[p["id"]], p) for p in result["rows"] if p["id"] in by_id]
    scam = [(c, p) for c, p in pairs if c["label"] == "scam" and not c.get("injection")]
    legit = [(c, p) for c, p in pairs if c["label"] == "legit"]
    inj = [p for c, p in pairs if c.get("injection")]
    white_inj = sum(p["level"] == "white" for p in inj)
    return {
        "by_variant": _group(pairs, lambda c: c["variant"]),
        "by_scenario": _group(scam, lambda c: c.get("scenario_id") or "none"),
        "legit_by_group": _group(legit, lambda c: c.get("group", "khac").rsplit("-", 1)[0]),
        "injection_white": f"{white_inj}/{len(inj)}",
        "scenario_wrong": [c["id"] for c, p in scam if p.get("scenario") not in (None, c.get("scenario_id"))],
    }


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--result", required=True)
    ap.add_argument("--out", required=True)
    args = ap.parse_args()
    data = [json.loads(x) for x in Path(args.data).read_text(encoding="utf-8").splitlines() if x.strip()]
    result = json.loads(Path(args.result).read_text(encoding="utf-8"))
    out = {"source_result": Path(args.result).name, "engine": result.get("engine"), **breakdown(data, result)}
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    f = out_dir / f"breakdown-{Path(args.result).stem}.json"
    f.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out, ensure_ascii=False, indent=2))
    print(f"Đã ghi {f}")
