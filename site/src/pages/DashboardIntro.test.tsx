import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import App from "../App";
import { signIn, signOut, stubApi, stubMatchMedia } from "../test/session";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
  stubMatchMedia();
});
afterEach(() => signOut());

test("header has one dashboard entry instead of the three tool pages", () => {
  render(<App router="memory" initialPath="/" />);
  const nav = screen.getByRole("navigation", { name: "Điều hướng chính" });
  expect(within(nav).getByRole("link", { name: "Bảng điều khiển" })).toHaveAttribute("href", "/bang-dieu-khien");
  for (const gone of ["Kiểm tra tin", "Chiến dịch", "Độ chính xác"])
    expect(within(nav).queryByRole("link", { name: gone })).not.toBeInTheDocument();
});

test("intro page shows what a signed-in user can do, then signs in to the overview", async () => {
  stubApi();
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/bang-dieu-khien" />);
  expect(screen.getByRole("heading", { level: 2, name: "Bạn làm được gì" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
    "Kiểm tra tin nhắn và mã QR",
    "Xem lại các lần đã kiểm tra",
    "Biết chiêu lừa nào đang lan truyền",
    "Biết FraudSignal đúng đến đâu",
  ]);
  await user.type(screen.getByLabelText("Tên đăng nhập"), "an");
  await user.type(screen.getByLabelText("Mật khẩu"), "pw");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Tổng quan" })).toBeInTheDocument();
});

test("signed-in visitors get a direct link into the dashboard", async () => {
  await signIn();
  render(<App router="memory" initialPath="/bang-dieu-khien" />);
  expect(screen.getAllByRole("link", { name: /Vào bảng điều khiển/ })[0]).toHaveAttribute("href", "/tong-quan");
  const nav = screen.getByRole("navigation", { name: "Điều hướng chính" });
  expect(within(nav).getByRole("link", { name: "Vào bảng điều khiển" })).toHaveAttribute("href", "/tong-quan");
  expect(within(nav).queryByRole("link", { name: "Bảng điều khiển" })).not.toBeInTheDocument();
  expect(within(nav).queryByRole("link", { name: "Đăng nhập" })).not.toBeInTheDocument();
});
