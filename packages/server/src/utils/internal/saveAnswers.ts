import type { AccessRow } from "src/types/AccessRow";
import type { ShopAnswer } from "src/types/internal/ShopAnswer";
import { EMPTY_ROW } from "src/utils/constants/row";

export const saveAnswers = (
  row: AccessRow | null,
  answers: readonly ShopAnswer[],
): AccessRow => {
  const { sources, told } = row ?? EMPTY_ROW;

  const newer = answers.filter(
    ({ source, facts }) => (sources[source]?.asked ?? 0) <= facts.asked,
  );

  return {
    sources: {
      ...sources,
      ...Object.fromEntries(newer.map(({ source, facts }) => [source, facts])),
    },
    told,
  };
};
