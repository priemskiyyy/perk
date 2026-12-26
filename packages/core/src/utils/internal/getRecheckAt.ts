import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";

export const getRecheckAt = ({
  entitlements,
  evidence: { observedAt },
}: AcceptedSnapshot<unknown, unknown>) => {
  const times = [...entitlements.values()]
    .map(({ recheckAt }) => recheckAt)
    .filter(
      (time): time is number =>
        time !== null && Number.isFinite(time) && time > observedAt,
    );

  if (times.length === 0) {
    return null;
  }

  return Math.min(...times);
};
