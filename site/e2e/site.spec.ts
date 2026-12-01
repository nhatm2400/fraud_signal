import { test, expect } from "@playwright/test";
for (const path of ["/", "/demo", "/cach-hoat-dong", "/rieng-tu"])
  test("reload " + path, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
test("375px has no horizontal scroll in dark and light", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const colorScheme of ["dark", "light"] as const) {
    await page.emulateMedia({ colorScheme });
    for (const path of ["/", "/demo", "/cach-hoat-dong", "/rieng-tu"]) {
      await page.goto(path);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  }
});
test("task flow using sequential keyboard only", async ({ page }) => {
  await page.goto("/demo");
  async function tabTo(name: string, role: "button" | "tab") {
    const target = page.getByRole(role, { name, exact: true });
    for (let i = 0; i < 55; i++) {
      if (await target.evaluate((e) => e === document.activeElement)) return;
      await page.keyboard.press("Tab");
    }
    throw new Error("Cannot reach " + name + " by Tab");
  }
  await tabTo("01 Bình thường", "tab");
  await page.keyboard.press("ArrowRight");
  await tabTo("Tiếp tục", "button");
  await page.keyboard.press("Enter");
  await tabTo("Bên tuyển dụng, giao nhiệm vụ", "button");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Dừng lại", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Vẫn chuyển/ })).toBeDisabled();
  await tabTo("Dừng chuyển tiền", "button");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: /Bạn chọn mức/ }),
  ).toBeVisible();
});
test("normal and deposit complete while notification warns", async ({
  page,
}) => {
  await page.goto("/demo");
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.getByRole("button", { name: "Xác nhận thanh toán" }).click();
  await page.getByRole("button", { name: "Dùng mã mẫu để xác nhận" }).click();
  await expect(
    page.getByRole("heading", { name: "Thành công", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /Đặt cọc thật/ }).click();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await page.getByRole("button", { name: "Người bán yêu cầu đặt cọc" }).click();
  await expect(
    page.getByRole("button", { name: "Xác nhận thanh toán" }),
  ).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Xác nhận thanh toán" }).click();
  await page.getByRole("button", { name: "Dùng mã mẫu để xác nhận" }).click();
  await expect(
    page.getByRole("heading", { name: "Thành công", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: /Lần sau, tự động/ }).click();
  await page.getByRole("button", { name: "Mở ví mô phỏng" }).click();
  await page.getByRole("button", { name: "Tiếp tục" }).click();
  await expect(
    page.getByRole("heading", { name: "Dừng lại", exact: true }),
  ).toBeVisible();
});
test("reduced motion and mobile menu", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.playState === "running")
          .length,
    ),
  ).toBe(0);
  await page.getByRole("button", { name: /Menu/ }).click();
  await page
    .getByRole("link", { name: "Quyền riêng tư", exact: true })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Bảo vệ tiền",
  );
});
