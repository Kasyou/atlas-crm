import { expect, test } from "@playwright/test";

test("sales submits an expense, finance approves and pays it", async ({
  browser,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const description = `E2E 报销 ${suffix}`;

  const salesContext = await browser.newContext();
  const sales = await salesContext.newPage();
  await sales.goto("/login");
  await sales.getByRole("button", { name: /销售/ }).click();
  await expect(sales).toHaveURL(/\/dashboard$/);

  await sales.goto("/finance/expenses");
  await sales.getByRole("button", { name: "新增报销" }).click();

  const expenseDialog = sales.getByRole("dialog");
  await expenseDialog.getByLabel("报销金额（元）").fill("88.00");
  await expenseDialog.getByLabel("事由说明").fill(description);
  await expenseDialog.getByRole("button", { name: "提交报销" }).click();

  await expect(sales).toHaveURL(/\/finance\/expenses\/[^/]+$/, {
    timeout: 15_000,
  });
  await expect(sales.getByText("待审批").first()).toBeVisible();
  const expenseUrl = sales.url();

  await sales.goto("/approvals?tab=mine");
  await expect(sales.getByRole("link", { name: description })).toBeVisible();

  const financeContext = await browser.newContext();
  const finance = await financeContext.newPage();
  finance.on("dialog", (dialog) => dialog.accept());
  await finance.goto("/login");
  await finance.getByRole("button", { name: /财务/ }).click();
  await expect(finance).toHaveURL(/\/dashboard$/);

  await finance.goto("/approvals?tab=pending");
  await finance.getByRole("link", { name: description }).click();
  await expect(finance).toHaveURL(/\/finance\/expenses\/[^/]+$/);

  await finance.getByRole("button", { name: "审批" }).click();
  await finance.getByRole("button", { name: "确认通过" }).click();
  await expect(finance.getByText("已通过").first()).toBeVisible({
    timeout: 10_000,
  });

  await finance.getByRole("button", { name: "标记付款" }).click();
  await expect(finance.getByText("已付款").first()).toBeVisible({
    timeout: 10_000,
  });

  await sales.goto(expenseUrl);
  await expect(sales.getByText("已付款").first()).toBeVisible({
    timeout: 10_000,
  });

  await salesContext.close();
  await financeContext.close();
});
