import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { polar } from "src/adapters/polar";
import type { PolarLike } from "src/types/PolarLike";
import type { PolarPastSubscriptionLike } from "src/types/PolarPastSubscriptionLike";
import type { PolarPlan } from "src/types/PolarPlan";
import type { PolarSubscriptionLike } from "src/types/PolarSubscriptionLike";

const now = new Date("2026-06-01");
const start = new Date("2026-01-01");

const createSubscription = (
  subscription: Partial<PolarPastSubscriptionLike>,
): PolarPastSubscriptionLike => ({
  status: "active",
  product_id: "month",
  current_period_end: "2026-06-20T00:00:00Z",
  cancel_at_period_end: false,
  started_at: start.toISOString(),
  ends_at: null,
  ended_at: null,
  paused_at: null,
  resumes_at: null,
  ...subscription,
});

const read = async ({
  active = [],
  past = [],
  benefits = ["ben_1"],
  studio = null,
  isTest,
}: {
  active?: PolarSubscriptionLike[];
  past?: PolarPastSubscriptionLike[];
  benefits?: string[];
  studio?: PolarPlan | null;
  isTest?: boolean;
}) => {
  const requests: string[] = [];

  const { shops } = createFakeAdapters();

  const sdk: PolarLike = {
    ...shops.polar.client,
    customers: {
      getStateExternal: async () => {
        requests.push("state");

        return {
          active_subscriptions: active,
          granted_benefits: benefits.map((benefit) => ({
            benefit_id: benefit,
            granted_at: start.toISOString(),
          })),
        };
      },
    },
    subscriptions: {
      iterList: async function* () {
        requests.push("past");
        yield* past;
      },
    },
    customerSessions: { create: async () => ({ customer_portal_url: "" }) },
  };

  const plans = {
    premium: { benefit: "ben_1", products: ["month", "year"] },
    studio,
  };

  const held = await polar({
    sdk,
    webhook,
    plans,
    ...(isTest === undefined ? {} : { isTest }),
  }).read("ada", now);

  return { held, requests };
};

describe("polar", () => {
  test("paid once is for ever", async () => {
    const { held } = await read({});

    expect(held).toMatchObject([
      { plan: "premium", status: "active", ends: null, trouble: null },
    ]);
  });

  test("another product of theirs says nothing about this plan", async () => {
    const other = { product_id: "other", status: "past_due" };

    const { held } = await read({
      active: [createSubscription({ product_id: "other", status: "trialing" })],
      past: [createSubscription(other)],
    });

    expect(held).toMatchObject([
      { by: "purchase", ends: null, trouble: null, since: start },
    ]);
    expect(
      (await read({ past: [createSubscription(other)], benefits: [] })).held,
    ).toEqual([]);
  });

  test("a subscription that runs without its benefit opens nothing, and the reason is asked for", async () => {
    const late = createSubscription({ status: "past_due" });

    const { held, requests } = await read({
      active: [createSubscription({})],
      past: [late],
      benefits: [],
    });

    expect(held).toMatchObject([{ status: "over", because: "payment" }]);
    expect(requests).toEqual(["state", "past"]);
  });

  test("an end that has no day of its own is the end of what they paid", async () => {
    const ended = createSubscription({
      status: "canceled",
      current_period_end: start.toISOString(),
    });

    expect((await read({ past: [ended], benefits: [] })).held).toMatchObject([
      { status: "over", because: "ended", at: start },
    ]);
  });

  test("a subscription that Polar ends on another day than its period ends on that day", async () => {
    const ends = createSubscription({ ends_at: "2026-06-10T00:00:00Z" });

    expect((await read({ active: [ends] })).held).toMatchObject([
      { ends: { at: new Date("2026-06-10") } },
    ]);
  });

  test("only what you say is a sandbox has test money", async () => {
    expect((await read({})).held).toMatchObject([{ isTest: false }]);
    expect((await read({ isTest: true })).held).toMatchObject([
      { isTest: true },
    ]);
  });

  test("one plan that runs hides no declined card of another", async () => {
    const late = createSubscription({
      product_id: "atelier",
      status: "past_due",
    });

    const { held, requests } = await read({
      active: [createSubscription({})],
      past: [late],
      benefits: ["ben_1", "ben_2"],
      studio: { benefit: "ben_2", products: ["atelier"] },
    });

    expect(held).toMatchObject([
      { plan: "premium", trouble: null },
      { plan: "studio", trouble: "payment" },
    ]);
    expect(requests).toEqual(["state", "past"]);
  });

  test("a declined card stays in as long as Polar grants it, and says so", async () => {
    const late = createSubscription({
      status: "past_due",
      past_due_at: now.toISOString(),
      started_at: "2026-02-01T00:00:00Z",
    });

    const expected = [
      {
        status: "active",
        ends: null,
        trouble: "payment",
        since: new Date("2026-02-01"),
      },
    ];

    expect((await read({ past: [late] })).held).toMatchObject(expected);
    expect((await read({ active: [late] })).held).toMatchObject(expected);
  });

  test.each(["past_due", "unpaid"])(
    "a declined card without the grace period is out, because of the payment: %s",
    async (status) => {
      const late = createSubscription({
        status,
        past_due_at: start.toISOString(),
      });

      expect((await read({ past: [late], benefits: [] })).held).toMatchObject([
        { status: "over", because: "payment", at: start },
      ]);
    },
  );

  test("Polar cancels when it gives up on a card, and that is no end of their own", async () => {
    const canceled = createSubscription({
      status: "canceled",
      ended_at: now.toISOString(),
    });

    const lost = { ...canceled, past_due_at: start.toISOString() };

    expect((await read({ past: [canceled], benefits: [] })).held).toMatchObject(
      [{ because: "ended", at: now }],
    );
    expect((await read({ past: [lost], benefits: [] })).held).toMatchObject([
      { because: "payment", at: now },
    ]);
  });

  test("the latest end counts", async () => {
    const old = createSubscription({
      status: "canceled",
      ended_at: start.toISOString(),
    });

    const paused = createSubscription({
      status: "paused",
      paused_at: now.toISOString(),
    });

    const { held } = await read({ past: [old, paused, old], benefits: [] });

    expect(held).toMatchObject([{ because: "paused", at: now }]);
  });

  test("two subscriptions to one plan are two answers, and the better one counts", async () => {
    const month = createSubscription({ cancel_at_period_end: true });
    const year = createSubscription({ product_id: "year" });

    expect((await read({ active: [month, year] })).held).toMatchObject([
      { ends: { then: "closes" } },
      { ends: { then: "renews" } },
    ]);
  });

  test("a trial that nobody paid for afterwards is over", async () => {
    const tried = createSubscription({
      status: "trial_ended",
      ended_at: start.toISOString(),
    });

    expect((await read({ past: [tried], benefits: [] })).held).toMatchObject([
      { status: "over", because: "ended", at: start },
    ]);
  });

  test("whoever began to buy and never paid had nothing", async () => {
    const begun = createSubscription({ status: "incomplete" });

    expect((await read({ past: [begun], benefits: [] })).held).toEqual([]);
  });

  test("whoever is clear costs one question", async () => {
    const { requests } = await read({ active: [createSubscription({})] });

    expect(requests).toEqual(["state"]);
    expect((await read({})).requests).toEqual(["state", "past"]);
    expect(
      (
        await read({
          active: [
            createSubscription({ product_id: "other" }),
            createSubscription({}),
          ],
          benefits: ["ben_9", "ben_1"],
        })
      ).requests,
    ).toEqual(["state"]);
  });

  test("the portal of the customer", async () => {
    const { adapters } = createFakeAdapters();

    expect(await adapters.polar.manage?.("ada")).toBe("https://polar.test/ada");
  });
});
