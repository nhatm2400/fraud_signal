import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import type { HistoryEntry } from "../history/store";
import { LEVEL_SHORT, whenLabel } from "../history/useHistory";
import "../ui/ui.css";
import "./history.css";

export const NO_SCENARIO = "Không giống hình thức lừa đảo nào đã biết";
export const reopenHref = (id: string, search = "") => {
  const q = new URLSearchParams(search);
  q.set("mo", id);
  return `/kiem-tra?${q}#lich-su`;
};

/** Một dòng lịch sử gọn (Tổng quan và chế độ danh sách). Bấm để xem lại. */
export function HistoryRow({ e, to }: { e: HistoryEntry; to: string }) {
  return (
    <Link className="hs-row" to={to}>
      <span className={"ui-lv " + e.level}>{LEVEL_SHORT[e.level]}</span>
      <span className="hs-main">
        <span className="hs-prev">{e.preview}</span>
        <small>
          {e.scenario ?? NO_SCENARIO} · {whenLabel(e.at)}
        </small>
      </span>
      <span className="hs-chev" aria-hidden="true">
        <Icon name="arrow" size={16} />
      </span>
    </Link>
  );
}

/** Thẻ lịch sử cho chế độ lưới. */
export function HistoryCard({ e, to }: { e: HistoryEntry; to: string }) {
  return (
    <Link className="hs-card" to={to}>
      <span className="hs-card-top">
        <span className={"ui-lv " + e.level}>{LEVEL_SHORT[e.level]}</span>
        <span>{whenLabel(e.at)}</span>
      </span>
      <q>{e.preview}</q>
      <span className="hs-card-foot">
        <span>{e.scenario ?? NO_SCENARIO}</span>
        <span>Xem lại</span>
      </span>
    </Link>
  );
}
