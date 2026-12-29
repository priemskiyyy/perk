import { entitlement, limit } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { createContext } from "src/utils/internal/createContext";
import { createHandle } from "src/utils/internal/createHandle";
import { memory } from "src/utils/memory";

const createAda = (most: number | "unlimited") => {
  const context = createContext({
    schema: { widgets: limit() },
    plans: { free: { widgets: most } },
    store: memory(),
    adapters: {},
  });

  return createHandle(context, [{ type: "user", id: "ada" }]);
};

test.each(["gold", "toString"])("%s is no name of theirs", async (name) => {
  const context = createContext({
    schema: { all: entitlement() },
    plans: { free: { all: false }, premium: { all: true } },
    store: memory(),
    adapters: {},
  });

  const ada = createHandle(context, [{ type: "user", id: "ada" }]);

  await expect(ada.check(name)).rejects.toThrow(
    `The schema has no entitlement or limit "${name}".`,
  );
  await expect(ada.gift.give(name, { until: null })).rejects.toThrow(
    `There is no plan "${name}" to give.`,
  );
  expect((await ada.state()).plans).toEqual([]);
});

const amounts: (number | "unlimited")[] = [0, 1, "unlimited"];

test.each([
  undefined,
  null,
  false,
  "0",
  "5",
  [[]],
  10n,
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY,
])("%o is no count, whatever the plan allows", async (count) => {
  // A row without a type can hold anything.
  const row: object = { count };
  const used: number = Reflect.get(row, "count");

  for (const most of amounts) {
    await expect(createAda(most).check("widgets", { used })).rejects.toThrow(
      '"widgets" needs `used` to be a number of at least 0',
    );
  }
});

test.each([0, 0.5])("%d is a count", async (used) => {
  expect(await createAda(1).check("widgets", { used })).toMatchObject({
    access: "granted",
    used,
    left: 1 - used,
  });
});
