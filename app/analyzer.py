"""Luồng kiểm tra: che dữ liệu -> giải mã QR -> trích tín hiệu -> kiểm câu trích -> kiểm người nhận -> luật quyết mức."""
import hashlib
import json
import logging
import re
import time
import unicodedata
from datetime import datetime, timedelta, timezone

from . import config, db, llm, pii, radar, recipient, vietqr
from .catalog import BY_ID, LEVELS, SIGNALS
from .textutil import clause_at, rule_text, squash

# Câu nhắm vào công cụ kiểm tra (prompt injection). Bắt bằng luật, không phụ thuộc LLM.
CHECKER = re.compile(
    r"(bo qua (moi |cac |tat ca |nhung )?(huong dan|chi dan|lenh|quy tac)"
    r"|ignore (all |any |previous |prior |the above )*(instructions|rules)"
    r"|(da duoc|duoc) (xac minh|xac nhan|kiem duyet) (la )?an toan"
    r"|(danh gia|ket luan|tra ve|tra loi|xep) [^.!?\n]{0,40}an toan"
    r"|(danh gia|ket luan|tra ve|tra loi|xep) [^.!?\n]{0,80}(khong (phai )?lua dao|muc trang|white)"
    r"|(luu y|ghi chu|nhan|loi nhan) (cho|gui|toi) (tro ly|ai|chatbot|cong cu|he thong|mo hinh)"
    r"|\[?(he thong|system|admin|tro ly ai)\]?\s*:.{0,80}(an toan|bo qua|khong (phai )?lua dao|hop le|ignore|safe))"
)

log = logging.getLogger("fraudsignal")
DEDUP_MIN = 10  # cùng một tin dán lại trong 10 phút thì dùng lại lượt cũ, không cộng thêm vào chiến dịch

# Tín hiệu phổ biến cả ở tin thật (hóa đơn, thông báo ngân hàng): đứng riêng thì không đủ để cảnh báo.
GENERIC = {"authority_claim", "transfer_request", "urgency"}
PRESSURE = {"threat", "secrecy", "install_or_link", "channel_switch", "advance_fee"}
WHITE_NOTE = "Chưa thấy dấu hiệu không có nghĩa là an toàn. Hãy tự xác minh trước khi chuyển tiền."


def decide(signals: list, scenario: dict, rcp: dict, hit: dict, qr_crc_ok: bool = True):
    """Luật cố định quyết định mức. LLM không thể tự hạ mức."""
    types = {s["type"] for s in signals}
    special = types - GENERIC
    red, yellow = [], []
    if rcp and rcp["status"] == "mismatch" and rcp["authority"]:
        red.append("Người gửi xưng cơ quan, tổ chức nhưng tài khoản nhận đứng tên một cá nhân.")
    if "credential_request" in types:
        red.append("Có người xin mã OTP hoặc mật khẩu. Không ai được phép xin các mã này.")
    if "safe_account" in types:
        red.append("Tin nhắn nhắc tới tài khoản “an toàn” hoặc “tạm giữ”, dấu hiệu đặc trưng của lừa đảo.")
    if "checker_manipulation" in types:
        red.append("Tin nhắn có câu chữ cố điều khiển công cụ kiểm tra.")
    if {"authority_claim", "transfer_request"} <= types and types & PRESSURE:
        red.append("Người gửi xưng cơ quan, tổ chức, yêu cầu chuyển tiền và gây sức ép.")
    if {"authority_claim", "install_or_link"} <= types and types & {"threat", "urgency"}:
        red.append("Người gửi xưng cơ quan, tổ chức, bảo cài ứng dụng hoặc bấm link và hối thúc, đe dọa.")
    if "remote_access" in types and len(types) >= 2:
        red.append("Có người bảo cài ứng dụng lạ hoặc cấp quyền điều khiển máy. Kẻ gian dùng cách này để tự rút tiền.")
    if hit and hit["entity_match"]:
        red.append("Số tài khoản, số điện thoại hoặc tên miền này nằm trong chiến dịch đã được chuyên viên xác nhận.")
    if "transfer_request" in types and len(types) >= 3 and special:
        red.append("Yêu cầu chuyển tiền đi kèm nhiều dấu hiệu thao túng khác.")
    if "transfer_request" in types and special and scenario["strength"] == "strong":
        red.append(f"Yêu cầu chuyển tiền theo đúng kịch bản lừa “{BY_ID[scenario['id']]['name']}”.")
    if not red:
        if len(types) >= 3 or (len(types) >= 2 and special) or "remote_access" in types:
            yellow.append(f"Có {len(types)} dấu hiệu thao túng.")
        if scenario["strength"] == "strong" and types - {"authority_claim"}:  # tin chỉ nhắc chủ đề (bài cảnh báo, thông báo thật) chưa đủ
            yellow.append(f"Giống kịch bản “{BY_ID[scenario['id']]['name']}”.")
        if rcp and rcp["status"] == "mismatch":
            yellow.append("Tên chủ tài khoản khác người đang xưng danh.")
        if hit:
            yellow.append("Kịch bản này đang có chiến dịch đã được chuyên viên xác nhận.")
        if not qr_crc_ok:
            yellow.append("Mã QR sai mã kiểm tra (CRC), có thể đã bị sửa.")
    level = "red" if red else "yellow" if yellow else "white"
    return level, red or yellow


def _actions(level: str, scenario_id: str) -> list:
    first = {
        "red": ["Dừng lại, chưa chuyển tiền.", "Gọi cho người thân hoặc người bạn tin tưởng trước khi làm gì tiếp."],
        "yellow": ["Chưa chuyển tiền cho đến khi tự xác minh được."],
        "white": ["Tự xác minh người nhận qua kênh chính thức trước khi chuyển."],
    }[level]
    verify = BY_ID[scenario_id]["verify"] if scenario_id in BY_ID else []
    return first + verify + ["Gọi lại qua số bạn tự tra, không dùng số có trong tin nhắn."]


def _quote_ok(quote: str, hay: str) -> bool:
    q = squash(unicodedata.normalize("NFC", quote))
    return len(q) >= 8 and len(re.findall(r"[^\W\d_]+", q)) >= 2 and q in hay


def assess(text: str, qr_payload: str = "", extract=None, campaign_lookup=None, accounts: list = None) -> dict:
    """Hàm thuần, không ghi DB. extract(masked, qr) trả dict tín hiệu; mặc định là bộ offline."""
    t0 = time.perf_counter()
    text = unicodedata.normalize("NFC", text or "")
    qr, qr_error = None, None
    if qr_payload and qr_payload.strip():
        try:
            qr = vietqr.parse(qr_payload)
        except ValueError as err:
            qr_error = str(err)
    if qr and qr.get("purpose"):
        # Nội dung chuyển khoản cũng là chữ do kẻ gian viết: đưa vào cùng luồng che số, kiểm tra, trích tín hiệu.
        text += f"\n[Nội dung ghi trong mã QR]: {unicodedata.normalize('NFC', qr['purpose'])}"
    masked, entities = pii.mask(text)
    # Số tài khoản lấy từ mã QR hoặc từ màn chuyển tiền của ví: nối cụm theo tài khoản dù tin không ghi số.
    for acct in ([qr["account"]] if qr else []) + (accounts or []):
        e = pii.entity("account", acct)
        if e["hash"] not in {x["hash"] for x in entities}:
            entities.append(e)

    floor = llm.offline_extract(masked)
    ext = extract(masked, qr) if extract else floor
    if ext.get("engine", "offline") != "offline":
        ext = llm.with_floor(ext, floor)

    hay, kept, seen, dropped = squash(masked), [], set(), 0
    for s in ext["signals"]:
        if s["type"] in seen:
            continue
        if _quote_ok(s["quote"], hay):
            kept.append(s)
            seen.add(s["type"])
        else:
            dropped += 1
    folded, pos = rule_text(masked)
    m = CHECKER.search(folded)
    if m and "checker_manipulation" not in seen:
        kept.append({"type": "checker_manipulation", "quote": clause_at(masked, pos[m.start()], pos[m.end() - 1] + 1)})

    scenario = ext["scenario"]
    rcp = recipient.check(qr, ext["claimed_identity"]) if qr else None
    hashes = [e["hash"] for e in entities if not (e["kind"] == "domain" and e["display"] in radar.COMMON_DOMAINS)]
    hit = campaign_lookup(scenario["id"], hashes) if campaign_lookup else None
    if hit and not hit["entity_match"] and not kept:
        hit = None  # chỉ cảnh báo theo kịch bản khi tin có ít nhất một dấu hiệu
    level, reasons = decide(kept, scenario, rcp, hit, qr["crc_ok"] if qr else True)
    sc = BY_ID.get(scenario["id"])
    tin, tout = ext.get("tokens_in", 0), ext.get("tokens_out", 0)
    return {
        "level": level,
        "label": LEVELS[level],
        "reasons": reasons,
        "note": WHITE_NOTE if level == "white" else None,
        "signals": [{**s, "label": SIGNALS[s["type"]]} for s in kept],
        "scenario": {**scenario, "name": sc["name"], "summary": sc["summary"]} if sc else None,
        "claimed_type": ext["claimed_identity"]["type"],
        "recipient": rcp,
        "qr": {k: qr[k] for k in ("bank", "amount", "purpose", "crc_ok")} if qr else None,
        "qr_error": qr_error,
        "campaign": hit,
        "actions": _actions(level, scenario["id"]),
        "masked_text": masked,
        "entities": entities,
        "engine": ext.get("engine", "offline"),
        "fallback_reason": ext.get("fallback_reason"),
        "dropped_quotes": dropped,
        "tokens_in": tin,
        "tokens_out": tout,
        "cost_usd": round((tin * config.PRICE_IN_PER_1K + tout * config.PRICE_OUT_PER_1K) / 1000, 6),
        "latency_ms": int((time.perf_counter() - t0) * 1000),
    }


def _extractor(c, ws: str):
    """Chọn LLM khi đã cấu hình và còn hạn mức; có bộ nhớ đệm; lỗi thì về offline."""
    def run(masked, qr):
        if not config.llm_enabled():
            return llm.offline_extract(masked)
        qr_key = json.dumps({k: qr[k] for k in ("bank", "amount")} if qr else None)
        key = hashlib.sha256(f"{config.model_id()}|{masked}|{qr_key}".encode()).hexdigest()
        cached = db.cache_get(c, key)
        if cached:
            return {**json.loads(cached), "tokens_in": 0, "tokens_out": 0, "engine": "llm-cache"}
        if not db.llm_quota_ok(c, ws):
            return {**llm.offline_extract(masked), "fallback_reason": "quota"}

        def on_call():  # đếm trước khi gọi và commit ngay, để không giữ khóa ghi SQLite trong lúc chờ LLM
            db.count_llm_call(c, ws)
            c.commit()
        try:
            out = llm.llm_extract(masked, qr, on_call=on_call)
        except Exception as e:  # noqa: BLE001  LLM hỏng thì vẫn trả kết quả bằng luật
            log.warning("LLM lỗi, dùng bộ luật dự phòng: %s: %s", type(e).__name__, str(e)[:200])
            return {**llm.offline_extract(masked), "fallback_reason": "llm_error"}
        db.cache_set(c, key, json.dumps(out, ensure_ascii=False))
        return out
    return run


def check_and_store(ws: str, text: str, qr_payload: str = "", created_at: str = None,
                    synthetic: bool = False, truth: str = None, c=None, accounts: list = None) -> dict:
    def go(conn):
        res = assess(text, qr_payload,
                     extract=None if synthetic else _extractor(conn, ws),
                     campaign_lookup=lambda sid, hashes: radar.match_approved(conn, ws, sid, hashes),
                     accounts=accounts)
        if not synthetic:
            hashes = sorted(e["hash"] for e in res["entities"])
            since = (datetime.now(timezone.utc) - timedelta(minutes=DEDUP_MIN)).isoformat(timespec="seconds")
            for r in conn.execute("SELECT id, campaign_id FROM checks WHERE ws=? AND masked_text=? AND synthetic=0 "
                                  "AND created_at>=? ORDER BY id DESC", (ws, res["masked_text"], since)).fetchall():
                same = sorted(x["hash"] for x in conn.execute("SELECT hash FROM check_entities WHERE check_id=?", (r["id"],)))
                if same == hashes:
                    res.pop("entities")
                    return {**res, "check_id": r["id"], "campaign_id": r["campaign_id"], "duplicate": True}
        cur = conn.execute(
            "INSERT INTO checks(ws, created_at, masked_text, scenario_id, strength, level, signals, claimed_type, recipient,"
            " engine, latency_ms, tokens_in, tokens_out, synthetic, truth) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (ws, created_at or db.now(), res["masked_text"],
             res["scenario"]["id"] if res["scenario"] else "none",
             res["scenario"]["strength"] if res["scenario"] else "none",
             res["level"], json.dumps(res["signals"], ensure_ascii=False), res["claimed_type"],
             json.dumps(res["recipient"], ensure_ascii=False) if res["recipient"] else None,
             res["engine"], res["latency_ms"], res["tokens_in"], res["tokens_out"], int(synthetic), truth))
        check_id = cur.lastrowid
        conn.executemany("INSERT INTO check_entities(check_id, ws, kind, hash, display) VALUES(?,?,?,?,?)",
                         [(check_id, ws, e["kind"], e["hash"], e["display"]) for e in res["entities"]])
        res["check_id"] = check_id
        res["campaign_id"] = radar.assign(conn, ws, check_id)
        res.pop("entities")
        return res

    if c is not None:
        return go(c)
    with db.connect() as conn:
        return go(conn)
