import type { EntitlementDefinition } from "src/types/EntitlementDefinition";

/**
 * Declares one entitlement of a Perk schema. The schema key is the name the
 * application uses; `key` maps it to the provider's name when they differ.
 * No case conversion, prefix or namespace is ever applied, and two schema keys
 * may map to the same provider key.
 *
 * @example
 * ```ts
 * const schema = {
 *   premium: entitlement(),
 *   exports: entitlement({ key: "pro_exports" }),
 * };
 * ```
 */
export const entitlement = ({
  key,
}: { key?: string } = {}): EntitlementDefinition => {
  if (key === undefined) {
    return Object.freeze({ kind: "entitlement" });
  }

  return Object.freeze({ kind: "entitlement", key });
};
