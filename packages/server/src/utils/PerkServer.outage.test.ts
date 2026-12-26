import { Relay } from "@priemskiyyy/relay";
import type { Duration } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import { DAY, SECOND } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

describe("a shop that does not answer", () => {
  test("after a new product at the phone nobody loses what no phone sells", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });

    const changed = new PerkServer({
      ...app.perk.options,
      adapters: {
        ...app.perk.options.adapters,
        phone: {
          ...perk.options.adapters.phone,
          plans: { premium: "other", studio: null },
          read: async () => {
            throw new Error("down");
          },
        },
      },
    });

    const silent = changed.for(ada.owner);

    expect(await silent.check("widgets", { used: 1 })).toMatchObject({
      access: "granted",
      left: 4,
    });
    expect(await silent.check("export")).toMatchObject({ access: "denied" });
    expect((await silent.state()).missing).toEqual(["phone"]);
  });

  test("a no from before is no no while the shop that just took the money is down", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    expect((await ada.check("allQuotes")).access).toBe("denied");

    app.adapters.web.webhooks = "get lost";
    await ada.buy("premium", { at: "web" });
    app.adapters.web.status = "down";

    const { features, missing } = await ada.refresh();

    expect(features.allQuotes).toEqual({ access: "unknown" });
    expect(features.widgets).toMatchObject({ access: "granted", limit: 1 });
    expect(missing).toEqual(["web"]);

    const { entitlements, evidence } = await ada.snapshot({ mode: "refresh" });

    expect(entitlements["allQuotes"]?.access).toBe("unknown");
    expect(evidence.revalidatedAt).toBeNull();
  });

  test("a question during an outage makes no row for somebody new", async () => {
    const app = createTestPerk(perk);

    app.adapters.phone.status = "down";
    app.adapters.web.status = "down";

    expect((await app.customer("ada").check("allQuotes")).access).toBe(
      "unknown",
    );
    expect(await app.perk.options.store.get("ada")).toBeNull();
  });

  test("a refresh takes nothing away that was there", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "phone" });
    app.adapters.web.status = "down";

    const { features } = await ada.refresh();

    expect(features.allQuotes.access).toBe("granted");
    expect(features.widgets).toMatchObject({ access: "granted", limit: 5 });
    expect(features.export).toEqual({ access: "unknown" });
  });

  test("a renewal that no shop could confirm is no end: nobody hears a goodbye, and nobody sees a paywall", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", every: "30d" });
    await app.advance("29d");
    app.adapters.web.status = "down";
    await app.advance("4d");

    const { features, plans, was, missing } = await ada.state();

    expect(features.allQuotes).toEqual({ access: "unknown" });
    expect(features.widgets).toEqual({ access: "unknown" });
    expect(plans).toEqual([]);
    expect(was).toEqual([]);
    expect(missing).toEqual(["web"]);
    expect((await ada.owns("premium")).status).toBe("unknown");
    expect(await ada.explain()).toEqual([
      "web did not answer about them yet. Is it down?",
    ]);

    app.adapters.web.status = "up";
    await app.advance("1h");

    expect(await ada.check("allQuotes")).toMatchObject({ access: "granted" });
    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("whoever did stop paying during an outage hears it once, when the shop is back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", every: "30d" });
    await app.advance("29d");
    app.adapters.web.webhooks = "get lost";
    await ada.payment.giveUp();
    app.adapters.web.status = "down";
    await app.advance("4d");

    expect((await ada.check("allQuotes")).access).toBe("unknown");

    app.adapters.web.status = "up";

    expect(await ada.check("allQuotes")).toMatchObject({
      access: "denied",
      was: { because: "payment" },
    });

    await app.advance("1h");

    expect(app.getStory()).toEqual(["premium opened", "premium closed"]);
  });

  test.each(["phone", "gift", "team"] satisfies string[])(
    "a renewal that no shop could confirm takes nothing away from what the %s gives, and nobody waits for that shop",
    async (giver) => {
      const app = createTestPerk(perk);
      const ada = app.customer("ada");
      const team = app.customer({ type: "team", id: "darkroom" });

      await ada.buy("premium", { at: "web", every: "30d" });

      const give = {
        phone: () => ada.buy("premium", { at: "phone", every: "365d" }),
        gift: () => ada.gift.give("premium", { until: null }),
        team: () => team.buy("premium", { at: "web", every: "365d" }),
      }[giver];

      const both = app.perk.for(ada.owner, team.owner);

      await give?.();
      await both.state();
      await app.advance("29d");
      app.adapters.web.status = "down";
      await app.advance("3d");

      const { web } = app.adapters;
      const before = web.reads.length;

      expect(await both.check("widgets", { used: 2 })).toMatchObject({
        access: "granted",
        limit: 5,
      });
      expect((await both.check("export")).access).toBe("denied");
      expect(web.reads).toHaveLength(before);
    },
  );

  test("whoever has everything from a gift is looked for at each shop all the same", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    app.adapters.web.webhooks = "get lost";
    await ada.buy("premium", { at: "web" });
    await ada.gift.give("studio", { until: null });

    const { plans, missing } = await ada.state();

    expect(missing).toEqual([]);
    expect(plans.map(({ source }) => source)).toEqual(["gift", "web"]);
  });

  test("a shop that never answers has one look waiting for each owner, however often others look", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const { phone, web } = app.adapters;

    phone.status = "down";
    await ada.buy("premium", { at: "web" });

    const countPlanned = async (rounds: number, time: Duration) => {
      const before = { phone: phone.reads.length, web: web.reads.length };

      for (let round = 0; round < rounds; round += 1) {
        await ada.subscription.cancel();
        await app.advance(time);
        await ada.subscription.uncancel();
        await app.advance(time);
      }

      const looks = web.reads.length - before.web;

      expect(looks).toBe(2 * rounds);

      return phone.reads.length - before.phone - looks;
    };

    expect(await countPlanned(4, "5m")).toBeLessThanOrEqual(13);
    expect(await countPlanned(12, "30m")).toBeLessThanOrEqual(13);
  });

  test("a shop that is silent for a month is asked and told about as often on the last day as on the third", async () => {
    const app = createTestPerk(perk);
    const { phone } = app.adapters;

    const countDay = async () => {
      const before = { asked: phone.reads.length, told: app.troubles.length };

      await app.advance("1d");

      return {
        asked: phone.reads.length - before.asked,
        told: app.troubles.length - before.told,
      };
    };

    await app.customer("ada").buy("premium", { at: "phone", every: "365d" });
    phone.status = "down";
    await app.advance("2d");

    const third = await countDay();

    await app.advance("27d");

    expect(await countDay()).toEqual(third);
    expect(third.told).toBeLessThan(30);
  });

  test.each<["old" | "new"]>([["old"], ["new"]])(
    "webhooks of a shop that does not answer end in one look each hour at an %s customer",
    async (age) => {
      const app = createTestPerk(perk);
      const ada = app.customer("ada");
      const { phone } = app.adapters;

      phone.status = age === "new" ? "down" : "up";
      await ada.buy("premium", { at: "phone" });
      phone.status = "down";

      for (let round = 0; round < 10; round += 1) {
        await ada.subscription.cancel();
        await app.advance("10m");
        await ada.subscription.uncancel();
        await app.advance("10m");
      }

      await app.advance("2h");

      const count = phone.reads.length;

      await app.advance("5h");

      expect(phone.reads.length - count).toBe(5);

      phone.status = "up";
      await app.advance("1h");

      const answered = phone.reads.length;

      await app.advance("5h");

      expect(phone.reads).toHaveLength(answered);
      expect(app.getStory()).toEqual(["premium opened"]);
    },
  );

  test.each<["get" | "change"]>([["get"], ["change"]])(
    "a database that fails once in a long outage loses no first purchase: %s",
    async (broken) => {
      const jobs = createJobs();
      const store = memory<MemoryTransaction>();
      const { phone, web } = perk.options.adapters;
      const shop = createMockAdapter({ plans: phone.plans, like: phone });
      const failures: Error[] = [];
      const heard: string[] = [];

      const failOnce = () => {
        const failure = failures.pop();

        if (failure !== undefined) {
          throw failure;
        }
      };

      const server = perk.with({
        now: jobs.now,
        onTrouble: () => {},
        store: {
          ...store,
          [broken]: async (...given: Parameters<typeof store.change>) => {
            failOnce();

            return broken === "get"
              ? store.get(given[0])
              : store.change(...given);
          },
        },
        adapters: {
          phone: shop.adapter,
          web: { ...web, read: async () => [] },
        },
      });

      const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });

      const worker = relay.worker(
        {
          perk: {
            changed: async ({ plan, kind }) => {
              heard.push(`${plan} ${kind}`);
            },
          },
        },
        { onError: () => {} },
      );

      shop.status = "down";
      shop.customers.set("ada", [
        { plan: "premium", start: new Date(await jobs.now()) },
      ]);
      await relay.jobs.perk.look({ type: "user", id: "ada" });
      await jobs.advanceTo("3h", () => worker.drain());

      failures.push(new Error("The connection was reset."));
      shop.status = broken === "get" ? "down" : "up";
      await jobs.advanceTo("1h", () => worker.drain());
      shop.status = "up";
      await jobs.advanceTo("2h", () => worker.drain());

      expect(failures).toEqual([]);
      expect(heard).toEqual(["premium opened"]);
    },
  );

  test("a first purchase that came while the database was away for hours is kept, and replayed", async () => {
    const jobs = createJobs();
    const store = memory<MemoryTransaction>();
    const { phone, web } = perk.options.adapters;
    const shop = createMockAdapter({ plans: phone.plans, like: phone });
    const heard: string[] = [];
    let isAway = true;

    const server = perk.with({
      now: jobs.now,
      store: {
        ...store,
        get: async (owner) => {
          if (isAway) {
            throw new Error("The database is away.");
          }

          return store.get(owner);
        },
      },
      adapters: { phone: shop.adapter, web: { ...web, read: async () => [] } },
    });

    const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });

    const worker = relay.worker(
      {
        perk: {
          changed: async ({ plan, kind }) => {
            heard.push(`${plan} ${kind}`);
          },
        },
      },
      { onError: () => {} },
    );

    shop.customers.set("ada", [
      { plan: "premium", start: new Date(await jobs.now()) },
    ]);
    await relay.jobs.perk.look({ type: "user", id: "ada" });
    await jobs.advanceTo("5h", () => worker.drain());

    const failed = await relay.jobs.perk.failed();

    expect(failed).toMatchObject([
      { attempt: 13, reason: expect.stringContaining("away") },
      { attempt: 13, reason: expect.stringContaining("away") },
    ]);

    isAway = false;
    await relay.jobs.perk.replay();
    await worker.drain();

    expect(await relay.jobs.perk.failed()).toEqual([]);
    expect(heard).toEqual(["premium opened"]);
  });

  test("whom a webhook is about is asked once an hour, however many came, until somebody says it", async () => {
    const jobs = createJobs();
    const store = memory<MemoryTransaction>();
    const { phone, web } = perk.options.adapters;
    const shop = createMockAdapter({ plans: phone.plans, like: phone });
    const search = { isDown: true, asked: 0 };
    const troubles: string[] = [];

    const server = perk.with({
      store,
      now: jobs.now,
      onTrouble: ({ adapter }) => {
        troubles.push(adapter);
      },
      adapters: {
        phone: {
          ...shop.adapter,
          toOwner: async (id) => {
            search.asked += 1;

            if (search.isDown) {
              throw new Error("The database is down.");
            }

            return id;
          },
        },
        web: {
          ...web,
          read: async () => {
            throw new Error("down");
          },
        },
      },
    });

    const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });

    const worker = relay.worker(
      { perk: { changed: async () => {} } },
      { onError: () => {} },
    );

    const advance = (time: Duration) =>
      jobs.advanceTo(time, () => worker.drain());

    shop.customers.set("ada", [
      { plan: "premium", start: new Date(await jobs.now()) },
    ]);

    for (let webhook = 0; webhook < 10; webhook += 1) {
      await relay.jobs.perk.look({ type: "user", id: "ada" });
      await advance("10m");
    }

    await advance("2h");
    search.asked = 0;
    troubles.length = 0;
    await advance("5h");

    expect(search.asked).toBe(5);
    expect(troubles.filter((adapter) => adapter === "phone")).toHaveLength(5);
    expect(await store.get("ada")).toBeNull();

    search.isDown = false;
    await advance("1h");

    expect((await store.get("ada"))?.sources["phone"]?.held).toHaveLength(1);
  });

  test("a shop that just failed is not asked again at once", async () => {
    const app = createTestPerk(perk);
    const { phone } = app.adapters;

    phone.status = "down";
    await app.customer("ada").buy("premium", { at: "web" });

    const count = phone.reads.length;

    await app.advance("50s");

    expect(phone.reads).toHaveLength(count);

    await app.advance("20s");

    expect(phone.reads.length).toBeGreaterThan(count);
  });

  test("a webhook that a short outage held up is heard within minutes, each time", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const { web } = app.adapters;

    await ada.buy("premium", { at: "web" });

    web.status = "down";
    await ada.payment.fail();
    await app.advance("1m");
    web.status = "up";
    await app.advance("5m");

    expect(app.getStory()).toEqual(["premium opened", "premium trouble"]);

    web.status = "down";
    await ada.payment.succeed();
    await app.advance("1m");
    web.status = "up";
    await app.advance("5m");

    expect(app.getStory()).toEqual([
      "premium opened",
      "premium trouble",
      "premium recovered",
    ]);
  });

  test("a first purchase at a shop that is down right then is heard when it is back", async () => {
    const app = createTestPerk(perk);
    const { web } = app.adapters;

    web.status = "down";
    await app.customer("ada").buy("premium", { at: "web" });
    await app.advance("1m");
    web.status = "up";
    await app.advance("1h");

    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("while one shop is silent for weeks, the other one is still asked at each renewal", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    app.adapters.phone.status = "down";
    await ada.buy("premium", { at: "web" });
    app.adapters.web.webhooks = "get lost";
    await app.advance("40d");

    expect((await ada.check("allQuotes")).access).toBe("granted");
  });

  test("a renewal is seen within hours, and not a day later, while another shop is silent", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");
    const start = await app.now();

    app.adapters.phone.status = "down";
    await ada.buy("premium", { at: "web" });
    app.adapters.web.webhooks = "get lost";
    await app.advance("30d");
    await app.advance("3h");

    const row = await app.perk.options.store.get("ada");

    expect(row?.sources["web"]?.held).toMatchObject([
      { ends: { at: new Date(start.getTime() + 60 * DAY) } },
    ]);
  });

  test("the welcome waits for the other shop, and not for the next day", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    app.adapters.phone.status = "down";
    await ada.buy("premium", { at: "web" });

    expect((await ada.check("allQuotes")).access).toBe("granted");
    expect(app.getStory()).toEqual([]);

    app.adapters.phone.status = "up";
    await app.advance("1h");

    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("the welcome waits only minutes for another shop that was down for a moment", async () => {
    const app = createTestPerk(perk);

    app.adapters.phone.status = "down";
    await app.customer("ada").buy("premium", { at: "web" });
    await app.advance("2m");
    app.adapters.phone.status = "up";
    await app.advance("5m");

    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("one failure of a shop leaves nobody new in the dark at a refresh", async () => {
    const app = createTestPerk(perk);
    const { web } = app.perk.options.adapters;
    const failures = [new Error("503")];

    app.adapters.web.customers.set("ada", [{ plan: "premium" }]);

    const server = app.perk.with({
      adapters: {
        web: {
          ...web,
          read: async (owner, tools) => {
            const failure = failures.pop();

            if (failure !== undefined) {
              throw failure;
            }

            return web.read(owner, tools);
          },
        },
      },
    });

    const { features } = await server
      .for({ type: "user", id: "ada" })
      .refresh();

    expect(features.allQuotes.access).toBe("granted");
  });

  test("a slow answer makes no old customer of somebody who just paid", async () => {
    const jobs = createJobs();
    const { phone, web } = perk.options.adapters;
    const paidAt = (await jobs.now()) - DAY + 5 * SECOND;
    const slow = { by: 0 };
    const heard: string[] = [];

    const server = perk.with({
      store: memory<MemoryTransaction>(),
      now: async () => (await jobs.now()) + slow.by,
      adapters: {
        phone: { ...phone, read: async () => [] },
        web: {
          ...web,
          read: async () => {
            slow.by = 9 * SECOND;

            return [
              {
                plan: "premium",
                status: "active",
                by: "purchase",
                ends: null,
                trouble: null,
                since: new Date(paidAt),
                isTest: false,
              },
            ];
          },
        },
      },
    });

    const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });

    const worker = relay.worker({
      perk: {
        changed: async ({ kind }) => {
          heard.push(kind);
        },
      },
    });

    await relay.jobs.perk.look({ type: "user", id: "ada" });
    await worker.drain();

    expect(heard).toEqual(["opened"]);
  });
});
