import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { TimelineChange } from "examples/shared/lumen/types/TimelineChange";

export const getTimelineEntries = (
  previous: PerkDiagnostics,
  next: PerkDiagnostics,
): TimelineChange[] => {
  const changes: TimelineChange[] = [];

  if (next.status !== previous.status) {
    changes.push({ kind: "status", status: next.status });
  }

  if (next.identity?.kind !== previous.identity?.kind) {
    changes.push({ kind: "subject", identity: next.identity });
  }

  const before = new Map(
    previous.entitlements.map(({ name, access }) => [name, access]),
  );

  for (const { name, access } of next.entitlements) {
    const from = before.get(name) ?? "unknown";

    if (from !== access) {
      changes.push({ kind: "access", name, access: { from, to: access } });
    }
  }

  const amounts = new Map(
    previous.limits.map(({ name, limit }) => [name, limit]),
  );

  for (const { name, limit } of next.limits) {
    const from = amounts.get(name) ?? "unknown";

    if (from !== limit) {
      changes.push({ kind: "amount", name, amount: { from, to: limit } });
    }
  }

  return changes;
};
