import type { DodoPaymentsPaymentLike } from "src/types/DodoPaymentsPaymentLike";
import type { DodoPaymentsSubscriptionLike } from "src/types/DodoPaymentsSubscriptionLike";

/**
 * What `dodopayments()` calls. `new DodoPayments()` fits, and so does a fake
 * of your tests.
 *
 * @example
 * ```ts
 * const sdk: DodoPaymentsLike = new DodoPayments({ bearerToken });
 * ```
 */
export type DodoPaymentsLike = {
  subscriptions: {
    list: (request: {
      customer_id: string;
      page_number: number;
      page_size: number;
    }) => AsyncIterable<DodoPaymentsSubscriptionLike>;
  };
  payments: {
    list: (request: {
      customer_id: string;
      product_id: string;
      status: "succeeded";
      page_number: number;
      page_size: number;
    }) => AsyncIterable<DodoPaymentsPaymentLike>;
    retrieve: (id: string) => PromiseLike<{
      product_cart?: readonly { product_id: string }[] | null;
    }>;
  };
  products: {
    retrieve: (
      id: string,
    ) => PromiseLike<{ name?: string | null; is_recurring: boolean }>;
  };
  customers: {
    customerPortal: {
      create: (customer: string) => PromiseLike<{ link: string }>;
    };
  };
};
