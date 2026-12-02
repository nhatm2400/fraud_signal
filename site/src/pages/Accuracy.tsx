import { useEffect, useState } from "react";
import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
import { api } from "../demo/live";
import { fmt, type Cost } from "./tools";
import { trustOf, type Run, type Trust } from "../accuracy/trust";
import { Meter } from "../ui/Meter";
import "./tools.css";
import "../ui/ui.css";
import "../accuracy/accuracy.css";

function CostCard({ c }: { c: Cost }) {
  const pct = (x: number) => (c.checks ? `${Math.round((x / c.checks) * 100)}%` : "0%");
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
    <article className="tool-card ac-wide">
      <h3 className="tool-title">Chi phí vận hành</h3>
      <p className="muted">
        Tính từ các lượt kiểm tra thật của tài khoản này, không tính dữ liệu tổng hợp.{" "}
        {c.model
          ? `Model ${c.model}, giá ${c.price_per_1m[0]} / ${c.price_per_1m[1]} USD cho 1 triệu token vào / ra.`
          : "Chưa bật AI: mọi lượt chạy bằng luật, chi phí 0."}
      </p>
      <Table rows={rows} />
    </article>
  );
}

function Table({ rows }: { rows: [string, string | number][] }) {
  return (
    <table className="tool-table">
      <tbody>
        {rows.map(([k, v]) => (
          <tr key={k}>
            <td>{k}</td>
            <td>
              <b>{String(v)}</b>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RunCard({ r }: { r: Run }) {
  return (
    <article className="tool-card">
      <h3 className="tool-title">
        {r.kind === "radar" ? "Gom chiến dịch" : "Cổng kiểm tra"}: {r.dataset} · {r.engine}
      </h3>
      <p className="muted">
        Đo lúc {fmt(r.run_at)} trên {r.n} mẫu. {r.note}
      </p>
      <Table rows={Object.entries(r.metrics)} />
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
  );
}

function Summary({ t }: { t: Trust | null }) {
  if (!t)
    return (
      <section className="ui-card ac-hero" aria-labelledby="ac-h">
        <h2 id="ac-h" className="ui-h-md">Chưa có lần đo nào</h2>
        <p className="ui-muted">Khi nhóm chạy bộ tin thử, kết quả đúng bao nhiêu tin sẽ hiện ở đây. Trang này không hiện số nào chưa đo.</p>
      </section>
    );
  const legit = t.legitRed ? t.legitRed.y : 0;
  return (
    <section className="ui-card ac-hero" aria-labelledby="ac-h">
      <h2 id="ac-h" className="ac-big">
        <span className="ui-num">Đúng {t.caught.x}/{t.caught.y}</span> tin lừa đảo thử nghiệm
      </h2>
      <Meter big value={t.caught.x} max={t.caught.y} label="Tin lừa đảo thử nghiệm bị phát hiện" />
      <p className="ac-lede">
        Nghĩa là: trong {t.run.n} tin nhóm tự viết để thử ({t.caught.y} tin lừa đảo, {legit} tin thật), FraudSignal báo
        Đỏ hoặc Vàng cho {t.caught.x} tin lừa đảo. Đo lúc {fmt(t.run.run_at)}.
      </p>
      <div className="ac-sub">
        {t.red && (
          <div>
            <b className="ui-num">{t.red.x}/{t.red.y}</b>
            <span>tin lừa đảo bị chặn ngay ở mức Đỏ, số còn lại ở mức Vàng</span>
          </div>
        )}
        {t.legitRed && (
          <div>
            <b className="ui-num">{t.legitRed.x}/{t.legitRed.y}</b>
            <span>tin thật bị báo nhầm mức Đỏ (càng thấp càng tốt)</span>
          </div>
        )}
      </div>
    </section>
  );
}

export default function Accuracy() {
  const [cost, setCost] = useState<Cost | null>(null);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api<Cost>("/api/cost").then(setCost, (e: Error) => setError(e.message));
    api<Run[]>("/api/accuracy").then(setRuns, (e: Error) => setError(e.message));
  }, []);
  return (
    <>
      <PageMeta
        title="Độ chính xác"
        description="FraudSignal đúng bao nhiêu tin lừa đảo thử nghiệm, kèm số đo chi tiết và chi phí AI thật."
      />
      {error && (
        <p className="ui-err" role="alert">
          {error}
        </p>
      )}
      {runs === null && !error ? <p className="ui-muted">Đang tải...</p> : runs && <Summary t={trustOf(runs)} />}
      <details className="ui-card ac-tech">
        <summary>
          <span>
            Xem chi tiết kỹ thuật
            <small>Từng lần đo, các ca sai và chi phí vận hành</small>
          </span>
          <Icon name="arrow" size={18} />
        </summary>
        <div className="ac-tech-body">
          {runs?.map((r) => <RunCard key={r.kind + r.dataset + r.engine} r={r} />)}
          {cost && <CostCard c={cost} />}
        </div>
      </details>
    </>
  );
}
