import { expect, test } from "@playwright/test";

test("sales demo login opens a scoped dashboard", async ({ page }) => {
  await page.goto("/login");

  await page.getByRole("button", { name: /销售/ }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("早上好，陈思雨")).toBeVisible();
  await expect(page.getByText("我的客户")).toBeVisible();
  await expect(page.getByText("我的待审")).toBeVisible();
});

test("unauthenticated visitors are redirected to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "登录工作台" })).toBeVisible();
});
