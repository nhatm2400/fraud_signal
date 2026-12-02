// Lịch sử kiểm tra lưu trên máy này, theo từng tài khoản. Chỉ giữ bản tóm tắt đã che số:
// không bao giờ lưu nguyên tin nhắn hay ảnh mã QR.
export type Level = "red" | "yellow" | "white";
export type HistoryEntry = {
  id: string;
  at: number;
  level: Level;
  scenario: string | null;
  engine: string;
  campaign_id: number | null;
  preview: string;
};
export type NewEntry = Omit<HistoryEntry, "id" | "at" | "preview"> & { text: string };

export const MAX_ENTRIES = 50;
export const PREVIEW_MAX = 80;
const LEVELS: Level[] = ["red", "yellow", "white"];
export const historyKey = (user: string) => `fs-history:${user}`;

const listeners = new Set<() => void>();
export function subscribeHistory(f: () => void): () => void {
  listeners.add(f);
  return () => void listeners.delete(f);
}

/** Che đường dẫn, số điện thoại, số tài khoản; cắt còn tối đa 80 ký tự. */
export function maskPreview(text: string): string {
  const masked = text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "[đường dẫn đã che]")
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|vn|top|xyz|info|site|online|shop|cc)\b\S*/gi, "[đường dẫn đã che]")
    .replace(/(?:\+84|\b0)\d(?:[ .-]?\d){7,9}\b/g, "[số đã che]")
    .replace(/\b\d{8,19}\b/g, "[số đã che]");
  if (masked.length <= PREVIEW_MAX) return masked;
  const cut = masked
    .slice(0, PREVIEW_MAX - 1)
    .replace(/\s+\S*$/, "")
    .replace(/\s*\[[^\]]*$/, ""); // không cắt giữa chừng một "[... đã che]"
  return cut + "…";
}

function isEntry(v: unknown): v is HistoryEntry {
  const e = v as HistoryEntry;
  return (
    !!e &&
    typeof e.id === "string" &&
    typeof e.at === "number" &&
    LEVELS.includes(e.level) &&
    typeof e.preview === "string" &&
    typeof e.engine === "string"
  );
}

export function readHistory(user: string): HistoryEntry[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(historyKey(user)) || "[]");
    return Array.isArray(raw) ? raw.filter(isEntry).slice(0, MAX_ENTRIES) : [];
  } catch {
    return [];
  }
}

function write(user: string, list: HistoryEntry[]): void {
  try {
    if (list.length) localStorage.setItem(historyKey(user), JSON.stringify(list));
    else localStorage.removeItem(historyKey(user));
  } catch {
    /* hết dung lượng hoặc bị chặn: bỏ qua, lịch sử chỉ là tiện ích */
  }
  listeners.forEach((f) => f());
}

export function addEntry(user: string, input: NewEntry, now = Date.now()): HistoryEntry[] {
  const entry: HistoryEntry = {
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at: now,
    level: input.level,
    scenario: input.scenario,
    engine: input.engine,
    campaign_id: input.campaign_id,
    preview: maskPreview(input.text),
  };
  const list = [entry, ...readHistory(user)].slice(0, MAX_ENTRIES);
  write(user, list);
  return list;
}

export function clearHistory(user: string): void {
  write(user, []);
}
