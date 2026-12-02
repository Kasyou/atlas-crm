import type { Prisma } from "@prisma/client";
import { format } from "date-fns";

export async function nextDocumentNumber(
  tx: Prisma.TransactionClient,
  type: string,
  prefix: string,
  date = new Date(),
): Promise<string> {
  const dateKey = format(date, "yyyy-MM");
  const sequence = await tx.documentSequence.upsert({
    where: { type_dateKey: { type, dateKey } },
    update: { seq: { increment: 1 } },
    create: { type, dateKey, seq: 1 },
  });

  return `${prefix}-${dateKey}-${String(sequence.seq).padStart(4, "0")}`;
}
