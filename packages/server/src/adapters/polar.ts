import { standard } from "@priemskiyyy/dock/standard";

import { checkPolar } from "src/adapters/checkPolar";
import { listPolarSecrets } from "src/adapters/listPolarSecrets";
import type { Held } from "src/types/Held";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { PolarLike } from "src/types/PolarLike";
import type { PolarOptions } from "src/types/PolarOptions";
import type { PolarPastSubscriptionLike } from "src/types/PolarPastSubscriptionLike";
import type { PolarPlan } from "src/types/PolarPlan";
import type { PolarSubscriptionLike } from "src/types/PolarSubscriptionLike";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { toDate } from "src/utils/common/toDate";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createOverFacts } from "src/utils/internal/createOverFacts";
import { createOwnerFollow } from "src/utils/internal/createOwnerFollow";
import { getLatestOver } from "src/utils/internal/getLatestOver";
import { listSold } from "src/utils/internal/listSold";

const PAGE_SIZE = 100;

type State = Awaited<ReturnType<PolarLike["customers"]["getStateExternal"]>>;

const listPast = async (sdk: PolarLike, owner: string) => {
  const past: PolarPastSubscriptionLike[] = [];

  for await (const subscription of sdk.subscriptions.iterList({
    external_customer_id: owner,
    active: false,
    limit: PAGE_SIZE,
  })) {
    past.push(subscription);
  }

  return past;
};

const isLate = ({ status }: PolarSubscriptionLike) => status === "past_due";

const createPast = (subscription: PolarPastSubscriptionLike, now: Date) => {
  const { status, current_period_end } = subscription;
  const pastDueAt = toDate(subscription.past_due_at);

  if (status === "past_due" || status === "unpaid") {
    return createOverFacts({ because: "payment", at: pastDueAt, now });
  }

  if (status === "paused") {
    return createOverFacts({
      because: "paused",
      at: toDate(subscription.paused_at),
      now,
      returns: toDate(subscription.resumes_at),
    });
  }

  if (status === "canceled" || status === "trial_ended") {
    const because = pastDueAt === null ? "ended" : "payment";
    const at = toDate(subscription.ended_at) ?? toDate(current_period_end);

    return createOverFacts({ because, at, now });
  }

  return null;
};

const isRunning = (
  { benefit, products }: PolarPlan,
  { granted_benefits, active_subscriptions }: State,
) =>
  granted_benefits.some(({ benefit_id }) => benefit_id === benefit) &&
  active_subscriptions.some(({ product_id }) => products.includes(product_id));

const listHeld = <TPlan extends string>(
  { plan, sold }: SoldPlan<TPlan, PolarPlan>,
  {
    state,
    past,
    now,
    isTest,
  }: {
    state: State;
    past: readonly PolarPastSubscriptionLike[];
    now: Date;
    isTest: boolean;
  },
): Held<TPlan>[] => {
  const isSold = ({ product_id }: PolarSubscriptionLike) =>
    sold.products.includes(product_id);

  const mine = past.filter(isSold);

  const grant = state.granted_benefits.find(
    ({ benefit_id }) => benefit_id === sold.benefit,
  );

  if (grant === undefined) {
    return getLatestOver(
      mine.flatMap((subscription) => {
        const over = createPast(subscription, now);

        return over === null ? [] : [{ plan, ...over }];
      }),
    );
  }

  const current = state.active_subscriptions.filter(isSold);
  const running = current.filter((subscription) => !isLate(subscription));

  if (running.length > 0) {
    return running.map((subscription) => ({
      plan,
      ...createHeldFacts({
        state: subscription.status === "trialing" ? "trial" : "paid",
        since: toDate(subscription.started_at),
        end:
          toDate(subscription.ends_at) ??
          toDate(subscription.current_period_end),
        isLeaving: subscription.cancel_at_period_end,
        isTest,
        now,
      }),
    }));
  }

  const late = [...current, ...mine].find(isLate);

  return [
    {
      plan,
      ...createHeldFacts({
        state: late === undefined ? "paid" : "late",
        since: toDate(late?.started_at ?? grant.granted_at),
        end: null,
        isTest,
        now,
      }),
    },
  ];
};

/**
 * Polar as a shop of `PerkServer`. Somebody has a plan while Polar grants
 * them its benefit, so whoever paid once is in, too. Your owner is the
 * external id of the customer there.
 *
 * Turn on the grace period at Polar. Without it a declined card locks people
 * out at once.
 *
 * @example
 * ```ts
 * polar({
 *   sdk: createPolar({ accessToken }),
 *   webhook: { secrets: [process.env.POLAR_WEBHOOK_SECRET] },
 *   plans: { premium: { benefit: "ben_1", products: ["prod_1"] } },
 * });
 * ```
 */
export const polar = <
  const TSold extends { readonly [plan: string]: PolarPlan | null },
>({
  sdk,
  webhook: { secrets },
  plans,
  isTest = false,
}: PolarOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => ({
  name: "polar",
  plans,
  sender: standard({
    secrets: listPolarSecrets(secrets),
    follow: {
      owner: createOwnerFollow({
        on: ["customer.*", "subscription.*", "benefit_grant.*", "order.*"],
        places: [["external_id"], ["customer", "external_id"]],
      }),
    },
  }),
  read: async (owner, now) => {
    const state = await askUnlessMissing(() =>
      sdk.customers.getStateExternal(owner),
    );

    if (state === null) {
      return [];
    }

    const sold = listSold<keyof TSold & string, PolarPlan>(plans);
    const isClear = sold.every((one) => isRunning(one.sold, state));
    const past = isClear ? [] : await listPast(sdk, owner);

    return sold.flatMap((one) => listHeld(one, { state, past, now, isTest }));
  },
  manage: async (owner) => {
    const { customer_portal_url } = await sdk.customerSessions.create({
      external_customer_id: owner,
    });

    return customer_portal_url;
  },
  check: () => checkPolar(sdk, listSold<string, PolarPlan>(plans)),
  tell: (owner) => ({
    type: "customer.state_changed",
    data: { external_id: owner },
  }),
});
