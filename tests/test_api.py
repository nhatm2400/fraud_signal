import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.seed import SAMPLES


@pytest.fixture()
def client():
    with TestClient(app) as c:
        yield c


def login(c, u="judge1", p="pw1"):
    r = c.post("/api/login", json={"username": u, "password": p})
    assert r.status_code == 200, r.text


def test_requires_login(client):
    assert client.get("/api/campaigns").status_code == 401
    assert client.post("/api/login", json={"username": "judge1", "password": "sai"}).status_code == 401


def test_demo_flow_check_approve_warn(client):
    login(client)
    s = next(x for x in SAMPLES if x["id"] == "cong_an_qr")
    r = client.post("/api/check", json={"text": s["text"], "qr": s["qr"]}).json()
    assert r["level"] == "red" and r["campaign_id"]

    camps = {c["id"]: c for c in client.get("/api/campaigns").json()}
    police = camps[r["campaign_id"]]
    assert police["status"] == "review" and police["accounts"] >= 3

    d = client.get(f"/api/campaigns/{police['id']}").json()
    assert d["warning"] and d["timeline"]
    assert client.post(f"/api/campaigns/{police['id']}/approve", json={"warning": d["warning"]}).status_code == 200

    other = next(x for x in SAMPLES if x["id"] == "cong_an_khac")
    r2 = client.post("/api/check", json={"text": other["text"]}).json()
    assert r2["campaign"] and r2["campaign"]["campaign_id"] == police["id"]

    audit = client.get(f"/api/campaigns/{police['id']}").json()["audit"]
    assert audit[0]["actor"] == "judge1" and audit[0]["action"] == "approve"


def test_workspaces_are_isolated_and_reset(client):
    login(client, "judge2", "pw2")
    before = len(client.get("/api/campaigns").json())
    client.post("/api/check", json={"text": "Tôi là công an, chuyển tiền vào tài khoản tạm giữ 0123456789 ngay."})
    login(client, "judge1", "pw1")
    other_ids = {c["id"] for c in client.get("/api/campaigns").json()}
    login(client, "judge2", "pw2")
    mine = client.get("/api/campaigns").json()
    assert not other_ids & {c["id"] for c in mine}
    assert client.get(f"/api/campaigns/{min(other_ids)}").status_code == 404
    client.post("/api/reset")
    assert len(client.get("/api/campaigns").json()) == before


def test_empty_check_rejected(client):
    login(client)
    assert client.post("/api/check", json={"text": "  ", "qr": ""}).status_code == 422
