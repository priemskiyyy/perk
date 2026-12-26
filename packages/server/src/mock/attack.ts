import type { Duration } from "@priemskiyyy/relay";

import type { Accident } from "src/types/internal/Accident";
import type { LooseStage } from "src/types/internal/LooseStage";

const KINDS: readonly Accident["kind"][] = [
  "the webhook gets lost",
  "the webhook comes twice",
  "the shop is down for 6 hours",
];

const createFailure = (
  error: unknown,
  { accident, webhooks }: { accident: Accident | null; webhooks: number },
) => {
  const reason = error instanceof Error ? error.message : `${error}`;

  const story =
    accident === null
      ? "Nothing went wrong in this one."
      : `In this one, ${accident.kind}: number ${accident.at} of ${webhooks}.`;

  return new Error(`${reason}\n\n${story}`, { cause: error });
};

export const attack = async (
  start: (accident: Accident | null) => LooseStage,
  {
    act,
    check,
    after = "2d",
  }: {
    act: (stage: LooseStage) => Promise<unknown>;
    check: (stage: LooseStage) => unknown;
    after?: Duration;
  },
): Promise<{ attacks: number }> => {
  const play = async (accident: Accident | null) => {
    const stage = start(accident);

    await act(stage);

    const webhooks = stage.countWebhooks();

    await stage.advance(after);

    try {
      await check(stage);
    } catch (error) {
      throw createFailure(error, { accident, webhooks });
    }

    return webhooks;
  };

  const webhooks = await play(null);

  const accidents = Array.from({ length: webhooks }, (_, index) =>
    KINDS.map((kind): Accident => ({ kind, at: index + 1 })),
  ).flat();

  for (const accident of accidents) {
    await play(accident);
  }

  return { attacks: accidents.length };
};
