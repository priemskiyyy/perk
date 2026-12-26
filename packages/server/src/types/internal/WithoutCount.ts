import type { EntitlementKey, EntitlementSchema } from "@priemskiyyy/perk";

export type WithoutCount<TSchema extends EntitlementSchema, TFeature> =
  TFeature extends EntitlementKey<TSchema>
    ? TFeature
    : ["A limit needs its count: { used }"];
