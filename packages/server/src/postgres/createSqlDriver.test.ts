import { EventEmitter, once } from "node:events";
import { setImmediate } from "node:timers/promises";
import { describe, expect, test } from "vitest";

import { createSqlDriver } from "src/postgres/createSqlDriver";
import type { SqlQuery } from "src/types/SqlQuery";

type Run = (transaction: SqlQuery) => Promise<void>;

const transaction: SqlQuery = { unsafe: async () => [] };

const createSlowClient = () => {
  const commits = new EventEmitter();

  const driver = createSqlDriver({
    ...transaction,
    begin: async (first: string | Run, second?: Run) => {
      const committed = once(commits, "done");
      const run = typeof first === "string" ? second : first;

      await run?.(transaction);
      await committed;
    },
  });

  return {
    driver,
    commit: () => commits.emit("done"),
    fail: (error: Error) => commits.emit("error", error),
  };
};

describe("createSqlDriver", () => {
  test("a transaction is done when it is committed, and not before", async () => {
    const { driver, commit } = createSlowClient();
    const steps: string[] = [];

    const done = driver
      .transaction(async () => "saved")
      .then((value) => steps.push(value));

    await setImmediate();
    steps.push("committed");
    commit();
    await done;

    expect(steps).toEqual(["committed", "saved"]);
  });

  test("a transaction of another client is told in words", async () => {
    const driver = createSqlDriver<SqlQuery>({
      ...transaction,
      begin: async () => {},
    });

    const other: SqlQuery = JSON.parse("{}");

    await expect(driver.query("select 1", [], other)).rejects.toThrow(
      "the same client",
    );
  });

  test("a commit that fails is no success", async () => {
    const { driver, fail } = createSlowClient();
    const done = driver.transaction(async () => "saved");

    fail(new Error("the connection is gone"));

    await expect(done).rejects.toThrow("the connection is gone");
  });
});
