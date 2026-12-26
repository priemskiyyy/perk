/**
 * Superwall's user attributes, which the SDK types as a loose record. The
 * adapter reads `appUserId`, present only for an identified user, and
 * `aliasId`, the anonymous alias Superwall keeps until `reset`.
 *
 * @example
 * ```ts
 * const attributes: SuperwallUserAttributesLike = await SuperwallExpoModule.getUserAttributes();
 * ```
 */
export type SuperwallUserAttributesLike = {
  readonly [attribute: string]: unknown;
};
