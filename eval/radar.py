"""Đo bàn chiến dịch trên dữ liệu TỔNG HỢP: gom cụm có đúng chiến dịch không, phát hiện sớm hơn luật thủ công bao nhiêu.

    python -m eval.radar                 # seed 11, khác seed 7 của dữ liệu demo
    python -m eval.radar --noaccent      # cùng dữ liệu nhưng gõ không dấu

Mốc phát hiện ghi ngay lúc chạy: lượt đầu tiên của chiến dịch rơi vào một cụm đã ở trạng thái "Cần duyệt".
Số này chỉ chứng minh cơ chế chạy đúng trên dữ liệu do chính nhóm sinh ra; số thật cần dữ liệu báo cáo thật.
"""
import argparse
import json
import sys
import tempfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

from app import analyzer, config, db, seed
from app.textutil import fold


def load_rows(path: str) -> list:
    """Đọc JSONL {at, text, truth, ...}, trả (at, text, truth) theo thứ tự thời gian."""
    rows = [json.loads(line) for line in Path(path).read_text(encoding="utf-8").splitlines() if line.strip()]
    return sorted(((r["at"], r["text"], r["truth"]) for r in rows), key=lambda x: datetime.fromisoformat(x[0]))


def run(seed_value: int = 11, noaccent: bool = False, rows: list = None, dataset: str = None) -> dict:
    tmp = Path(tempfile.mkdtemp()) / "radar_eval.db"
    db.init(str(tmp))
    seen_n, detected = Counter(), {}
    source = rows if rows is not None else seed.generate(seed_value)
    with db.connect(str(tmp)) as c:
        for at, text, truth in source:
            seen_n[truth] += 1
            res = analyzer.check_and_store("eval", fold(text) if noaccent else text, created_at=at,
                                           synthetic=True, truth=truth, c=c)
            cid = res["campaign_id"]
            if truth not in detected and cid and c.execute(
                    "SELECT status FROM campaigns WHERE id=?", (cid,)).fetchone()["status"] in ("review", "approved"):
                detected[truth] = seen_n[truth]
        rows = c.execute("SELECT id, created_at, campaign_id, truth FROM checks ORDER BY created_at").fetchall()
        review = [r["id"] for r in c.execute("SELECT id FROM campaigns WHERE status='review'")]
        accts = defaultdict(list)
        for r in c.execute("SELECT check_id, hash FROM check_entities WHERE kind='account'"):
            accts[r["check_id"]].append(r["hash"])

    clusters = defaultdict(Counter)
    for r in rows:
        if r["campaign_id"]:
            clusters[r["campaign_id"]][r["truth"]] += 1
    clustered = sum(sum(v.values()) for v in clusters.values())
    purity = sum(max(v.values()) for v in clusters.values())
    false_alarms = sum(1 for cid in review if clusters[cid].most_common(1)[0][0] == "legit")

    metrics, errors = {}, []
    for camp in sorted({r["truth"] for r in rows if r["truth"] != "legit"}):
        mine = [r for r in rows if r["truth"] == camp]
        majority = Counter(r["campaign_id"] for r in mine).most_common(1)[0][0]
        in_major = sum(1 for r in mine if majority and r["campaign_id"] == majority)
        radar_at = detected.get(camp)
        seen, base_at = Counter(), None
        for i, r in enumerate(mine, 1):
            for h in accts.get(r["id"], []):
                seen[h] += 1
                if seen[h] >= 3 and base_at is None:
                    base_at = i
        gap = ""
        if radar_at and base_at:
            hours = (datetime.fromisoformat(mine[base_at - 1]["created_at"])
                     - datetime.fromisoformat(mine[radar_at - 1]["created_at"])).total_seconds() / 3600
            gap = f", chênh {hours:+.0f} giờ"
        metrics[f"{camp} ({len(mine)} lượt)"] = (
            f"gom {in_major}/{len(mine)} vào một cụm; hệ thống phát hiện ở lượt {radar_at or 'không'}; "
            f"luật 3 báo cáo cùng số TK: {('lượt ' + str(base_at)) if base_at else 'không kích hoạt'}{gap}")
        if in_major < len(mine):
            errors.append(f"{camp}: {len(mine) - in_major} lượt nằm ngoài cụm chính")
    metrics = {
        "Độ tinh khiết cụm (purity)": f"{purity}/{clustered} ({purity / clustered:.0%})" if clustered else "không có cụm",
        "Tin thật bị gom vào chiến dịch": f"{sum(1 for r in rows if r['truth'] == 'legit' and r['campaign_id'])}"
                                          f"/{sum(r['truth'] == 'legit' for r in rows)}",
        "Cụm Cần duyệt mà đa số là tin thật (báo nhầm)": f"{false_alarms}/{len(review)}",
        "Khối lượng việc của chuyên viên": f"{len(rows)} lượt hỏi gom thành {len(clusters)} cụm, {len(review)} cụm cần duyệt"
                                          + (f" (khoảng {len(rows) / len(review):.0f} lượt cho mỗi quyết định)" if review else ""),
        **metrics,
    }
    name = dataset or f"tong-hop-seed{seed_value}"
    return {
        "kind": "radar", "dataset": f"{name}{'-khongdau' if noaccent else ''}",
        "engine": "Bàn chiến dịch (luật gom cụm + bộ trích offline)",
        "n": len(rows), "run_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "metrics": metrics, "errors": errors,
        "note": "Dữ liệu tổng hợp do chính nhóm sinh (app/seed.py) nên chỉ chứng minh cơ chế, không phải hiệu quả "
                "ngoài đời. Seed khác dữ liệu demo. Kẻ gian ngoài đời viết đa dạng hơn nhiều.",
    }


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=11)
    ap.add_argument("--noaccent", action="store_true")
    ap.add_argument("--data", help="JSONL {at, text, truth}. Bỏ trống thì dùng dữ liệu tổng hợp trong app/seed.py")
    ap.add_argument("--out", default=str(config.RESULTS_DIR),
                    help="Thư mục ghi kết quả. Bộ test nội bộ dùng eval/internal để web app không hiển thị.")
    args = ap.parse_args()
    if args.data:
        out = run(noaccent=args.noaccent, rows=load_rows(args.data), dataset=Path(args.data).stem)
    else:
        out = run(args.seed, args.noaccent)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    f = out_dir / f"radar-{out['dataset']}.json"
    f.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(out["metrics"], ensure_ascii=False, indent=2))
    print(f"Đã ghi {f}")
