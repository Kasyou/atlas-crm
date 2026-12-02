import { expect, test } from "@playwright/test";

test("finance records a payment and creates an invoice", async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  const invoiceTitle = `E2E 发票 ${suffix}`;

  await page.goto("/login");
  await page.getByRole("button", { name: /财务/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/finance/receivables?q=拓维电子");
  const receivableRow = page.getByRole("row", { name: /拓维电子/ }).first();
  await expect(receivableRow).toBeVisible({ timeout: 10_000 });
  await receivableRow.getByRole("button", { name: "收款" }).click();

  await page.getByRole("button", { name: "确认收款" }).click();
  await expect(page.getByText("收款已登记")).toBeVisible({
    timeout: 10_000,
  });

  await page.reload();
  await expect(
    page.getByRole("row", { name: /拓维电子/ }).first().getByText("完成收款"),
  ).toBeVisible({ timeout: 10_000 });

  await page.goto("/finance/invoices");
  await page.getByRole("button", { name: "新增开票" }).click();

  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("发票抬头").fill(invoiceTitle);
  await dialog.getByLabel("税号").fill("91310101MA1K000099");
  await dialog.getByLabel("开户银行").fill("招商银行上海分行");
  await dialog.getByRole("button", { name: "创建开票记录" }).click();

  await expect(page.getByText("开票记录已创建")).toBeVisible({
    timeout: 10_000,
  });
  await page.reload();
  await expect(page.getByText(invoiceTitle)).toBeVisible({ timeout: 10_000 });
});
