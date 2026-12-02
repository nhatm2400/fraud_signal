import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { Icon } from "../components/Icon";
import { api } from "../demo/live";
import {
  HOLDER,
  LEVEL,
  ENGINE,
  FALLBACK,
  highlight,
  vnd,
  useRate,
} from "./tools";
import "./tools.css";

type Sample = { id: string; title: string; text: string; qr: string };
type Step = {
  step: string;
  by: string;
  detail: string;
  ms: number;
  cost_usd: number;
};
export type CheckResult = {
  level: "red" | "yellow" | "white";
  reasons: string[];
  note: string | null;
  signals: { label: string; quote: string }[];
  scenario: { name: string; summary: string; strength: string } | null;
  recipient: {
    bank: string;
    account_masked: string;
    holder_type: string;
    note: string;
    source: string;
  } | null;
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

declare global {
  interface Window {
    jsQR?: (
      d: Uint8ClampedArray,
      w: number,
      h: number,
    ) => { data: string } | null;
  }
}

// Giải mã ảnh QR ngay trên trình duyệt, chỉ gửi chuỗi QR lên máy chủ. Thư viện chỉ tải khi cần.
function loadJsQR(): Promise<void> {
  if (window.jsQR) return Promise.resolve();
  return new Promise((ok, fail) => {
    const s = document.createElement("script");
    s.src = "/vendor/jsQR.js";
    s.onload = () => ok();
    s.onerror = () => fail(new Error("Không tải được bộ đọc QR"));
    document.head.appendChild(s);
  });
}
async function readQr(file: File): Promise<string | null> {
  await loadJsQR();
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * scale;
    c.height = img.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return (
      window.jsQR!(
        ctx.getImageData(0, 0, c.width, c.height).data,
        c.width,
        c.height,
      )?.data ?? null
    );
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

export function Trace({ steps, rate }: { steps: Step[]; rate: number }) {
  const total = steps.reduce((a, t) => a + t.cost_usd, 0);
  return (
    <details className="tool-trace" open>
      <summary>Hậu trường: lượt kiểm tra này chạy qua đâu</summary>
      {steps.map((t, i) => (
        <div className="pipeline-row" key={i}>
          <span className="pipeline-number">
            {String(i + 1).padStart(2, "0")}
          </span>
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
        Tổng chi phí lượt này: {vnd(total, rate)} ({total.toFixed(6)} USD). Chỉ
        bước AI tốn tiền; các bước khác chạy bằng luật trên máy chủ.
      </p>
    </details>
  );
}

function Result({ r, rate }: { r: CheckResult; rate: number }) {
  const rc = r.recipient;
  return (
    <article className="tool-card tool-result" aria-live="polite">
      <div className={"decision-result " + r.level}>
        <Icon name="shield" size={21} />
        <div>
          <small>KẾT QUẢ</small>
          <strong>{LEVEL[r.level]}</strong>
        </div>
      </div>
      {r.reasons.length ? (
        <ul className="tool-list">
          {r.reasons.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        r.note && <p>{r.note}</p>
      )}
      {r.campaign && (
        <div className="tool-banner">
          <b>Chiến dịch đã được chuyên viên xác nhận: {r.campaign.name}</b>
          <p>{r.campaign.warning}</p>
        </div>
      )}
      {r.scenario && (
        <>
          <h3>
            Giống kịch bản: {r.scenario.name}{" "}
            <span className="tiny-badge">
              {r.scenario.strength === "strong" ? "khớp rõ" : "khớp một phần"}
            </span>
          </h3>
          <p className="muted">{r.scenario.summary}</p>
        </>
      )}
      {rc && (
        <>
          <h3>Người nhận trong mã QR</h3>
          <p>
            {rc.bank} {rc.account_masked},{" "}
            {HOLDER[rc.holder_type] ?? rc.holder_type}. {rc.note}{" "}
            {rc.source === "sample" && (
              <span className="tiny-badge">dữ liệu mẫu</span>
            )}
          </p>
        </>
      )}
      {r.qr_error && <p className="tool-error">{r.qr_error}</p>}
      {r.qr && !r.qr.crc_ok && (
        <p className="tool-error">
          Mã QR sai mã kiểm tra (CRC): có thể đã bị sửa sau khi tạo.
        </p>
      )}
      {r.signals.length > 0 && (
        <>
          <h3>Dấu hiệu tìm thấy</h3>
          {r.signals.map((s, i) => (
            <div className="tool-signal" key={i}>
              <b>{s.label}</b>
              <q>{s.quote}</q>
            </div>
          ))}
        </>
      )}
      {r.masked_text && (
        <>
          <h3>Tin nhắn (đã che số)</h3>
          <p className="tool-msg">
            {highlight(
              r.masked_text,
              r.signals.map((s) => s.quote),
            )}
          </p>
        </>
      )}
      <h3>Việc nên làm</h3>
      <ul className="tool-list">
        {r.actions.map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ul>
      <p className="tool-meta">
        <span className="tiny-badge">{ENGINE[r.engine] ?? r.engine}</span>
        {r.fallback_reason && (
          <span>{FALLBACK[r.fallback_reason] ?? r.fallback_reason}</span>
        )}
        <span>{r.latency_ms} ms</span>
        {r.campaign_id && (
          <Link className="inline-link" to={`/chien-dich?id=${r.campaign_id}`}>
            Đã gom vào chiến dịch #{r.campaign_id}, xem trên Bàn chiến dịch
          </Link>
        )}
      </p>
      {r.trace && <Trace steps={r.trace} rate={rate} />}
    </article>
  );
}

export default function Check() {
  const [samples, setSamples] = useState<Sample[]>([]);
  const [text, setText] = useState("");
  const [qr, setQr] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [qrMsg, setQrMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const rate = useRate();
  const out = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Sample[]>("/api/samples").then(setSamples, (e: Error) =>
      setError(e.message),
    );
  }, []);

  const pick = (s: Sample) => {
    setText(s.text);
    setQr(s.qr || "");
    setQrOpen(!!s.qr);
    setQrMsg(s.qr ? "Đã điền mã QR mẫu." : "");
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      const code = await readQr(f);
      if (code) setQr(code);
      setQrMsg(
        code
          ? "Đã đọc được mã QR."
          : "Không đọc được mã QR từ ảnh này. Thử ảnh rõ hơn hoặc dán chuỗi QR.",
      );
    } catch (e) {
      setQrMsg((e as Error).message);
    }
  };
  const go = async () => {
    setBusy(true);
    setError("");
    try {
      setResult(await api<CheckResult>("/api/check", { text, qr }));
      requestAnimationFrame(() =>
        out.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }),
      );
    } catch (e) {
      setResult(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageMeta
        title="Kiểm tra tin"
        description="Dán tin nhắn hoặc mã QR bạn nhận được. FraudSignal che số rồi cho AI đọc, trả mức Dừng lại, Cẩn thận hoặc Chưa thấy dấu hiệu."
      />
      <section className="container page-head tool-head">
        <p className="eyebrow">KIỂM TRA TIN · CHẠY THẬT</p>
        <h1>Bạn sắp chuyển tiền? Kiểm tra trước đã.</h1>
        <p>
          Dán tin nhắn bạn nhận được. Số điện thoại và số tài khoản được che
          trước khi gửi cho AI. Mỗi lượt kiểm tra được gom vào Bàn chiến dịch
          của riêng trình duyệt này.
        </p>
      </section>
      <section className="container tool-grid">
        <div className="tool-card">
          <p className="tool-label">Kịch bản mẫu</p>
          <div className="tool-chips">
            {samples.map((s) => (
              <button
                key={s.id}
                type="button"
                className="tool-chip"
                onClick={() => pick(s)}
              >
                {s.title}
              </button>
            ))}
          </div>
          <label className="tool-label" htmlFor="check-text">
            Tin nhắn
          </label>
          <textarea
            id="check-text"
            rows={7}
            maxLength={4000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ví dụ: Tôi là cán bộ điều tra..."
          />
          <details
            open={qrOpen}
            onToggle={(e) => setQrOpen((e.target as HTMLDetailsElement).open)}
          >
            <summary>Có mã QR chuyển khoản kèm theo?</summary>
            <label className="tool-label">
              Ảnh mã QR{" "}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => onFile(e.target.files?.[0])}
              />
            </label>
            <label className="tool-label">
              Hoặc chuỗi mã QR
              <input
                maxLength={512}
                value={qr}
                onChange={(e) => setQr(e.target.value)}
                placeholder="000201010212..."
              />
            </label>
            {qrMsg && <p className="tool-note">{qrMsg}</p>}
          </details>
          <button
            className="button primary"
            type="button"
            onClick={go}
            disabled={busy}
          >
            {busy ? "Đang kiểm tra..." : "Kiểm tra giúp tôi"}{" "}
            <Icon name="arrow" />
          </button>
          {error && (
            <p className="tool-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div ref={out}>
          {result ? (
            <Result r={result} rate={rate} />
          ) : (
            <div className="tool-card tool-empty">
              <Icon name="activity" size={28} />
              <p>
                Chọn một kịch bản mẫu hoặc dán tin của bạn, kết quả và bảng Hậu
                trường hiện ở đây.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
