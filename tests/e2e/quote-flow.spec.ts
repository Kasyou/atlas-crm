import { expect, test } from "@playwright/test";

test("quote approval, conversion and order approval create a receivable", async ({
  browser,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const quoteName = `E2E 报价 ${suffix}`;

  const salesContext = await browser.newContext();
  const sales = await salesContext.newPage();
  sales.on("dialog", (dialog) => dialog.accept());

  await sales.goto("/login");
  await sales.getByRole("button", { name: /销售/ }).click();
  await expect(sales).toHaveURL(/\/dashboard$/);

  await sales.goto("/quotes");
  await sales.getByRole("button", { name: "新增报价" }).click();

  const dialog = sales.getByRole("dialog");
  await dialog.getByLabel("报价名称").fill(quoteName);
  await dialog.getByLabel("客户").selectOption({ label: "星海科技" });
  await dialog.locator("table select").first().selectOption({
    label: "专业版 License",
  });
  await dialog.locator('table input[type="number"]').first().fill("2");
  await dialog.getByRole("button", { name: "创建报价" }).click();

  await expect(sales).toHaveURL(/\/quotes\/[^/]+$/, { timeout: 15_000 });
  await expect(sales.getByText("草稿").first()).toBeVisible();
  const quoteUrl = sales.url();

  await sales.getByRole("button", { name: "报价操作" }).click();
  await sales.getByRole("menuitem", { name: "提交审核" }).click();
  await expect(sales.getByText("操作成功").first()).toBeVisible({
    timeout: 10_000,
  });
  await sales.reload();
  await expect(sales.getByText("待审核").first()).toBeVisible({
    timeout: 10_000,
  });

  const financeContext = await browser.newContext();
  const finance = await financeContext.newPage();
  await finance.goto("/login");
  await finance.getByRole("button", { name: /财务/ }).click();
  await expect(finance).toHaveURL(/\/dashboard$/);

  await finance.goto(quoteUrl);
  await finance.getByRole("button", { name: "报价操作" }).click();
  await finance.getByRole("menuitem", { name: "审批报价" }).click();
  await finance.getByRole("button", { name: "确认通过" }).click();
  await expect(finance.getByText("已通过").first()).toBeVisible({
    timeout: 10_000,
  });
  await finance.reload();
  await expect(finance.getByText("已通过").first()).toBeVisible();

  await sales.reload();
  await sales.getByRole("button", { name: "报价操作" }).click();
  await sales.getByRole("menuitem", { name: "转为订单" }).click();
  await expect(sales).toHaveURL(/\/orders\/[^/]+$/, { timeout: 15_000 });
  const orderUrl = sales.url();
  await expect(sales.getByText("待审核").first()).toBeVisible();

  await finance.goto(orderUrl);
  await finance.getByRole("button", { name: "订单操作" }).click();
  await finance.getByRole("menuitem", { name: "审批订单" }).click();
  await finance.getByRole("button", { name: "确认通过" }).click();
  await expect(finance.getByText("已通过").first()).toBeVisible({
    timeout: 10_000,
  });
  await finance.reload();
  await expect(finance.getByText("已通过").first()).toBeVisible();
  await expect(finance.getByText("待收款").first()).toBeVisible();

  await salesContext.close();
  await financeContext.close();
});
