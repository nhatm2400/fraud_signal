export type Camp = {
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
export type Detail = Camp & {
  summary: string;
  warning: string | null;
  draft_engine: string;
  entities: { kind: string; display: string; count: number }[];
  signals: [string, number][];
  timeline: { id: number; at: string; level: string; quote: string; synthetic: boolean }[];
  audit: { at: string; actor: string; action: string }[];
};

export const isConfirmed = (c: Camp) => c.status === "approved";
/** Nhãn cho người dùng: đã xác nhận, hoặc còn đang gom thêm tin báo. */
export const statusText = (c: Camp) => (isConfirmed(c) ? "Đã xác nhận" : "Đang theo dõi");

/** Mọi chiến dịch còn theo dõi (bỏ cái đã loại): đã xác nhận trước, rồi nhiều tin báo nhất. */
export const visibleFirst = (list: Camp[]) =>
  list
    .filter((c) => c.status !== "dismissed")
    .sort(
      (a, b) =>
        Number(isConfirmed(b)) - Number(isConfirmed(a)) ||
        b.count - a.count ||
        b.last_seen.localeCompare(a.last_seen),
    );

const MIN = 60_000;
/** "vừa xong", "15 phút trước", "3 giờ trước", "2 ngày trước". */
export function timeAgo(iso: string, now = Date.now()): string {
  const d = Math.max(0, now - new Date(iso).getTime());
  if (!iso || Number.isNaN(d)) return "";
  if (d < MIN) return "vừa xong";
  if (d < 60 * MIN) return `${Math.floor(d / MIN)} phút trước`;
  if (d < 1440 * MIN) return `${Math.floor(d / (60 * MIN))} giờ trước`;
  return `${Math.floor(d / (1440 * MIN))} ngày trước`;
}
