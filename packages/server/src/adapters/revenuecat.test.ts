import { describe, expect, test, vi } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { revenuecat } from "src/adapters/revenuecat";

const now = new Date("2026-06-01");
const start = "2026-01-01T00:00:00Z";
const past = "2026-05-01T00:00:00Z";
const later = "2026-07-01T00:00:00Z";

const create = (answer: () => Response, anonymous?: "ignore" | "keep") => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => answer());

  const adapter = revenuecat({
    apiKey: "sk_test",
    webhook,
    plans: { premium: "pro", studio: null },
    fetch,
    ...(anonymous === undefined ? {} : { anonymous }),
  });

  return { adapter, fetch };
};

const read = ({
  expires = later,
  grace = null,
  subscription = {},
  ...others
}: {
  expires?: string | null;
  grace?: string | null;
  subscription?: object;
  non_subscriptions?: object;
}) =>
  create(() =>
    Response.json({
      subscriber: {
        entitlements: {
          pro: {
            expires_date: expires,
            grace_period_expires_date: grace,
            product_identifier: "p",
            purchase_date: start,
          },
        },
        subscriptions: { p: subscription },
        ...others,
      },
    }),
  ).adapter.read("ada", now);

describe("revenuecat", () => {
  test("the question is one that their API takes", async () => {
    const { adapter, fetch } = create(() => Response.json({ subscriber: {} }));

    expect(await adapter.read("a/b?c", now)).toEqual([]);
    expect(fetch).toHaveBeenCalledWith(
      "https://api.revenuecat.com/v1/subscribers/a%2Fb%3Fc",
      {
        headers: { authorization: "Bearer sk_test" },
        signal: expect.any(AbortSignal),
      },
    );
  });

  test("an entitlement that is null there is none", async () => {
    const { adapter } = create(() =>
      Response.json({ subscriber: { entitlements: { pro: null } } }),
    );

    expect(await adapter.read("ada", now)).toEqual([]);
  });

  test.each([
    ["a refused question", 500, { subscriber: {} }],
    ["a way elsewhere", 300, { subscriber: {} }],
    ["a subscriber of nothing", 200, { subscriber: null }],
    ["an answer without a subscriber", 200, {}],
  ])("%s is an outage, and not nobody", async (_, status, body) => {
    const { adapter } = create(() => Response.json(body, { status }));

    await expect(adapter.read("ada", now)).rejects.toThrow(`${status}`);
  });

  test("it began with the first purchase, and not with the last renewal", async () => {
    const subscription = { original_purchase_date: past };

    expect(await read({ subscription })).toMatchObject([
      { since: new Date(past) },
    ]);
    expect(await read({})).toMatchObject([{ since: new Date(start) }]);
  });

  test.each([
    ["a gift of their dashboard", { store: "promotional" }, "gift"],
    ["the family", { ownership_type: "FAMILY_SHARED" }, "family"],
    ["a trial", { period_type: "trial" }, "trial"],
    ["money", { store: "play_store" }, "purchase"],
  ])("by %s", async (_, subscription, by) => {
    expect(await read({ subscription })).toMatchObject([{ by }]);
  });

  test("a gift ends on its day, and nobody waits for a renewal", async () => {
    const subscription = { store: "promotional" };

    expect(await read({ expires: later, subscription })).toMatchObject([
      { by: "gift", ends: { at: new Date(later), then: "closes" } },
    ]);
  });

  test("they have mercy, and say until when", async () => {
    const subscription = { billing_issues_detected_at: past };

    expect(
      await read({ expires: past, grace: later, subscription }),
    ).toMatchObject([
      {
        status: "active",
        ends: { at: new Date(later), then: "closes" },
        trouble: "payment",
      },
    ]);
    expect(
      await read({ expires: later, grace: past, subscription: {} }),
    ).toMatchObject([{ ends: { at: new Date(later), then: "renews" } }]);
  });

  test("money back ends it, unless the shop still lets them in", async () => {
    const subscription = { refunded_at: past };

    expect(await read({ expires: past, subscription })).toMatchObject([
      { status: "over", because: "refunded", at: new Date(past) },
    ]);
    expect(
      await read({ expires: now.toISOString(), subscription }),
    ).toMatchObject([{ status: "over", because: "refunded" }]);
    expect(await read({ expires: later, subscription })).toMatchObject([
      { status: "active" },
    ]);
  });

  test("a renewal that is late is not over yet", async () => {
    expect(await read({ expires: past })).toMatchObject([
      { status: "active", ends: { at: new Date(past), then: "renews" } },
    ]);
  });

  test("a pause says when it is over", async () => {
    expect(
      await read({ expires: past, subscription: { auto_resume_date: later } }),
    ).toMatchObject([{ because: "paused", returns: new Date(later) }]);
  });

  test("paid once is for ever, and test money is test money there, too", async () => {
    const purchase = { is_sandbox: true, purchase_date: start };

    expect(
      await read({
        expires: null,
        non_subscriptions: { p: [purchase] },
        ...{ subscriptions: {} },
      }),
    ).toMatchObject([{ ends: null, isTest: true, since: new Date(start) }]);
  });

  test.each([
    ["an answer without a customer", () => Response.json({})],
    ["a wrong key", () => Response.json({ code: 7225 }, { status: 401 })],
    ["a path that is not there", () => new Response("", { status: 404 })],
    ["no JSON", () => new Response("<html>")],
  ])("%s is an outage, and not nobody", async (_, answer) => {
    await expect(create(answer).adapter.read("ada", now)).rejects.toThrow(
      "RevenueCat answered with status",
    );
  });

  test("a purchase that moves is about both, and an anonymous phone about nobody", async () => {
    const data = {
      app_user_id: "$RCAnonymousID:1",
      aliases: ["$RCAnonymousID:1", "eve"],
      transferred_from: ["ada"],
      transferred_to: ["bob", "ada"],
    };

    const answer = () => Response.json({});
    const { owner } = create(answer).adapter.sender.follow;
    const { owner: everybody } = create(answer, "keep").adapter.sender.follow;

    expect(await owner.read(data)).toMatchObject({
      ids: ["eve", "ada", "bob"],
    });
    expect(await everybody.read(data)).toMatchObject({
      ids: ["$RCAnonymousID:1", "eve", "ada", "bob"],
    });
  });

  test("where they cancel", async () => {
    const { adapters, shops } = createFakeAdapters();
    const { manage } = adapters.revenuecat;

    expect(await manage?.("ada")).toBeNull();

    shops.revenuecat.lives.set("ada", { state: "paid", start: now, end: null });

    expect(await manage?.("ada")).toBe(
      "https://apps.apple.com/account/subscriptions",
    );
  });

  test("an empty key is told at the start", () => {
    expect(() =>
      revenuecat({ apiKey: "", webhook, plans: { premium: "pro" } }),
    ).toThrow("RevenueCat needs a nonempty apiKey.");
  });
});
