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
