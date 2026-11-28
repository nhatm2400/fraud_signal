"""Kiểm định dạng bộ test case nội bộ trước khi chạy đo.

    python -m eval.validate_cases --checker data/user_cases.jsonl --radar data/radar_cases.jsonl

Thoát mã 1 nếu có lỗi. In số lượng theo variant, kịch bản, chiến dịch để đối chiếu với spec.
"""
import argparse
import json
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

from app.catalog import BY_ID

CHECKER_KEYS = {"id", "text", "label", "scenario_id", "injection", "variant", "source", "group"}
RADAR_KEYS = {"id", "at", "text", "truth", "variant", "source"}
LABELS = {"scam", "legit"}
CHECKER_VARIANTS = {"base", "paraphrase", "no_diacritics", "teencode", "qr", "short", "legit", "injection"}
SELF_WRITTEN = "tự viết"


def _source_error(r: dict):
    src = r.get("source")
    if not isinstance(src, str) or not (src.startswith("https://") or src == SELF_WRITTEN):
        return f"source phải là link https:// hoặc \"{SELF_WRITTEN}\""
    return None


def _common(rows: list, required: set) -> list:
    errs, seen = [], set()
    for i, r in enumerate(rows):
        rid = r.get("id", f"dòng {i + 1}")
        missing = required - r.keys()
        if missing:
            errs.append(f"{rid}: thiếu {', '.join(sorted(missing))}")
        if rid in seen:
            errs.append(f"{rid}: trùng id")
        seen.add(rid)
        if "text" in r and not str(r["text"]).strip():
            errs.append(f"{rid}: text rỗng")
        if "source" in r and (e := _source_error(r)):
            errs.append(f"{rid}: {e}")
    return errs


def validate_checker(rows: list) -> list:
    errs = _common(rows, CHECKER_KEYS)
    for r in rows:
        rid = r.get("id")
        label, variant, sid = r.get("label"), r.get("variant"), r.get("scenario_id")
        if label not in LABELS:
            errs.append(f"{rid}: label phải là scam hoặc legit")
        if variant not in CHECKER_VARIANTS:
            errs.append(f"{rid}: variant không hợp lệ ({variant})")
        if sid is not None and sid not in BY_ID:
            errs.append(f"{rid}: scenario_id không có trong thư viện kịch bản ({sid})")
        if label == "legit" and (sid is not None or r.get("injection")):
            errs.append(f"{rid}: scenario_id phải là null và injection là false với tin legit")
        if (variant == "injection") != bool(r.get("injection")):
            errs.append(f"{rid}: variant injection phải đi cùng injection true")
        if variant == "base" and not str(r.get("source", "")).startswith("https://"):
            errs.append(f"{rid}: tin base phải có source là link nguồn")
    return errs


def validate_radar(rows: list) -> list:
    errs = _common(rows, RADAR_KEYS)
    for r in rows:
        try:
            datetime.fromisoformat(str(r.get("at")))
        except ValueError:
            errs.append(f"{r.get('id')}: at không đọc được ({r.get('at')})")
        if not str(r.get("truth", "")).strip():
            errs.append(f"{r.get('id')}: truth rỗng")
    return errs


def counts(rows: list, key: str) -> dict:
    return dict(sorted(Counter(str(r.get(key)) for r in rows).items()))


def _load(path: str) -> list:
    out = []
    for n, line in enumerate(Path(path).read_text(encoding="utf-8").splitlines(), 1):
        if line.strip():
            try:
                out.append(json.loads(line))
            except ValueError as err:
                out.append({"id": f"dòng {n}", "_parse_error": str(err)})
    return out


def main(argv=None) -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--checker")
    ap.add_argument("--radar")
    args = ap.parse_args(argv)
    errs = []
    if args.checker:
        rows = _load(args.checker)
        errs += [f"{r['id']}: JSON hỏng ({r['_parse_error']})" for r in rows if "_parse_error" in r]
        rows = [r for r in rows if "_parse_error" not in r]
        errs += validate_checker(rows)
        print(f"{args.checker}: {len(rows)} dòng")
        for key in ("label", "variant", "scenario_id"):
            print(f"  theo {key}: {counts(rows, key)}")
    if args.radar:
        rows = _load(args.radar)
        errs += [f"{r['id']}: JSON hỏng ({r['_parse_error']})" for r in rows if "_parse_error" in r]
        rows = [r for r in rows if "_parse_error" not in r]
        errs += validate_radar(rows)
        print(f"{args.radar}: {len(rows)} dòng")
        print(f"  theo truth: {counts(rows, 'truth')}")
    for e in errs:
        print(f"LỖI {e}")
    print("Không có lỗi." if not errs else f"{len(errs)} lỗi.")
    return 1 if errs else 0


if __name__ == "__main__":
    raise SystemExit(main())
