import { describe, expect, test } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { customers } from "src/mock/customers";
import { perk } from "src/shop.fixture";
import type { CustomerKind } from "src/types/CustomerKind";
import { DAY } from "src/utils/constants/time";

const WORDS: Record<
  CustomerKind,
  { access: "granted" | "denied"; words: string }
> = {
  "never paid": {
    access: "denied",
    words:
      'Nobody knows a purchase of "ada". Does the app use the same id there?',
  },
  "on a trial": {
    access: "granted",
    words: "premium is open: a free trial (web), renews on 2026-01-08",
  },
  subscriber: {
    access: "granted",
    words: "premium is open: they pay (web), renews on 2026-01-31",
  },
  "paid for ever": {
    access: "granted",
    words: "premium is open: they pay (web), without an end that we know",
  },
  "in a family": {
    access: "granted",
    words:
      "premium is open: somebody in their family pays (web), renews on 2026-01-31",
  },
  tester: {
    access: "granted",
    words:
      "premium is open: they pay (web), renews on 2026-01-31, with test money",
  },
  leaving: {
    access: "granted",
    words: "premium is open: they pay (web), closes on 2026-01-31",
  },
  "card declined": {
    access: "granted",
    words:
      "premium is open: they pay (web), without an end that we know, but the last payment failed",
  },
  "locked out": {
    access: "denied",
    words: "premium is over (web): their card was declined, since 2026-01-01",
  },
  "money back": {
    access: "denied",
    words: "premium is over (web): they got their money back on 2026-01-01",
  },
  paused: {
    access: "denied",
    words:
      "premium is over (web): they paused it, and it comes back on 2026-01-31",
  },
};

describe("everybody you will meet", () => {
  test.each(Object.entries(WORDS))("%s", async (name, { access, words }) => {
    const become = Object.entries(customers).find(([kind]) => kind === name);
    const ada = createTestPerk(perk).customer("ada");

    await become?.[1](ada, "premium", "web");

    expect((await ada.check("allQuotes")).access).toBe(access);
    expect((await ada.explain())[0]).toBe(words);
  });

  test("the list is whole", () => {
    expect(Object.keys(customers).sort()).toEqual(Object.keys(WORDS).sort());
  });
});

describe("attack", () => {
  test("whatever happens to a webhook, the end is right", async () => {
    const { attacks } = await createTestPerk(perk).attack({
      act: async (app) => {
        const ada = app.customer("ada");

        await ada.buy("premium", { at: "web", trial: "7d" });
        await app.advance("40d");
        await ada.subscription.cancel();
        await ada.subscription.uncancel();
        await ada.payment.fail();
        await ada.payment.succeed();
        await ada.buy("studio", { at: "web" });
      },
      check: async (app) => {
        const { features } = await app.customer("ada").state();

        expect(features.allQuotes.access).toBe("granted");
        expect(features.export.access).toBe("granted");
        expect(
          app.changes.filter(
            ({ kind, plan }) => kind === "opened" && plan === "studio",
          ),
        ).toHaveLength(1);
      },
    });

    expect(attacks).toBeGreaterThan(15);
  });

  test("it says which webhook broke your work", async () => {
    const letters: string[] = [];

    const fragile = createTestPerk(perk, {
      changed: async ({ kind }) => {
        letters.push(kind);
      },
    });

    await expect(
      fragile.attack({
        act: async (app) => {
          letters.length = 0;

          const ada = app.customer("ada");

          await ada.buy("premium", { at: "web" });
          await ada.payment.fail();
        },
        check: () => {
          expect(letters).toEqual(["opened", "trouble"]);
        },
        after: "1h",
      }),
    ).rejects.toThrow("In this one, the webhook gets lost: number 1 of 2.");
  });

  test("it says when nothing went wrong, and the check fails all the same", async () => {
    await expect(
      createTestPerk(perk).attack({
        act: async (app) => {
          app.adapters.web.webhooks = "get lost";
          await app.customer("ada").buy("premium", { at: "web" });
        },
        check: (app) => {
          expect(app.changes).toHaveLength(1);
        },
        after: "1h",
      }),
    ).rejects.toThrow("Nothing went wrong in this one.");
  });
});

test("a change waits for a mail service that is away for half an hour", async () => {
  const mail = { isAway: true, letters: 0 };

  const app = createTestPerk(perk, {
    changed: async () => {
      if (mail.isAway) {
        throw new Error("The mail service is away.");
      }

      mail.letters += 1;
    },
  });

  await app.customer("ada").buy("premium", { at: "web" });
  await app.advance("30m");
  mail.isAway = false;
  await app.advance("30m");

  expect(mail.letters).toBe(1);
});

describe("a customer", () => {
  test("has to say which, when there are two purchases, by the shop or the plan", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.buy("premium", { at: "web" });

    await expect(ada.payment.fail()).rejects.toThrow(
      'ada has bought premium at phone and premium at web. Say which: { at: "phone", of: "premium" }.',
    );

    await ada.payment.refund({ at: "phone" });
    await ada.buy("studio", { at: "web" });
    await expect(ada.subscription.cancel({ at: "web" })).rejects.toThrow(
      "ada has bought premium at web and studio at web.",
    );

    await ada.subscription.cancel({ of: "studio" });
    await ada.payment.fail({ at: "web", of: "premium" });

    expect(app.adapters.web.customers.get("ada")).toMatchObject([
      { plan: "premium", state: "late", isLeaving: false },
      { plan: "studio", state: "paid", isLeaving: true },
    ]);

    await expect(
      ada.payment.fail({ of: "studio", at: "phone" }),
    ).rejects.toThrow("ada has bought no studio at phone that could change.");
  });

  test("a trial becomes a purchase, and a purchase renews by itself", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", trial: "7d" });

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { by: "trial" },
    });

    await app.advance("8d");

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { by: "purchase", ends: { at: new Date("2026-02-07") } },
    });
    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("whoever pays when the trial is over has a purchase", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await ada.buy("premium", { at: "web", trial: "7d" });
    await ada.payment.fail();
    await ada.payment.succeed();

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { by: "purchase", trouble: null, ends: { then: "renews" } },
    });
  });

  test("whoever is in a family stays so when its card works again", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await ada.buy("premium", { at: "web", by: "family" });
    await ada.payment.fail();
    await ada.payment.succeed();

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { by: "family", trouble: null },
    });
  });

  test("what is over cannot change, and buying again begins anew", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.subscription.cancel();
    await app.advance("31d");
    await expect(ada.payment.fail()).rejects.toThrow(
      "ada has bought nothing that could change.",
    );

    await ada.buy("premium", { at: "web" });
    expect(app.adapters.web.customers.get("ada")).toHaveLength(1);
    expect(await ada.check("allQuotes")).toMatchObject({
      from: { ends: { then: "renews" } },
    });
  });

  test("one of two purchases moves to somebody who has one, and both hear of it", async () => {
    const app = createTestPerk(perk);
    const [ada, bob] = [app.customer("ada"), app.customer("bob")];

    await ada.buy("premium", { at: "web" });
    await bob.buy("premium", { at: "phone" });
    await bob.buy("studio", { at: "web" });
    await bob.buy("premium", { at: "web" });
    await bob.subscription.transferTo("ada", { of: "studio" });

    expect(app.getStory().slice(-2)).toEqual([
      "studio closed",
      "studio opened",
    ]);
    expect(app.adapters.web.customers.get("ada")).toMatchObject([
      { plan: "premium" },
      { plan: "studio" },
    ]);
    expect(app.adapters.web.customers.get("bob")).toMatchObject([
      { plan: "premium" },
    ]);
    expect((await bob.check("allQuotes")).access).toBe("granted");
  });

  test("everybody renews an hour after their own day, in order, and whoever canceled ends on it", async () => {
    const app = createTestPerk(perk);
    const start = (await app.now()).getTime();

    await app.customer("ada").buy("premium", { at: "web", every: "20d" });
    await app.customer("bob").buy("premium", { at: "web", every: "10d" });
    await app.customer("cleo").buy("premium", { at: "web", every: "15d" });
    await app.customer("cleo").subscription.cancel();

    const { customers } = app.adapters.web;

    const getDays = (id: string) =>
      ((customers.get(id)?.[0]?.end?.getTime() ?? 0) - start) / DAY;

    await app.advance("10d");
    expect(getDays("bob")).toBe(10);

    await app.advance("1h");
    expect(getDays("bob")).toBe(20);
    expect(customers.get("cleo")).toMatchObject([{ state: "paid" }]);

    await app.advance("119h");
    expect(customers.get("cleo")).toMatchObject([{ state: "ended" }]);

    await app.advance("6d");
    expect(getDays("ada")).toBe(40);
    expect(getDays("bob")).toBe(30);
    expect(app.getStory()).toEqual([
      "premium opened",
      "premium opened",
      "premium opened",
      "premium closed",
    ]);
  });

  test("a shop with plain state ends what nobody renews, on its day", async () => {
    const app = createTestPerk(perk);
    const { customers } = app.adapters.web;
    const end = new Date((await app.now()).getTime() + 2 * DAY);

    customers.set("ada", [{ plan: "premium", end, isLeaving: true }]);
    customers.set("bob", [{ plan: "premium", end, every: "1d" }]);
    await app.advance("2d");

    expect(customers.get("ada")).toMatchObject([{ state: "ended" }]);
    expect(customers.get("bob")).toMatchObject([{ end }]);

    await app.advance("1h");

    expect(customers.get("bob")).toMatchObject([
      { end: new Date(end.getTime() + DAY) },
    ]);
  });

  test("a pause comes back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.subscription.pause();
    await ada.subscription.resume();

    expect(app.getStory()).toEqual([
      "premium opened",
      "premium closed",
      "premium opened",
    ]);
  });
});
