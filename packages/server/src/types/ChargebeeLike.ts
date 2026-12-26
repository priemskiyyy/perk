import type { ChargebeeSubscriptionLike } from "src/types/ChargebeeSubscriptionLike";

/**
 * What `chargebee()` calls. `new Chargebee()` fits, and so does a fake of
 * your tests.
 *
 * @example
 * ```ts
 * const sdk: ChargebeeLike = new Chargebee({ site: "acme", apiKey });
 * ```
 */
export type ChargebeeLike = {
  subscription: {
    list: (request: {
      customer_id: { is: string };
      limit: number;
      offset?: string;
    }) => Promise<{
      list: readonly {
        subscription: ChargebeeSubscriptionLike;
        customer: { auto_collection: string; net_term_days?: number };
      }[];
      next_offset?: string;
    }>;
  };
  itemPrice: {
    retrieve: (id: string) => Promise<{
      item_price: { name: string; status?: string };
    }>;
  };
  portalSession: {
    create: (request: {
      customer: { id: string };
    }) => Promise<{ portal_session: { access_url: string } }>;
  };
};
