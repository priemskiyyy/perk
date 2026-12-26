import type { MockShop } from "src/types/MockShop";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

/**
 * A mock shop together with the adapter over it, for a `PerkServer` of yours.
 *
 * @example
 * ```ts
 * const web: MockServerAdapter = createMockAdapter({ plans: { premium: true } });
 * ```
 */
export type MockServerAdapter<
  TPlan extends string = string,
  TSold extends { readonly [TName in TPlan]: unknown } = {
    readonly [TName in TPlan]: unknown;
  },
> = MockShop<TPlan> & {
  readonly adapter: ServerEntitlementAdapter<TPlan, TSold>;
};
