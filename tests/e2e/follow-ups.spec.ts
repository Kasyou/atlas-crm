import { expect, test } from "@playwright/test";

test("sales can add a follow-up from customer detail", async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  const content = `E2E 跟进 ${suffix}：确认下周演示时间。`;

  await page.goto("/login");
  await page.getByRole("button", { name: /销售/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/customers?q=星海科技");
  await page.getByRole("link", { name: "星海科技" }).first().click();
  await expect(page).toHaveURL(/\/customers\/[^/]+$/);

  await page.getByRole("button", { name: "新增跟进" }).first().click();
  await page.getByLabel("跟进内容").fill(content);
  await page.getByRole("button", { name: "添加跟进" }).click();

  await expect(page.getByText("跟进记录已添加")).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.getByText(content)).toBeVisible({ timeout: 10_000 });
});
