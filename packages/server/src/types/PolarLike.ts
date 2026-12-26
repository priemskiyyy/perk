import type { PolarPastSubscriptionLike } from "src/types/PolarPastSubscriptionLike";
import type { PolarProductLike } from "src/types/PolarProductLike";
import type { PolarSubscriptionLike } from "src/types/PolarSubscriptionLike";

/**
 * What `polar()` calls. `createPolar()` of `@polar-sh/sdk` 1 fits, and so does
 * a fake of your tests.
 *
 * @example
 * ```ts
 * import { createPolar } from "@polar-sh/sdk/2026-10";
 *
 * const sdk: PolarLike = createPolar({ accessToken });
 * ```
 */
export type PolarLike = {
  customers: {
    getStateExternal: (externalId: string) => Promise<{
      active_subscriptions: PolarSubscriptionLike[];
      granted_benefits: { benefit_id: string; granted_at: string }[];
    }>;
  };
  subscriptions: {
    iterList: (query: {
      external_customer_id: string;
      active: false;
      limit: number;
    }) => AsyncIterable<PolarPastSubscriptionLike>;
  };
  products: {
    iterList: (
      query:
        | { id: string[]; limit: number }
        | { benefit_id: string[]; limit: number },
    ) => AsyncIterable<PolarProductLike>;
  };
  organizations: {
    get: (id: string) => Promise<{
      subscription_settings: { benefit_revocation_grace_period: number };
    }>;
  };
  customerSessions: {
    create: (body: {
      external_customer_id: string;
    }) => Promise<{ customer_portal_url: string }>;
  };
};
