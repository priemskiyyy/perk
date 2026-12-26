import type { PlannedKind } from "src/types/internal/PlannedKind";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isRecord } from "src/utils/common/isRecord";

const PLANNED: Readonly<Record<PlannedKind, true>> = {
  again: true,
  waiting: true,
  newcomer: true,
};

export const parseLater = (
  input: unknown,
): { source: string; owner: string; kind: PlannedKind } => {
  const { source, owner, kind } = isRecord(input) ? input : {};

  if (typeof source !== "string" || typeof owner !== "string") {
    throw new Error(
      "This version of perk-server cannot read a look that was saved.",
    );
  }

  return { source, owner, kind: isKeyOf(PLANNED, kind) ? kind : "again" };
};
