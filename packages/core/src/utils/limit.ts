import type { LimitDefinition } from "src/types/LimitDefinition";

/**
 * Declares one limit of a Perk schema, such as how many widgets a plan
 * allows. The schema key is the name the
 * application uses; `key` maps it to the provider's name when they differ.
 * No case conversion, prefix or namespace is ever applied, and two schema keys
 * may map to the same provider key.
 *
 * @example
 * ```ts
 * const schema = {
 *   premium: entitlement(),
 *   widgets: limit({ key: "max_widgets" }),
 * };
 * ```
 */
export const limit = ({ key }: { key?: string } = {}): LimitDefinition => {
  if (key === undefined) {
    return Object.freeze({ kind: "limit" });
  }

  return Object.freeze({ kind: "limit", key });
};
