import { expect, test } from "@playwright/test";

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("admin assigns a lead, sales accepts and converts it", async ({ browser }) => {
  const suffix = Date.now().toString().slice(-6);
  const customerName = `E2E 分配 ${suffix}`;

  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await admin.goto("/login");
  await admin.getByRole("button", { name: /系统管理员/ }).click();
  await expect(admin).toHaveURL(/\/dashboard$/);

  await admin.goto("/customers");
  await admin.getByRole("button", { name: "新增客户" }).click();
  await admin.getByLabel("客户名称").fill(customerName);
  await admin.getByLabel("联系电话").fill("13900005678");
  await admin.getByLabel("客户类型").selectOption("A");
  await admin.getByLabel("负责人").selectOption({ label: "陈思雨" });
  await admin.getByRole("button", { name: "创建客户" }).click();
  await expect(admin.getByText("客户已创建").first()).toBeVisible({
    timeout: 10_000,
  });

  const salesContext = await browser.newContext();
  const sales = await salesContext.newPage();
  sales.on("dialog", (dialog) => dialog.accept());

  await sales.goto("/login");
  await sales.getByRole("button", { name: /销售/ }).click();
  await expect(sales).toHaveURL(/\/dashboard$/);

  await sales.goto("/customers?tab=pending");
  const pendingRow = sales.getByRole("row", {
    name: new RegExp(escapeRegExp(customerName)),
  });
  await expect(pendingRow).toBeVisible({ timeout: 10_000 });

  await pendingRow.getByRole("button", { name: "客户操作" }).click();
  await sales.getByRole("menuitem", { name: "接收客户" }).click();
  await expect(sales.getByText("操作成功").first()).toBeVisible({
    timeout: 10_000,
  });

  await sales.goto("/customers?tab=mine");
  const mineRow = sales.getByRole("row", {
    name: new RegExp(escapeRegExp(customerName)),
  });
  await expect(mineRow).toBeVisible({ timeout: 10_000 });

  await mineRow.getByRole("button", { name: "客户操作" }).click();
  await sales.getByRole("menuitem", { name: "转为正式客户" }).click();
  await expect(sales.getByText("操作成功").first()).toBeVisible({
    timeout: 10_000,
  });

  await sales.reload();
  const convertedRow = sales.getByRole("row", {
    name: new RegExp(escapeRegExp(customerName)),
  });
  await expect(convertedRow.getByText("正式客户")).toBeVisible({
    timeout: 10_000,
  });

  await adminContext.close();
  await salesContext.close();
});
