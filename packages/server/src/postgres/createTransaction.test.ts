import { describe, expect, test } from "vitest";

import { createTransaction } from "src/postgres/createTransaction";

describe("createTransaction", () => {
  test("a client that tries it again on its own gives the last answer", async () => {
    const answers = ["lost", "saved"];

    const transaction = createTransaction<null>(async (run) => {
      await run(null);
      await run(null);
    });

    expect(await transaction(async () => answers.shift())).toBe("saved");
  });

  test("a client that never did the work is told, and nobody waits for ever", async () => {
    const transaction = createTransaction<null>(async () => {});

    await expect(transaction(async () => "saved")).rejects.toThrow(
      "before its work was done",
    );
  });
});
