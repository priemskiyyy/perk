import type { CreemSubscriptionLike } from "src/types/CreemSubscriptionLike";
import type { CreemTransactionLike } from "src/types/CreemTransactionLike";
import type { CreemPage } from "src/types/internal/CreemPage";

/**
 * What `creem()` calls. `new Creem()` fits, and so does a fake of your tests.
 *
 * @example
 * ```ts
 * const sdk: CreemLike = new Creem({ apiKey });
 * ```
 */
export type CreemLike = {
  customers: {
    listSubscriptions: (request: {
      id: string;
      pageNumber: number;
      pageSize: number;
    }) => Promise<CreemPage<CreemSubscriptionLike>>;
    generateBillingLinks: (request: {
      customerId: string;
    }) => Promise<{ customerPortalLink: string }>;
  };
  transactions: {
    search: (request: {
      customerId: string;
      productId: string;
      pageNumber: number;
      pageSize: number;
    }) => Promise<{ result: CreemPage<CreemTransactionLike> }>;
  };
  products: {
    get: (request: { id: string }) => Promise<{
      result: { name: string; status: string; billingType: string };
    }>;
  };
};
