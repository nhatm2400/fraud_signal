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
  ["/demo", "Demo"],
  ["/cach-hoat-dong", "Cách hoạt động"],
  ["/rieng-tu", "Quyền riêng tư"],
  ["/nope", "Không tìm thấy trang"],
])("route %s has one h1 and active navigation", (path, title) => {
  render(<App router="memory" initialPath={path} />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  if (path != "/nope")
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
test("every page links to the real app", () => {
  for (const path of ["/", "/demo"]) {
    const { unmount } = render(<App router="memory" initialPath={path} />);
    const links = screen.getAllByRole("link", { name: /Dùng thử bản thật/ });
    expect(links.length).toBeGreaterThanOrEqual(2);
    links.forEach((a) =>
      expect(a.getAttribute("href")).toBe("https://fraudsignal.duckdns.org"),
    );
    unmount();
  }
});
