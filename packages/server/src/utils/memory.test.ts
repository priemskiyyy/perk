import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { expect, test } from "vitest";

import { testAccessStore } from "src/testing/testAccessStore";
import { memory } from "src/utils/memory";

testAccessStore<MemoryTransaction>({
  name: "memory",
  create: async () => {
    const jobs = createJobs();

    return {
      store: memory(),
      transaction: (run) => jobs.transaction(run),
    };
  },
});

test("a transaction of another kind is none of its own", async () => {
  const store = memory();
  const row = { sources: {}, told: {} };

  await store.change("ada", () => row, { undo: () => {} });

  expect(await store.get("ada")).toEqual(row);
});
