import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/Icon";
import type { HistoryEntry, Level } from "../history/store";
import { LEVEL_SHORT, daysAgo } from "../history/useHistory";
import { HistoryRow, reopenHref } from "../check/HistoryRow";
import { isConfirmed, statusText, timeAgo, type Camp } from "../campaigns/types";
import type { Trust } from "../accuracy/trust";

const LEVELS: Level[] = ["red", "yellow", "white"];
/** undefined = đang tải, null = lỗi. */
export type Loaded<T> = T | null | undefined;

function Pending({ v, children }: { v: Loaded<unknown>; children: ReactNode }) {
  if (v === undefined) return <p className="ov-empty">Đang tải...</p>;
  if (v === null) return <p className="ov-empty">Chưa tải được số liệu. Thử tải lại trang.</p>;
  return <>{children}</>;
}

/** Việc chính ở trên cùng: lời chào và nút kiểm tra tin. */
export function StartCard({ user }: { user: string }) {
  return (
    <section className="ov-start" aria-labelledby="h-start">
      <div>
        <h2 id="h-start">Chào {user}</h2>
        <p>Nhận được tin lạ hay mã QR chuyển khoản? Kiểm tra trước khi chuyển tiền.</p>
      </div>
      <Link className="shell-btn primary ov-start-go" to="/kiem-tra#check">
        <Icon name="plus" size={18} />
        Kiểm tra tin mới
      </Link>
    </section>
  );
}

function WeekLine({ entries }: { entries: HistoryEntry[] }) {
  const now = Date.now();
  const wk = entries.filter((e) => daysAgo(e.at, now) <= 6);
  if (!wk.length) return null;
  return (
    <p className="ov-week">
      <span>7 ngày qua:</span>
      {LEVELS.map((k) => (
        <span key={k}>
          <i className={"ui-dot " + k} aria-hidden="true" />
          <b className="ui-num">{wk.filter((e) => e.level === k).length}</b> {LEVEL_SHORT[k]}
        </span>
      ))}
    </p>
  );
}

export function RecentCard({ entries }: { entries: HistoryEntry[] }) {
  return (
    <section className="ui-card" aria-labelledby="h-recent">
      <div className="ui-card-head">
        <h2 id="h-recent">Kiểm tra gần đây</h2>
        {entries.length > 0 && (
          <Link className="shell-link" to="/kiem-tra#lich-su">
            Xem lịch sử →
          </Link>
        )}
      </div>
      {entries.length === 0 ? (
        <div className="ui-empty">
          <Icon name="message" size={22} />
          <p>
            <b>Bạn chưa kiểm tra tin nào.</b> Mỗi lần kiểm tra được lưu bản tóm tắt đã che số ở đây để bạn xem lại.{" "}
            <Link className="shell-link" to="/kiem-tra#check">
              Kiểm tra tin đầu tiên →
            </Link>
          </p>
        </div>
      ) : (
        <>
          <WeekLine entries={entries} />
          <ul className="hs-rows">
            {entries.slice(0, 3).map((e) => (
              <li key={e.id}>
                <HistoryRow e={e} to={reopenHref(e.id)} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function SpreadCard({ camps }: { camps: Loaded<Camp[]> }) {
  return (
    <section className="ui-card" aria-labelledby="h-spread">
      <div className="ui-card-head">
        <h2 id="h-spread">Chiêu lừa đang lan truyền</h2>
        {!!camps?.length && (
          <Link className="shell-link" to="/chien-dich">
            Xem tất cả →
          </Link>
        )}
      </div>
      <Pending v={camps}>
        {camps?.length === 0 ? (
          <p className="ov-empty">Hiện chưa có chiêu lừa nào đang lan truyền. Khi có, cảnh báo sẽ hiện ở đây.</p>
        ) : (
          <ul className="hs-rows">
            {camps?.slice(0, 3).map((c) => (
              <li key={c.id}>
                <Link className="ov-crow" to={`/chien-dich?id=${c.id}`}>
                  <span className="hs-main">
                    <b>{c.name}</b>
                    <small>
                      <span className={isConfirmed(c) ? "ov-ok" : undefined}>{statusText(c)}</span> · Lần gần nhất:{" "}
                      {timeAgo(c.last_seen)}
                    </small>
                  </span>
                  <span className="ov-count">
                    <b className="ui-num">{c.count}</b>
                    <small>tin báo</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Pending>
    </section>
  );
}

/** Độ chính xác gói trong một dòng; chi tiết ở trang riêng. */
export function TrustLine({ trust }: { trust: Loaded<Trust | false> }) {
  return (
    <section className="ov-trust" aria-label="Độ chính xác">
      <Icon name="target" size={20} />
      <Pending v={trust}>
        <p>
          {trust ? (
            <>
              Đúng{" "}
              <b className="ui-num">
                {trust.caught.x}/{trust.caught.y}
              </b>{" "}
              tin lừa đảo thử nghiệm.
            </>
          ) : (
            "Chưa có lần đo độ chính xác nào."
          )}
        </p>
      </Pending>
      <Link className="shell-link" to="/do-chinh-xac">
        Xem cách đo →
      </Link>
    </section>
  );
}
