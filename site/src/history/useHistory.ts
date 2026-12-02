import { useMemo, useSyncExternalStore } from "react";
import { useSession } from "../components/Login";
import { historyKey, readHistory, subscribeHistory, type HistoryEntry, type Level } from "./store";

function rawOf(user: string): string {
  try {
    return localStorage.getItem(historyKey(user)) ?? "";
  } catch {
    return "";
  }
}

/** Lịch sử của người đang đăng nhập, tự cập nhật khi có lượt kiểm tra mới hoặc khi xóa. */
export function useHistory(): { user: string | null; entries: HistoryEntry[] } {
  const user = useSession()?.user ?? null;
  const raw = useSyncExternalStore(subscribeHistory, () => (user ? rawOf(user) : ""));
  const entries = useMemo(() => (user ? readHistory(user) : []), [user, raw]); // eslint-disable-line react-hooks/exhaustive-deps
  return { user, entries };
}

export const LEVEL_SHORT: Record<Level, string> = { red: "Đỏ", yellow: "Vàng", white: "Trắng" };
export const LEVEL_TAG: Record<Level, string> = { red: "MỨC ĐỎ", yellow: "MỨC VÀNG", white: "MỨC TRẮNG" };

const DAY = 86_400_000;
const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);
/** Số ngày tính theo lịch (0 = hôm nay). */
export const daysAgo = (at: number, now = Date.now()) =>
  Math.round((startOfDay(now) - startOfDay(at)) / DAY);

export function whenLabel(at: number, now = Date.now()): string {
  const d = new Date(at);
  const hm = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const ago = daysAgo(at, now);
  if (ago === 0) return "Hôm nay, " + hm;
  if (ago === 1) return "Hôm qua, " + hm;
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) + ", " + hm;
}
