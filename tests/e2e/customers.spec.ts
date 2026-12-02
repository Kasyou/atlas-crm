import { expect, test } from "@playwright/test";

test("sales can create a customer", async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  const customerName = `E2E 客户 ${suffix}`;

  await page.goto("/login");
  await page.getByRole("button", { name: /销售/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/customers");
  await page.getByRole("button", { name: "新增客户" }).click();

  await page.getByLabel("客户名称").fill(customerName);
  await page.getByLabel("联系电话").fill("13900001234");
  await page.getByLabel("客户类型").selectOption("A");
  await page.getByLabel("备注").fill("Playwright 自动化创建");
  await page.getByRole("button", { name: "创建客户" }).click();
  await expect(page.getByText("客户已创建")).toBeVisible({ timeout: 10_000 });

  await page.reload();
  await expect(page.getByRole("link", { name: customerName })).toBeVisible();
});

test("admin can create a product", async ({ page }) => {
  const suffix = Date.now().toString().slice(-6);
  const sku = `E2E-${suffix}`;
  const productName = `E2E 产品 ${suffix}`;

  await page.goto("/login");
  await page.getByRole("button", { name: /系统管理员/ }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto("/products");
  await page.getByRole("button", { name: "新增产品" }).click();

  await page.getByLabel("产品编号").fill(sku);
  await page.getByLabel("产品名称").fill(productName);
  await page.getByLabel("单位").fill("套");
  await page.getByLabel("默认单价（元）").fill("1999.00");
  await page.getByRole("button", { name: "创建产品" }).click();
  await expect(page.getByText("产品已创建")).toBeVisible({ timeout: 10_000 });

  await page.reload();
  await expect(page.getByText(sku)).toBeVisible();
  await expect(page.getByText(productName)).toBeVisible();
});
