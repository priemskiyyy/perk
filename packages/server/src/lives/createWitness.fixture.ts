import type { FakeShop } from "src/adapters/fakeShop.fixture";
import { isOpenLife, isRenewing } from "src/lives/isOpenLife.fixture";
import type { Answer } from "src/types/Answer";
import { DAY } from "src/utils/constants/time";

const HOURS_BETWEEN_LOOKS = 26;
const HOURS_AFTER_OUTAGE = 9;
const HOURS_NOBODY_COULD_ASK = 3;

type Moment = { isOpen: boolean; hour: number; now: number; outage: number };

const formatOpen = (isOpen: boolean) => (isOpen ? "open" : "closed");

/**
 * Holds what the server says about one shop against two things: what this
 * shop answered last, which it always has to say, and the truth, which it may
 * miss for a day when a webhook got lost.
 */
export const createWitness = (source: string, shop: FakeShop<unknown>) => {
  const last = { isOpen: false, isSaid: false };
  let wrongSince: number | null = null;

  const getWrongAnswer = (
    from: Answer["plans"][number] | undefined,
    now: number,
  ) => {
    const life = shop.answers.get("ada") ?? null;

    const isAnswered =
      life !== null && isOpenLife(life, { now, lateRenewal: DAY });

    if (isAnswered !== (from !== undefined)) {
      return `${source} answered ${life?.state}, and the server says ${formatOpen(!isAnswered)}`;
    }

    const isLate = life?.state === "late";

    if (from !== undefined && isLate !== (from.trouble === "payment")) {
      return `${source} answered ${life?.state}, and the server says trouble: ${from.trouble}`;
    }

    return null;
  };

  const getEarlyGoodbye = (isSaid: boolean, { hour, outage }: Moment) => {
    const life = shop.answers.get("ada") ?? null;
    const isDown = outage === hour;

    if (!isDown || isSaid || !last.isSaid || life === null) {
      return null;
    }

    return isRenewing(life)
      ? `${source} was down, and the server closed the door on a renewal that nobody could ask about`
      : null;
  };

  const getMissedTruth = (
    isSaid: boolean,
    { isOpen, hour, outage }: Moment,
  ) => {
    if (isSaid === isOpen) {
      wrongSince = null;

      return null;
    }

    const isNew = wrongSince === null;
    const since = wrongSince ?? hour;

    wrongSince = since;

    const isServerWho =
      isNew && isOpen === last.isOpen && isSaid !== last.isSaid;

    if (isServerWho && isOpen && hour - outage >= HOURS_NOBODY_COULD_ASK) {
      return `${source} was not asked before the door was closed on somebody who pays`;
    }

    const allowed =
      HOURS_BETWEEN_LOOKS + Math.max(0, outage - since + HOURS_AFTER_OUTAGE);

    if (hour - since > allowed) {
      return `${source} is ${formatOpen(isOpen)}, and the server missed that for ${hour - since} hours`;
    }

    return null;
  };

  return {
    see: (
      { plans, missing }: Pick<Answer, "plans" | "missing">,
      moment: Moment,
    ): string | null => {
      if (missing.includes(source)) {
        return null;
      }

      const from = plans.find((plan) => plan.source === source);
      const isSaid = from !== undefined;

      const wrong =
        getWrongAnswer(from, moment.now) ??
        getEarlyGoodbye(isSaid, moment) ??
        getMissedTruth(isSaid, moment);

      last.isOpen = moment.isOpen;
      last.isSaid = isSaid;

      return wrong;
    },
  };
};
