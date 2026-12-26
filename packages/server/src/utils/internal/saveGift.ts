import type { AccessRow } from "src/types/AccessRow";
import type { ActiveHeld } from "src/types/ActiveHeld";
import { EMPTY_ROW } from "src/utils/constants/row";
import { GIFT } from "src/utils/constants/gift";

export const saveGift = (
  saved: AccessRow | null,
  { plan, gift, now }: { plan: string; gift: ActiveHeld | null; now: number },
): AccessRow => {
  const row = saved ?? EMPTY_ROW;
  const others = row.sources[GIFT]?.held.filter((one) => one.plan !== plan);
  const held = [...(others ?? []), ...(gift === null ? [] : [gift])];

  return {
    ...row,
    sources: { ...row.sources, [GIFT]: { held, asked: now, sold: "" } },
  };
};
