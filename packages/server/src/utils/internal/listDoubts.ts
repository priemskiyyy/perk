import type { AccessRow } from "src/types/AccessRow";
import type { AccessRules } from "src/types/internal/AccessRules";
import type { Doubt } from "src/types/internal/Doubt";
import { isCounted } from "src/utils/internal/isCounted";
import { isUnconfirmed } from "src/utils/internal/isUnconfirmed";

export const listDoubts = (
  row: AccessRow | null,
  { now, rules }: { now: number; rules: AccessRules },
): Doubt[] =>
  [...rules.marks].flatMap(([source, mark]): Doubt[] => {
    const facts = row?.sources[source];

    if (facts === undefined || facts.sold !== mark) {
      return [{ source, isNew: true, plans: rules.sold.get(source) ?? [] }];
    }

    const { held, asked } = facts;
    const { lateRenewal } = rules;

    const plans = held
      .filter((one) => isCounted(one, rules))
      .filter((one) => isUnconfirmed(one, { asked, now, lateRenewal }))
      .map(({ plan }) => plan);

    return plans.length === 0 ? [] : [{ source, isNew: false, plans }];
  });
