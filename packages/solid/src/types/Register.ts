import type {
  EntitlementKey,
  EntitlementSchema,
  LimitKey,
  Perk,
} from "@priemskiyyy/perk";

/**
 * Declaration-merging target that types every primitive of this package
 * with the application's Perk. Augment it once, next to the Perk:
 *
 * @example
 * ```ts
 * declare module "@priemskiyyy/perk-solid" {
 *   interface Register {
 *     perk: typeof perk;
 *   }
 * }
 * ```
 */
export interface Register {}

/** The registered Perk, or an untyped `Perk` when nothing is registered. */
export type RegisteredPerk = Register extends {
  perk: infer TPerk extends Perk;
}
  ? TPerk
  : Perk;

/** The registered Perk's schema, or any schema when nothing is registered. */
export type RegisteredSchema =
  RegisteredPerk extends Perk<infer TSchema> ? TSchema : EntitlementSchema;

/** The entitlement names the registered Perk declares. */
export type RegisteredKey = EntitlementKey<RegisteredSchema>;

/** The limit names the registered Perk declares. */
export type RegisteredLimitKey = LimitKey<RegisteredSchema>;

/** The provider's record for one entitlement, as the registered adapter types it. */
export type RegisteredNativeEntitlement =
  RegisteredPerk extends Perk<
    EntitlementSchema,
    unknown,
    unknown,
    infer TNativeEntitlement
  >
    ? TNativeEntitlement
    : unknown;
