import type { AccessRules } from "src/types/internal/AccessRules";
import type { Answer } from "src/types/Answer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { Snapshot } from "src/types/Snapshot";
import type { SnapshotEntitlement } from "src/types/SnapshotEntitlement";
import { MINUTE } from "src/utils/constants/time";
import { getNextLook } from "src/utils/internal/getNextLook";
import { getUntil } from "src/utils/internal/getUntil";

const formatSource = (from: OpenPlan | null, lateRenewal: number) => {
  if (from === null) {
    return { until: null, plan: null, source: null, trouble: null, ends: null };
  }

  const { plan, source, trouble, ends } = from;

  return {
    until: getUntil(from, lateRenewal),
    plan,
    source,
    trouble,
    ends: ends === null ? null : { at: ends.at.getTime(), then: ends.then },
  };
};

const getRecheckAt = (
  answer: Answer,
  { now, lateRenewal }: { now: number; lateRenewal: number },
) => {
  const next = getNextLook(answer, { now, lateRenewal });

  if (answer.missing.length === 0) {
    return next;
  }

  return Math.min(now + MINUTE, next ?? Number.POSITIVE_INFINITY);
};

export const createSnapshot = (
  answer: Answer,
  {
    identity,
    now,
    isFresh,
    rules: { catalog, lateRenewal },
  }: {
    identity: Snapshot["identity"];
    now: number;
    isFresh: boolean;
    rules: Pick<AccessRules, "catalog" | "lateRenewal">;
  },
): Snapshot => {
  const recheckAt = getRecheckAt(answer, { now, lateRenewal });

  const entitlements = Object.entries(answer.features).map(
    ([name, one]): [string, SnapshotEntitlement] => [
      catalog.features.get(name)?.key ?? name,
      {
        access: one.access,
        limit: "limit" in one ? one.limit : null,
        recheckAt,
        ...formatSource(
          one.access === "granted" ? one.from : null,
          lateRenewal,
        ),
      },
    ],
  );

  return {
    identity,
    entitlements: Object.fromEntries(entitlements),
    evidence: {
      source: "network",
      issuedAt: now,
      revalidatedAt: isFresh ? now : null,
      integrity: "unknown",
    },
  };
};
