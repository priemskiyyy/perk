import { createWebhook } from "@priemskiyyy/dock/testing";
import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import type { ActiveHeld } from "src/types/ActiveHeld";
import type { OverHeld } from "src/types/OverHeld";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopState } from "src/types/ShopState";
import { DAY, HOUR } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

export type ServerEntitlementAdapterFixture = {
  /** An adapter with one plan, `premium`, over a fake shop. */
  adapter: ServerEntitlementAdapter<"premium">;
  /** Makes `ada` such a customer of the fake shop. `null` is nobody. */
  become: (state: ShopState | null, dates: { start: Date; end: Date }) => void;
  goDown: () => void;
};

export type ServerEntitlementAdapterConformanceOptions = {
  name: string;
  create: () => ServerEntitlementAdapterFixture;
  /** What this shop has no word for. */
  without?: readonly ShopState[];
};

type OpenCase = {
  state: "trial" | "paid" | "leaving";
  by: ActiveHeld["by"];
  then: "renews" | "closes";
};

type OverCase = {
  state: "locked" | "ended" | "paused";
  because: OverHeld["because"];
};

const NOW = new Date("2026-06-01T12:00:00Z");

const OPEN: readonly OpenCase[] = [
  { state: "trial", by: "trial", then: "renews" },
  { state: "paid", by: "purchase", then: "renews" },
  { state: "leaving", by: "purchase", then: "closes" },
];

const LATE: readonly { state: "late" }[] = [{ state: "late" }];

const OVER: readonly OverCase[] = [
  { state: "locked", because: "payment" },
  { state: "ended", because: "ended" },
  { state: "paused", because: "paused" },
];

const addDays = (days: number) => new Date(NOW.getTime() + days * DAY);

/**
 * Registers the contract that every adapter of a shop must keep. Call it at
 * the top level of `src/conformance.test.ts`, over a fake of the shop. It
 * checks that each state is told in the right words, with the right dates,
 * that nobody is an empty list, that an outage throws, and that a webhook is
 * about the right person.
 *
 * It cannot check that your fake answers as the shop does. Compare it with a
 * real answer of their sandbox before you trust it.
 *
 * @example
 * ```ts
 * testServerEntitlementAdapter({
 *   name: "kiosk",
 *   without: ["paused"],
 *   create: () => {
 *     const shop = createFakeKiosk();
 *
 *     return {
 *       adapter: kiosk({ sdk: shop.sdk, plans: { premium: "gold" } }),
 *       become: (state, dates) => shop.set("ada", state, dates),
 *       goDown: () => {
 *         shop.isDown = true;
 *       },
 *     };
 *   },
 * });
 * ```
 */
export const testServerEntitlementAdapter = ({
  name,
  create,
  without = [],
}: ServerEntitlementAdapterConformanceOptions): void => {
  const isKnown = ({ state }: { state: ShopState }) => !without.includes(state);

  const read = async (
    state: ShopState | null,
    { start, end }: { start: number; end: number },
  ) => {
    const { adapter, become } = create();

    become(state, { start: addDays(start), end: addDays(end) });

    return adapter.read("ada", NOW);
  };

  describe(`${name} server adapter`, () => {
    test("nobody is an empty list", async () => {
      expect(await read(null, { start: 0, end: 0 })).toEqual([]);
    });

    test.each(OPEN.filter(isKnown))(
      "$state is open, with the right dates",
      async ({ state, by, then }) => {
        expect(await read(state, { start: -1, end: 6 })).toEqual([
          {
            plan: "premium",
            status: "active",
            by,
            ends: { at: addDays(6), then },
            trouble: null,
            since: addDays(-1),
            isTest: expect.any(Boolean),
          },
        ]);
      },
    );

    test.each(LATE.filter(isKnown))(
      "a declined card is still open, and says so",
      async ({ state }) => {
        expect(await read(state, { start: -30, end: -1 })).toMatchObject([
          { plan: "premium", status: "active", trouble: "payment" },
        ]);
      },
    );

    test.each(OVER.filter(isKnown))(
      "$state is over, with the reason",
      async ({ state, because }) => {
        expect(await read(state, { start: -30, end: -1 })).toMatchObject([
          { plan: "premium", status: "over", because },
        ]);
      },
    );

    test("an outage throws, because an empty list would lock everybody out", async () => {
      const { adapter, become, goDown } = create();

      become("paid", { start: addDays(-1), end: addDays(6) });
      goDown();

      await expect(adapter.read("ada", NOW)).rejects.toThrow();
    });

    test("its webhook is about the right person", async () => {
      const { adapter } = create();
      const { sender, tell, toOwner = async (id: string) => id } = adapter;
      const { type, data } = tell("ada");
      const { owner } = sender.follow;

      const { json, headers } = sender.spec.write({
        id: "1",
        type,
        at: NOW,
        data,
      });

      const [heard] = sender.spec.read({ json, headers: new Headers(headers) });
      const whom = await owner.read(heard?.data);

      expect(heard?.type).toBe(type);
      expect(whom.status).toBe("known");

      const ids = whom.status === "known" ? whom.ids : [];

      expect(await Promise.all(ids.map(toOwner))).toContain("ada");
    });

    test("a signed webhook is let in, and what they bought is open", async () => {
      const { adapter, become } = create();
      const jobs = createJobs();
      const now = await jobs.now();
      const heard: string[] = [];

      const perk = new PerkServer({
        schema: { all: entitlement() },
        plans: { free: { all: false }, premium: { all: true } },
        store: memory<MemoryTransaction>(),
        now: jobs.now,
        adapters: { shop: adapter },
      });

      const relay = new Relay({ store: jobs, jobs: { perk: perk.jobs } });

      const worker = relay.worker({
        perk: {
          changed: async ({ owner, plan, kind }) => {
            heard.push(`${owner.id}: ${plan} ${kind}`);
          },
        },
      });

      become("paid", {
        start: new Date(now - HOUR),
        end: new Date(now + 6 * DAY),
      });

      const request = await createWebhook(adapter.sender, {
        ...adapter.tell("ada"),
        id: "1",
        at: new Date(now),
      });

      const { ok } = await relay.jobs.perk.shop(request);

      await jobs.advanceTo("1h", () => worker.drain());

      expect({ ok, heard }).toEqual({
        ok: true,
        heard: ["ada: premium opened"],
      });
    });

    test.each(["ada", "42", "team:42", "cus_42", "ctm_42", "cust_42"])(
      "an owner %s of yours stays who they are",
      async (id) => {
        const { toOwner = async (one: string) => one } = create().adapter;

        expect(await toOwner(id)).toBe(id);
      },
    );
  });
};
