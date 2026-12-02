export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

export function actionError(error: unknown): string {
  if (error instanceof Error) {
    if (error.message.includes("Unique constraint")) {
      return "记录已存在，请检查编号是否重复。";
    }
    return error.message;
  }
  return "操作失败，请稍后重试。";
}
