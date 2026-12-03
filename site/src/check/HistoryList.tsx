import { useEffect, useRef, useState, type RefObject } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Icon } from "../components/Icon";
import { LEVEL } from "../pages/tools";
import { clearHistory, type HistoryEntry, type Level } from "../history/store";
import { LEVEL_SHORT, LEVEL_TAG, daysAgo, useHistory, whenLabel } from "../history/useHistory";
import { Segmented } from "../ui/Segmented";
import { HistoryCard, HistoryRow, NO_SCENARIO } from "./HistoryRow";

type LevelFilter = "all" | Level;
type DateFilter = "all" | "today" | "7d";
type View = "grid" | "list";
const LEVELS: Level[] = ["red", "yellow", "white"];

// Bộ lọc nằm trên URL để gửi link hoặc tải lại trang vẫn giữ nguyên.
function useFilters() {
  const [q, setQ] = useSearchParams();
  const pick = <T extends string>(k: string, ok: readonly T[], d: T): T =>
    ok.includes(q.get(k) as T) ? (q.get(k) as T) : d;
  const set = (k: string, v: string, d: string) =>
    setQ(
      (prev) => {
        const n = new URLSearchParams(prev);
        if (v === d) n.delete(k);
        else n.set(k, v);
        return n;
      },
      { replace: true, preventScrollReset: true },
    );
  return {
    level: pick<LevelFilter>("muc", ["all", ...LEVELS], "all"),
    date: pick<DateFilter>("ngay", ["all", "today", "7d"], "all"),
    view: pick<View>("xem", ["grid", "list"], "grid"),
    open: q.get("mo"),
    search: q.toString(),
    set,
  };
}

const ACTIONS: Record<Level, string[]> = {
  red: [
    "Không chuyển tiền, không bấm vào đường dẫn trong tin.",
    "Gọi lại qua số bạn tự tra, không dùng số trong tin.",
    "Không đọc mã OTP cho bất kỳ ai.",
  ],
  yellow: [
    "Chưa làm theo tin vội, tự kiểm tra trong ứng dụng chính thức.",
    "Không nhập thông tin thẻ, ví qua đường dẫn trong tin.",
  ],
  white: ["Bạn có thể yên tâm với tin này.", "Nếu sau đó có ai hỏi tiền hay mã OTP, hãy kiểm tra lại."],
};

function Reopen({ e, onClose }: { e: HistoryEntry; onClose: () => void }) {
  return (
    <div className="hs-reopen shell-pop" aria-live="polite">
      <div className="hs-ro-head">
        <p>Xem lại lượt kiểm tra · {whenLabel(e.at)}</p>
        <button type="button" className="shell-icon-btn" aria-label="Đóng phần xem lại" onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className={"qc-verdict " + e.level}>
        <div>
          <small>{LEVEL_TAG[e.level]}</small>
          <strong>{LEVEL[e.level]}</strong>
        </div>
      </div>
      <p className="hs-quote">“{e.preview}”</p>
      <p className="hs-meta">
        Giống hình thức: <b>{e.scenario ?? NO_SCENARIO}</b>
      </p>
      <h3 className="qc-h">Bạn nên làm gì</h3>
      <ol className="qc-steps">
        {ACTIONS[e.level].map((a) => (
          <li key={a}>{a}</li>
        ))}
      </ol>
      {e.campaign_id && (
        <Link className="shell-link" to={`/chien-dich?id=${e.campaign_id}`}>
          Tin này thuộc chiến dịch #{e.campaign_id}, xem cảnh báo →
        </Link>
      )}
      <p className="hs-meta">Chỉ lưu bản tóm tắt đã che số trên máy này, không lưu nguyên tin hay ảnh mã QR.</p>
    </div>
  );
}

function ClearConfirm({ n, onCancel, onClear }: { n: number; onCancel: () => void; onClear: () => void }) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => keep.current?.focus(), []);
  return (
    <div className="ui-confirm shell-pop" role="alertdialog" aria-labelledby="cf-t" aria-describedby="cf-d">
      <p id="cf-t">
        <b>Xóa toàn bộ lịch sử?</b>
      </p>
      <p id="cf-d">
        Sẽ xóa {n} lượt kiểm tra đã lưu trên máy này. Không thể hoàn tác. Chiến dịch và số liệu chung không bị ảnh
        hưởng.
      </p>
      <div className="ui-actions">
        <button type="button" className="shell-btn" ref={keep} onClick={onCancel}>
          Giữ lại
        </button>
        <button type="button" className="shell-btn danger-solid" onClick={onClear}>
          Xóa lịch sử
        </button>
      </div>
    </div>
  );
}

type F = ReturnType<typeof useFilters>;

function Toolbar({ f, inDate }: { f: F; inDate: HistoryEntry[] }) {
  const count = (k: LevelFilter) => (k === "all" ? inDate.length : inDate.filter((e) => e.level === k).length);
  const levelOpt = (k: LevelFilter) => ({
    value: k,
    label: (
      <>
        {k !== "all" && <i className={"ui-dot " + k} aria-hidden="true" />}
        {k === "all" ? "Tất cả" : LEVEL_SHORT[k]}
        <span className="hs-cnt">{count(k)}</span>
      </>
    ),
  });
  return (
    <div className="hs-toolbar">
      <Segmented label="Lọc theo mức" value={f.level} onChange={(v) => f.set("muc", v, "all")}
        options={(["all", ...LEVELS] as LevelFilter[]).map(levelOpt)} />
      <Segmented label="Lọc theo ngày" value={f.date} onChange={(v) => f.set("ngay", v, "all")}
        options={[{ value: "today", label: "Hôm nay" }, { value: "7d", label: "7 ngày" }, { value: "all", label: "Tất cả" }]} />
      <span className="hs-grow" />
      <Segmented label="Kiểu hiển thị" value={f.view} onChange={(v) => f.set("xem", v, "grid")}
        options={[
          { value: "grid", label: <Icon name="overview" size={18} />, title: "Lưới" },
          { value: "list", label: <Icon name="rows" size={18} />, title: "Danh sách" },
        ]} />
    </div>
  );
}

function Items({ list, f }: { list: HistoryEntry[]; f: F }) {
  const href = (id: string) => {
    const q = new URLSearchParams(f.search);
    q.set("mo", id);
    return `?${q}`;
  };
  if (f.view === "list")
    return (
      <ul className="hs-rows">
        {list.map((e) => (
          <li key={e.id}>
            <HistoryRow e={e} to={href(e.id)} />
          </li>
        ))}
      </ul>
    );
  return (
    <ul className="hs-grid">
      {list.map((e) => (
        <li key={e.id}>
          <HistoryCard e={e} to={href(e.id)} />
        </li>
      ))}
    </ul>
  );
}

function useScrollToAnchor(ref: RefObject<HTMLElement | null>, open: string | null) {
  const loc = useLocation();
  useEffect(() => {
    if (loc.hash === "#lich-su") ref.current?.scrollIntoView?.({ block: "start" });
  }, [loc.hash, loc.key, open, ref]);
}

/** Lịch sử kiểm tra trên máy này, có lọc theo mức, theo ngày và đổi lưới/danh sách. */
export function HistoryList() {
  const { user, entries } = useHistory();
  const f = useFilters();
  const [asking, setAsking] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useScrollToAnchor(ref, f.open);
  const now = Date.now();
  const inDate = entries.filter((e) => f.date === "all" || daysAgo(e.at, now) <= (f.date === "today" ? 0 : 6));
  const list = inDate.filter((e) => f.level === "all" || e.level === f.level);
  const opened = entries.find((e) => e.id === f.open);
  const clear = () => {
    if (user) clearHistory(user);
    setAsking(false);
    f.set("mo", "", "");
  };

  return (
    <section className="ui-card hs" id="lich-su" ref={ref} aria-labelledby="h-hist">
      <div className="ui-card-head">
        <div>
          <h2 id="h-hist" className="ui-h-md">Lịch sử kiểm tra</h2>
          <p className="hs-meta">{entries.length} lượt đã lưu trên máy này · giữ tối đa 50 lượt mới nhất</p>
        </div>
        <button type="button" className="shell-btn ghost danger" onClick={() => setAsking(true)} disabled={!entries.length}>
          <Icon name="trash" size={18} /> Xóa lịch sử
        </button>
      </div>
      {asking && <ClearConfirm n={entries.length} onCancel={() => setAsking(false)} onClear={clear} />}
      <Toolbar f={f} inDate={inDate} />
      {opened && <Reopen e={opened} onClose={() => f.set("mo", "", "")} />}
      {list.length ? (
        <Items list={list} f={f} />
      ) : (
        <div className="ui-empty">
          <Icon name="message" size={22} />
          <p>
            {entries.length
              ? "Không có lượt kiểm tra nào khớp bộ lọc. Thử chọn “Tất cả”."
              : "Chưa có lượt kiểm tra nào. Dán tin vào ô phía trên để bắt đầu."}
          </p>
        </div>
      )}
    </section>
  );
}
