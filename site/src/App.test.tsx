import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import App from "./App";
beforeEach(() => {
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
test.each([
  ["/", "Trang chủ"],
  ["/demo", "Demo ví"],
  ["/bang-dieu-khien", "Bảng điều khiển"],
  ["/kiem-tra", "Bảng điều khiển"],
  ["/chien-dich", "Bảng điều khiển"],
  ["/do-chinh-xac", "Bảng điều khiển"],
  ["/cach-hoat-dong", "Cách hoạt động"],
  ["/rieng-tu", ""],
  ["/nope", ""],
])("route %s has one h1 and active navigation", (path, title) => {
  render(<App router="memory" initialPath={path} />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  if (title)
    expect(
      screen
        .getAllByRole("link", { name: title })
        .find((a) => a.getAttribute("aria-current") === "page"),
    ).toBeTruthy();
  expect(
    screen.getByRole("link", { name: "Bỏ qua tới nội dung" }),
  ).toHaveAttribute("href", "#main");
});
test("task demo distinguishes real results and simulation; optional paste works", async () => {
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/demo" />);
  await user.click(screen.getByRole("tab", { name: /Làm nhiệm vụ/ }));
  await user.click(screen.getByRole("button", { name: "Tiếp tục" }));
  await user.click(
    screen.getByRole("button", { name: "Bên tuyển dụng, giao nhiệm vụ" }),
  );
  expect(screen.getByRole("heading", { name: "Dừng lại" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Vẫn chuyển/ })).toBeDisabled();
  await user.click(screen.getByText("Xem cách bộ luật đánh giá"));
  expect(
    screen.getByRole("heading", {
      name: "Kết quả thật của bộ luật (chạy sẵn, chế độ offline)",
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("heading", { name: "Thiết kế mô phỏng" }),
  ).toBeInTheDocument();
  await user.click(
    screen.getByRole("button", { name: "Dán tin mẫu để xem dấu hiệu" }),
  );
  expect(
    screen.getByText("TIN MẪU ĐÃ CHE SỐ · PHÂN TÍCH CHẠY SẴN"),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Dừng chuyển tiền" }));
  expect(
    screen.getByRole("heading", { name: /Bạn chọn mức/ }),
  ).toBeInTheDocument();
});
test("home links its two statistics to sources and menu toggles", () => {
  render(<App router="memory" />);
  const links = screen.getAllByRole("link", { name: /Nguồn:/ });
  expect(links).toHaveLength(2);
  links.forEach((a) => expect(a.getAttribute("href")).toMatch(/^https:\/\//));
  fireEvent.click(screen.getByRole("button", { name: /Menu/ }));
  expect(screen.getByRole("button", { name: /Menu/ })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
});

test("check page asks for login, then sends the message with the token", async () => {
  const calls: [string, RequestInit][] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      const body = url.endsWith("/api/login")
        ? { user: "giamkhao1", token: "tok" }
        : url.endsWith("/api/samples")
        ? [
            {
              id: "s",
              title: "Giả shipper",
              text: "Phí giao lại 25.000đ",
              qr: "",
            },
          ]
        : url.endsWith("/api/cost")
          ? { usd_vnd: 26000 }
          : {
              level: "red",
              reasons: ["Có link lạ"],
              note: null,
              signals: [],
              scenario: null,
              recipient: null,
              qr: null,
              qr_error: null,
              campaign: null,
              actions: ["Dừng lại"],
              masked_text: null,
              engine: "rules",
              fallback_reason: null,
              latency_ms: 5,
              campaign_id: 7,
              trace: [
                {
                  step: "Bộ luật",
                  by: "Máy chủ",
                  detail: "Ra Đỏ",
                  ms: 1,
                  cost_usd: 0,
                },
              ],
            };
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/kiem-tra" />);
  await user.type(screen.getByLabelText("Tên đăng nhập"), "giamkhao1");
  await user.type(screen.getByLabelText("Mật khẩu"), "pw");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  await user.click(await screen.findByRole("button", { name: "Giả shipper" }));
  await user.click(screen.getByRole("button", { name: /Kiểm tra giúp tôi/ }));
  expect(await screen.findByText("Có link lạ")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /chiến dịch #7/ })).toHaveAttribute(
    "href",
    "/chien-dich?id=7",
  );
  const [url, init] = calls.find(([u]) => u.endsWith("/api/check"))!;
  expect(url).toBe("/api/check");
  expect(JSON.parse(init.body as string)).toEqual({
    text: "Phí giao lại 25.000đ",
    qr: "",
  });
  expect((init.headers as Record<string, string>).Authorization).toBe(
    "Bearer tok",
  );
  await user.click(screen.getByRole("button", { name: /Đăng xuất/ }));
  expect(screen.getByLabelText("Mật khẩu")).toBeInTheDocument();
  vi.unstubAllGlobals();
});
