import { useEffect, useState, type ReactNode } from "react";
import { api } from "../demo/live";

// Nhãn dùng chung cho các trang chạy thật (Kiểm tra tin, Bàn chiến dịch, Độ chính xác).
export const LEVEL: Record<string, string> = {
  red: "Dừng lại",
  yellow: "Cẩn thận",
  white: "Chưa thấy dấu hiệu",
};
export const ENGINE: Record<string, string> = {
  llm: "AI",
  "llm-cache": "AI, kết quả đã lưu",
  offline: "Bộ luật dự phòng, không dùng AI",
  rules: "Bộ luật đã đủ, không gọi AI",
};
export const FALLBACK: Record<string, string> = {
  quota: "Đã hết hạn mức gọi AI hôm nay",
  llm_error: "AI lỗi, đã chuyển sang bộ luật",
  rules_red: "Luật đã ra Đỏ nên không tốn lượt gọi AI",
};
export const HOLDER: Record<string, string> = {
  individual: "đứng tên cá nhân",
  organization: "đứng tên tổ chức",
  unknown: "chưa tra được chủ tài khoản",
};

export const fmt = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

export const vnd = (usd: number, rate: number) =>
  `${Math.round(usd * rate).toLocaleString("vi-VN")} đồng`;

export type Cost = {
  checks: number;
  ai_calls: number;
  cache_hits: number;
  rules_only: number;
  usd: number;
  vnd: number;
  usd_per_1000: number | null;
  model: string | null;
  price_per_1m: [number, number];
  usd_vnd: number;
};

/** Tỉ giá USD sang đồng lấy từ cấu hình máy chủ; 0 cho tới khi tải xong. */
export function useRate() {
  const [rate, setRate] = useState(0);
  useEffect(() => {
    api<Cost>("/api/cost").then(
      (c) => setRate(c.usd_vnd),
      () => {},
    );
  }, []);
  return rate;
}

/** Tô các câu trích trong tin nhắn (không dùng innerHTML). */
export function highlight(text: string, quotes: string[]): ReactNode[] {
  const ranges: [number, number][] = [];
  for (const q of quotes) {
    const i = q ? text.indexOf(q) : -1;
    if (i >= 0) ranges.push([i, i + q.length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let pos = 0;
  for (const [s, e] of ranges) {
    if (s < pos) continue;
    out.push(text.slice(pos, s), <mark key={s}>{text.slice(s, e)}</mark>);
    pos = e;
  }
  out.push(text.slice(pos));
  return out;
}
