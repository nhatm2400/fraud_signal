import { parseFrac, trustOf, type Run } from "./trust";

const run = (engine: string, caught: string, run_at = "2026-11-28T07:49:09"): Run => ({
  kind: "checker", dataset: "dev", engine, run_at, n: 22,
  metrics: { "Lừa đảo bị bắt (Đỏ hoặc Vàng)": caught, "Tin thật bị Đỏ (càng thấp càng tốt)": "0/7 (0%)" },
});

test("parses '15/15 (100%)' and rejects junk", () => {
  expect(parseFrac("15/15 (100%)")).toEqual({ x: 15, y: 15 });
  expect(parseFrac("không có mẫu")).toBeNull();
  expect(parseFrac("0/0")).toBeNull();
});

test("summarises FraudSignal's own run, never the keyword baseline", () => {
  const t = trustOf([run("Baseline (a): từ khóa", "14/15 (93%)"), run("FraudSignal (chỉ luật, không AI)", "15/15 (100%)")]);
  expect(t?.caught).toEqual({ x: 15, y: 15 });
  expect(t?.legitRed).toEqual({ x: 0, y: 7 });
});

test("returns null when only baselines or radar runs exist", () => {
  expect(trustOf([run("Baseline (a): từ khóa", "14/15")])).toBeNull();
  expect(trustOf([{ ...run("x", "1/2"), kind: "radar" }])).toBeNull();
  expect(trustOf([])).toBeNull();
});
