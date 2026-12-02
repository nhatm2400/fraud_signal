"""FraudSignal chen vào luồng chuyển tiền của ví: tầng 0 luật giao dịch, tầng 1 một câu hỏi, tầng 2 AI đọc tin nhắn.

Ví gọi assess() khi người dùng bấm Tiếp tục. Mức cuối do luật quyết; AI chỉ có thể nâng mức, không hạ.
Lịch sử chuyển tiền là của ví mô phỏng (bảng transfers), mỗi tài khoản đăng nhập một ví riêng.
"""
import re
import statistics
import time
from datetime import datetime, timedelta, timezone

from . import analyzer, config, pii, radar
from .catalog import BY_ID, LEVELS
from .textutil import fold

RANK = {"white": 0, "yellow": 1, "red": 2}
CHAIN_WINDOW_MIN = 60       # chuỗi chuyển dồn dập cho cùng một tài khoản
KNOWN_MIN = 3               # đã chuyển từ 3 lần trở lên, trước hôm nay, thì coi là người nhận quen
KNOWN_AGE_H = 24            # các lần chuyển trong 24 giờ qua không làm người nhận thành "quen"
RATIO_MILD, RATIO_KNOWN = 2, 10
BIG_AMOUNT = 2_000_000

# Lời nhắn chuyển khoản do kẻ gian đọc cho nạn nhân ghi. So trên chữ đã bỏ dấu.
# Chỉ khớp cụm từ, không khớp từ lẻ: "nạp tiền học phí", "phí hồ sơ du học", "trả lương NV" là giao dịch thường.
# Lời nhắn chỉ làm vượt ngưỡng nhẹ (hỏi một câu), không bao giờ tự đẩy lên đỏ.
NOTE_HINTS = [
    (re.compile(r"\b(nap nv\d*|lam nv\d*|nhiem vu \d|nhiem vu vip|rut hoa hong|nhan hoa hong|kich hoat rut)\b"),
     "viec_nhe", "“nạp nhiệm vụ”, “rút hoa hồng”"),
    (re.compile(r"\b(tam giu|phong toa|ho so vu an|xac minh dong tien|tai khoan an toan)\b"),
     "gia_cong_an", "“tạm giữ”, “tài khoản an toàn”"),
    (re.compile(r"\b(phi giai ngan|giai ngan khoan vay|mo khoa khoan vay)\b"), "vay_online", "“phí giải ngân”"),
]

ANSWERS = {
    "buy": ("Tôi tự mua hàng online", None),
    "deposit": ("Người bán yêu cầu đặt cọc", None),
    "task": ("Bên tuyển dụng, giao nhiệm vụ", "viec_nhe"),
    "gov": ("Người xưng công an, ngân hàng", "gia_cong_an"),
    "family": ("Người thân nhắn từ số mới", "nguoi_than"),
    "self": ("Không ai yêu cầu, tôi tự chuyển", None),
    "skip": ("Bỏ qua câu hỏi", None),
}
# Ba câu trả lời gần như chỉ gặp ở lừa đảo: việc làm thật, công an, ngân hàng không bắt chuyển tiền;
# người thân đổi số mượn tiền thì phải gọi lại số cũ trước.
RED_ANSWERS = {
    "task": "Việc làm thật không bắt bạn nạp tiền để nhận việc hay rút hoa hồng.",
    "gov": "Công an, ngân hàng không bao giờ yêu cầu chuyển tiền vào tài khoản cá nhân.",
    "family": "Người thân đổi số rồi mượn tiền gấp là kịch bản lừa rất phổ biến.",
}
CHECKBOX = {
    "buy": "Tôi đã xem trang bán hàng, đánh giá của người bán và chỉ trả qua kênh có bảo vệ người mua",
    "deposit": "Tôi đã xem trang bán hàng và chỉ cọc một phần",
    "self": "Tôi biết rõ người nhận và đã tự liên hệ với họ",
}
SHOP_ADVICE = "Chỉ cọc một phần, ưu tiên thanh toán qua sàn có bảo vệ người mua, xem đánh giá của người bán."

# Lịch sử ví mô phỏng cho từng kịch bản: (số tài khoản, số tiền, cách đây bao nhiêu phút).
_REGULAR = [("0371000482916", a, m) for a, m in zip(
    [500_000, 300_000, 1_000_000, 450_000, 700_000, 350_000, 1_500_000, 500_000, 600_000, 400_000, 800_000, 500_000,
     300_000, 1_200_000, 450_000, 650_000, 500_000, 350_000, 900_000, 500_000, 400_000, 750_000, 500_000, 1_000_000],
    range(60 * 24 * 2, 60 * 24 * 60, 60 * 24 * 2 + 37))] + [
    ("1903665521", 210_000, 60 * 24 * 9), ("1903665521", 185_000, 60 * 24 * 39), ("0911222333", 120_000, 60 * 24 * 15)]
SCENARIOS = {
    "normal": _REGULAR,
    "task": _REGULAR + [("6629104837", 200_000, 40), ("6629104837", 800_000, 20)],
    "deposit": _REGULAR,
    "family": _REGULAR,
}


def _now():
    return datetime.now(timezone.utc)


def reset_wallet(c, ws: str, scenario: str):
    c.execute("DELETE FROM transfers WHERE ws=?", (ws,))
    now = _now()
    c.executemany("INSERT INTO transfers(ws, at, acct_hash, amount) VALUES(?,?,?,?)",
                  [(ws, (now - timedelta(minutes=m)).isoformat(timespec="seconds"), _hash(a), amt)
                   for a, amt, m in SCENARIOS[scenario]])


def record(c, ws: str, acct: str, amount: int):
    c.execute("INSERT INTO transfers(ws, at, acct_hash, amount) VALUES(?,?,?,?)",
              (ws, _now().isoformat(timespec="seconds"), _hash(acct), amount))


def _hash(acct: str) -> str:
    return pii.entity("account", acct)["hash"]


def tier0(history: list, acct_hash: str, amount: int, note: str, now: datetime, campaign=None) -> dict:
    """Hàm thuần. history: [(thời điểm, mã băm tài khoản, số tiền)]."""
    prior = [h for h in history if h[1] == acct_hash]
    others = [h[2] for h in history]
    typical = statistics.median(others) if others else None
    ratio = amount / typical if typical else None
    known = sum(h[0] < now - timedelta(hours=KNOWN_AGE_H) for h in prior) >= KNOWN_MIN
    since = now - timedelta(minutes=CHAIN_WINDOW_MIN)
    recent = sorted((h for h in prior if h[0] >= since), key=lambda h: h[0])
    chain_amounts = [h[2] for h in recent] + [amount]
    rising = len(recent) >= 2 and all(a < b for a, b in zip(chain_amounts, chain_amounts[1:]))
    # Lần thứ 3 trở lên trong một giờ cho người lạ là mạnh, dù số tiền tăng hay giảm: đó là vòng nạp, rút, nạp tiếp.
    chain = rising or (len(recent) >= 2 and not known)
    hint = next(((sid, words) for rx, sid, words in NOTE_HINTS if rx.search(fold(note or ""))), None)

    sig = []  # lý do nặng nhất đứng đầu: màn cảnh báo nhỏ có thể chỉ hiện vài dòng đầu
    if campaign:
        sig.append(f"Tài khoản nhận nằm trong chiến dịch “{campaign['name']}” đã được chuyên viên xác nhận.")
    if recent:
        mins = int((now - recent[0][0]).total_seconds() // 60)
        sig.append(f"Lần thứ {len(recent) + 1} chuyển cho tài khoản này trong {max(mins, 1)} phút"
                   + (", số tiền tăng dần: " + ", ".join(f"{a:,}đ".replace(",", ".") for a in chain_amounts) if rising else "")
                   + ".")
    if hint:
        sig.append(f"Lời nhắn có {hint[1]}, mẫu hay gặp ở kịch bản “{BY_ID[hint[0]]['name']}”.")
    if ratio and ratio >= RATIO_MILD:
        sig.append(f"Số tiền gấp {ratio:.0f} lần mức bạn thường chuyển ({typical:,.0f}đ).".replace(",", "."))
    if not known:
        sig.append("Người nhận mới." if not prior else f"Mới chuyển cho người này {len(prior)} lần.")

    strong = bool(campaign) or chain
    mild = (not known and ((ratio or 0) >= RATIO_MILD or amount >= BIG_AMOUNT)
            or (ratio or 0) >= RATIO_KNOWN or bool(recent) or hint is not None)
    return {"severity": "strong" if strong else "mild" if mild else "none", "signals": sig, "known": known,
            "hint": hint[0] if hint else None, "chain": chain, "campaign": campaign,
            "prior": len(prior), "ratio": round(ratio, 1) if ratio else None}


def decide(t0: dict, answer: str, t2: dict = None):
    """Gộp 3 tầng thành một mức. Trả (mức, kịch bản, lý do [(nhãn, câu)])."""
    reasons, level, scenario = [], "white", None
    if answer and answer != "skip":
        label, scenario = ANSWERS[answer]
        if answer in RED_ANSWERS:
            level = "red"
            reasons.append(("ans", f"{label}. {RED_ANSWERS[answer]}"))
        else:
            level = "yellow" if t0["severity"] != "none" else "white"
            reasons.append(("ans", label + "."))
    elif t0["severity"] != "none":
        level = "yellow"
    if t0["severity"] == "strong":
        level = "red"  # chuỗi chuyển dồn dập hoặc tài khoản trong chiến dịch: không phụ thuộc câu trả lời
    tx = [("tx", s) for s in t0["signals"]]
    # Đỏ vì giao dịch (chuỗi dồn dập, chiến dịch) chứ không vì câu trả lời: lý do giao dịch lên trước.
    reasons = tx + reasons if t0["severity"] == "strong" and answer not in RED_ANSWERS else reasons + tx
    scenario = scenario or t0["hint"]
    if t2:
        if RANK[t2["level"]] > RANK[level]:
            level = t2["level"]
        if t2.get("scenario") and t2["scenario"]["strength"] == "strong":
            scenario = t2["scenario"]["id"]
        reasons += [("msg", r) for r in t2["reasons"]]
    return level, scenario, reasons


def _row(n, w, s, c, d):
    return {"n": n, "w": w, "s": s, "c": c, "d": d}


def assess(c, ws: str, acct: str, amount: int, note: str, answer: str = None, message: str = "") -> dict:
    t_start = time.perf_counter()
    now = _now()
    ah = _hash(acct)
    history = [(datetime.fromisoformat(r["at"]), r["acct_hash"], r["amount"])
               for r in c.execute("SELECT at, acct_hash, amount FROM transfers WHERE ws=?", (ws,))]
    hit = radar.match_approved(c, ws, "none", [ah])
    t0 = tier0(history, ah, amount, note, now, hit if hit and hit["entity_match"] else None)
    t0_ms = (time.perf_counter() - t_start) * 1000
    rows = [_row("Tầng 0 · Luật giao dịch", "Máy chủ FraudSignal · không dùng AI",
                 {"none": "Không vượt ngưỡng", "mild": "Vượt ngưỡng", "strong": "Vượt ngưỡng mạnh"}[t0["severity"]],
                 "done" if t0["severity"] == "none" else "run",
                 (" ".join(t0["signals"]) or "Người nhận quen, số tiền trong mức thường. Không hỏi gì.")
                 + f" Chạy trong {t0_ms:.1f} ms.")]

    # Ví chỉ hỏi khi có lý do; tài khoản đã nằm trong chiến dịch được duyệt thì cảnh báo luôn, không hỏi.
    if answer is None and not message and not t0["campaign"]:
        if t0["severity"] == "none":
            return {"stage": "pass", "tiers": rows + [_row("Tầng 1 · Hỏi một câu", "Trong ví", "Không dùng", "off",
                                                           "Không làm phiền người dùng khi giao dịch đúng thói quen.")]}
        return {"stage": "ask", "tiers": rows + [_row("Tầng 1 · Hỏi một câu", "Trong ví", "Đang hỏi", "run",
                                                      "Một câu, một chạm. Câu trả lời chọn nhóm kịch bản.")]}

    rows.append(_row("Tầng 1 · Hỏi một câu", "Trong ví",
                     ANSWERS[answer][0] if answer else "Không hỏi",
                     "done" if answer else "off",
                     "Câu trả lời ánh xạ sang kịch bản theo bảng cố định, không dùng AI." if answer
                     else "Tài khoản đã nằm trong chiến dịch được duyệt nên cảnh báo ngay."))
    t2 = None
    if message and message.strip():
        t2 = analyzer.check_and_store(ws, message, c=c, accounts=[acct])
        n, n_syn = c.execute("SELECT COUNT(*), COALESCE(SUM(synthetic), 0) FROM checks WHERE campaign_id=?",
                             (t2["campaign_id"],)).fetchone() if t2["campaign_id"] else (0, 0)
        t2["similar"], t2["similar_synthetic"] = n, n_syn
        engine = {"llm": "AI (Gemini)", "llm-cache": "AI, kết quả đã lưu", "offline": "Bộ luật dự phòng, không dùng AI",
                  "rules": "Bộ luật đã ra Đỏ, không cần gọi AI"}
        why = {"quota": " AI hết hạn mức hôm nay nên dùng bộ luật dự phòng.",
               "llm_error": " Gọi AI lỗi nên dùng bộ luật dự phòng."}.get(t2.get("fallback_reason"), "")
        rows.append(_row("Tầng 2 · Đọc tin nhắn", "Máy chủ · văn bản đã che số",
                         engine.get(t2["engine"], t2["engine"]), "done",
                         ("Tin này vừa kiểm, dùng lại lượt cũ. " if t2.get("duplicate") else "")
                         + f"{len(t2['signals'])} dấu hiệu, kịch bản: "
                         f"{t2['scenario']['name'] if t2['scenario'] else 'chưa rõ'}. "
                         f"Câu trích đã kiểm có thật trong tin; bỏ {t2['dropped_quotes']} câu không khớp. "
                         f"{t2['latency_ms']} ms, {t2['tokens_in'] + t2['tokens_out']} token, chi phí "
                         + f"{t2['cost_usd'] * config.USD_VND:,.0f}".replace(",", ".") + " đồng." + why))
    else:
        rows.append(_row("Tầng 2 · Đọc tin nhắn", "Máy chủ · gọi AI", "Chưa có tin", "wait",
                         "Người dùng dán tin nhắn của người yêu cầu chuyển tiền thì AI mới đọc. Không bắt buộc."))

    level, scenario, reasons = decide(t0, answer, t2)
    rows.append(_row("Bộ luật quyết mức", "Máy chủ · không dùng AI", LEVELS[level],
                     "run" if level != "white" else "done",
                     "Gộp 3 tầng bằng luật cố định. AI chỉ nâng được mức, không hạ được."))
    camp = (t2 or {}).get("campaign") or t0["campaign"]
    if t2 and t2["campaign_id"]:
        st = c.execute("SELECT status FROM campaigns WHERE id=?", (t2["campaign_id"],)).fetchone()["status"]
        rows.append(_row("Bàn chiến dịch", "Máy chủ", radar.STATUS_LABEL[st], "done" if st == "approved" else "wait",
                         f"Gom vào chiến dịch #{t2['campaign_id']}, hiện có {t2['similar']} lượt"
                         + (f", trong đó {t2['similar_synthetic']} lượt là dữ liệu tổng hợp để demo. "
                            if t2["similar_synthetic"] else ". ")
                         + ("Đã được chuyên viên duyệt." if st == "approved"
                            else "Chưa duyệt nên con số này không làm tăng mức cảnh báo.")))
    sc = BY_ID.get(scenario) if scenario else None
    advice = (sc["verify"][0] if sc else SHOP_ADVICE if answer in ("buy", "deposit")
              else "Tự xác minh người nhận qua kênh chính thức trước khi chuyển.")
    return {
        "stage": "result", "level": level, "label": LEVELS[level],
        "scenario": {"id": scenario, "name": sc["name"]} if sc else None,
        "reasons": [{"tag": t, "text": x} for t, x in reasons],
        "quotes": [s["quote"] for s in t2["signals"]] if t2 else [],
        "masked_text": t2["masked_text"] if t2 else None,
        "advice": advice,
        "checkbox": CHECKBOX.get(answer, "Tôi đã tự xác minh người nhận qua kênh khác"),
        "campaign": {"warning": camp["warning"], "name": camp["name"]} if camp and camp.get("warning") else None,
        "similar": t2["similar"] if t2 else 0,
        "similar_synthetic": t2["similar_synthetic"] if t2 else 0,
        "campaign_id": t2["campaign_id"] if t2 else None,
        "engine": t2["engine"] if t2 else None,
        "tiers": rows,
    }
