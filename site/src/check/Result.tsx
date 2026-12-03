import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import { ENGINE, FALLBACK, HOLDER, LEVEL, highlight, vnd } from "../pages/tools";
import { LEVEL_TAG } from "../history/useHistory";
import "../pages/tools.css";

export type Step = { step: string; by: string; detail: string; ms: number; cost_usd: number };
export type CheckResult = {
  level: "red" | "yellow" | "white";
  reasons: string[];
  note: string | null;
  signals: { label: string; quote: string }[];
  scenario: { name: string; summary: string; strength: string } | null;
  recipient: { bank: string; account_masked: string; holder_type: string; note: string; source: string } | null;
  qr: { crc_ok: boolean } | null;
  qr_error: string | null;
  campaign: { name: string; warning: string } | null;
  actions: string[];
  masked_text: string | null;
  engine: string;
  fallback_reason: string | null;
  latency_ms: number;
  campaign_id: number | null;
  trace?: Step[];
};

export function Trace({ steps, rate }: { steps: Step[]; rate: number }) {
  const total = steps.reduce((a, t) => a + t.cost_usd, 0);
  return (
    <div className="tool-trace">
      <p className="qc-h">Lượt kiểm tra này chạy qua đâu</p>
      {steps.map((t, i) => (
        <div className="pipeline-row" key={i}>
          <span className="pipeline-number">{String(i + 1).padStart(2, "0")}</span>
          <div>
            <h4>
              {t.step} <span className="tiny-badge">{t.by}</span>
            </h4>
            <p>{t.detail}</p>
            <small className="muted">
              {t.ms} ms · {vnd(t.cost_usd, rate)}
            </small>
          </div>
        </div>
      ))}
      <p className="tool-note">
        Tổng chi phí lượt này: {vnd(total, rate)} ({total.toFixed(6)} USD). Chỉ bước AI tốn tiền; các
        bước khác chạy bằng luật trên máy chủ.
      </p>
    </div>
  );
}

function CampaignLink({ r }: { r: CheckResult }) {
  if (!r.campaign_id) return null;
  const to = `/chien-dich?id=${r.campaign_id}`;
  if (!r.campaign)
    return (
      <Link className="shell-link" to={to}>
        Tin này đã được gom vào chiến dịch #{r.campaign_id}, xem chiến dịch →
      </Link>
    );
  return (
    <Link className="qc-camp" to={to}>
      <span>
        <b>Chiêu này đang lan truyền: {r.campaign.name}</b>
        <small>{r.campaign.warning}</small>
      </span>
      <span className="qc-camp-go">Xem cảnh báo chiến dịch #{r.campaign_id} →</span>
    </Link>
  );
}

function QrFacts({ r }: { r: CheckResult }) {
  const rc = r.recipient;
  return (
    <>
      {rc && (
        <p className="qc-fact">
          <b>Người nhận trong mã QR:</b> {rc.bank} {rc.account_masked}, {HOLDER[rc.holder_type] ?? rc.holder_type}.{" "}
          {rc.note} {rc.source === "sample" && <span className="tiny-badge">dữ liệu mẫu</span>}
        </p>
      )}
      {r.qr_error && <p className="tool-error">{r.qr_error}</p>}
      {r.qr && !r.qr.crc_ok && (
        <p className="tool-error">Mã QR có dấu hiệu đã bị sửa sau khi tạo. Đừng chuyển tiền theo mã này.</p>
      )}
    </>
  );
}

function TechDetails({ r, rate }: { r: CheckResult; rate: number }) {
  return (
    <details className="qc-tech">
      <summary>Xem chi tiết kỹ thuật</summary>
      <p className="tool-meta">
        <span className="tiny-badge">{ENGINE[r.engine] ?? r.engine}</span>
        {r.fallback_reason && <span>{FALLBACK[r.fallback_reason] ?? r.fallback_reason}</span>}
        <span>{r.latency_ms} ms</span>
      </p>
      {r.signals.length > 0 && (
        <div className="qc-signals">
          {r.signals.map((s, i) => (
            <div className="tool-signal" key={i}>
              <b>{s.label}</b>
              <q>{s.quote}</q>
            </div>
          ))}
        </div>
      )}
      {r.masked_text && (
        <p className="tool-msg">{highlight(r.masked_text, r.signals.map((s) => s.quote))}</p>
      )}
      {r.trace && <Trace steps={r.trace} rate={rate} />}
    </details>
  );
}

export function Result({ r, rate, saved }: { r: CheckResult; rate: number; saved: boolean }) {
  return (
    <article className="qc-result shell-pop" aria-labelledby="qc-verdict">
      <div className={"qc-verdict " + r.level}>
        <Icon name={r.level === "white" ? "shield" : "warning"} size={30} />
        <div>
          <small>{LEVEL_TAG[r.level]}</small>
          <strong id="qc-verdict">{LEVEL[r.level]}</strong>
        </div>
      </div>
      {r.scenario && (
        <p>
          Giống hình thức lừa đảo: <b>{r.scenario.name}</b>
        </p>
      )}
      <h3 className="qc-h">Vì sao</h3>
      {r.reasons.length ? (
        <ul className="qc-dots">
          {r.reasons.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        r.note && <p>{r.note}</p>
      )}
      <QrFacts r={r} />
      <h3 className="qc-h">Bạn nên làm gì</h3>
      <ol className="qc-steps">
        {r.actions.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      <CampaignLink r={r} />
      {saved && (
        <p className="qc-saved">
          <Icon name="check" size={16} />
          Đã lưu vào Kiểm tra gần đây (chỉ bản tóm tắt đã che số)
        </p>
      )}
      <TechDetails r={r} rate={rate} />
    </article>
  );
}
