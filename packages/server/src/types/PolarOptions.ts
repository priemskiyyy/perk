import type { PolarLike } from "src/types/PolarLike";
import type { Webhook } from "src/types/Webhook";

/**
 * What `polar()` is given.
 *
 * @example
 * ```ts
 * const options: PolarOptions<{ premium: PolarPlan }> = {
 *   sdk: createPolar({ accessToken }),
 *   webhook: { secrets: [secret] },
 *   plans: { premium: { benefit: "ben_1", products: ["prod_1"] } },
 * };
 * ```
 */
export type PolarOptions<TSold> = {
  sdk: PolarLike;
  webhook: Webhook;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
  /** The sandbox of Polar is another place, with keys of its own. */
  isTest?: boolean;
};
