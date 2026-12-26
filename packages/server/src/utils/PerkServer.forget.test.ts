import { Relay } from "@priemskiyyy/relay";
import type { Duration } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import type { AccessStore } from "src/types/AccessStore";
import { DAY, HOUR } from "src/utils/constants/time";
import { memory } from "src/utils/memory";

const listEveryone = async <TTransaction>({
  options: { store },
}: {
  options: { store: AccessStore<TTransaction> };
}) => {
  const owners: string[] = [];

  for await (const owner of store.everyone()) {
    owners.push(owner);
  }

  return owners;
};

describe("whoever is forgotten", () => {
  test("a look that was planned before does not bring them back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", trial: "7d" });
    app.adapters.web.webhooks = "get lost";
    await ada.forget();
    await app.advance("8d");

    expect(await listEveryone(app.perk)).toEqual([]);
    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("canceled first and forgotten then, no later webhook brings them back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.subscription.cancel();
    await ada.forget();
    await app.jobs.look(ada.owner);
    await app.run();
    expect(await listEveryone(app.perk)).toEqual([]);

    await app.advance("40d");
    await app.jobs.look(ada.owner);
    await app.run();

    expect(await listEveryone(app.perk)).toEqual([]);
    expect(app.getStory()).toEqual(["premium opened"]);
  });

  test("a look that waited for the shop all the time brings them back neither", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.subscription.cancel();
    app.adapters.web.status = "down";
    await app.jobs.look(ada.owner);
    await app.advance("1h");
    await ada.forget();
    app.adapters.web.status = "up";
    await app.advance("2h");

    expect(await listEveryone(app.perk)).toEqual([]);
  });

  test("a shop that was silent brings back nobody when it answers again", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    app.adapters.phone.status = "down";
    await ada.buy("premium", { at: "phone" });
    await ada.buy("premium", { at: "web" });
    await app.advance("10m");
    await ada.forget();
    app.adapters.phone.status = "up";
    await app.advance("3d");

    expect(await listEveryone(app.perk)).toEqual([]);
  });

  test("somebody new at a silent shop who is known since stays forgotten, too", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    app.adapters.phone.status = "down";
    await ada.buy("premium", { at: "phone" });
    await app.advance("2h");
    await ada.buy("premium", { at: "web" });
    await app.advance("5d");
    await ada.forget();
    app.adapters.phone.status = "up";
    await app.advance("3d");

    expect(await listEveryone(app.perk)).toEqual([]);
  });

  test("no look that waits for a shop brings back whoever was known when it began", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", trial: "7d" });
    app.adapters.web.webhooks = "get lost";
    await app.advance("6d");
    app.adapters.web.status = "down";
    await app.advance("2d");
    await ada.forget();
    app.adapters.web.status = "up";
    await app.advance("12h");

    expect(await listEveryone(app.perk)).toEqual([]);
  });

  test.each<["again" | "waiting", Duration]>([
    ["again", "1m"],
    ["waiting", "3h"],
  ])(
    "nobody comes back because a planned look could not say who they are: %s",
    async (_, planned) => {
      const jobs = createJobs();
      const store = memory<MemoryTransaction>();
      const { phone, web } = perk.options.adapters;
      const shop = createMockAdapter({ plans: web.plans, like: web });
      const search = { isDown: false };

      const server = perk.with({
        store,
        now: jobs.now,
        onTrouble: () => {},
        adapters: {
          phone: { ...phone, read: async () => [] },
          web: {
            ...shop.adapter,
            toOwner: async (id) => {
              if (search.isDown) {
                throw new Error("The database is down.");
              }

              return id;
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
      await relay.jobs.perk.look({ type: "user", id: "ada" });
      await worker.drain();
      expect(await listEveryone(server)).toEqual(["ada"]);

      shop.status = "down";
      await relay.jobs.perk.look({ type: "user", id: "ada" });
      await advance(planned);
      search.isDown = true;
      await advance("3h");
      await store.forget("ada");
      shop.status = "up";
      search.isDown = false;
      await advance("3h");

      expect(await listEveryone(server)).toEqual([]);
    },
  );

  test("whoever is forgotten while the shop answers stays forgotten", async () => {
    const jobs = createJobs();
    const store = memory<MemoryTransaction>();
    const start = await jobs.now();
    const ends = [start + 2 * HOUR, start + 30 * DAY];
    const { phone, web } = perk.options.adapters;

    const server = perk.with({
      store,
      now: jobs.now,
      adapters: {
        phone: { ...phone, read: async () => [] },
        web: {
          ...web,
          read: async (owner) => {
            const [end = 0] = ends.splice(0, 1);

            if (ends.length === 0) {
              await store.forget(owner);
            }

            return [
              {
                plan: "premium",
                status: "active",
                by: "purchase",
                ends: { at: new Date(end), then: "renews" },
                trouble: null,
                since: new Date(start),
                isTest: false,
              },
            ];
          },
        },
      },
    });

    const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });

    const worker = relay.worker(
      { perk: { changed: async () => {} } },
      { onError: () => {} },
    );

    await relay.jobs.perk.look({ type: "user", id: "ada" });
    await worker.drain();
    expect(await listEveryone(server)).toEqual(["ada"]);

    await jobs.advanceTo("3h", () => worker.drain());
    expect(ends).toEqual([]);
    expect(await listEveryone(server)).toEqual([]);
  });

  test("whoever still pays and is new here is known from the first webhook", async () => {
    const app = createTestPerk(perk);

    await app.customer("bob").buy("premium", { at: "web" });

    expect(await listEveryone(app.perk)).toEqual(["bob"]);
  });

  test("the webhook about a customer who is deleted there, too, brings nobody back", async () => {
    const app = createTestPerk(perk);
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.forget();
    app.adapters.web.customers.delete("ada");
    await app.jobs.look(ada.owner);
    await app.run();

    expect(await listEveryone(app.perk)).toEqual([]);
  });
});
