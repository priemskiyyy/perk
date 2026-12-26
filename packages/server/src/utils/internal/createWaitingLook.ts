import type { Duration, PartOrder } from "@priemskiyyy/relay";

import type { PlannedKind } from "src/types/internal/PlannedKind";

const PLACES: Readonly<Record<PlannedKind, string>> = {
  again: "waiting",
  waiting: "waiting",
  newcomer: "newcomer",
};

export const createWaitingLook = (
  input: { source: string; owner: string; kind: PlannedKind },
  wait: Duration,
): PartOrder => ({
  job: "later",
  input,
  key: `${PLACES[input.kind]}:${input.source}:${input.owner}`,
  until: "done",
  lane: "",
  in: wait,
});
