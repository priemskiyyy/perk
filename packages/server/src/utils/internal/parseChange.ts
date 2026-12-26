import type { Change } from "src/types/Change";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isRecord } from "src/utils/common/isRecord";
import { isOpenFacts } from "src/utils/internal/isOpenFacts";
import { isPastFacts } from "src/utils/internal/isPastFacts";
import { reviveDates } from "src/utils/internal/reviveDates";

const OPENING: Readonly<Record<Exclude<Change["kind"], "closed">, true>> = {
  opened: true,
  found: true,
  trouble: true,
  recovered: true,
};

const isFromShop = (
  facts: unknown,
): facts is Readonly<Record<string, unknown>> =>
  isRecord(facts) && typeof facts["source"] === "string";

const isChange = (change: unknown): change is Change => {
  if (!isRecord(change) || !isRecord(change["owner"])) {
    return false;
  }

  const { owner, plan, kind, from, was } = change;

  if (
    typeof owner["type"] !== "string" ||
    typeof owner["id"] !== "string" ||
    typeof plan !== "string"
  ) {
    return false;
  }

  if (kind === "closed") {
    return was === null || (isFromShop(was) && isPastFacts(was));
  }

  return isKeyOf(OPENING, kind) && isFromShop(from) && isOpenFacts(from);
};

export const parseChange = (input: unknown): Change => {
  const change: unknown = JSON.parse(JSON.stringify(input), reviveDates);

  if (!isChange(change)) {
    throw new Error(
      "This version of perk-server cannot read a change that was saved.",
    );
  }

  return change;
};
