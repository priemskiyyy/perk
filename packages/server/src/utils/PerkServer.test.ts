import { entitlement, limit, PerkError } from "@priemskiyyy/perk";
import type { Duration } from "@priemskiyyy/relay";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import type { OverHeld } from "src/types/OverHeld";
import type { Owner } from "src/types/Owner";
import { DAY } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const createSignal = () => {
  let finish = () => {};

  const done = new Promise<void>((resolve) => {
    finish = resolve;
  });

  return { done, finish: () => finish() };
};

const team: Owner<"team"> = { type: "team", id: "t1" };

describe("somebody", () => {
  test("nobody yet: what is free, and which plans would open the rest", async () => {
    const ada = createTestPerk(perk).customer("ada");

    expect(await ada.check("allQuotes")).toEqual({
      access: "denied",
      because: "plan",
      plans: ["premium", "studio"],
      was: null,
    });
    expect(await ada.check("widgets")).toEqual({
      access: "granted",
      limit: 1,
      from: null,
      plans: ["premium", "studio"],
    });
    expect(await ada.explain()).toEqual([
      'Nobody knows a purchase of "ada". Does the app use the same id there?',
    ]);
  });

  test("pays, cancels, and is out when it ends", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });

    expect(await ada.check("allQuotes")).toMatchObject({
      access: "granted",
      from: { source: "web", ends: { then: "renews" } },
    });

    await app.advance("65d");
    await ada.subscription.cancel();

    expect((await ada.explain())[0]).toBe(
      "premium is open: they pay (web), closes on 2026-04-01",
    );

    await app.advance("24d");

    expect((await ada.check("allQuotes")).access).toBe("granted");

    await app.advance("1d");

    expect(await ada.check("allQuotes")).toMatchObject({
      access: "denied",
      was: { because: "ended" },
    });
    expect(app.getStory()).toEqual(["premium opened", "premium closed"]);
  });

  test("two shops: the best of both, and losing one keeps the other", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.buy("studio", { at: "web" });

    expect((await ada.state()).features).toMatchObject({
      export: { access: "granted", from: { source: "web" } },
      widgets: { limit: "unlimited" },
    });

    await ada.payment.refund({ at: "web" });

    expect((await ada.state()).features).toMatchObject({
      export: { access: "denied", was: { because: "refunded" } },
      widgets: { limit: 5 },
      allQuotes: { from: { source: "phone" } },
    });
    expect(app.getStory()).toEqual([
      "premium opened",
      "studio opened",
      "studio closed",
    ]);
    await expect(ada.subscription.cancel({ at: "web" })).rejects.toThrow(
      "ada has bought nothing at web that could change.",
    );
  });

  test("a declined card, on its way out and back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.payment.fail();

    expect(await ada.check("allQuotes")).toMatchObject({
      access: "granted",
      from: { trouble: "payment" },
    });

    await ada.payment.giveUp();

    expect(await ada.check("allQuotes")).toMatchObject({
      access: "denied",
      was: { because: "payment" },
    });
    expect(await ada.manage()).toEqual({
      source: "web",
      url: "https://web.test/ada",
    });

    await ada.payment.succeed();

    expect(app.getStory()).toEqual([
      "premium opened",
      "premium trouble",
      "premium closed",
      "premium opened",
    ]);
  });

  test("a new card in time is a recovery", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.payment.fail();
    await ada.payment.succeed();

    expect(app.getStory()).toEqual([
      "premium opened",
      "premium trouble",
      "premium recovered",
    ]);
  });

  test("a trouble at one shop says nothing while the other one is fine", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone", every: "365d" });
    await ada.buy("premium", { at: "web" });
    await ada.payment.fail({ at: "phone" });

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { source: "web", trouble: null },
    });
    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("a team lends its plan to its people, and ids stay apart", async () => {
    const app = createTestPerk(perk);

    await app.customer(team).buy("studio", { at: "web" });

    const ada = await app.customer("ada").check("export");
    const adaInTeam = await app.customer("ada", team).check("export");
    const namesake = await app.customer("t1").check("export");

    expect(ada.access).toBe("denied");
    expect(adaInTeam.access).toBe("granted");
    expect(namesake.access).toBe("denied");
    expect(app.changes[0]?.owner).toEqual(team);
  });

  test("an id that would be somebody else is refused", () => {
    expect(() => perk.for({ type: "user", id: "team:t1" })).toThrow(
      'The id of a user cannot begin with "team:"',
    );
    expect(() => perk.for({ type: "user", id: "" })).toThrow(PerkError);
    expect(() => perk.for({ type: "user", id: "a\0" })).toThrow(PerkError);
    expect(() => perk.for({ type: "user", id: "a".repeat(301) })).toThrow(
      "1 to 300 characters",
    );
  });

  test("nobody pays twice", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    expect(await ada.owns("premium")).toEqual({ status: "no" });

    await ada.buy("premium", { at: "phone" });

    expect(await ada.owns("premium")).toMatchObject({
      status: "yes",
      from: { source: "phone" },
    });
    expect(await ada.owns("studio")).toMatchObject({
      status: "another",
      from: { plan: "premium" },
    });

    app.adapters.web.status = "down";

    expect(await app.customer("bob").owns("studio")).toEqual({
      status: "unknown",
    });
  });

  test("a trial of one plan is in the way of another, as a purchase is", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await ada.buy("premium", { at: "phone", trial: "7d" });

    expect(await ada.owns("studio")).toMatchObject({
      status: "another",
      from: { plan: "premium", by: "trial" },
    });
  });

  test("a shop that is down now sells nothing, whatever it said yesterday", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    expect(await ada.owns("premium")).toEqual({ status: "no" });

    app.adapters.phone.webhooks = "get lost";
    await ada.buy("premium", { at: "phone" });
    app.adapters.phone.status = "down";

    expect(await ada.owns("premium")).toEqual({ status: "unknown" });
  });

  test("a subscription that is paused comes back by itself, so nothing else is sold", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.subscription.pause();

    expect(await ada.owns("studio")).toMatchObject({
      status: "paused",
      was: { plan: "premium", source: "phone" },
    });

    app.adapters.phone.webhooks = "get lost";
    app.adapters.web.webhooks = "get lost";
    await app.advance("60d");

    expect(await ada.owns("studio")).toEqual({ status: "no" });
  });

  test.each<[string, Pick<OverHeld, "because" | "returns">]>([
    ["paused without a day of return", { because: "paused", returns: null }],
    [
      "over for another reason",
      { because: "refunded", returns: new Date(Date.now() + 30 * DAY) },
    ],
  ])(
    "nobody knows whether one comes back that is %s, so another one is sold",
    async (_, over) => {
      const server = createTestPerk(perk).perk.with({
        adapters: {
          web: {
            ...perk.options.adapters.web,
            read: async () => [
              { plan: "premium", status: "over", at: null, ...over },
            ],
          },
        },
      });

      expect(
        await server.for({ type: "user", id: "ada" }).owns("studio"),
      ).toEqual({ status: "no" });
    },
  );

  test("what the team paused keeps nobody in it from buying", async () => {
    const app = createTestPerk(perk);
    const lead = app.customer(team);

    await lead.buy("premium", { at: "phone" });
    await lead.subscription.pause();

    expect(await app.customer("ada", team).owns("studio")).toEqual({
      status: "no",
    });
    expect((await lead.owns("studio")).status).toBe("paused");
  });

  test("one that the shop locked may never come back, so another one is sold", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.payment.fail();
    await ada.payment.giveUp();

    expect(await ada.owns("studio")).toEqual({ status: "no" });
  });

  test("everybody manages what they pay for, and nobody the plan of the team", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada", team);

    await app.customer(team).buy("studio", { at: "web", every: "365d" });

    expect((await ada.check("export")).access).toBe("granted");
    expect(await ada.manage()).toBeNull();

    await ada.buy("premium", { at: "phone" });

    expect(await ada.manage()).toEqual({
      source: "phone",
      url: "https://phone.test/ada",
    });
    expect(await app.customer(team).manage()).toEqual({
      source: "web",
      url: "https://web.test/team:t1",
    });
  });

  test("whoever has a gift, too, still manages what they pay for", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.gift.give("studio", { until: null });

    expect((await ada.state()).plans.map(({ source }) => source)).toContain(
      "gift",
    );
    expect(await ada.manage()).toMatchObject({ source: "phone" });
  });

  test("a card that failed and a pause can be managed, and what is over for good can not", async () => {
    const app = createTestPerk(perk);
    const failed = app.customer("failed");
    const paused = app.customer("paused");
    const refunded = app.customer("refunded");

    await failed.buy("premium", { at: "phone" });
    await failed.payment.giveUp();
    await paused.buy("premium", { at: "phone" });
    await paused.subscription.pause();
    await refunded.buy("premium", { at: "phone" });
    await refunded.payment.refund();

    expect(await failed.manage()).toMatchObject({ source: "phone" });
    expect(await paused.manage()).toMatchObject({ source: "phone" });
    expect(await refunded.manage()).toBeNull();
  });

  test("a gift is no test purchase", async () => {
    const ada = createTestPerk(perk.with({ testPurchases: "ignore" })).customer(
      "ada",
    );

    await ada.gift.give("premium", { until: null });

    expect((await ada.check("allQuotes")).access).toBe("granted");
  });

  test("a gift until a day that is none is refused, and nothing is saved", async () => {
    const ada = createTestPerk(perk).customer("ada");

    await expect(
      ada.gift.give("premium", { until: new Date("soon") }),
    ).rejects.toThrow(PerkError);
    expect((await ada.check("allQuotes")).access).toBe("denied");
  });

  test("right after a checkout of a team, everybody in it is asked again", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada", team);

    expect((await ada.check("export")).access).toBe("denied");

    app.adapters.web.webhooks = "get lost";
    await app.customer(team).buy("studio", { at: "web" });

    expect((await ada.refresh()).features.export.access).toBe("granted");
  });

  test("a present, and it does not stop anybody from buying", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const now = await app.now();

    await ada.gift.give("premium", {
      until: new Date(now.getTime() + 10 * 86_400_000),
    });
    await app.jobs.look(ada.owner);
    await app.run();

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { by: "gift", source: "gift" },
    });
    expect(await ada.owns("studio")).toEqual({ status: "no" });
    expect(await ada.manage()).toBeNull();

    await app.advance("11d");

    expect((await ada.check("allQuotes")).access).toBe("denied");
    expect(app.getStory()).toEqual(["premium opened", "premium closed"]);
  });

  test("a present that is taken back is gone, and a paid plan stays", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.gift.give("studio", { until: null });

    expect((await ada.check("export")).access).toBe("granted");

    await ada.gift.revoke("studio");

    expect((await ada.check("export")).access).toBe("denied");
    expect((await ada.check("allQuotes")).access).toBe("granted");
  });

  test("two presents at once both count, whichever is saved first", async () => {
    const times = [2_000, 1_000, 3_000, 3_000, 3_000];

    const server = perk.with({
      store: memory(),
      now: () => times.shift() ?? 4_000,
    });

    const ada = server.for({ type: "user", id: "ada" });

    await ada.gift.give("premium", { until: null });
    await ada.gift.give("studio", { until: null });

    const { plans } = await ada.state();

    expect(plans.map(({ plan }) => plan).sort()).toEqual(["premium", "studio"]);
  });

  test("room for one more, also when somebody has more than they may", async () => {
    const ada = createTestPerk(perk).customer("ada");

    expect(await ada.check("widgets", { used: 0 })).toMatchObject({
      access: "granted",
      left: 1,
    });
    expect(await ada.check("widgets", { used: 1 })).toEqual({
      access: "denied",
      because: "limit",
      limit: 1,
      used: 1,
      plans: ["premium", "studio"],
    });

    await ada.buy("premium", { at: "web" });

    expect(await ada.check("widgets", { used: 7 })).toEqual({
      access: "denied",
      because: "limit",
      limit: 5,
      used: 7,
      plans: ["studio"],
    });

    await ada.subscription.switchTo("studio");

    expect(await ada.check("widgets", { used: 7 })).toMatchObject({
      access: "granted",
      left: "unlimited",
    });
  });

  test("whoever may have none, and whoever nobody knows, is counted, too", async () => {
    const app = createTestPerk(
      new PerkServer({
        ...perk.options,
        plans: {
          ...perk.options.plans,
          free: { ...perk.options.plans.free, widgets: 0 },
        },
      }),
    );

    expect(
      await app.customer("ada").check("widgets", { used: 0 }),
    ).toMatchObject({ access: "denied", because: "plan" });

    app.adapters.web.status = "down";

    expect(await app.customer("bob").check("widgets", { used: 0 })).toEqual({
      access: "unknown",
    });
  });

  test("an account that moves to somebody else changes both", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const bob = app.customer("bob");

    await ada.buy("premium", { at: "phone" });
    await ada.subscription.transferTo(bob.owner);

    expect((await ada.check("allQuotes")).access).toBe("denied");
    expect((await bob.check("allQuotes")).access).toBe("granted");
  });

  test("test money, where you do not want it", async () => {
    const strict = perk.with({ testPurchases: "ignore" });
    const ada = createTestPerk(strict).customer("ada");

    await ada.buy("premium", { at: "web", isTest: true });

    expect((await ada.check("allQuotes")).access).toBe("denied");
  });

  test("whoever is forgotten was never there", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.gift.give("premium", { until: null });
    await ada.forget();

    expect((await ada.check("allQuotes")).access).toBe("denied");
  });
});

describe("what goes wrong", () => {
  test("a shop that is down locks nobody out, and somebody new is unknown", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const bob = app.customer("bob");

    await ada.buy("premium", { at: "phone" });
    app.adapters.phone.status = "down";
    app.adapters.web.status = "down";

    expect((await ada.refresh()).features.allQuotes.access).toBe("granted");
    expect(await bob.check("allQuotes")).toEqual({ access: "unknown" });
    expect((await bob.explain())[0]).toBe(
      "phone did not answer about them yet. Is it down?",
    );

    app.adapters.phone.status = "up";
    app.adapters.web.status = "up";

    expect((await bob.check("allQuotes")).access).toBe("denied");
  });

  test("a shop that is down at the renewal, for half a day: in all the time, and the renewal is found", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    await app.advance("719h");
    app.adapters.phone.status = "down";
    await app.advance("12h");

    expect((await ada.check("allQuotes")).access).toBe("granted");
    expect(app.troubles.length).toBeGreaterThan(5);

    app.adapters.phone.status = "up";
    await app.advance("2h");

    expect(await ada.check("allQuotes")).toMatchObject({
      from: { ends: { at: new Date("2026-03-02") } },
    });

    await app.advance("3d");

    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("whoever canceled is out on the second, without anybody's help, and has no day of patience", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    await ada.subscription.cancel();
    await app.advance("29d");
    app.adapters.phone.status = "down";
    await app.advance("23h");

    expect((await ada.check("allQuotes")).access).toBe("granted");

    await app.advance("1h");

    expect((await ada.check("allQuotes")).access).toBe("denied");
  });

  test("her own plan counts, also when her team was never asked for and the shop is down", async () => {
    const app = createTestPerk(perk);

    await app.customer("ada").buy("premium", { at: "phone" });
    app.adapters.phone.status = "down";

    const ada = app.customer("ada", team);

    expect((await ada.check("allQuotes")).access).toBe("granted");
    expect((await ada.check("export")).access).toBe("denied");

    app.adapters.web.status = "down";

    const other = app.customer("ada", { type: "team", id: "t2" });

    expect((await other.check("allQuotes")).access).toBe("granted");
    expect((await other.check("export")).access).toBe("unknown");
  });

  test("while one shop never answered, nobody is told anything", async () => {
    const app = createTestPerk(perk);

    app.adapters.phone.status = "down";
    await app.customer("ada").buy("premium", { at: "web" });

    expect(app.getStory()).toEqual([]);

    app.adapters.phone.status = "up";
    await app.advance("2d");

    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("whoever is known costs one read of the store, and no question to a shop", async () => {
    const app = createTestPerk(perk);
    const { store } = app.perk.options;
    const read: string[] = [];

    await app.customer("ada").buy("premium", { at: "web" });

    const server = app.perk.with({
      store: {
        ...store,
        get: async (owner) => {
          read.push(owner);

          return store.get(owner);
        },
      },
    });

    const count = app.adapters.web.reads.length;

    await server.for({ type: "user", id: "ada" }).check("allQuotes");

    expect(read).toEqual(["ada"]);
    expect(app.adapters.web.reads).toHaveLength(count);
  });

  test("a slow old answer does not win against a new one", async () => {
    const { phone, web: sold } = perk.options.adapters;
    const web = createMockAdapter({ plans: sold.plans });
    const slow = createSignal();
    const asked = createSignal();
    const answers = [slow.done];
    let time = 1_000;

    const server = perk.with({
      now: () => (time += 1),
      store: memory(),
      adapters: {
        phone: { ...phone, read: async () => [] },
        web: {
          ...web.adapter,
          read: async (owner, now) => {
            const answer = await web.adapter.read(owner, now);

            asked.finish();
            await answers.shift();

            return answer;
          },
        },
      },
    });

    const ada = server.for({ type: "user", id: "ada" });
    const first = ada.refresh();

    await asked.done;
    web.customers.set("ada", [{ plan: "premium" }]);
    await ada.refresh();
    slow.finish();
    await first;

    expect((await ada.check("allQuotes")).access).toBe("granted");
  });

  test("old customers get no welcome letter on the day you install this", async () => {
    const app = createTestPerk(perk);

    app.adapters.web.webhooks = "get lost";
    await app.customer("old").buy("premium", { at: "web" });
    await app.advance("20d");
    app.adapters.web.webhooks = "arrive";
    await app.customer("new").buy("premium", { at: "web" });
    await app.jobs.look(app.customer("old").owner);
    await app.run();

    expect(app.changes.map(({ owner, kind }) => `${owner.id} ${kind}`)).toEqual(
      ["new opened", "old found"],
    );
  });

  test("a change arrives with its dates", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.payment.refund();

    expect(app.changes).toMatchObject([
      { kind: "opened", from: { ends: { at: new Date("2026-01-31") } } },
      { kind: "closed", was: { at: new Date("2026-01-01") } },
    ]);
  });
});

describe("what cannot work is told at the start", () => {
  const free = { a: false };
  const store = memory();

  test("a shop that forgot a plan", () => {
    const { web } = perk.options.adapters;
    const plans = { ...web.plans };

    Reflect.deleteProperty(plans, "studio");

    expect(() => perk.with({ adapters: { web: { ...web, plans } } })).toThrow(
      'The adapter "web" does not say how "studio" is sold.',
    );
  });

  test("plans that include each other, with the way round", () => {
    expect(
      () =>
        new PerkServer({
          schema: { a: entitlement() },
          plans: { free, x: { includes: ["y"] }, y: { includes: ["x"] } },
          store,
          adapters: {},
        }),
    ).toThrow("x > y > x");
  });

  test("a limit that is no whole number", () => {
    expect(
      () =>
        new PerkServer({
          schema: { widgets: limit() },
          plans: { free: { widgets: 1.5 } },
          store,
          adapters: {},
        }),
    ).toThrow('a whole number or "unlimited" for the limit "widgets"');
  });

  test.each<Duration>([`${Number.NaN}d`, "-5s", "99999999999999999999d"])(
    "a duration that is none, such as %s",
    (lateRenewal) => {
      expect(() => perk.with({ lateRenewal })).toThrow(
        expect.objectContaining({
          code: "INVALID_CONFIGURATION",
          message: `"${lateRenewal}" is not a duration. Write "90s", "5m", "1h" or "30d".`,
        }),
      );
    },
  );
});
