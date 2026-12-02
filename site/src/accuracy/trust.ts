// Rút con số dễ hiểu từ lần đo mới nhất của cổng kiểm tra (kết quả /api/accuracy).
export type Run = {
  kind: string;
  dataset: string;
  engine: string;
  run_at: string;
  n: number;
  note?: string;
  metrics: Record<string, string | number>;
  errors?: string[];
};
export type Frac = { x: number; y: number };
export type Trust = { caught: Frac; red: Frac | null; legitRed: Frac | null; run: Run };

export const M_CAUGHT = "Lừa đảo bị bắt (Đỏ hoặc Vàng)";
const M_RED = "Lừa đảo ra Đỏ";
const M_LEGIT_RED = "Tin thật bị Đỏ (càng thấp càng tốt)";

/** "15/15 (100%)" → {x: 15, y: 15}; không đọc được thì null. */
export function parseFrac(v: string | number | undefined): Frac | null {
  const m = /^\s*(\d+)\s*\/\s*(\d+)/.exec(String(v ?? ""));
  return m && +m[2] > 0 ? { x: +m[1], y: +m[2] } : null;
}

/** Lần đo mới nhất của chính FraudSignal (bỏ các mốc so sánh "Baseline") có số "lừa đảo bị bắt". */
export function trustOf(runs: Run[] | null | undefined): Trust | null {
  const ok = (runs ?? []).filter(
    (r) => r.kind !== "radar" && !/baseline/i.test(r.engine) && parseFrac(r.metrics[M_CAUGHT]),
  );
  if (!ok.length) return null;
  const run = [...ok].sort((a, b) => b.run_at.localeCompare(a.run_at))[0];
  return {
    caught: parseFrac(run.metrics[M_CAUGHT])!,
    red: parseFrac(run.metrics[M_RED]),
    legitRed: parseFrac(run.metrics[M_LEGIT_RED]),
    run,
  };
}
