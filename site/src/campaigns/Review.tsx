import { useState } from "react";
import { api } from "../demo/live";
import type { Detail } from "./types";

const ACTION: Record<string, string> = { approve: "duyệt", dismiss: "bỏ qua", revoke: "gỡ duyệt" };
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Phần cho chuyên viên rủi ro: sửa cảnh báo nháp, duyệt thì mới phát hàng loạt. Người duyệt là tài khoản đang đăng nhập. */
export function Review({ d, accounts, onChanged }: { d: Detail; accounts: number; onChanged: () => void }) {
  const [warning, setWarning] = useState(d.warning ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (action: "approve" | "dismiss" | "revoke") => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/campaigns/${d.id}/${action}`, action === "approve" ? { warning } : {});
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <details className="cp-review">
      <summary>Chuyên viên duyệt</summary>
      <p className="cp-small ui-muted">
        Hệ thống phát hiện ở lượt {d.detected_at ?? "chưa"} · Luật cũ (3 báo cáo cùng số tài khoản):{" "}
        {d.baseline_at ? "lượt " + d.baseline_at : "chưa kích hoạt"} · {accounts} số tài khoản ·{" "}
        {d.draft_engine === "llm" ? "AI soạn nháp" : "nháp theo mẫu"}
      </p>
      <label className="cp-small" htmlFor={`cp-w-${d.id}`}>
        Cảnh báo gửi người dùng (sửa trước khi duyệt)
      </label>
      <textarea
        id={`cp-w-${d.id}`}
        rows={4}
        maxLength={600}
        value={warning}
        onChange={(e) => setWarning(e.target.value)}
        disabled={d.status === "approved"}
      />
      <div className="ui-actions">
        {d.status === "approved" ? (
          <button type="button" className="shell-btn" disabled={busy} onClick={() => act("revoke")}>
            Gỡ duyệt
          </button>
        ) : (
          <button type="button" className="shell-btn primary" disabled={busy} onClick={() => act("approve")}>
            Duyệt và phát cảnh báo
          </button>
        )}
        <button type="button" className="shell-btn" disabled={busy} onClick={() => act("dismiss")}>
          Bỏ qua
        </button>
      </div>
      {error && (
        <p className="ui-err" role="alert">
          {error}
        </p>
      )}
      {d.audit.length > 0 && (
        <ul className="cp-audit cp-small ui-muted">
          {d.audit.map((a, i) => (
            <li key={i}>
              {fmt(a.at)} · {a.actor} · {ACTION[a.action] ?? a.action}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
