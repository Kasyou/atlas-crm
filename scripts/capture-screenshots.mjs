import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const baseUrl = process.env.BASE_URL ?? "http://localhost:3000";
const output = "docs/screenshots";
mkdirSync(output, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

async function shot(name) {
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${output}/${name}.png`, fullPage: false });
  console.log(`saved ${name}.png`);
}

await page.goto(`${baseUrl}/login`);
await page.getByRole("heading", { level: 2, name: "登录工作台" }).waitFor();
await shot("01-login");

await page.getByRole("button", { name: /系统管理员/ }).click();
await page.waitForURL(/\/dashboard$/);
await page.getByText("早上好，林知远").waitFor();
await page.waitForTimeout(4000);
await shot("02-dashboard");

await page.goto(`${baseUrl}/customers`);
await page.getByRole("heading", { level: 2, name: "客户管理" }).waitFor();
await shot("03-customers");

await page.goto(`${baseUrl}/customers?q=星海科技`);
await page.getByRole("link", { name: "星海科技" }).first().click();
await page.waitForURL(/\/customers\/[^/]+$/);
await page.getByText("客户资料").waitFor();
await shot("04-customer-detail");

await page.goto(`${baseUrl}/quotes`);
await page.getByRole("heading", { level: 2, name: "报价管理" }).waitFor();
await shot("05-quotes");

await page.goto(`${baseUrl}/quotes?q=远山教育`);
await page.getByRole("link", { name: "远山教育三套标准版" }).first().click();
await page.waitForURL(/\/quotes\/[^/]+$/);
await page.getByText("报价明细").waitFor();
await shot("06-quote-detail");

await page.goto(`${baseUrl}/orders`);
await page.getByRole("heading", { level: 2, name: "订单管理" }).waitFor();
await shot("07-orders");

await page.goto(`${baseUrl}/orders?q=远山教育`);
await page.getByRole("link", { name: "远山教育三套标准版" }).first().click();
await page.waitForURL(/\/orders\/[^/]+$/);
await page.getByText("订单明细").waitFor();
await shot("08-order-detail");

await page.goto(`${baseUrl}/finance/receivables`);
await page.getByRole("heading", { level: 2, name: "应收管理" }).waitFor();
await shot("09-receivables");

await page.goto(`${baseUrl}/approvals`);
await page.getByRole("heading", { level: 2, name: "审批中心" }).waitFor();
await shot("10-approvals");

await page.goto(`${baseUrl}/finance/expenses`);
await page.getByRole("heading", { level: 2, name: "报销审批" }).waitFor();
await shot("11-expenses");

await page.goto(`${baseUrl}/products`);
await page.getByRole("heading", { level: 2, name: "产品管理" }).waitFor();
await shot("12-products");

await page.goto(`${baseUrl}/admin/users`);
await page.getByRole("heading", { level: 2, name: "用户与角色" }).waitFor();
await shot("13-users");

await browser.close();
