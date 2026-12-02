import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Icon } from "../components/Icon";
import { useRate } from "../pages/tools";
import { Result } from "./Result";
import { useQuickCheck } from "./useQuickCheck";
import "../ui/ui.css";
import "./quickcheck.css";

type QC = ReturnType<typeof useQuickCheck>;

const LEGEND = [
  ["red", "Đỏ", "Dừng lại, gần như chắc chắn lừa đảo"],
  ["yellow", "Vàng", "Cẩn thận, có dấu hiệu đáng ngờ"],
  ["white", "Trắng", "Chưa thấy dấu hiệu lừa đảo"],
] as const;

function Placeholder() {
  return (
    <div className="qc-placeholder">
      <Icon name="shield" size={30} />
      <p>Kết quả hiện ở đây, kèm lý do và việc bạn nên làm. Có ba mức:</p>
      <ul className="qc-legend">
        {LEGEND.map(([k, short, text]) => (
          <li key={k}>
            <span className={"ui-lv " + k}>{short}</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function QrField({ qc }: { qc: QC }) {
  return (
    <details className="qc-qr" open={!!qc.qr || undefined}>
      <summary>Có mã QR chuyển khoản kèm theo?</summary>
      <label className="shell-btn sm qc-file">
        <Icon name="qr" size={18} />
        Tải ảnh mã QR
        <input type="file" accept="image/*" onChange={(e) => qc.onFile(e.target.files?.[0])} />
      </label>
      <label className="qc-label">
        Hoặc dán chuỗi mã QR
        <input maxLength={512} value={qc.qr} onChange={(e) => qc.setQr(e.target.value)} placeholder="000201010212..." />
      </label>
      {qc.qrMsg && <p className="qc-note">{qc.qrMsg}</p>}
    </details>
  );
}

function Samples({ qc }: { qc: QC }) {
  if (!qc.samples.length) return null;
  return (
    <div className="qc-samples">
      <p className="qc-label">Chưa có tin? Thử một tin mẫu</p>
      <div className="qc-chips">
        {qc.samples.map((s) => (
          <button key={s.id} type="button" className="qc-chip" onClick={() => qc.pick(s)}>
            {s.title}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Ô kiểm tra nhanh dùng chung cho Tổng quan và Kiểm tra tin. */
export function QuickCheck({ title }: { title: string }) {
  const qc = useQuickCheck();
  const rate = useRate();
  const input = useRef<HTMLTextAreaElement>(null);
  const out = useRef<HTMLDivElement>(null);
  const loc = useLocation();

  useEffect(() => {
    if (loc.hash !== "#check") return;
    input.current?.focus({ preventScroll: true });
    input.current?.closest("section")?.scrollIntoView?.({ block: "start" });
  }, [loc.hash, loc.key]);

  const go = async () => {
    await qc.go();
    requestAnimationFrame(() => out.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }));
  };

  return (
    <section className="qc-hero" id="check" aria-labelledby="qc-title">
      <div className="qc-in">
        <h2 id="qc-title">{title}</h2>
        <p className="qc-lede">
          Dán tin nhắn hoặc tải ảnh mã QR bạn nhận được. Số điện thoại và số tài khoản được che trước khi kiểm tra.
        </p>
        <div className="qc-field">
          <label className="qc-label" htmlFor="check-text">
            Tin nhắn bạn nhận được
          </label>
          <textarea
            id="check-text"
            ref={input}
            rows={6}
            maxLength={4000}
            value={qc.text}
            onChange={(e) => qc.setText(e.target.value)}
            placeholder="Ví dụ: Tôi là cán bộ điều tra, tài khoản của anh/chị liên quan đến một vụ án..."
          />
        </div>
        <QrField qc={qc} />
        <div className="qc-go">
          <button className="shell-btn primary lg" type="button" onClick={go} disabled={qc.busy || (!qc.text.trim() && !qc.qr.trim())}>
            {qc.busy ? "Đang kiểm tra..." : "Kiểm tra giúp tôi"} <Icon name="arrow" size={18} />
          </button>
        </div>
        {qc.error && (
          <p className="qc-err" role="alert">
            {qc.error}
          </p>
        )}
        <Samples qc={qc} />
      </div>
      <div className="qc-out" ref={out} aria-live="polite">
        {qc.result ? <Result r={qc.result} rate={rate} saved={qc.saved} /> : <Placeholder />}
      </div>
    </section>
  );
}
