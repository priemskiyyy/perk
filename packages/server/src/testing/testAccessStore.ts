import { describe, expect, test } from "vitest";

import type { AccessRow } from "src/types/AccessRow";
import type { AccessStore } from "src/types/AccessStore";
import type { Held } from "src/types/Held";

export type AccessStoreFixture<TTransaction> = {
  /** An empty store, created for this test alone. */
  store: AccessStore<TTransaction>;
  /** Commits when `run` is done, and rolls back when it throws. */
  transaction: <TValue>(
    run: (transaction: TTransaction) => Promise<TValue>,
  ) => Promise<TValue>;
  cleanup?: () => void | Promise<void>;
};

export type AccessStoreConformanceOptions<TTransaction> = {
  name: string;
  create: () => Promise<AccessStoreFixture<TTransaction>>;
};

const MANY = 1_203;

const HELD: readonly Held[] = [
  {
    plan: "premium",
    status: "active",
    by: "purchase",
    ends: { at: new Date("2026-02-01"), then: "renews" },
    trouble: null,
    since: new Date("2026-01-01"),
    isTest: false,
  },
  {
    plan: "studio",
    status: "over",
    because: "paused",
    at: new Date("2026-01-15"),
    returns: new Date("2026-03-01"),
  },
];

const createRow = (asked: number): AccessRow => ({
  sources: { web: { held: [], asked, sold: "a" } },
  told: null,
});

const getAsked = (row: AccessRow | null) => row?.sources.web?.asked;

/**
 * Registers the contract that every store of access must keep. Call it at the
 * top level of a test, over a real database when the store needs one. It
 * checks that rows come back with their dates, that nobody's change is lost
 * when many come at once, that a change takes part in a transaction, and that
 * everybody is listed once.
 *
 * @example
 * ```ts
 * testAccessStore({
 *   name: "memory",
 *   create: async () => ({ store: memory(), transaction }),
 * });
 * ```
 */
export const testAccessStore = <TTransaction>({
  name,
  create,
}: AccessStoreConformanceOptions<TTransaction>): void => {
  const run =
    (body: (fixture: AccessStoreFixture<TTransaction>) => Promise<void>) =>
    async () => {
      const fixture = await create();

      try {
        await body(fixture);
      } finally {
        await fixture.cleanup?.();
      }
    };

  describe(`${name} access store`, () => {
    test(
      "nobody is null, and what was saved comes back with its dates",
      run(async ({ store }) => {
        const row: AccessRow = {
          sources: { web: { held: HELD, asked: 7, sold: "a" } },
          told: { premium: "open" },
        };

        expect(await store.get("ada")).toBeNull();

        const saved = await store.change(
          "ada",
          (before) => {
            expect(before).toBeNull();

            return row;
          },
          null,
        );

        expect(saved).toEqual(row);
        expect(await store.get("ada")).toEqual(row);
      }),
    );

    test(
      "whoever has nothing, and was told so, is somebody",
      run(async ({ store }) => {
        const row: AccessRow = { sources: {}, told: {} };

        await store.change("ada", () => row, null);

        expect(await store.get("ada")).toEqual(row);
      }),
    );

    test(
      "twenty who change one owner at once all count",
      run(async ({ store }) => {
        const change = () =>
          store.change(
            "ada",
            (row) => createRow((getAsked(row) ?? 0) + 1),
            null,
          );

        await Promise.all(Array.from({ length: 20 }, change));

        expect(getAsked(await store.get("ada"))).toBe(20);
      }),
    );

    test(
      "what is rolled back was never there",
      run(async ({ store, transaction }) => {
        await store.change("ada", () => createRow(1), null);

        await expect(
          transaction(async (tx) => {
            await store.change("ada", () => createRow(2), tx);
            await store.change("bob", () => createRow(2), tx);

            throw new Error("rolled back");
          }),
        ).rejects.toThrow("rolled back");

        expect(getAsked(await store.get("ada"))).toBe(1);
        expect(await store.get("bob")).toBeNull();
      }),
    );

    test(
      "what a transaction saved is there after it",
      run(async ({ store, transaction }) => {
        await transaction(async (tx) => {
          await store.change("ada", () => createRow(1), tx);
          await store.change(
            "ada",
            (row) => createRow((getAsked(row) ?? 0) + 1),
            tx,
          );
        });

        expect(getAsked(await store.get("ada"))).toBe(2);
      }),
    );

    test(
      "a change that throws changes nothing, and the next one goes through",
      run(async ({ store }) => {
        await expect(
          store.change(
            "ada",
            () => {
              throw new Error("no change");
            },
            null,
          ),
        ).rejects.toThrow("no change");

        expect(await store.get("ada")).toBeNull();

        await store.change("ada", () => createRow(1), null);

        expect(getAsked(await store.get("ada"))).toBe(1);
      }),
    );

    test(
      "everybody is listed once, also when there are many, and whoever is forgotten is gone",
      run(async ({ store }) => {
        const owners = Array.from({ length: MANY }, (_, index) =>
          index % 2 === 0 ? `user_${index}` : `team:Ä${index}`,
        );

        for (let start = 0; start < MANY; start += 50) {
          await Promise.all(
            owners
              .slice(start, start + 50)
              .map((owner) => store.change(owner, () => createRow(1), null)),
          );
        }

        await store.forget("user_6");

        const found: string[] = [];

        for await (const owner of store.everyone()) {
          found.push(owner);
        }

        expect(found.sort()).toEqual(
          owners.filter((owner) => owner !== "user_6").sort(),
        );
      }),
      30_000,
    );
  });
};
