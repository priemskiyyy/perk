import { PGlite } from "@electric-sql/pglite";
import { memory } from "@priemskiyyy/relay/testing";
import type { PostgresStore } from "@priemskiyyy/relay-postgres";
import { pglite } from "@priemskiyyy/relay-postgres/pglite";
import { afterAll, describe, expect, test } from "vitest";

import { postgres } from "src/postgres/postgres";

const lite = new PGlite();

const createUntyped = <TValue>(value: object): TValue =>
  JSON.parse(JSON.stringify(value));

afterAll(() => lite.close());

describe("postgres", () => {
  test.each([
    ["a store without a database", { store: memory() }],
    ["a client, as before 0.3,", { sql: {} }],
  ])("%s is told which store it has to be", (_, options) => {
    expect(() =>
      postgres(createUntyped<{ store: PostgresStore<unknown> }>(options)),
    ).toThrow("`@priemskiyyy/relay-postgres`");
  });

  test("a transaction of another client is told in words", async () => {
    const store = postgres({ store: pglite({ db: lite }) });

    const changed = store.change(
      "ada",
      () => ({ sources: {}, told: null }),
      createUntyped({}),
    );

    await expect(changed).rejects.toThrow("one of another client");
  });
});
