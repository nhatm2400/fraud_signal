from eval import perf, radar


def test_perf_runs_and_reports_numbers():
    out = perf.run(repeat=1, workspaces=1)
    assert out["kind"] == "perf" and out["n"] > 0
    assert "ms" in out["metrics"]["Cả luồng (ghi DB + gom chiến dịch)"]


def test_radar_reports_analyst_workload():
    m = radar.run()["metrics"]["Khối lượng việc của chuyên viên"]
    assert "cụm cần duyệt" in m
