import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsDecision } from "src/types/internal/DevtoolsDecision";
import { getAmountAccess } from "src/utils/internal/getAmountAccess";

export const getLimitDecisions = ({
  limits,
}: PerkDiagnostics): DevtoolsDecision[] =>
  limits.map(({ name, key, limit, recheckAt }) => ({
    name,
    key,
    access: getAmountAccess(limit),
    text: `${limit}`,
    recheckAt,
  }));
