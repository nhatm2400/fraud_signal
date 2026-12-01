"""Bàn chiến dịch: gom lượt hỏi thành chiến dịch, chuyên viên duyệt, cảnh báo quay lại người dùng.

Hai lượt hỏi được nối với nhau khi (a) dùng chung số tài khoản, số điện thoại hoặc tên miền lạ,
hoặc (b) cùng kịch bản và câu chữ giống nhau (Jaccard trên cặp từ). Cụm có lượt Đỏ/Vàng thành chiến dịch.
"""
import json
from datetime import datetime, timedelta

from . import config, db, llm
from .catalog import BY_ID
from .textutil import jaccard, shingles

COMMON_DOMAINS = {"zalo.me", "facebook.com", "fb.com", "shopee.vn", "lazada.vn", "tiki.vn", "momo.vn",
                  "google.com", "youtube.com", "tiktok.com", "chinhphu.vn", "gov.vn"}
STATUS_ORDER = {"review": 0, "watching": 1, "approved": 2, "dismissed": 3}
STATUS_LABEL = {"watching": "Đang theo dõi", "review": "Cần duyệt", "approved": "Đã duyệt", "dismissed": "Bỏ qua"}


def scenario_name(sid: str) -> str:
    return BY_ID[sid]["name"] if sid in BY_ID else "Chưa rõ kịch bản"


def _linkable_hashes(c, check_id):
    rows = c.execute("SELECT kind, hash, display FROM check_entities WHERE check_id=?", (check_id,)).fetchall()
    return [r["hash"] for r in rows if not (r["kind"] == "domain" and r["display"] in COMMON_DOMAINS)]


def assign(c, ws: str, check_id: int):
    ck = c.execute("SELECT * FROM checks WHERE id=?", (check_id,)).fetchone()
    since = (datetime.fromisoformat(ck["created_at"]) - timedelta(days=config.CAMPAIGN_WINDOW_DAYS)).isoformat()
    linked = {}
    hashes = _linkable_hashes(c, check_id)
    if hashes:
        q = ",".join("?" * len(hashes))
        for r in c.execute(
                f"SELECT DISTINCT k.id, k.campaign_id, k.level FROM check_entities e JOIN checks k ON k.id=e.check_id "
                f"WHERE e.ws=? AND e.hash IN ({q}) AND k.id<>? AND k.created_at>=?", (ws, *hashes, check_id, since)):
            linked[r["id"]] = r
    by_entity = len(linked)
    entity_camps = {r["campaign_id"] for r in linked.values() if r["campaign_id"]}
    mine = shingles(ck["masked_text"])
    for r in c.execute("SELECT id, campaign_id, level, masked_text FROM checks WHERE ws=? AND scenario_id=? AND id<>? "
                       "AND created_at>=?", (ws, ck["scenario_id"], check_id, since)):
        if r["id"] not in linked and jaccard(mine, shingles(r["masked_text"])) >= config.SCRIPT_SIMILARITY:
            linked[r["id"]] = r

    camp_ids = {r["campaign_id"] for r in linked.values() if r["campaign_id"]}
    rows = c.execute(f"SELECT id, status, scenario_id FROM campaigns WHERE status<>'dismissed' AND id IN "
                     f"({','.join('?' * len(camp_ids))})", tuple(camp_ids)).fetchall() if camp_ids else []
    if rows:
        # Ưu tiên cụm đã duyệt, rồi cụm cùng kịch bản, rồi cụm cũ nhất. Cụm đã bỏ qua không nhận lượt mới.
        rows.sort(key=lambda r: (r["status"] != "approved", r["scenario_id"] != ck["scenario_id"], r["id"]))
        target, target_sc = rows[0]["id"], rows[0]["scenario_id"]
        for r in rows[1:]:
            # Gộp cụm cùng kịch bản, hoặc cụm dùng chung số tài khoản, số điện thoại, tên miền với lượt này:
            # kẻ gian đổi câu chữ thì bộ chọn kịch bản hay gán nhãn khác, nhưng đầu mối nhận tiền vẫn là một.
            if r["status"] in ("watching", "review") and (r["scenario_id"] == target_sc or r["id"] in entity_camps):
                c.execute("UPDATE checks SET campaign_id=? WHERE campaign_id=?", (target, r["id"]))
                c.execute("DELETE FROM campaigns WHERE id=?", (r["id"],))
    elif (ck["level"] != "white" or any(r["level"] != "white" for r in linked.values())
          # Cùng số tài khoản, số điện thoại bị hỏi từ lượt thứ 3 thì đưa lên bàn chiến dịch dù tin đọc lên vô hại.
          or by_entity >= config.CAMPAIGN_MIN - 1):
        target = c.execute("INSERT INTO campaigns(ws, scenario_id, status, created_at, last_seen) VALUES(?,?,?,?,?)",
                           (ws, ck["scenario_id"], "watching", ck["created_at"], ck["created_at"])).lastrowid
    else:
        return None

    pull = [check_id] + [i for i, r in linked.items() if not r["campaign_id"]]
    c.execute(f"UPDATE checks SET campaign_id=? WHERE id IN ({','.join('?' * len(pull))})", (target, *pull))
    n, last = c.execute("SELECT COUNT(*), MAX(created_at) FROM checks WHERE campaign_id=?", (target,)).fetchone()
    camp = c.execute("SELECT status FROM campaigns WHERE id=?", (target,)).fetchone()
    if camp["status"] == "watching" and n >= config.CAMPAIGN_MIN:
        c.execute("UPDATE campaigns SET status='review', detected_at_count=? WHERE id=?", (n, target))
    c.execute("UPDATE campaigns SET last_seen=? WHERE id=?", (last, target))
    return target


def match_approved(c, ws: str, scenario_id: str, hashes: list):
    best = None
    for cp in c.execute("SELECT id, scenario_id, warning FROM campaigns WHERE ws=? AND status='approved'", (ws,)):
        entity_match = bool(hashes) and c.execute(
            f"SELECT 1 FROM check_entities e JOIN checks k ON k.id=e.check_id WHERE k.campaign_id=? "
            f"AND e.hash IN ({','.join('?' * len(hashes))}) LIMIT 1", (cp["id"], *hashes)).fetchone() is not None
        if entity_match or (scenario_id != "none" and cp["scenario_id"] == scenario_id):
            hit = {"campaign_id": cp["id"], "name": scenario_name(cp["scenario_id"]),
                   "warning": cp["warning"], "entity_match": entity_match}
            if entity_match:
                return hit
            best = best or hit
    return best


def _baseline_index(checks, acct_by_check):
    """Lượt thứ mấy thì luật '3 báo cáo cùng một số tài khoản' kích hoạt; None nếu chưa."""
    seen = {}
    for i, k in enumerate(checks, 1):
        for h in acct_by_check.get(k["id"], []):
            seen[h] = seen.get(h, 0) + 1
            if seen[h] >= 3:
                return i
    return None


def _accounts(c, ids):
    out = {}
    if ids:
        for r in c.execute(f"SELECT check_id, hash, display FROM check_entities WHERE kind='account' AND check_id IN "
                           f"({','.join('?' * len(ids))})", tuple(ids)):
            out.setdefault(r["check_id"], []).append(r["hash"])
    return out


def _tag(c, cid):
    """Dấu hiệu nhận diện cụm: tên miền hoặc số xuất hiện nhiều nhất, để phân biệt hai cụm cùng kịch bản."""
    r = c.execute("SELECT e.display, COUNT(*) n FROM check_entities e JOIN checks k ON k.id=e.check_id "
                  "WHERE k.campaign_id=? GROUP BY e.hash ORDER BY n DESC, e.kind<>'domain' LIMIT 1", (cid,)).fetchone()
    return f"{r['display']} ({r['n']} lượt)" if r and r["n"] > 1 else None


def list_campaigns(c, ws: str) -> list:
    out = []
    for cp in c.execute("SELECT * FROM campaigns WHERE ws=?", (ws,)).fetchall():
        checks = c.execute("SELECT id, level, created_at FROM checks WHERE campaign_id=? ORDER BY created_at",
                           (cp["id"],)).fetchall()
        accts = _accounts(c, [k["id"] for k in checks])
        out.append({
            "id": cp["id"], "scenario_id": cp["scenario_id"], "name": scenario_name(cp["scenario_id"]),
            "tag": _tag(c, cp["id"]),
            "status": cp["status"], "status_label": STATUS_LABEL[cp["status"]],
            "count": len(checks), "red": sum(k["level"] == "red" for k in checks),
            "accounts": len({h for hs in accts.values() for h in hs}),
            "first_seen": checks[0]["created_at"] if checks else None, "last_seen": cp["last_seen"],
            "detected_at": cp["detected_at_count"], "baseline_at": _baseline_index(checks, accts),
        })
    out.sort(key=lambda x: (STATUS_ORDER[x["status"]], -x["count"]))
    return out


def detail(c, ws: str, cid: int, allow_llm: bool = True):
    cp = c.execute("SELECT * FROM campaigns WHERE id=? AND ws=?", (cid, ws)).fetchone()
    if not cp:
        return None
    checks = c.execute("SELECT * FROM checks WHERE campaign_id=? ORDER BY created_at", (cid,)).fetchall()
    ids = [k["id"] for k in checks]
    ents = c.execute(
        f"SELECT kind, display, hash, COUNT(*) n FROM check_entities WHERE check_id IN ({','.join('?' * len(ids))}) "
        f"GROUP BY kind, hash ORDER BY n DESC", tuple(ids)).fetchall() if ids else []
    sig_count, quotes = {}, []
    timeline = []
    for k in checks:
        sigs = json.loads(k["signals"] or "[]")
        for s in sigs:
            sig_count[s["label"]] = sig_count.get(s["label"], 0) + 1
            if s["quote"] not in quotes and len(quotes) < 8:
                quotes.append(s["quote"])
        timeline.append({"id": k["id"], "at": k["created_at"], "level": k["level"],
                         "quote": sigs[0]["quote"] if sigs else k["masked_text"][:120],
                         "synthetic": bool(k["synthetic"])})
    accounts = [e for e in ents if e["kind"] == "account"]
    if cp["summary"] is None:
        use_llm = allow_llm and config.llm_enabled() and db.llm_quota_ok(c, ws)
        if use_llm:  # nháp bằng AI cũng tính vào hạn mức, đếm và commit trước khi gọi
            db.count_llm_call(c, ws)
            c.commit()
        d = llm.draft_warning(cp["scenario_id"], len(checks), len(accounts), quotes, use_llm=use_llm)
        c.execute("UPDATE campaigns SET summary=?, warning=COALESCE(warning, ?), draft_engine=? WHERE id=?",
                  (d["summary"], d["warning"], d["engine"], cid))
        cp = c.execute("SELECT * FROM campaigns WHERE id=?", (cid,)).fetchone()
    accts = _accounts(c, ids)
    return {
        "id": cid, "name": scenario_name(cp["scenario_id"]), "scenario_id": cp["scenario_id"],
        "status": cp["status"], "status_label": STATUS_LABEL[cp["status"]],
        "summary": cp["summary"], "warning": cp["warning"], "draft_engine": cp["draft_engine"],
        "approved_by": cp["approved_by"], "approved_at": cp["approved_at"],
        "count": len(checks), "detected_at": cp["detected_at_count"], "baseline_at": _baseline_index(checks, accts),
        "entities": [{"kind": e["kind"], "display": e["display"], "count": e["n"]} for e in ents],
        "signals": sorted(sig_count.items(), key=lambda x: -x[1]),
        "timeline": timeline[::-1],
        "audit": [dict(a) for a in c.execute("SELECT at, actor, action, note FROM audit WHERE campaign_id=? "
                                             "ORDER BY id DESC", (cid,))],
    }


ALLOWED_FROM = {"approve": {"watching", "review"}, "dismiss": {"watching", "review"}, "revoke": {"approved"}}


def set_status(c, ws: str, cid: int, actor: str, action: str, warning: str = None) -> str:
    """Trả "ok", "not_found" hoặc "bad_state" (ví dụ thu hồi một chiến dịch chưa duyệt)."""
    cp = c.execute("SELECT status FROM campaigns WHERE id=? AND ws=?", (cid, ws)).fetchone()
    if not cp:
        return "not_found"
    if cp["status"] not in ALLOWED_FROM[action]:
        return "bad_state"
    if action == "approve":
        c.execute("UPDATE campaigns SET status='approved', warning=?, approved_by=?, approved_at=? WHERE id=?",
                  (warning, actor, db.now(), cid))
    elif action == "dismiss":
        c.execute("UPDATE campaigns SET status='dismissed' WHERE id=?", (cid,))
    elif action == "revoke":
        c.execute("UPDATE campaigns SET status='review', approved_by=NULL, approved_at=NULL WHERE id=?", (cid,))
    c.execute("INSERT INTO audit(ws, at, actor, action, campaign_id, note) VALUES(?,?,?,?,?,?)",
              (ws, db.now(), actor, action, cid, (warning or "")[:300]))
    return "ok"
