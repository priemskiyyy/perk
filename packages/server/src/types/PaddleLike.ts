import type { PaddleSubscriptionLike } from "src/types/PaddleSubscriptionLike";
import type { PaddleTransactionLike } from "src/types/PaddleTransactionLike";

/**
 * What `paddle()` calls. `new Paddle()` fits, and so does a fake of your
 * tests.
 *
 * @example
 * ```ts
 * const sdk: PaddleLike = new Paddle(apiKey);
 * ```
 */
export type PaddleLike = {
  subscriptions: {
    list: (request: {
      customerId: string[];
      status: ("active" | "canceled" | "past_due" | "paused" | "trialing")[];
      perPage: number;
    }) => AsyncIterable<PaddleSubscriptionLike>;
  };
  transactions: {
    list: (request: {
      customerId: string[];
      status: ("completed" | "paid")[];
      include: "adjustment"[];
      perPage: number;
    }) => AsyncIterable<PaddleTransactionLike>;
  };
  products: {
    get: (
      id: string,
      request: { include: string[] },
    ) => Promise<{
      name: string;
      status: string;
      prices: readonly { status: string; billingCycle: object | null }[] | null;
    }>;
  };
  customerPortalSessions: {
    create: (
      customer: string,
    ) => Promise<{ urls: { general: { overview: string } } }>;
  };
};
