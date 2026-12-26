import { createFakeShop, FAR } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { PolarLike } from "src/types/PolarLike";
import type { PolarPastSubscriptionLike } from "src/types/PolarPastSubscriptionLike";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "trialing",
  paid: "active",
  leaving: "active",
  late: "past_due",
  locked: "canceled",
  ended: "canceled",
  refunded: "canceled",
  paused: "paused",
};

const RUNNING = ["trialing", "active"];

function toText(date: Date): string;

function toText(date: Date | null): string | null;

function toText(date: Date | null) {
  return date === null ? null : date.toISOString();
}

const createSubscription = ({
  state,
  start,
  end,
}: Life): PolarPastSubscriptionLike => {
  const status = STATUS[state];
  const isPaused = status === "paused";

  return {
    status,
    product_id: "prod_1",
    current_period_end: toText(end ?? FAR),
    cancel_at_period_end: state === "leaving",
    started_at: toText(start),
    ends_at: state === "leaving" ? toText(end) : null,
    ended_at: status === "canceled" ? toText(end) : null,
    paused_at: isPaused ? toText(end) : null,
    resumes_at: isPaused ? toText(FAR) : null,
    past_due_at: state === "late" || state === "locked" ? toText(end) : null,
  };
};

export const createFakePolar = (): FakeShop<PolarLike> =>
  createFakeShop((find) => ({
    customers: {
      getStateExternal: async (id) => {
        const life = find(id);

        if (life === undefined) {
          throw Object.assign(new Error("Not found"), { statusCode: 404 });
        }

        const isForever = life.end === null;
        const isRunning = RUNNING.includes(STATUS[life.state]);
        const isGranted = isRunning || life.state === "late";

        return {
          active_subscriptions:
            isRunning && !isForever ? [createSubscription(life)] : [],
          granted_benefits: isGranted
            ? [{ benefit_id: "ben_1", granted_at: toText(life.start) }]
            : [],
        };
      },
    },
    subscriptions: {
      iterList: async function* ({ external_customer_id }) {
        const life = find(external_customer_id);

        if (
          life !== undefined &&
          life.end !== null &&
          !RUNNING.includes(STATUS[life.state])
        ) {
          yield createSubscription(life);
        }
      },
    },
    products: {
      iterList: async function* () {},
    },
    organizations: {
      get: async () => ({
        subscription_settings: { benefit_revocation_grace_period: 7 },
      }),
    },
    customerSessions: {
      create: async ({ external_customer_id }) => ({
        customer_portal_url: `https://polar.test/${external_customer_id}`,
      }),
    },
  }));
