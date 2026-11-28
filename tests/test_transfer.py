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
    task = {"acct": "1029384756", "amount": 3_000_000, "note": "NAP NV3 MA2207"}
    assert client.post("/api/transfer/assess", json=task).json()["stage"] == "ask"
    r = client.post("/api/transfer/assess", json={**task, "answer": "buy"}).json()
    assert r["level"] == "red" and r["checkbox"].startswith("Tôi đã xem trang bán hàng")
    msg = ("Chúc mừng em hoàn thành nhiệm vụ 2, hoa hồng 1.120.000đ đã ghi nhận. Để rút được, em cần hoàn thành nhiệm vụ "
           "VIP: nạp 3.000.000đ vào tài khoản 1029384756. Hệ thống tự khóa sau 15 phút, em làm nhanh nhé.")
    r = client.post("/api/transfer/assess", json={**task, "answer": "task", "message": msg}).json()
    assert r["level"] == "red" and "[STK_1]" in r["masked_text"] and "1029384756" not in r["masked_text"]
    assert any(t["n"].startswith("Tầng 2") and t["s"] != "Chưa có tin" for t in r["tiers"])

    # Chuyên viên duyệt chiến dịch chứa tài khoản này thì lần sau ví cảnh báo ngay, không hỏi.
    cid = r["campaign_id"]
    d = client.get(f"/api/campaigns/{cid}").json()
    assert client.post(f"/api/campaigns/{cid}/approve", json={"warning": d["warning"]}).status_code == 200
    again = client.post("/api/transfer/assess", json=task).json()
    assert again["stage"] == "result" and again["level"] == "red" and again["campaign"]

    assert client.post("/api/transfer/complete", json=task).status_code == 200
    assert client.post("/api/transfer/assess", json={**task, "acct": "12"}).status_code == 422
