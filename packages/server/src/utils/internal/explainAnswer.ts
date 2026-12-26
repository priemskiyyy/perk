import type { ActiveHeld } from "src/types/ActiveHeld";
import type { Answer } from "src/types/Answer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { OverHeld } from "src/types/OverHeld";
import type { PastPlan } from "src/types/PastPlan";

const WAYS: Record<ActiveHeld["by"], string> = {
  purchase: "they pay",
  trial: "a free trial",
  family: "somebody in their family pays",
  gift: "you gave it to them",
};

const REASONS: Record<
  OverHeld["because"],
  (past: Pick<PastPlan, "at" | "returns">) => string
> = {
  ended: ({ at }) => `it ended on ${formatDay(at)}`,
  payment: ({ at }) => `their card was declined, since ${formatDay(at)}`,
  refunded: ({ at }) => `they got their money back on ${formatDay(at)}`,
  paused: ({ returns }) =>
    returns === null
      ? "they paused it"
      : `they paused it, and it comes back on ${formatDay(returns)}`,
};

const formatDay = (date: Date | null) =>
  date?.toISOString().slice(0, 10) ?? "an unknown day";

const formatEnd = ({ ends }: OpenPlan, now: number) => {
  if (ends === null) {
    return "without an end that we know";
  }

  if (ends.at.getTime() <= now) {
    return `should have renewed on ${formatDay(ends.at)}, and we still wait`;
  }

  return `${ends.then} on ${formatDay(ends.at)}`;
};

const formatOpen = (open: OpenPlan, now: number) => {
  const { plan, by, source, trouble, isTest } = open;

  return [
    `${plan} is open: ${WAYS[by]} (${source}), ${formatEnd(open, now)}`,
    ...(trouble === null ? [] : [", but the last payment failed"]),
    ...(isTest ? [", with test money"] : []),
  ].join("");
};

export const explainAnswer = (
  { plans, was, missing }: Omit<Answer, "features">,
  { owner, now }: { owner: string; now: number },
): string[] => {
  const lines = [
    ...plans.map((open) => formatOpen(open, now)),
    ...was.map(
      (past) =>
        `${past.plan} is over (${past.source}): ${REASONS[past.because](past)}`,
    ),
    ...missing.map(
      (source) => `${source} did not answer about them yet. Is it down?`,
    ),
  ];

  if (lines.length === 0) {
    return [
      `Nobody knows a purchase of "${owner}". Does the app use the same id there?`,
    ];
  }

  return lines;
};
