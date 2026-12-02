import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PageMeta } from "../components/PageMeta";
import { api } from "../demo/live";
import { fmt } from "./tools";
import "./tools.css";

type Camp = {
  id: number;
  name: string;
  tag: string | null;
  status: string;
  status_label: string;
  count: number;
  red: number;
  accounts: number;
  last_seen: string;
  detected_at: number | null;
  baseline_at: number | null;
};
type Detail = Camp & {
  summary: string;
  warning: string | null;
  draft_engine: string;
  entities: { kind: string; display: string; count: number }[];
  signals: [string, number][];
  timeline: {
    id: number;
    at: string;
    level: string;
    quote: string;
    synthetic: boolean;
  }[];
  audit: { at: string; actor: string; action: string }[];
};
const ACTION: Record<string, string> = {
  approve: "duyệt",
  dismiss: "bỏ qua",
  revoke: "gỡ duyệt",
};
const KIND: Record<string, string> = {
  account: "Số tài khoản",
  phone: "Số điện thoại",
  domain: "Tên miền",
  email: "Email",
};

function CampaignDetail({
  d,
  onChanged,
}: {
  d: Detail;
  onChanged: () => void;
}) {
  const [warning, setWarning] = useState(d.warning ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => setWarning(d.warning ?? ""), [d.id, d.warning]);
  const act = async (action: "approve" | "dismiss" | "revoke") => {
    setBusy(true);
    setError("");
    try {
      await api(
        `/api/campaigns/${d.id}/${action}`,
        action === "approve" ? { warning } : {},
      );
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="tool-card">
      <h2 className="tool-title">
        {d.name}{" "}
        <span className={"tool-pill " + d.status}>{d.status_label}</span>
      </h2>
      <p>
        {d.summary}{" "}
        <span className="tiny-badge">
          {d.draft_engine === "llm" ? "AI soạn nháp" : "nháp theo mẫu"}
        </span>
      </p>
      <div className="tool-stats">
        <div>
          <b>{d.count}</b>lượt hỏi
        </div>
        <div>
          <b>{d.detected_at ? "Lượt " + d.detected_at : "Chưa"}</b>Hệ thống phát
          hiện
        </div>
        <div>
          <b>{d.baseline_at ? "Lượt " + d.baseline_at : "Chưa"}</b>Luật 3 báo
          cáo cùng số TK
        </div>
      </div>
      <h3>Dấu hiệu thường gặp</h3>
      <p className="tool-badges">
        {d.signals.map(([k, n]) => (
          <span className="tiny-badge" key={k}>
            {k}: {n}
          </span>
        ))}
      </p>
      <h3>Thực thể dùng chung</h3>
      {d.entities.length ? (
        <table className="tool-table">
          <thead>
            <tr>
              <th>Loại</th>
              <th>Giá trị (đã che)</th>
              <th>Số lượt</th>
            </tr>
          </thead>
          <tbody>
            {d.entities.slice(0, 12).map((e) => (
              <tr key={e.kind + e.display}>
                <td>{KIND[e.kind] ?? e.kind}</td>
                <td>{e.display}</td>
                <td>{e.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">
          Không có số tài khoản, số điện thoại hay tên miền.
        </p>
      )}
      <h3>Dòng thời gian (mới nhất trước)</h3>
      <div className="tool-timeline">
        {d.timeline.slice(0, 40).map((t) => (
          <div key={t.id}>
            <span className={"tool-dot " + t.level} />
            <small>{fmt(t.at)}</small>
            <span>
              {t.quote}{" "}
              {t.synthetic && <span className="tiny-badge">tổng hợp</span>}
            </span>
          </div>
        ))}
      </div>
      <label className="tool-label" htmlFor="camp-warning">
        Cảnh báo gửi người dùng (sửa trước khi duyệt)
      </label>
      <textarea
        id="camp-warning"
        rows={4}
        maxLength={600}
        value={warning}
        onChange={(e) => setWarning(e.target.value)}
      />
      <div className="tool-actions">
        {d.status !== "approved" ? (
          <button
            className="button primary"
            disabled={busy}
            onClick={() => act("approve")}
          >
            Duyệt và phát cảnh báo
          </button>
        ) : (
          <button
            className="button tool-ghost"
            disabled={busy}
            onClick={() => act("revoke")}
          >
            Gỡ duyệt
          </button>
        )}
        {d.status !== "dismissed" && (
          <button
            className="button tool-ghost"
            disabled={busy}
            onClick={() => act("dismiss")}
          >
            Bỏ qua
          </button>
        )}
      </div>
      {error && (
        <p className="tool-error" role="alert">
          {error}
        </p>
      )}
      <h3>Nhật ký duyệt</h3>
      {d.audit.length ? (
        <ul className="tool-list">
          {d.audit.map((a, i) => (
            <li key={i}>
              {fmt(a.at)} · {a.actor.startsWith("g-") ? "bạn" : a.actor} ·{" "}
              {ACTION[a.action] ?? a.action}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Chưa có thao tác.</p>
      )}
    </article>
  );
}

export default function Campaigns() {
  const [params, setParams] = useSearchParams();
  const id = Number(params.get("id")) || null;
  const [list, setList] = useState<Camp[] | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  // Trên điện thoại danh sách nằm trên chi tiết: chọn xong thì cuộn xuống chi tiết.
  useEffect(() => {
    if (detail && window.innerWidth < 860)
      detailRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [detail?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(async () => {
    setError("");
    try {
      setList(await api<Camp[]>("/api/campaigns"));
      setDetail(id ? await api<Detail>(`/api/campaigns/${id}`) : null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const reset = async () => {
    try {
      await api("/api/reset", {});
      setParams({});
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <>
      <PageMeta
        title="Bàn chiến dịch"
        description="Bàn làm việc của chuyên viên rủi ro: các lượt kiểm tra giống nhau được gom thành chiến dịch, chuyên viên duyệt rồi mới cảnh báo hàng loạt."
      />
      <section className="container page-head tool-head">
        <p className="eyebrow">BÀN CHIẾN DỊCH · CHẠY THẬT</p>
        <h1>Gom tin lừa đảo thành chiến dịch, người duyệt rồi mới cảnh báo.</h1>
        <p>
          Bàn làm việc của chuyên viên rủi ro. Phần lớn dữ liệu ở đây là dữ liệu
          tổng hợp để minh họa; lượt bạn vừa{" "}
          <Link className="inline-link" to="/kiem-tra">
            kiểm tra
          </Link>{" "}
          cũng được gom vào. Dữ liệu là của riêng trình duyệt này.
        </p>
      </section>
      <section className="container">
        <div className="tool-toolbar">
          <button className="button tool-ghost" onClick={reset}>
            Đặt lại dữ liệu mẫu
          </button>
        </div>
        {error && (
          <p className="tool-error" role="alert">
            {error}
          </p>
        )}
        <div className="tool-desk">
          <div className="tool-camps">
            {list === null && !error && <p className="muted">Đang tải...</p>}
            {list?.length === 0 && <p className="muted">Chưa có chiến dịch.</p>}
            {list?.map((c) => (
              <button
                key={c.id}
                className={"tool-camp" + (c.id === id ? " is-active" : "")}
                aria-pressed={c.id === id}
                onClick={() => setParams({ id: String(c.id) })}
              >
                <span className="tool-camp-title">
                  {c.name}{" "}
                  <span className={"tool-pill " + c.status}>
                    {c.status_label}
                  </span>
                </span>
                {c.tag && <small>Nhận diện: {c.tag}</small>}
                <small>
                  {c.count} lượt · {c.accounts} số tài khoản · {c.red} lượt Đỏ ·
                  gần nhất {fmt(c.last_seen)}
                </small>
                <small>
                  Phát hiện ở lượt {c.detected_at ?? "chưa"} · Luật 3 báo cáo
                  cùng số TK:{" "}
                  {c.baseline_at ? "lượt " + c.baseline_at : "chưa kích hoạt"}
                </small>
              </button>
            ))}
          </div>
          {detail ? (
            <div ref={detailRef}>
              <CampaignDetail d={detail} onChanged={load} />
            </div>
          ) : (
            <div className="tool-card tool-empty">
              <p>Chọn một chiến dịch để xem.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
