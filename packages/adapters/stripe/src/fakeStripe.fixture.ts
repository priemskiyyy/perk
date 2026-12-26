import type { StripeActiveEntitlementLike } from "src/types/StripeActiveEntitlementLike";

export type FakeActiveEntitlement = StripeActiveEntitlementLike & {
  id: string;
  object: "entitlements.active_entitlement";
  feature: string;
  livemode: boolean;
};

export const fakeStripe = () => {
  const state = { entitlements: new Map<string, FakeActiveEntitlement[]>() };
  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  async function* listPages(customer: string, limit: number) {
    const entitlements = state.entitlements.get(customer) ?? [];

    let start = 0;

    do {
      calls.push(`page ${start / limit + 1}`);

      yield* entitlements.slice(start, start + limit);
      start += limit;
    } while (start < entitlements.length);
  }

  const sdk = {
    entitlements: {
      activeEntitlements: {
        list: ({ customer, limit }: { customer: string; limit: number }) =>
          listPages(customer, limit),
      },
      features: {
        create: createForbiddenMethod("entitlements.features.create"),
        update: createForbiddenMethod("entitlements.features.update"),
      },
    },
    customers: {
      update: createForbiddenMethod("customers.update"),
      del: createForbiddenMethod("customers.del"),
    },
    subscriptions: {
      create: createForbiddenMethod("subscriptions.create"),
      update: createForbiddenMethod("subscriptions.update"),
      cancel: createForbiddenMethod("subscriptions.cancel"),
    },
    checkout: {
      sessions: { create: createForbiddenMethod("checkout.sessions.create") },
    },
    paymentIntents: {
      create: createForbiddenMethod("paymentIntents.create"),
    },
  };

  return {
    sdk,
    state,
    calls,
    grant: (customer: string, lookupKey: string) => {
      const entitlements = state.entitlements.get(customer) ?? [];

      entitlements.push({
        id: `ent_${entitlements.length + 1}`,
        object: "entitlements.active_entitlement",
        feature: `feat_${lookupKey}`,
        livemode: false,
        lookup_key: lookupKey,
      });
      state.entitlements.set(customer, entitlements);
    },
  };
};
