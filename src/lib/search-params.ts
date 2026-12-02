export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function parsePage(value: string | string[] | undefined): number {
  const raw = Number(firstParam(value) ?? "1");
  if (!Number.isFinite(raw) || raw < 1) return 1;
  return Math.floor(raw);
}

export function parsePageSize(
  value: string | string[] | undefined,
  fallback = 10,
): number {
  const raw = Number(firstParam(value) ?? String(fallback));
  if (!Number.isFinite(raw) || raw < 1) return fallback;
  return Math.min(Math.floor(raw), 50);
}
