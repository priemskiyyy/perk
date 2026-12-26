import type { KindeEntitlementLike } from "src/types/KindeEntitlementLike";

/**
 * What the adapter reads of Kinde's `getEntitlements()`: the organization it
 * answered for, and the entitlements of every page.
 *
 * @example
 * ```ts
 * const answer: KindeAnswerLike = {
 *   orgCode: "org_1",
 *   entitlements: [{ featureKey: "exports", entitlementLimitMax: 50 }],
 * };
 * ```
 */
export type KindeAnswerLike = {
  readonly orgCode?: string;
  readonly entitlements: readonly KindeEntitlementLike[];
};
