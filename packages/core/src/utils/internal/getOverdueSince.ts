import type { AdapterEntitlement } from "src/types/AdapterEntitlement";
import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";

export type GetOverdueSinceOptions = {
  readonly key: string;
  readonly next: Pick<AdapterEntitlement, "access" | "recheckAt">;
  readonly previous: AcceptedSnapshot<unknown, unknown> | null;
  readonly observedAt: number;
};

/**
 * A provider can book a renewal after the expiry, so an answer without a newer
 * time may be too early. Only a time Perk waited for counts: one that had
 * passed when Perk first saw it is a stale hint.
 */
export const getOverdueSince = ({
  key,
  next: { access, recheckAt },
  previous,
  observedAt,
}: GetOverdueSinceOptions): number | null => {
  if (recheckAt === null ? access === "granted" : recheckAt > observedAt) {
    return null;
  }

  const before = previous?.entitlements.get(key);

  if (previous === null || before === undefined) {
    return null;
  }

  if (before.overdueSince !== null) {
    return before.overdueSince;
  }

  const due = before.recheckAt;

  if (due === null) {
    return null;
  }

  return due > previous.evidence.observedAt && due <= observedAt ? due : null;
};
