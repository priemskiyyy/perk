import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsEntry } from "src/types/internal/DevtoolsEntry";

export const getTimelineEntries = (
  previous: PerkDiagnostics,
  next: PerkDiagnostics,
): DevtoolsEntry[] => {
  const entries: DevtoolsEntry[] = [];

  if (next.status !== previous.status) {
    entries.push({ kind: "STATUS", status: next.status });
  }

  if (next.identity?.kind !== previous.identity?.kind) {
    entries.push({ kind: "SUBJECT", identity: next.identity });
  }

  const accessBefore = new Map(
    previous.entitlements.map(({ name, access }) => [name, access]),
  );

  for (const { name, access } of next.entitlements) {
    const from = accessBefore.get(name) ?? "unknown";

    if (from !== access) {
      entries.push({ kind: "ACCESS", name, access: { from, to: access } });
    }
  }

  const amountBefore = new Map(
    previous.limits.map(({ name, limit }) => [name, limit]),
  );

  for (const { name, limit } of next.limits) {
    const from = amountBefore.get(name) ?? "unknown";

    if (from !== limit) {
      entries.push({ kind: "AMOUNT", name, amount: { from, to: limit } });
    }
  }

  return entries;
};
