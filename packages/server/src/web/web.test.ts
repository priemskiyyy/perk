import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";
import { web } from "src/web/web";

const create = () => {
  const test = createTestPerk(perk);

  const { handle, need } = web({
    perk: test.perk,
    jobs: test.jobs,
    owners: async ({ headers }) => {
      const id = headers.get("x-user");

      return id === null ? null : [{ type: "user", id }];
    },
  });

  const createRequest = (path: string, { user = "ada", method = "GET" } = {}) =>
    new Request(`https://app.test${path}`, {
      method,
      headers: user === "" ? {} : { "x-user": user },
    });

  const ask = (path: string, asked?: { user?: string; method?: string }) =>
    handle(createRequest(path, asked));

  return { ...test, ask, need, createRequest };
};

describe("web", () => {
  test.each(["/entitlements", "/api/perk/entitlements"])(
    "%s is what the app reads, wherever you put it",
    async (path) => {
      const response = await create().ask(path);

      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.json()).toMatchObject({
        identity: { id: "ada" },
        entitlements: {
          allQuotes: { access: "denied" },
          widgets: { limit: 1 },
        },
      });
    },
  );

  test("the checkout is done and its webhook is lost: one refresh lets them in, and `changed` hears of it", async () => {
    const { ask, adapters, customer, run, getStory } = create();

    await ask("/entitlements");

    adapters.web.webhooks = "get lost";
    await customer("ada").buy("premium", { at: "web" });

    const normal = await ask("/entitlements?mode=normal");
    const refreshed = await ask("/entitlements?mode=refresh");

    expect(await normal.json()).toMatchObject({
      entitlements: { allQuotes: { access: "denied" } },
    });
    expect(await refreshed.json()).toMatchObject({
      entitlements: { allQuotes: { access: "granted", source: "web" } },
    });

    await run();

    expect(getStory()).toEqual(["premium opened"]);
  });

  test("a normal read asks once, and orders nothing", async () => {
    const { ask, adapters, run } = create();

    await ask("/entitlements");
    await ask("/entitlements?mode=other");
    await run();

    expect(adapters.web.reads).toEqual(["ada"]);
  });

  test("nobody is a 401, and no shop is asked", async () => {
    const { ask, adapters, need, createRequest } = create();
    const request = createRequest("/quotes", { user: "" });

    expect((await ask("/entitlements", { user: "" })).status).toBe(401);
    expect((await need(request, "allQuotes"))?.status).toBe(401);
    expect(adapters.web.reads).toEqual([]);
  });

  test("each shop has an address without a session, and only its secret opens it", async () => {
    const { ask } = create();
    const forged = { user: "", method: "POST" };

    expect((await ask("/perk/webhooks/web", forged)).status).toBe(401);
    expect((await ask("/perk/webhooks/phone", forged)).status).toBe(401);
  });

  test.each([
    ["/perk/webhooks/look", "POST", 404],
    ["/perk/webhooks/again", "POST", 404],
    ["/perk/webhooks/constructor", "POST", 404],
    ["/perk/web", "POST", 404],
    ["/", "GET", 404],
    ["/perk/entitlements", "POST", 405],
    ["/perk/webhooks/web", "DELETE", 405],
  ])("%s with %s is %i", async (path, method, status) => {
    expect((await create().ask(path, { method })).status).toBe(status);
  });

  test.each([
    ["/webhooks/телефон", 401],
    ["/webhooks/l%c3%a4den", 401],
    ["/webhooks/entitlements", 401],
    ["/webhooks/entitlements/", 401],
    ["/webhooks/%E0%A4%A", 404],
    ["/webhooks/телефоны", 404],
  ])("a shop with any name is found at %s", async (path, status) => {
    const { adapter } = createMockAdapter({ plans: { premium: true } });

    const named = new PerkServer({
      schema: { allQuotes: entitlement() },
      plans: { free: { allQuotes: false }, premium: { allQuotes: true } },
      store: memory<MemoryTransaction>(),
      adapters: { телефон: adapter, läden: adapter, entitlements: adapter },
    });

    const relay = new Relay({
      store: createJobs(),
      jobs: { perk: named.jobs },
    });

    const { handle } = web({
      perk: named,
      jobs: relay.jobs.perk,
      owners: async () => null,
    });

    const response = await handle(
      new Request(`https://app.test${path}`, { method: "POST", body: "{}" }),
    );

    expect(response.status).toBe(status);
  });

  test("without a shop of that name, the app is still answered below `webhooks`", async () => {
    const { ask } = create();

    expect((await ask("/webhooks/entitlements")).status).toBe(200);
    expect((await ask("/entitlements/")).status).toBe(200);
  });

  test("a no says which plans would help, and a limit says how many there are", async () => {
    const { need, createRequest, customer } = create();
    const request = createRequest("/quotes");
    const quotes = await need(request, "allQuotes");
    const widgets = await need(request, "widgets", { used: 1 });

    expect(quotes?.status).toBe(402);
    expect(await quotes?.json()).toEqual({
      status: "plan",
      feature: "allQuotes",
      plans: ["premium", "studio"],
    });
    expect(widgets?.status).toBe(402);
    expect(await widgets?.json()).toEqual({
      status: "limit",
      feature: "widgets",
      limit: 1,
      used: 1,
      plans: ["premium", "studio"],
    });
    expect(await need(request, "widgets", { used: 0 })).toBeNull();

    await customer("eva").buy("premium", { at: "web" });

    expect(
      await need(createRequest("/quotes", { user: "eva" }), "allQuotes"),
    ).toBeNull();
  });

  test("without a count, a limit lets nobody in, and it is no paywall", async () => {
    const { need, createRequest } = create();
    const request = createRequest("/widgets");

    await expect(
      // @ts-expect-error -- a column that is not there counts nothing.
      need(request, "widgets", { used: null }),
    ).rejects.toThrow('"widgets" needs `used`');
    // @ts-expect-error -- without its count, a limit does not compile.
    await expect(need(request, "widgets")).rejects.toThrow(
      '"widgets" is a limit',
    );
  });

  test("an outage is no reason to show a paywall", async () => {
    const { need, createRequest, adapters } = create();

    adapters.web.status = "down";
    adapters.phone.status = "down";

    const refused = await need(createRequest("/quotes"), "allQuotes");

    expect(refused?.status).toBe(503);
    expect(await refused?.json()).toEqual({
      status: "unknown",
      feature: "allQuotes",
    });
  });
});
