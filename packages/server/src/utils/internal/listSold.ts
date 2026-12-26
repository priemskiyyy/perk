import type { SoldPlan } from "src/types/internal/SoldPlan";

export const listSold = <TPlan extends string, TSold>(plans: {
  readonly [TName in TPlan]: TSold | null;
}): SoldPlan<TPlan, TSold>[] => {
  const list: SoldPlan<TPlan, TSold>[] = [];

  for (const plan in plans) {
    const sold = plans[plan];

    if (sold !== null) {
      list.push({ plan, sold });
    }
  }

  return list;
};
