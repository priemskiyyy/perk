import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";
import type { Refusal } from "src/types/Refusal";
import { checkFeature } from "src/utils/internal/checkFeature";
import { createRefusal } from "src/utils/internal/createRefusal";

const STATUS: Readonly<Record<Refusal["code"], 402 | 503>> = {
  NOT_INCLUDED: 402,
  LIMIT_REACHED: 402,
  ACCESS_UNKNOWN: 503,
};

export const findRefusal = async (
  { perk, owners }: { perk: Pick<LooseServer, "for">; owners: Owners },
  asked: { feature: string; counted: { used: number } | undefined },
) => {
  const answer = await checkFeature(perk.for(...owners), asked);

  if (answer.access === "granted") {
    return null;
  }

  const refusal = createRefusal(asked.feature, answer);

  return { refusal, status: STATUS[refusal.code] };
};
