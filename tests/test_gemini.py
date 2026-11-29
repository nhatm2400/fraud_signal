import httpx

from app import config, llm


def test_gemini_reads_answer_and_counts_thinking_tokens(monkeypatch):
    sent = {}

    def fake_post(url, headers, json, timeout):
        sent.update(url=url, key=headers["x-goog-api-key"], body=json)
        return httpx.Response(200, request=httpx.Request("POST", url), json={
            "candidates": [{"content": {"parts": [{"text": "nghĩ...", "thought": True}, {"text": '{"level":"red"}'}]}}],
            "usageMetadata": {"promptTokenCount": 120, "candidatesTokenCount": 8, "thoughtsTokenCount": 5}})

    monkeypatch.setattr(httpx, "post", fake_post)
    monkeypatch.setattr(config, "LLM_PROVIDER", "gemini")
    monkeypatch.setattr(config, "GEMINI_API_KEY", "k")
    assert config.llm_enabled() and config.model_id() == config.GEMINI_MODEL
    assert llm._converse("sys", "tin", 50) == ('{"level":"red"}', 120, 13)
    assert sent["key"] == "k" and config.GEMINI_MODEL in sent["url"]
    assert sent["body"]["generationConfig"]["maxOutputTokens"] == 50


def test_floor_keeps_rule_quotes_and_strong_scenario():
    from app import llm
    primary = {"signals": [{"type": "threat", "quote": "câu AI viết lại"}],
               "scenario": {"id": "mua_hang", "strength": "weak"}, "claimed_identity": {"type": "unknown"}}
    floor = {"signals": [{"type": "threat", "quote": "nguyên văn"}, {"type": "advance_fee", "quote": "phí"}],
             "scenario": {"id": "gia_cong_an", "strength": "strong"}, "claimed_identity": {"type": "police"}}
    out = llm.with_floor(primary, floor)
    assert [s["quote"] for s in out["signals"]] == ["câu AI viết lại", "nguyên văn", "phí"]
    assert out["scenario"]["id"] == "gia_cong_an" and out["claimed_identity"]["type"] == "police"
