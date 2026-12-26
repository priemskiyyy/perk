import type { AccessRow } from "src/types/AccessRow";
import type { Answer } from "src/types/Answer";
import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { AccessRules } from "src/types/internal/AccessRules";
import type { Feature } from "src/types/internal/Feature";
import type { LimitAnswer } from "src/types/LimitAnswer";
import { getBest } from "src/utils/internal/getBest";
import { isBetter } from "src/utils/internal/isBetter";
import { listDoubts } from "src/utils/internal/listDoubts";
import { listPlans } from "src/utils/internal/listPlans";

export const createAnswer = (
  rows: readonly (AccessRow | null)[],
  {
    now,
    rules,
    silent = [],
  }: { now: number; rules: AccessRules; silent?: readonly string[] },
): Answer => {
  const { open, past } = listPlans(rows, { now, rules });
  const doubts = rows.flatMap((row) => listDoubts(row, { now, rules }));
  const { features, plans } = rules.catalog;

  const uncertain = new Set(doubts.flatMap((doubt) => doubt.plans));

  const unheard = new Set(
    silent.flatMap((source) => rules.sold.get(source) ?? []),
  );

  const createFeatureAnswer = (
    name: string,
    { free }: Feature,
  ): EntitlementAnswer | LimitAnswer => {
    const getLevel = (plan: string) =>
      plans.get(plan)?.levels.get(name) ?? free;

    const level = getBest(
      open.map(({ plan }) => getLevel(plan)),
      free,
    );

    const more = [...plans.keys()].filter((plan) =>
      isBetter(getLevel(plan), level),
    );

    if (more.some((plan) => uncertain.has(plan))) {
      return { access: "unknown" };
    }

    if (level === false || level === 0) {
      if (more.some((plan) => unheard.has(plan))) {
        return { access: "unknown" };
      }

      return {
        access: "denied",
        because: "plan",
        plans: more,
        was: past.find(({ plan }) => more.includes(plan)) ?? null,
      };
    }

    const from =
      level === free
        ? null
        : (open.find(({ plan }) => getLevel(plan) === level) ?? null);

    if (level === true) {
      return { access: "granted", from };
    }

    return { access: "granted", limit: level, from, plans: more };
  };

  return {
    features: Object.fromEntries(
      [...features].map(([name, feature]) => [
        name,
        createFeatureAnswer(name, feature),
      ]),
    ),
    plans: open,
    was: past,
    missing: [...new Set([...doubts.map(({ source }) => source), ...silent])],
  };
};
