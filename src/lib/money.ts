export function toCents(value: string | number): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("金额不是有效数字");
    return Math.round(value * 100);
  }

  const trimmed = value.trim().replace(/,/g, "");
  if (!/^-?\d+(\.\d{0,2})?$/.test(trimmed)) {
    throw new Error("金额格式不正确，最多保留两位小数");
  }

  const negative = trimmed.startsWith("-");
  const [whole, fraction = ""] = trimmed.replace("-", "").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return negative ? -cents : cents;
}

export function fromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function formatCents(cents: number): string {
  const value = (cents / 100).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `¥${value}`;
}

export function calcSubtotalCents(unitPriceCents: number, quantity: number): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error("数量必须是正整数");
  }
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new Error("单价必须是非负整数分");
  }
  return unitPriceCents * quantity;
}

export function sumCents(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

export function calcLineTotalCents(
  items: Array<{ unitPriceCents: number; quantity: number }>,
): number {
  return sumCents(
    items.map((item) => calcSubtotalCents(item.unitPriceCents, item.quantity)),
  );
}
