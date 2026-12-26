import { entitlement } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

test("a shop with plain state behind a server of your own", async () => {
  const web = createMockAdapter({ plans: { premium: true, studio: null } });

  const server = new PerkServer({
    schema: { all: entitlement() },
    plans: {
      free: { all: false },
      premium: { all: true },
      studio: { all: true },
    },
    store: memory(),
    adapters: { web: web.adapter },
  });

  const ada = server.for({ type: "user", id: "ada" });

  expect((await ada.check("all")).access).toBe("denied");

  web.customers.set("ada", [{ plan: "premium", state: "late" }]);

  expect((await ada.refresh()).features.all).toMatchObject({
    access: "granted",
    from: { source: "web", trouble: "payment", ends: null },
  });

  web.customers.set("ada", [{ plan: "premium", end: new Date("2100-01-01") }]);

  expect((await ada.refresh()).features.all).toMatchObject({
    from: { ends: { then: "renews" }, trouble: null, isTest: false },
  });

  web.customers.set("ada", [
    { plan: "premium", state: "locked", end: new Date(0) },
  ]);

  expect((await ada.refresh()).features.all).toMatchObject({
    was: { because: "payment", returns: null },
  });

  web.customers.set("ada", [{ plan: "premium", state: "paused" }]);

  expect((await ada.refresh()).features.all).toEqual({
    access: "denied",
    because: "plan",
    plans: ["premium", "studio"],
    was: expect.objectContaining({ because: "paused", returns: null }),
  });

  web.status = "down";

  const bob = server.for({ type: "user", id: "bob" });

  expect((await bob.check("all")).access).toBe("unknown");
  expect(web.reads).toEqual(["ada", "ada", "ada", "ada", "ada", "bob"]);
});
