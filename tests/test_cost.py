"""Chi phí: luật đã ra Đỏ thì không gọi AI; mỗi lượt có hậu trường; /api/cost đếm đúng."""
from app import analyzer
from tests.test_api import client, login  # noqa: F401

RED = "Công an yêu cầu chị chuyển 50 triệu vào tài khoản tạm giữ ngay hôm nay, không được nói với ai."
MILD = "Chị chuyển giúp em tiền hàng hôm nay nhé."


def _ai(calls):
    def extract(masked, qr):
        calls.append(masked)
        return {"signals": [], "scenario": {"id": "none", "strength": "none"},
                "claimed_identity": {"type": "unknown", "name": None}, "engine": "llm", "tokens_in": 1000, "tokens_out": 200}
    return extract


def test_rules_red_skips_ai():
    calls = []
    r = analyzer.assess(RED, extract=_ai(calls))
    assert r["level"] == "red" and r["engine"] == "rules" and r["cost_usd"] == 0 and calls == []
    assert any(t["step"] == "AI đọc tin" and t["by"] == "Bỏ qua" for t in r["trace"])


def test_unclear_message_calls_ai_and_costs():
    calls = []
    r = analyzer.assess(MILD, extract=_ai(calls))
    assert len(calls) == 1 and r["engine"] == "llm" and r["cost_usd"] > 0
    ai = next(t for t in r["trace"] if t["step"] == "AI đọc tin")
    assert ai["cost_usd"] == r["cost_usd"]


def test_cost_endpoint(client):  # noqa: F811
    login(client)
    client.post("/api/reset")
    r = client.post("/api/check", json={"text": RED}).json()
    assert r["trace"][0]["step"] == "Che dữ liệu cá nhân"
    c = client.get("/api/cost").json()
    assert c["checks"] >= 1 and c["rules_only"] >= 1 and c["usd"] >= 0
