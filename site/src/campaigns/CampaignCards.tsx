import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Icon } from "../components/Icon";
import { api } from "../demo/live";
import { Segmented } from "../ui/Segmented";
import { Review } from "./Review";
import { isConfirmed, statusText, timeAgo, visibleFirst, type Camp, type Detail } from "./types";
import "../ui/ui.css";
import "./campaigns.css";

type Card = Camp & { warning: string | null; said: string | null; detail: Detail | null };

const TODO = [
  "Không chuyển tiền và không bấm đường dẫn trong tin giống như vậy.",
  "Tự gọi tổng đài chính thức bạn tra được để hỏi lại, không dùng số trong tin.",
  "Không đọc mã OTP hay mật khẩu cho bất kỳ ai, kể cả người xưng là nhân viên.",
];

// Lấy cảnh báo (chỉ chiến dịch đã xác nhận mới có) và câu trích mới nhất (đã che số) của từng chiến dịch.
async function loadCards(): Promise<Card[]> {
  const list = visibleFirst(await api<Camp[]>("/api/campaigns"));
  return Promise.all(
    list.map(async (c) => {
      const d = await api<Detail>(`/api/campaigns/${c.id}`).catch(() => null);
      return { ...c, warning: d?.warning ?? null, said: d?.timeline[0]?.quote ?? null, detail: d };
    }),
  );
}

function CampaignCard({ c, focus, reload }: { c: Card; focus: boolean; reload: () => void }) {
  return (
    <article className={"cp-card" + (focus ? " is-focus" : "")} id={`cd-${c.id}`} aria-labelledby={`cd-t-${c.id}`}>
      <div className="cp-top">
        <span className={"cp-tag" + (isConfirmed(c) ? " is-confirmed" : "")}>
          <i aria-hidden="true" /> {statusText(c)}
        </span>
        <span className="ui-muted cp-small">#{c.id}</span>
      </div>
      <h3 id={`cd-t-${c.id}`}>{c.name}</h3>
      {c.said && (
        <p className="cp-said">
          <span>Kẻ gian thường nói</span>“{c.said}”
        </p>
      )}
      {c.warning ? (
        <p className="cp-warn">{c.warning}</p>
      ) : (
        <p className="cp-warn ui-muted">Đang gom thêm tin báo giống nhau để xác nhận. Cứ cẩn thận như với chiêu đã xác nhận.</p>
      )}
      <p className="cp-stats">
        <span>
          <b className="ui-num">{c.count}</b> tin báo
        </span>
        <span>Lần gần nhất: {timeAgo(c.last_seen)}</span>
      </p>
      <div className="cp-todo">
        <h4>Bạn nên làm gì</h4>
        <ul>
          {TODO.map((t) => (
            <li key={t}>
              <Icon name="check" size={16} />
              {t}
            </li>
          ))}
        </ul>
      </div>
      {c.detail && <Review key={c.detail.status} d={c.detail} accounts={c.accounts} onChanged={reload} />}
    </article>
  );
}

/** Các chiêu lừa đang theo dõi hoặc đã xác nhận, viết bằng lời dễ hiểu. */
export function CampaignCards() {
  const [q, setQ] = useSearchParams();
  const view = q.get("xem") === "list" ? "list" : "grid";
  const focusId = Number(q.get("id")) || null;
  const [cards, setCards] = useState<Card[] | null>(null);
  const [error, setError] = useState("");

  const reload = () => {
    setError("");
    loadCards().then(setCards, (e: Error) => setError(e.message));
  };
  useEffect(reload, []);
  useEffect(() => {
    if (cards && focusId) document.getElementById(`cd-${focusId}`)?.scrollIntoView?.({ block: "start" });
  }, [cards, focusId]);

  const setView = (v: string) =>
    setQ((p) => {
      const n = new URLSearchParams(p);
      if (v === "grid") n.delete("xem");
      else n.set("xem", v);
      return n;
    }, { replace: true, preventScrollReset: true });
  const missing = focusId && cards && !cards.some((c) => c.id === focusId);

  return (
    <section className="cp" aria-labelledby="cp-h">
      <div className="cp-head">
        <div>
          <h2 id="cp-h" className="ui-h-md">Chiêu lừa đang lan truyền</h2>
          <p className="ui-muted">
            Gom từ nhiều tin báo giống nhau. "Đã xác nhận" là chiêu đã có đủ bằng chứng, "Đang theo dõi" là chiêu đang gom
            thêm tin báo. Nếu bạn nhận được tin tương tự, đừng làm theo.
          </p>
        </div>
        <Segmented label="Kiểu hiển thị" value={view} onChange={setView}
          options={[
            { value: "grid", label: <Icon name="overview" size={18} />, title: "Lưới" },
            { value: "list", label: <Icon name="rows" size={18} />, title: "Danh sách" },
          ]} />
      </div>
      {error && <p className="ui-err" role="alert">{error}</p>}
      {missing && (
        <p className="ui-empty">
          Chiến dịch #{focusId} không còn được theo dõi. Nếu bạn vẫn lo, hãy làm theo các bước an toàn ở thẻ bất kỳ bên dưới.
        </p>
      )}
      {cards === null && !error && <p className="ui-muted">Đang tải...</p>}
      {cards?.length === 0 && (
        <div className="ui-card">
          <p className="ui-muted">
            Hiện chưa có chiêu lừa nào đang lan truyền. Khi nhiều người báo cùng một kiểu tin, chiêu đó sẽ hiện ở đây.
          </p>
        </div>
      )}
      {!!cards?.length && (
        <div className={"cp-grid" + (view === "list" ? " is-list" : "")}>
          {cards.map((c) => (
            <CampaignCard key={c.id} c={c} focus={c.id === focusId} reload={reload} />
          ))}
        </div>
      )}
    </section>
  );
}
