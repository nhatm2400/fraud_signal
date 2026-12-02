import { useEffect, useState } from "react";
import { PageMeta } from "../components/PageMeta";
import { api } from "../demo/live";
import { fmt, type Cost } from "./tools";
import "./tools.css";

type Run = {
  kind: string;
  dataset: string;
  engine: string;
  run_at: string;
  n: number;
  note?: string;
  metrics: Record<string, string | number>;
  errors?: string[];
};

function CostCard({ c }: { c: Cost }) {
  const pct = (x: number) =>
    c.checks ? `${Math.round((x / c.checks) * 100)}%` : "0%";
  const rows: [string, string][] = [
    ["Số lượt kiểm tra", String(c.checks)],
    ["Luật tự quyết, không gọi AI", `${c.rules_only} (${pct(c.rules_only)})`],
    ["Dùng lại kết quả AI đã lưu", `${c.cache_hits} (${pct(c.cache_hits)})`],
    ["Phải gọi AI", `${c.ai_calls} (${pct(c.ai_calls)})`],
    ["Tổng chi phí", `${c.usd} USD (~${c.vnd.toLocaleString("vi-VN")} đồng)`],
    [
      "Chi phí cho 1.000 lượt",
      c.usd_per_1000 == null
        ? "chưa có lượt nào"
        : `${c.usd_per_1000} USD (~${Math.round(c.usd_per_1000 * c.usd_vnd).toLocaleString("vi-VN")} đồng)`,
    ],
  ];
  return (
    <article className="tool-card">
      <h2 className="tool-title">Chi phí vận hành</h2>
      <p className="muted">
        Tính từ các lượt kiểm tra thật trong trình duyệt này, không tính dữ liệu
        tổng hợp.{" "}
        {c.model
          ? `Model ${c.model}, giá ${c.price_per_1m[0]} / ${c.price_per_1m[1]} USD cho 1 triệu token vào / ra.`
          : "Chưa bật AI: mọi lượt chạy bằng luật, chi phí 0."}
      </p>
      <table className="tool-table">
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <td>{k}</td>
              <td>
                <b>{v}</b>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}

export default function Accuracy() {
  const [cost, setCost] = useState<Cost | null>(null);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Cost>("/api/cost").then(setCost, (e: Error) => setError(e.message));
    api<Run[]>("/api/accuracy").then(setRuns, (e: Error) =>
      setError(e.message),
    );
  }, []);
  return (
    <>
      <PageMeta
        title="Độ chính xác"
        description="Số đo độ chính xác của cổng kiểm tra và bàn chiến dịch, cùng chi phí AI thật của từng lượt kiểm tra."
      />
      <section className="container page-head tool-head">
        <p className="eyebrow">ĐỘ CHÍNH XÁC · CHI PHÍ</p>
        <h1>Chỉ hiện số đã đo.</h1>
        <p>
          Chi phí lấy từ các lượt kiểm tra bạn vừa chạy. Độ chính xác lấy từ lần
          chạy bộ đánh giá mới nhất của nhóm.
        </p>
      </section>
      <section className="container tool-stack">
        {error && (
          <p className="tool-error" role="alert">
            {error}
          </p>
        )}
        {cost && <CostCard c={cost} />}
        {runs?.length === 0 && (
          <article className="tool-card">
            <h2 className="tool-title">Độ chính xác</h2>
            <p className="muted">
              Chưa có số đo. Nhóm sẽ chạy bộ đánh giá trên tập kiểm thử, kết quả
              hiện ở đây. Trang này không hiển thị số nào chưa đo.
            </p>
          </article>
        )}
        {runs?.map((r) => (
          <article className="tool-card" key={r.kind + r.dataset + r.engine}>
            <h2 className="tool-title">
              {r.kind === "radar" ? "Gom chiến dịch" : "Cổng kiểm tra"}:{" "}
              {r.dataset} · {r.engine}
            </h2>
            <p className="muted">
              Đo lúc {fmt(r.run_at)} trên {r.n} mẫu. {r.note}
            </p>
            <table className="tool-table">
              <tbody>
                {Object.entries(r.metrics).map(([k, v]) => (
                  <tr key={k}>
                    <td>{k}</td>
                    <td>
                      <b>{String(v)}</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {r.errors && r.errors.length > 0 && (
              <details>
                <summary>{r.errors.length} ca sai</summary>
                <ul className="tool-list">
                  {r.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        ))}
      </section>
    </>
  );
}
