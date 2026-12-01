from datetime import datetime, timedelta, timezone

from app import transfer
from tests.test_api import client, login  # noqa: F401  dùng lại fixture đăng nhập

NOW = datetime(2026, 11, 28, 8, 0, tzinfo=timezone.utc)
HIST = [(NOW - timedelta(days=d), "quen", 500_000) for d in range(2, 50, 2)]


def test_tier0_levels():
    assert transfer.tier0(HIST, "quen", 1_500_000, "chuyen tien", NOW)["severity"] == "none"
    assert transfer.tier0(HIST, "moi", 1_200_000, "Coc 30%", NOW)["severity"] == "mild"
    chain = HIST + [(NOW - timedelta(minutes=40), "la", 200_000), (NOW - timedelta(minutes=20), "la", 800_000)]
    t0 = transfer.tier0(chain, "la", 3_000_000, "NAP NV3 MA2207", NOW)
    assert t0["severity"] == "strong" and t0["chain"] and t0["hint"] == "viec_nhe"
    assert any("tăng dần" in s for s in t0["signals"])


def test_decide_answer_and_chain():
    mild = transfer.tier0(HIST, "moi", 1_200_000, "", NOW)
    assert transfer.decide(mild, "deposit")[0] == "yellow"
    assert transfer.decide(mild, "family")[0:2] == ("red", "nguoi_than")
    strong = transfer.tier0(HIST + [(NOW - timedelta(minutes=30), "la", 200_000), (NOW - timedelta(minutes=10), "la", 800_000)],
                            "la", 3_000_000, "NAP NV3", NOW)
    # Lỗi cũ của prototype: chọn "tự chuyển" thì chỉ ra Cẩn thận dù chuỗi chuyển dồn dập.
    assert transfer.decide(strong, "self")[0] == "red"
    # AI chỉ nâng mức, không hạ.
    assert transfer.decide(strong, "self", {"level": "white", "reasons": [], "scenario": None})[0] == "red"


def test_wallet_flow_end_to_end(client):  # noqa: F811
    login(client)
    body = {"acct": "0371000482916", "amount": 1_500_000, "note": "TRAN THI MAI chuyen tien"}
    assert client.post("/api/transfer/scenario", json={"name": "normal"}).status_code == 200
    assert client.post("/api/transfer/assess", json=body).json()["stage"] == "pass"

    client.post("/api/transfer/scenario", json={"name": "task"})
    task = {"acct": "6629104837", "amount": 3_000_000, "note": "NAP NV3 MA2207"}
    assert client.post("/api/transfer/assess", json=task).json()["stage"] == "ask"
    r = client.post("/api/transfer/assess", json={**task, "answer": "buy"}).json()
    assert r["level"] == "red" and r["checkbox"].startswith("Tôi đã xem trang bán hàng")
    msg = ("Chúc mừng em hoàn thành nhiệm vụ 2, hoa hồng 1.120.000đ đã ghi nhận. Để rút được, em cần hoàn thành nhiệm vụ "
           "VIP: nạp 3.000.000đ vào tài khoản 6629104837. Hệ thống tự khóa sau 15 phút, em làm nhanh nhé.")
    r = client.post("/api/transfer/assess", json={**task, "answer": "task", "message": msg}).json()
    assert r["level"] == "red" and "[STK_1]" in r["masked_text"] and "6629104837" not in r["masked_text"]
    assert any(t["n"].startswith("Tầng 2") and t["s"] != "Chưa có tin" for t in r["tiers"])

    # Chuyên viên duyệt chiến dịch chứa tài khoản này thì lần sau ví cảnh báo ngay, không hỏi.
    cid = r["campaign_id"]
    d = client.get(f"/api/campaigns/{cid}").json()
    assert client.post(f"/api/campaigns/{cid}/approve", json={"warning": d["warning"]}).status_code == 200
    again = client.post("/api/transfer/assess", json=task).json()
    assert again["stage"] == "result" and again["level"] == "red" and again["campaign"]

    assert client.post("/api/transfer/complete", json=task).status_code == 200
    assert client.post("/api/transfer/assess", json={**task, "acct": "12"}).status_code == 422


def test_followup_transfer_stays_red():
    # Lần thứ 3 trong một giờ cho người lạ vẫn đỏ dù số tiền giảm, và các lần vừa chuyển không làm người nhận thành "quen".
    burst = HIST + [(NOW - timedelta(minutes=m), "la", a) for m, a in ((50, 200_000), (30, 800_000), (10, 3_000_000))]
    t0 = transfer.tier0(burst, "la", 1_000_000, "", NOW)
    assert not t0["known"] and t0["severity"] == "strong"
    assert transfer.decide(t0, "self")[0] == "red"


def test_note_hints_no_false_alarm():
    for note in ("Phi ho so du hoc", "Nap tien hoc phi", "Tra luong NV thang 11", "Mua hoa hong tang me", "Xac minh don hang"):
        assert transfer.tier0(HIST, "quen", 500_000, note, NOW)["hint"] is None, note
    # Lời nhắn đáng ngờ chỉ khiến ví hỏi một câu, không tự đẩy lên đỏ.
    t0 = transfer.tier0(HIST, "moi", 5_000_000, "NAP NV3 MA2207", NOW)
    assert t0["hint"] == "viec_nhe" and t0["severity"] == "mild"


def test_known_recipient_huge_amount_is_mild():
    assert transfer.tier0(HIST, "quen", 6_000_000, "", NOW)["severity"] == "mild"


def test_same_message_twice_counts_once(client):  # noqa: F811
    login(client)
    client.post("/api/transfer/scenario", json={"name": "task"})
    body = {"acct": "6629104837", "amount": 3_000_000, "note": "", "answer": "task",
            "message": "Em nạp 3.000.000đ vào tài khoản 6629104837 để rút hoa hồng nhiệm vụ VIP nhé, làm nhanh."}
    a = client.post("/api/transfer/assess", json=body).json()
    b = client.post("/api/transfer/assess", json=body).json()
    assert a["campaign_id"] == b["campaign_id"] and a["similar"] == b["similar"]


def test_strong_reason_listed_first():
    chain = HIST + [(NOW - timedelta(minutes=30), "la", 200_000), (NOW - timedelta(minutes=10), "la", 800_000)]
    t0 = transfer.tier0(chain, "la", 3_000_000, "", NOW)
    level, _, reasons = transfer.decide(t0, "deposit")
    assert level == "red" and reasons[0][0] == "tx" and reasons[0][1].startswith("Lần thứ 3")
