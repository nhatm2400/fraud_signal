import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import App from "../App";
import { signIn, signOut, stubMatchMedia } from "../test/session";

beforeEach(async () => {
  localStorage.clear();
  vi.stubGlobal("scrollTo", vi.fn());
  stubMatchMedia();
  await signIn({ "/api/cost": { checks: 0, ai_calls: 0, cache_hits: 0, usd_vnd: 26000 } });
});
afterEach(() => signOut());

test("dashboard routes render inside the shell with one h1 and an active nav item", () => {
  render(<App router="memory" initialPath="/chien-dich" />);
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Chiến dịch");
  const nav = screen.getByRole("navigation", { name: "Bảng điều khiển" });
  expect(nav.querySelector('[aria-current="page"]')).toHaveTextContent("Chiến dịch");
  expect(screen.getByRole("link", { name: "Bỏ qua tới nội dung" })).toHaveAttribute("href", "#main");
});

test("drawer opens, closes on Escape and returns focus to the menu button", async () => {
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/tong-quan" />);
  const menu = screen.getByRole("button", { name: "Mở menu" });
  const side = document.getElementById("shell-nav")!;
  expect(side).not.toHaveClass("is-open");

  await user.click(menu);
  expect(menu).toHaveAttribute("aria-expanded", "true");
  expect(side).toHaveClass("is-open");
  expect(side).toContainElement(document.activeElement as HTMLElement);

  await user.keyboard("{Escape}");
  expect(side).not.toHaveClass("is-open");
  expect(menu).toHaveAttribute("aria-expanded", "false");
  expect(menu).toHaveFocus();
});

test("drawer closes when the scrim is clicked", async () => {
  const user = userEvent.setup();
  const { container } = render(<App router="memory" initialPath="/tong-quan" />);
  await user.click(screen.getByRole("button", { name: "Mở menu" }));
  await user.click(container.querySelector(".shell-scrim")!);
  expect(document.getElementById("shell-nav")).not.toHaveClass("is-open");
});

test("logging in from /dang-nhap lands on the overview", async () => {
  await signOut();
  const user = userEvent.setup();
  render(<App router="memory" initialPath="/dang-nhap" />);
  await user.type(screen.getByLabelText("Tên đăng nhập"), "an");
  await user.type(screen.getByLabelText("Mật khẩu"), "pw");
  await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
  expect(await screen.findByRole("heading", { level: 1, name: "Tổng quan" })).toBeInTheDocument();
});
