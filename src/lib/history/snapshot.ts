import { prisma } from "@/lib/db";

export interface SnapshotParams {
  entityType: string;
  entityId: string;
  action: "CREATE" | "UPDATE" | "DELETE";
  changes: Record<string, { old: unknown; new: unknown }>;
  userId?: string;
  mangaId?: string;
}

export async function recordSnapshot(params: SnapshotParams) {
  await prisma.historySnapshot.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      changes: params.changes as object,
      userId: params.userId,
      mangaId: params.mangaId,
    },
  });
}

export function diffObjects(
  oldObj: Record<string, unknown>,
  newObj: Record<string, unknown>,
  fields?: string[]
): Record<string, { old: unknown; new: unknown }> {
  const changes: Record<string, { old: unknown; new: unknown }> = {};
  const keys = fields ?? Object.keys(newObj);

  for (const key of keys) {
    const oldVal = oldObj[key];
    const newVal = newObj[key];

    if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
      changes[key] = { old: oldVal, new: newVal };
    }
  }

  return changes;
}
