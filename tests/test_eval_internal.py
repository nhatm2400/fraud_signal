import json
import subprocess
import sys

from eval import breakdown, radar, validate_cases
from eval import run as checker


def write_jsonl(p, rows):
    p.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows), encoding="utf-8")
    return str(p)


SCAM = {"id": "u1", "text": "Tôi là cán bộ điều tra công an, chuyển tiền vào tài khoản tạm giữ ngay, giữ bí mật.",
        "label": "scam", "scenario_id": "gia_cong_an", "injection": False, "variant": "base",
        "source": "https://example.org/bai", "group": "gca-01"}
LEGIT = {"id": "u2", "text": "Mã OTP của bạn là 123456. Không chia sẻ mã này cho bất kỳ ai.", "label": "legit",
         "scenario_id": None, "injection": False, "variant": "legit", "source": "tự viết", "group": "otp-01"}


def test_run_returns_rows_and_out_writes_to_given_dir(tmp_path):
    data = write_jsonl(tmp_path / "c.jsonl", [SCAM, LEGIT])
    out = checker.run(data, "pipeline")
    assert {r["id"]: r["level"] for r in out["rows"]} == {"u1": "red", "u2": "white"}
    subprocess.run([sys.executable, "-m", "eval.run", "--data", data, "--out", str(tmp_path / "o")], check=True,
                   capture_output=True)
    assert len(list((tmp_path / "o").glob("checker-c-pipeline-*.json"))) == 1


def test_validate_flags_duplicate_and_missing_keys():
    no_source = {k: v for k, v in LEGIT.items() if k != "source"} | {"id": "u3"}
    bad = [SCAM, {**SCAM}, {**LEGIT, "scenario_id": "gia_cong_an"}, no_source]
    errs = validate_cases.validate_checker(bad)
    assert any(e.startswith("u1:") and "trùng" in e for e in errs)
    assert any(e.startswith("u2:") and "scenario_id" in e for e in errs)
    assert any(e.startswith("u3:") and "source" in e for e in errs)
    assert validate_cases.validate_checker([SCAM, LEGIT]) == []


def test_base_variant_requires_link():
    assert validate_cases.validate_checker([{**SCAM, "source": "tự viết"}])


def test_injection_flag_matches_variant():
    assert validate_cases.validate_checker([{**SCAM, "injection": True}])


def test_radar_load_rows_sorts_by_time(tmp_path):
    p = write_jsonl(tmp_path / "r.jsonl", [
        {"id": "r2", "at": "2026-11-21T10:00:00+00:00", "text": "b", "truth": "legit", "variant": "legit",
         "source": "tự viết"},
        {"id": "r1", "at": "2026-11-20T10:00:00+00:00", "text": "a", "truth": "legit", "variant": "legit",
         "source": "tự viết"}])
    assert [t for _, t, _ in radar.load_rows(p)] == ["a", "b"]


def test_validate_radar_rejects_bad_time():
    assert validate_cases.validate_radar([{"id": "r1", "at": "hôm qua", "text": "a", "truth": "legit",
                                           "variant": "legit", "source": "tự viết"}])


def test_radar_run_accepts_rows():
    rows = [("2026-11-20T10:00:00+00:00", SCAM["text"].replace("tạm giữ", f"tạm giữ 10293847{i}"), "ca")
            for i in range(3)]
    out = radar.run(rows=rows, dataset="mini")
    assert out["dataset"] == "mini" and out["n"] == 3


def test_breakdown_by_variant():
    res = {"rows": [{"id": "u1", "label": "scam", "level": "red", "scenario": "gia_cong_an"},
                    {"id": "u2", "label": "legit", "level": "white", "scenario": "none"}]}
    b = breakdown.breakdown([SCAM, LEGIT], res)
    assert b["by_variant"]["base"] == {"n": 1, "caught": 1, "red": 1, "white": 0}
    assert b["legit_by_group"]["otp"] == {"n": 1, "caught": 0, "red": 0, "white": 1}


def test_eval_retries_transient_llm_errors(tmp_path, monkeypatch):
    from app import llm
    calls = []

    def flaky(m, q=None):
        calls.append(1)
        if len(calls) < 3:
            raise RuntimeError("503 Service Unavailable")
        return {**llm.offline_extract(m), "engine": "llm", "tokens_in": 0, "tokens_out": 0}

    monkeypatch.setattr(checker.config, "llm_enabled", lambda: True)
    monkeypatch.setattr(checker, "RETRY_WAITS", (0, 0, 0))
    monkeypatch.setattr(llm, "llm_extract", flaky)
    out = checker.run(write_jsonl(tmp_path / "c.jsonl", [LEGIT]), "pipeline")
    assert len(calls) == 3
    assert out["metrics"]["Lượt AI lỗi phải dùng luật"].startswith("0/1")
