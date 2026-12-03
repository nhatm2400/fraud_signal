import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import App from "../App";
import { signIn, signOut, stubMatchMedia } from "../test/session";

beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  stubMatchMedia();
});
afterEach(() => signOut());

test("analyst edits the draft warning and approves it on the campaign card", async () => {
  const camp = {
    id: 4, name: "Giả shipper", tag: null, status: "review", status_label: "Cần duyệt", count: 12, red: 9,
    accounts: 3, last_seen: new Date().toISOString(), detected_at: 3, baseline_at: null,
  };
  await signIn({
    "/api/campaigns": [camp],
    "/api/campaigns/4": { ...camp, summary: "", warning: "Cảnh báo nháp đủ dài", draft_engine: "llm",
      entities: [], signals: [], timeline: [], audit: [] },
  });
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/chien-dich" />);
  await user.click(await screen.findByText("Chuyên viên duyệt"));
  expect(screen.getByText(/Hệ thống phát hiện ở lượt 3/)).toBeInTheDocument();
  const box = screen.getByLabelText(/Cảnh báo gửi người dùng/);
  await user.clear(box);
  await user.type(box, "Đang có nhiều tin giả shipper");
  await user.click(screen.getByRole("button", { name: "Duyệt và phát cảnh báo" }));
  const call = vi.mocked(fetch).mock.calls.find(([u]) => String(u).endsWith("/api/campaigns/4/approve"))!;
  expect(JSON.parse(call[1]!.body as string)).toEqual({ warning: "Đang có nhiều tin giả shipper" });
});
