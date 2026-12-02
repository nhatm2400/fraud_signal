import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import App from "../App";
import { addEntry } from "../history/store";
import { signIn, signOut, stubMatchMedia } from "../test/session";

const camp = (id: number, status: string, count: number) => ({
  id, name: `Chiêu #${id}`, tag: null, status, status_label: "", count, red: 0, accounts: 0,
  last_seen: new Date().toISOString(), detected_at: null, baseline_at: null,
});

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
  stubMatchMedia();
});
afterEach(() => signOut());

test("overview is a summary: one start button, no check box, plain empty states", async () => {
  await signIn({ "/api/campaigns": [], "/api/accuracy": [] });
  render(<App router="memory" initialPath="/tong-quan" />);
  expect(screen.getByRole("heading", { level: 2, name: "Chào an" })).toBeInTheDocument();
  expect(screen.getAllByRole("link", { name: /Kiểm tra tin mới/ })).toHaveLength(1);
  expect(screen.queryByRole("button", { name: /Kiểm tra tin mới/ })).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Tin nhắn bạn nhận được")).not.toBeInTheDocument();
  expect(screen.getByText(/Bạn chưa kiểm tra tin nào\./)).toBeInTheDocument();
  expect(await screen.findByText(/Hiện chưa có chiêu lừa nào đang lan truyền/)).toBeInTheDocument();
  expect(await screen.findByText(/Chưa có lần đo độ chính xác nào/)).toBeInTheDocument();
});

test("recent checks show the last three masked previews and a 7-day tally", async () => {
  await signIn({ "/api/campaigns": [], "/api/accuracy": [] });
  for (const t of ["Tin một", "Tin hai", "Tin ba", "Phí giao lại, gọi 0912345678"])
    addEntry("an", { level: "red", scenario: null, engine: "rules", campaign_id: null, text: t });
  render(<App router="memory" initialPath="/tong-quan" />);
  const recent = screen.getByRole("region", { name: "Kiểm tra gần đây" });
  expect(within(recent).getAllByRole("listitem")).toHaveLength(3);
  expect(recent).toHaveTextContent("Phí giao lại, gọi [số đã che]");
  expect(recent).toHaveTextContent(/7 ngày qua:.*4 Đỏ/);
});

test("campaigns being watched are shown too, confirmed ones first", async () => {
  await signIn({ "/api/campaigns": [camp(1, "watching", 9), camp(2, "approved", 3), camp(3, "dismissed", 20)], "/api/accuracy": [] });
  render(<App router="memory" initialPath="/tong-quan" />);
  const spread = screen.getByRole("region", { name: "Chiêu lừa đang lan truyền" });
  const rows = await within(spread).findAllByRole("link", { name: /Chiêu #/ });
  expect(rows.map((r) => r.textContent)).toEqual([
    expect.stringMatching(/Chiêu #2.*Đã xác nhận/),
    expect.stringMatching(/Chiêu #1.*Đang theo dõi/),
  ]);
});
