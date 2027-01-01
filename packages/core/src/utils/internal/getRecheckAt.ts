import type { AcceptedEntitlement } from "src/types/internal/AcceptedEntitlement";
import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";
import { OVERDUE_LIMIT, OVERDUE_PAUSE } from "src/utils/constants/overdue";

const getReadAt = (
  { recheckAt, overdueSince }: AcceptedEntitlement<unknown>,
  observedAt: number,
) => {
  if (overdueSince !== null) {
    const readAt =
      observedAt + Math.max(observedAt - overdueSince, OVERDUE_PAUSE);

    return readAt - overdueSince > OVERDUE_LIMIT ? null : readAt;
  }

  if (recheckAt === null || !(recheckAt > observedAt)) {
    return null;
  }

  return recheckAt + OVERDUE_PAUSE;
};

/** When Perk reads again by itself, or `null`. */
export const getRecheckAt = ({
  entitlements,
  evidence: { observedAt },
}: AcceptedSnapshot<unknown, unknown>) => {
  const times = [...entitlements.values()]
    .map((entitlement) => getReadAt(entitlement, observedAt))
    .filter((time): time is number => time !== null && Number.isFinite(time));

  if (times.length === 0) {
    return null;
  }

  return Math.min(...times);
};
