import type { AccessRow } from "src/types/AccessRow";
import type { AccessRules } from "src/types/internal/AccessRules";
import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";
import { GIFT } from "src/utils/constants/gift";
import { getUntil } from "src/utils/internal/getUntil";
import { isCounted } from "src/utils/internal/isCounted";
import { isUnconfirmed } from "src/utils/internal/isUnconfirmed";

const getEnd = ({ ends }: OpenPlan) =>
  ends?.at.getTime() ?? Number.MAX_SAFE_INTEGER;

const byStrength = (one: OpenPlan, other: OpenPlan) => {
  if ((one.trouble === null) !== (other.trouble === null)) {
    return one.trouble === null ? -1 : 1;
  }

  return getEnd(other) - getEnd(one);
};

const byLatest = ({ at: one }: PastPlan, { at: other }: PastPlan) =>
  (other?.getTime() ?? 0) - (one?.getTime() ?? 0);

export const listPlans = (
  rows: readonly (AccessRow | null)[],
  { now, rules }: { now: number; rules: AccessRules },
): { open: OpenPlan[]; past: PastPlan[] } => {
  const open: OpenPlan[] = [];
  const past: PastPlan[] = [];

  const all = [...rules.marks.keys(), GIFT].flatMap((source) =>
    rows
      .flatMap((row) => row?.sources[source] ?? [])
      .flatMap(({ held, asked }) => held.map((one) => ({ source, one, asked })))
      .filter(({ one }) => isCounted(one, rules)),
  );

  for (const { source, one, asked } of all) {
    if (one.status === "over") {
      const { plan, because, at, returns } = one;

      past.push({ source, plan, because, at, returns });

      continue;
    }

    const { plan, by, ends, trouble, isTest } = one;
    const until = getUntil(one, rules.lateRenewal);

    if (until === null || now < until) {
      open.push({ source, plan, by, ends, trouble, isTest });
    } else if (
      !isUnconfirmed(one, { asked, now, lateRenewal: rules.lateRenewal })
    ) {
      const because = trouble ?? "ended";
      const at = ends?.at ?? null;

      past.push({ source, plan, because, at, returns: null });
    }
  }

  return { open: open.sort(byStrength), past: past.sort(byLatest) };
};
