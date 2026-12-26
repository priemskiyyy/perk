import type { AccessRow } from "src/types/AccessRow";
import type { Answer } from "src/types/Answer";
import type { Change } from "src/types/Change";
import type { Catalog } from "src/types/internal/Catalog";
import type { OpenPlan } from "src/types/OpenPlan";
import type { Owner } from "src/types/Owner";
import type { ToldState } from "src/types/ToldState";
import { DAY } from "src/utils/constants/time";

const getSince = ({ sources }: AccessRow, { source, plan }: OpenPlan) => {
  const held = sources[source]?.held.find(
    (one) => one.plan === plan && one.status === "active",
  );

  return held?.status === "active" ? held.since : null;
};

const getState = (from: OpenPlan | undefined): ToldState => {
  if (from === undefined) {
    return "closed";
  }

  return from.trouble === null ? "open" : "trouble";
};

const isRenamed = (
  { told }: AccessRow,
  { plans }: Pick<Catalog, "plans">,
): boolean =>
  Object.entries(told ?? {}).some(
    ([plan, state]) => state !== "closed" && !plans.has(plan),
  );

export const createChanges = (
  row: AccessRow,
  {
    owner,
    answer,
    now,
    catalog,
  }: {
    owner: Owner;
    answer: Pick<Answer, "plans" | "was">;
    now: number;
    catalog: Pick<Catalog, "plans">;
  },
): { told: NonNullable<AccessRow["told"]>; changes: Change[] } => {
  const isBringing = (held: string, plan: string) =>
    catalog.plans.get(held)?.brings.includes(plan) === true;

  const createChange = (
    plan: string,
    from: OpenPlan | undefined,
  ): Change | null => {
    const heard = row.told?.[plan];
    const before = heard ?? "closed";
    const next = getState(from);

    if (before === next) {
      return null;
    }

    if (from === undefined) {
      const was = answer.was.find((one) => isBringing(one.plan, plan)) ?? null;

      return { owner, plan, kind: "closed", was };
    }

    if (before !== "closed") {
      return {
        owner,
        plan,
        kind: next === "trouble" ? "trouble" : "recovered",
        from,
      };
    }

    const since = getSince(row, from);
    const isOld = since !== null && now - since.getTime() > DAY;
    const isFound = heard === undefined && (isOld || isRenamed(row, catalog));

    return { owner, plan, kind: isFound ? "found" : "opened", from };
  };

  const plans = [...catalog.plans.keys()].map((plan) => ({
    plan,
    from: answer.plans.find((one) => isBringing(one.plan, plan)),
  }));

  return {
    told: Object.fromEntries(
      plans.map(({ plan, from }) => [plan, getState(from)]),
    ),
    changes: plans.flatMap(({ plan, from }) => createChange(plan, from) ?? []),
  };
};
