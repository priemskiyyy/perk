import type { StripeSubscriptionLike } from "src/types/StripeSubscriptionLike";

/**
 * What `stripe()` calls. `new Stripe()` fits, and so does a fake of your
 * tests.
 *
 * @example
 * ```ts
 * const sdk: StripeLike = new Stripe(apiKey);
 * ```
 */
export type StripeLike = {
  subscriptions: {
    list: (request: {
      customer: string;
      status: "all";
      limit: number;
    }) => AsyncIterable<StripeSubscriptionLike>;
  };
  products: {
    retrieve: (id: string) => Promise<{ name: string; active: boolean }>;
  };
  billingPortal: {
    sessions: {
      create: (request: { customer: string }) => Promise<{ url: string }>;
    };
  };
};
