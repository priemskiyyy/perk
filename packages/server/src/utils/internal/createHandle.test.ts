import { entitlement } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { createContext } from "src/utils/internal/createContext";
import { createHandle } from "src/utils/internal/createHandle";
import { memory } from "src/utils/memory";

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
