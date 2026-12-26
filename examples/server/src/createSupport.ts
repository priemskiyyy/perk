import type { LumenPerk } from "src/types/LumenPerk";

export const createSupport = <TTransaction>(perk: LumenPerk<TTransaction>) => {
  const get = (id: string) => perk.for({ type: "user", id });

  return {
    explain: (id: string) => get(id).explain(),
    thank: (id: string, until: Date) => get(id).gift.give("pro", { until }),
    takeBack: (id: string) => get(id).gift.revoke("pro"),
    forget: (id: string) => get(id).forget(),
  };
};
