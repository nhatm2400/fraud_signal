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


def test_gemini_falls_back_to_next_model_when_busy(monkeypatch):
    tried = []

    def fake_post(url, headers, json, timeout):
        tried.append(url.split("/models/")[1].split(":")[0])
        req = httpx.Request("POST", url)
        if tried[-1] == "chinh":
            return httpx.Response(503, request=req)
        if tried[-1] == "du-phong-1":
            raise httpx.ReadTimeout("het gio", request=req)
        return httpx.Response(200, request=req, json={"candidates": [{"content": {"parts": [{"text": "{}"}]}}]})

    monkeypatch.setattr(httpx, "post", fake_post)
    monkeypatch.setattr(config, "GEMINI_MODEL", "chinh")
    monkeypatch.setattr(config, "GEMINI_FALLBACK_MODELS", ["du-phong-1", "du-phong-2"])
    assert llm._gemini("sys", "tin", 50) == ("{}", 0, 0)
    assert tried == ["chinh", "du-phong-1", "du-phong-2"]


def test_gemini_does_not_fall_back_on_bad_request(monkeypatch):
    import pytest
    tried = []

    def fake_post(url, headers, json, timeout):
        tried.append(url)
        return httpx.Response(400, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", fake_post)
    monkeypatch.setattr(config, "GEMINI_FALLBACK_MODELS", ["du-phong"])
    with pytest.raises(httpx.HTTPStatusError):
        llm._gemini("sys", "tin", 50)
    assert len(tried) == 1
