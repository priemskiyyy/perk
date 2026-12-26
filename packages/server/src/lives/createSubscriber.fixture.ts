import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { Random } from "src/lives/createRandom.fixture";
import { isOpenLife, isRenewing } from "src/lives/isOpenLife.fixture";
import { DAY, HOUR } from "src/utils/constants/time";

export const createSubscriber = (
  shop: FakeShop<unknown>,
  { random, hasForever }: { random: Random; hasForever: boolean },
) => {
  let arrivesAt: number | null = null;

  const { lives } = shop;

  const become = (state: Life["state"], life: { start: Date; end: Date }) => {
    lives.set("ada", { state, ...life });

    return true;
  };

  const buy = (at: number) => {
    const dice = random();
    const days = 2 * DAY + Math.floor(dice * 200) * HOUR;

    lives.set("ada", {
      state: dice < 0.3 ? "trial" : "paid",
      start: new Date(at),
      end: hasForever && dice > 0.95 ? null : new Date(at + days),
    });

    return true;
  };

  const pay = ({ start }: Life, at: number) => {
    const arrival = arrivesAt ?? at + Math.floor(random() * 4) * HOUR;

    if (at < arrival) {
      arrivesAt = arrival;

      return false;
    }

    arrivesAt = null;

    if (random() < 0.8) {
      const days = 3 + Math.floor(random() * 9);

      return become("paid", { start, end: new Date(at + days * DAY) });
    }

    return become("late", { start, end: new Date(at) });
  };

  const decide = (life: Life, at: number) => {
    const { state, start, end } = life;
    const dice = random();
    const now = new Date(at);

    if (!isOpenLife(life, { now: at, lateRenewal: 0 })) {
      return buy(at);
    }

    if (end === null) {
      return false;
    }

    if (state === "late") {
      return dice < 0.5
        ? become("paid", { start, end: new Date(at + 7 * DAY) })
        : become("locked", { start, end: now });
    }

    if (dice < 0.4) {
      return become("leaving", { start, end });
    }

    if (dice < 0.6) {
      return become("refunded", { start, end: now });
    }

    if (dice < 0.7) {
      return become("paused", { start, end: now });
    }

    if (state === "leaving") {
      return become("paid", { start, end });
    }

    return false;
  };

  return {
    passHour: (at: number) => {
      const life = lives.get("ada");

      if (
        life !== undefined &&
        isRenewing(life) &&
        life.end !== null &&
        at >= life.end.getTime()
      ) {
        return pay(life, at);
      }

      if (random() >= 1 / 60) {
        return false;
      }

      return life === undefined ? buy(at) : decide(life, at);
    },
    isOpen: (at: number) => {
      const life = lives.get("ada");

      return (
        life !== undefined &&
        (isRenewing(life) || isOpenLife(life, { now: at, lateRenewal: 0 }))
      );
    },
  };
};
