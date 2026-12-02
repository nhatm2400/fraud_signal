import { APP_URL } from "../content/app";
import messages from "../data/demoMessages.json";
import { analysis } from "./scenarios";
import type { AnswerId, Level, ScenarioId } from "../data/types";

// Một dòng bảng Hậu trường do máy chủ trả về: tên tầng, chạy ở đâu, trạng thái, màu, chi tiết.
export type Tier = { n: string; w: string; s: string; c: string; d: string };
export type LiveResult = {
  stage: "pass" | "ask" | "result";
  level?: Level;
  reasons?: { tag: string; text: string }[];
  quotes?: string[];
  masked_text?: string | null;
  tiers: Tier[];
};

// Ví thật trên máy chủ có lịch sử cho 3 kịch bản này. "notification" cần một chiến dịch đã được
// chuyên viên duyệt nên vẫn dùng kết quả chạy sẵn.
export const LIVE: Partial<Record<ScenarioId, string>> = {
  normal: "normal",
  task: "task",
  deposit: "deposit",
};

export const liveKey = (s: {
  scenario: ScenarioId;
  answer: AnswerId | null;
  evidence: boolean;
}) => `${s.scenario}|${s.answer ?? ""}|${s.evidence ? 1 : 0}`;

let memoryGuest = "";
function guestId(): string {
  try {
    const saved = localStorage.getItem("fs-guest");
    if (saved && /^g-[0-9a-f]{32}$/.test(saved)) return saved;
  } catch {
    /* trình duyệt chặn bộ nhớ: dùng mã trong phiên */
  }
  memoryGuest ||= "g-" + crypto.randomUUID().replace(/-/g, "");
  try {
    localStorage.setItem("fs-guest", memoryGuest);
  } catch {
    /* như trên */
  }
  return memoryGuest;
}

/** Gọi API FraudSignal bằng mã khách. Có body thì POST, không thì GET. Lỗi mang câu tiếng Việt của máy chủ. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(APP_URL + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", "X-Guest": guestId() },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    throw new Error(
      (err as Error).name === "TimeoutError"
        ? "Máy chủ phản hồi quá lâu, thử lại sau"
        : "Mất kết nối, thử lại sau",
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      typeof data.detail === "string" ? data.detail : "Có lỗi, thử lại sau",
    );
  return data as T;
}

/** Nạp lại lịch sử ví của kịch bản rồi đánh giá giao dịch trên máy chủ thật. */
export async function assessLive(s: {
  scenario: ScenarioId;
  answer: AnswerId | null;
  evidence: boolean;
}): Promise<LiveResult> {
  const name = LIVE[s.scenario];
  if (!name) throw new Error("no live wallet for " + s.scenario);
  const fx = analysis.scenarios[s.scenario];
  const text = s.evidence
    ? (messages as { id: string; text: string }[]).find(
        (m) => m.id === fx.messageId,
      )?.text
    : undefined;
  await api("/api/transfer/scenario", { name });
  return api<LiveResult>("/api/transfer/assess", {
    acct: fx.input.account,
    amount: fx.input.amount,
    note: fx.input.note,
    answer: s.answer ?? undefined,
    message: text ?? "",
  });
}
