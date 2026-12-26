import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test, vi } from "vitest";

import { adapty } from "src/adapters/adapty";
import { webhook } from "src/adapters/fakeAdapters.fixture";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const now = new Date("2026-06-01");
const past = "2026-05-01T00:00:00.000000+0000";
const later = "2026-07-01T00:00:00.000000+0000";

const create = (answer: () => Response) => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => answer());

  const adapter = adapty({
    apiKey: "sk_test",
    webhook,
    plans: { premium: "pro", studio: null },
    fetch,
  });

  return { adapter, fetch };
};

const read = (level: object, others: object = {}) =>
  create(() =>
    Response.json({
      data: {
        access_levels: [
          { access_level_id: "other", expires_at: null },
          { access_level_id: "pro", expires_at: later, ...level },
        ],
        ...others,
      },
    }),
  ).adapter.read("ada", now);

describe("adapty", () => {
  test("the question is one that their API takes", async () => {
    const { adapter, fetch } = create(() => Response.json({ data: {} }));

    expect(await adapter.read("ada", now)).toEqual([]);
    expect(fetch).toHaveBeenCalledWith(
      "https://api.adapty.io/api/v2/server-side-api/profile/",
      {
        headers: {
          authorization: "Api-Key sk_test",
          "adapty-customer-user-id": "ada",
        },
        signal: expect.any(AbortSignal),
      },
    );
  });

  test.each([400, 404])(
    "a profile that is not there is nobody, also with %i",
    async (status) => {
      const { adapter } = create(() =>
        Response.json({ error_code: "profile_does_not_exist" }, { status }),
      );

      expect(await adapter.read("ada", now)).toEqual([]);
    },
  );

  test.each([
    ["a wrong path", () => new Response("", { status: 404 })],
    ["a wrong key", () => Response.json({ data: {} }, { status: 401 })],
    ["an answer without a profile", () => Response.json({})],
    ["a profile of nothing", () => Response.json({ data: null })],
    ["a way elsewhere", () => Response.json({ data: {} }, { status: 300 })],
  ])("%s is an outage, and not nobody", async (_, answer) => {
    await expect(create(answer).adapter.read("ada", now)).rejects.toThrow(
      "Adapty answered with status",
    );
  });

  test("they have mercy and do not say until when, so nobody here ends it", async () => {
    expect(
      await read({ expires_at: past, is_in_grace_period: true }),
    ).toMatchObject([{ status: "active", ends: null, trouble: "payment" }]);
  });

  test("money back ends it, whatever date is there", async () => {
    expect(await read({ cancellation_reason: "refund" })).toMatchObject([
      { status: "over", because: "refunded", at: null },
    ]);
  });

  test("a card that failed before the end is a trouble already", async () => {
    expect(await read({ billing_issue_detected_at: past })).toMatchObject([
      { status: "active", trouble: "payment" },
    ]);
  });

  test("a card that failed is no end of their own", async () => {
    expect(
      await read({
        expires_at: past,
        renewal_cancelled_at: past,
        cancellation_reason: "billing_error",
      }),
    ).toMatchObject([
      { status: "over", because: "payment", at: new Date("2026-05-01") },
    ]);
  });

  test("a renewal that is late is not over yet, and for ever is for ever", async () => {
    expect(await read({ expires_at: past })).toMatchObject([
      { status: "active", ends: { then: "renews" } },
    ]);
    expect(await read({ expires_at: null })).toMatchObject([{ ends: null }]);
  });

  test("test money is told beside the purchase", async () => {
    const level = { store_transaction_id: "t1" };
    const sandbox = { store_transaction_id: "t1", environment: "Sandbox" };
    const other = { store_transaction_id: "t2", environment: "Sandbox" };

    expect(await read(level, { subscriptions: [sandbox] })).toMatchObject([
      { isTest: true },
    ]);
    expect(await read(level, { non_subscriptions: [sandbox] })).toMatchObject([
      { isTest: true },
    ]);
    expect(await read(level, { subscriptions: [other] })).toMatchObject([
      { isTest: false },
    ]);
    expect(await read({ environment: "Sandbox" })).toMatchObject([
      { isTest: true },
    ]);
    expect(await read({ environment: "Production" })).toMatchObject([
      { isTest: false },
    ]);
    expect(
      await read({}, { subscriptions: [{ environment: "Sandbox" }] }),
    ).toMatchObject([{ isTest: false }]);
  });

  test.each([
    ["trial", { offer: { type: "free_trial" } }],
    ["gift", { store: "adapty" }],
    ["purchase", { store: "app_store", offer: null }],
  ])("by %s", async (by, level) => {
    expect(await read(level)).toMatchObject([{ by }]);
  });

  test("a gift ends on its day, and nobody waits for a renewal", async () => {
    expect(await read({ store: "adapty" })).toMatchObject([
      { by: "gift", ends: { at: new Date(later), then: "closes" } },
    ]);
  });

  test.each(["Ада", " ada", "ada ", "añada", "a\nb"])(
    "the id %j would arrive as another one, so nobody is asked",
    async (id) => {
      const { adapter, fetch } = create(() => Response.json({ data: {} }));

      await expect(adapter.read(id, now)).rejects.toThrow("Adapty");
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  test("it asks once whether anybody is there, and only the secret is answered", async () => {
    const jobs = createJobs();
    const { adapter } = create(() => Response.json({}));

    const perk = new PerkServer({
      schema: { all: entitlement() },
      plans: { free: { all: false }, premium: { all: true }, studio: {} },
      store: memory<MemoryTransaction>(),
      now: jobs.now,
      adapters: { phone: adapter },
    });

    const relay = new Relay({ store: jobs, jobs: { perk: perk.jobs } });

    const post = (authorization: string, body: object) =>
      relay.jobs.perk.phone(
        new Request("https://example.com/webhooks", {
          method: "POST",
          headers: { authorization, "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
      );

    const [secret = ""] = webhook.secrets;
    const greeting = await post(secret, {});

    expect(greeting.status).toBe(200);
    expect(await greeting.json()).toEqual({});
    expect((await post("wrong-secret", {})).status).toBe(401);

    const event = {
      event_type: "access_level_updated",
      event_properties: { profile_event_id: "1" },
      customer_user_id: "ada",
    };

    expect((await post(secret, event)).status).toBeLessThan(300);
    expect((await post("wrong-secret", event)).status).toBe(401);
  });
});
