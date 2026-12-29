import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import { describe, expect, test } from "vitest";

import { hono } from "src/hono/hono";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";

type Env = { Variables: { user: { id: string; team: string | null } } };

const create = () => {
  const test = createTestPerk(perk);
  const made: string[] = [];

  const { need, routes } = hono({
    perk: test.perk,
    jobs: test.jobs,
    owners: async (context: Context<Env>) => {
      const { id, team } = context.get("user");

      if (team === null) {
        return [{ type: "user", id }];
      }

      return [
        { type: "user", id },
        { type: "team", id: team },
      ];
    },
  });

  const app = new Hono<Env>()
    .use(async (context, next) => {
      context.set("user", {
        id: context.req.header("x-user") ?? "ada",
        team: context.req.header("x-team") ?? null,
      });

      await next();
    })
    .route("/perk", routes)
    .get("/quotes", need("allQuotes"), (context) => context.json({ all: true }))
    .post(
      "/widgets",
      need("widgets", { used: () => made.length }),
      (context) => {
        made.push("widget");

        return context.json({ made: made.length });
      },
    );

  const ask = async (path: string, init?: RequestInit) => {
    const response = await app.request(path, init);

    return [response.status, await response.json()];
  };

  return { ...test, app, ask };
};

const post = { method: "POST" };

describe("hono", () => {
  test("a no says which plans would help, and a limit says how many there are", async () => {
    const { ask } = create();

    expect(await ask("/quotes")).toEqual([
      402,
      {
        status: "plan",
        feature: "allQuotes",
        plans: ["premium", "studio"],
      },
    ]);
    expect(await ask("/widgets", post)).toEqual([200, { made: 1 }]);
    expect(await ask("/widgets", post)).toEqual([
      402,
      {
        status: "limit",
        feature: "widgets",
        limit: 1,
        used: 1,
        plans: ["premium", "studio"],
      },
    ]);
  });

  test("without a count, a limit lets nobody in, and it is no paywall", async () => {
    const { perk: server, jobs } = createTestPerk(perk);

    const { need } = hono({
      perk: server,
      jobs,
      owners: () => [{ type: "user", id: "ada" }],
    });

    const app = new Hono()
      // @ts-expect-error -- a column that is not there counts nothing.
      .get("/wrong", need("widgets", { used: () => undefined }), (context) =>
        context.text("in"),
      )
      // @ts-expect-error -- without its count, a limit does not compile.
      .get("/none", need("widgets"), (context) => context.text("in"))
      .onError(({ message }, context) => context.text(message, 500));

    const wrong = await app.request("/wrong");
    const none = await app.request("/none");

    expect([wrong.status, await wrong.text()]).toEqual([
      500,
      '"widgets" needs `used` to be a number of at least 0, and not undefined.',
    ]);
    expect([none.status, await none.text()]).toEqual([
      500,
      '"widgets" is a limit, and needs its count: { used }.',
    ]);
  });

  test("the checkout is done and its webhook is lost: one refresh lets them in, and `changed` hears of it", async () => {
    const { ask, adapters, customer, run, getStory } = create();

    expect((await ask("/quotes"))[0]).toBe(402);

    adapters.web.webhooks = "get lost";
    await customer("ada").buy("premium", { at: "web" });

    expect(await ask("/perk/entitlements?mode=refresh")).toMatchObject([
      200,
      {
        identity: { id: "ada" },
        entitlements: {
          allQuotes: { access: "granted", source: "web" },
          widgets: { limit: 5 },
        },
      },
    ]);
    expect(await ask("/quotes")).toEqual([200, { all: true }]);

    await run();

    expect(getStory()).toEqual(["premium opened"]);
  });

  test("a refresh asks the shops, and a normal read does not ask again", async () => {
    const { ask, adapters } = create();

    await ask("/perk/entitlements");
    await ask("/perk/entitlements");

    expect(adapters.web.reads).toEqual(["ada"]);

    await ask("/perk/entitlements?mode=refresh");

    expect(adapters.web.reads).toEqual(["ada", "ada"]);
  });

  test("a team lends its plan, and `changed` hears of the team, too", async () => {
    const { ask, adapters, customer, run, changes } = create();
    const init = { headers: { "x-team": "1" } };

    adapters.web.webhooks = "get lost";
    await customer({ type: "team", id: "1" }).buy("studio", { at: "web" });
    await ask("/perk/entitlements?mode=refresh", init);

    expect((await ask("/quotes", init))[0]).toBe(200);
    expect((await ask("/quotes"))[0]).toBe(402);

    await run();

    expect(changes).toMatchObject([
      { owner: { type: "team", id: "1" }, plan: "premium", kind: "opened" },
      { owner: { type: "team", id: "1" }, plan: "studio", kind: "opened" },
    ]);
  });

  test("each shop has an address, and only its secret opens it", async () => {
    const { ask, app } = create();
    const forged = { method: "POST", body: "{}" };

    expect((await ask("/perk/webhooks/web", forged))[0]).toBe(401);
    expect((await ask("/perk/webhooks/phone", forged))[0]).toBe(401);
    expect((await ask("/perk/webhooks/web/", forged))[0]).toBe(401);
    expect((await app.request("/perk/webhooks/look", post)).status).toBe(404);
  });

  test("an outage is no reason to show a paywall", async () => {
    const { ask, adapters } = create();

    adapters.web.status = "down";
    adapters.phone.status = "down";

    expect(await ask("/quotes")).toEqual([
      503,
      { status: "unknown", feature: "allQuotes" },
    ]);
  });

  test("nobody keeps an answer about access on the way", async () => {
    const { app } = create();
    const { headers } = await app.request("/perk/entitlements");

    expect(headers.get("cache-control")).toBe("no-store");
  });

  test("the client of Hono knows what comes back", async () => {
    const { app } = create();

    const client = hc<typeof app>("http://localhost", {
      fetch: async (input: RequestInfo | URL, init?: RequestInit) =>
        app.request(new Request(input, init)),
    });

    const response = await client.perk.entitlements.$get();
    const { entitlements, evidence } = await response.json();

    expect(entitlements["widgets"]?.limit).toBe(1);
    expect(evidence.source).toBe("network");
  });
});
