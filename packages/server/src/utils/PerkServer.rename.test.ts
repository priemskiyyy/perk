import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { AccessPart } from "src/types/AccessPart";
import type { Change } from "src/types/Change";
import type { MockPurchase } from "src/types/MockPurchase";
import type { Owner } from "src/types/Owner";
import { DAY } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const schema = { all: entitlement() };
const ada: Owner<"user"> = { type: "user", id: "ada" };

const start = () => {
  const jobs = createJobs();
  const store = memory<MemoryTransaction>();
  const before = createMockAdapter({ plans: { premium: "pro" } });
  const after = createMockAdapter({ plans: { plus: "pro" } });

  const createPurchase = async <TPlan extends string>(
    plan: TPlan,
  ): Promise<MockPurchase<TPlan>[]> => {
    const now = await jobs.now();

    return [
      { plan, start: new Date(now - 20 * DAY), end: new Date(now + 10 * DAY) },
    ];
  };

  return {
    jobs,
    before,
    after,
    pay: async () => {
      before.customers.set("ada", await createPurchase("premium"));
      after.customers.set("ada", await createPurchase("plus"));
    },
    old: new PerkServer({
      schema,
      store,
      now: jobs.now,
      plans: { free: { all: false }, premium: { all: true } },
      adapters: { web: before.adapter },
    }),
    renamed: new PerkServer({
      schema,
      store,
      now: jobs.now,
      plans: { free: { all: false }, plus: { all: true } },
      adapters: { web: after.adapter },
    }),
  };
};

describe("a plan with a new name", () => {
  test("whoever pays stays in, from the first request", async () => {
    const { old, renamed, pay } = start();

    await pay();

    expect((await old.for(ada).check("all")).access).toBe("granted");
    expect(await renamed.for(ada).check("all")).toMatchObject({
      access: "granted",
      from: { plan: "plus" },
    });
  });

  test("with the shop down at that moment nobody knows, and that is no no", async () => {
    const { old, renamed, pay, after } = start();

    await pay();
    await old.for(ada).check("all");
    after.status = "down";

    expect(await renamed.for(ada).check("all")).toEqual({ access: "unknown" });
  });

  test("nobody gets a second welcome letter", async () => {
    const { old, renamed, pay, jobs } = start();
    const heard: string[] = [];

    await pay();

    const parts: AccessPart<"user", "premium" | "plus", "web">[] = [
      old.jobs,
      renamed.jobs,
    ];

    for (const part of parts) {
      const relay = new Relay({ store: jobs, jobs: { perk: part } });

      await relay.jobs.perk.look(ada);
      await relay
        .worker({
          perk: {
            changed: async ({ plan, kind }) => {
              heard.push(`${plan} ${kind}`);
            },
          },
        })
        .drain();
    }

    expect(heard).toEqual(["premium found", "plus found"]);
  });

  test("also not when they paid an hour ago", async () => {
    const { old, renamed, jobs, before, after } = start();
    const heard: string[] = [];

    const work = {
      perk: {
        changed: async ({ plan, kind }: Change) => {
          heard.push(`${plan} ${kind}`);
        },
      },
    };

    const paid = { start: new Date((await jobs.now()) - 60_000) };

    before.customers.set("ada", [{ plan: "premium", ...paid }]);
    after.customers.set("ada", [{ plan: "plus", ...paid }]);

    const first = new Relay({ store: jobs, jobs: { perk: old.jobs } });

    await first.jobs.perk.look(ada);
    await jobs.advanceTo("1m", () => first.worker(work).drain());

    const second = new Relay({ store: jobs, jobs: { perk: renamed.jobs } });

    await second.jobs.perk.look(ada);
    await second.worker(work).drain();

    expect(heard).toEqual(["premium opened", "plus found"]);
  });

  test("a plan that is really new is a welcome, also when the app asked first", async () => {
    const jobs = createJobs();
    const store = memory<MemoryTransaction>();
    const shop = createMockAdapter({ plans: { premium: "pro", plus: "plus" } });
    const heard: string[] = [];

    const before = createMockAdapter({
      plans: { premium: "pro", gold: "gold" },
    });

    const premium: MockPurchase<"premium"> = {
      plan: "premium",
      start: new Date(0),
    };

    before.customers.set("ada", [premium]);

    const old = new PerkServer({
      schema,
      store,
      now: jobs.now,
      plans: { free: { all: false }, premium: { all: true }, gold: {} },
      adapters: { web: before.adapter },
    });

    const next = new PerkServer({
      schema,
      store,
      now: jobs.now,
      plans: {
        free: { all: false },
        premium: { all: true },
        plus: { all: true },
      },
      adapters: { web: shop.adapter },
    });

    const first = new Relay({ store: jobs, jobs: { perk: old.jobs } });

    const work = {
      perk: {
        changed: async ({ plan, kind }: Change) => {
          heard.push(`${plan} ${kind}`);
        },
      },
    };

    await first.jobs.perk.look(ada);
    await first.worker(work).drain();

    shop.customers.set("ada", [
      premium,
      { plan: "plus", start: new Date(await jobs.now()) },
    ]);

    const second = new Relay({ store: jobs, jobs: { perk: next.jobs } });

    await jobs.advanceTo("1m", async () => {});
    await next.for(ada).refresh();
    await second.jobs.perk.look(ada);
    await second.worker(work).drain();

    expect(heard).toEqual(["premium found", "plus opened"]);
  });
});

describe("a shop with a new name", () => {
  test("no look at the old one goes on, once every server had time to know the new one", async () => {
    const { jobs, before, old, pay } = start();
    const work = { perk: { changed: async () => {} } };

    const listOld = async () => {
      const looks = await jobs.list({ task: "perk.later", state: "WAITING" });

      return looks.filter(({ key }) => key?.includes("web:") === true);
    };

    await pay();

    const relay = new Relay({ store: jobs, jobs: { perk: old.jobs } });

    await relay.jobs.perk.look(ada);
    await relay.worker(work).drain();
    expect(await listOld()).toHaveLength(1);

    const moved = new Relay({
      store: jobs,
      jobs: {
        perk: new PerkServer({
          schema,
          store: old.options.store,
          now: jobs.now,
          plans: { free: { all: false }, premium: { all: true } },
          adapters: { paddle: before.adapter },
        }).jobs,
      },
    });

    const worker = moved.worker(work, { onError: () => {} });

    await jobs.advanceTo("10d", () => worker.drain());
    expect(await listOld()).toHaveLength(1);

    await jobs.advanceTo("2h", () => worker.drain());
    expect(await listOld()).toEqual([]);
    expect(await moved.jobs.perk.failed()).toEqual([]);
  });

  test("the old name counts nowhere, so an end is heard", async () => {
    const { jobs, before, old, pay } = start();
    const heard: string[] = [];

    await pay();

    const moved = old.with({ adapters: { web: before.adapter } });
    const { store } = old.options;

    await store.change(
      "ada",
      () => ({
        sources: {
          apple: {
            held: [
              {
                plan: "premium",
                status: "active",
                by: "purchase",
                ends: null,
                trouble: null,
                since: null,
                isTest: false,
              },
            ],
            asked: 1,
            sold: "old",
          },
        },
        told: { premium: "open" },
      }),
      null,
    );

    const relay = new Relay({ store: jobs, jobs: { perk: moved.jobs } });

    const worker = relay.worker({
      perk: {
        changed: async ({ plan, kind }) => {
          heard.push(`${plan} ${kind}`);
        },
      },
    });

    await relay.jobs.perk.look(ada);
    await worker.drain();
    expect(heard).toEqual([]);

    before.customers.clear();
    await relay.jobs.perk.look(ada);
    await worker.drain();

    expect((await moved.for(ada).check("all")).access).toBe("denied");
    expect(heard).toEqual(["premium closed"]);
  });
});
