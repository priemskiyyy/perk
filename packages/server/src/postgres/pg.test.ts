import { EventEmitter } from "node:events";
import { describe, expect, test, vi } from "vitest";

import { pg } from "src/postgres/pg";
import type { AccessRow } from "src/types/AccessRow";
import type { PgClient } from "src/types/PgClient";
import type { PgPool } from "src/types/PgPool";

const row: AccessRow = { sources: {}, told: { premium: "open" } };

const createPool = (failsAt: string | null) => {
  const events = new EventEmitter();
  const asked: string[] = [];
  const listening: number[] = [];
  const release = vi.fn<(isBroken?: boolean) => void>();

  const query = async (text: string) => {
    const [word = ""] = text.split(" ");

    asked.push(word);

    if (word === failsAt) {
      listening.push(events.listenerCount("error"));

      throw new Error("the connection is gone");
    }

    return { rows: word === "insert" ? [{ sources: "{}", told: null }] : [] };
  };

  const client: PgClient = {
    query,
    release,
    on: (event, listener) => events.on(event, listener),
    off: (event, listener) => events.off(event, listener),
  };

  const connect: PgPool<PgClient>["connect"] = () => Promise.resolve(client);

  return {
    asked,
    events,
    listening,
    release,
    store: pg({ pool: { query, connect } }),
  };
};

describe("pg", () => {
  test("a connection goes back to the pool as it came", async () => {
    const { asked, events, release, store } = createPool(null);

    await store.change("ada", () => row, null);

    expect(asked).toEqual(["begin", "select", "insert", "update", "commit"]);
    expect(release).toHaveBeenCalledExactlyOnceWith();
    expect(events.listenerCount("error")).toBe(0);
  });

  test.each(["begin", "update", "commit"])(
    "a connection that breaks at `%s` is closed, and does not end the process",
    async (word) => {
      const { listening, release, store } = createPool(word);

      await expect(store.change("ada", () => row, null)).rejects.toThrow(
        "the connection is gone",
      );
      expect(listening).toEqual([1]);
      expect(release).toHaveBeenCalledExactlyOnceWith(true);
    },
  );
});
