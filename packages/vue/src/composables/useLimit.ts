import type { LimitAmount, PerkLimit } from "@priemskiyyy/perk";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { useNamedHandle } from "src/composables/internal/useNamedHandle";
import { useObservableValue } from "src/composables/internal/useObservableValue";
import type { RegisteredLimitKey } from "src/types/Register";

/**
 * Observes how many one limit allows: a number, `unlimited` or `unknown`. It
 * changes only when that amount changes. Pass a handle, which needs no
 * provider, or a name the registered Perk declares, as a value, a ref or a
 * getter. On the server and until the component is mounted it reads
 * `unknown`.
 *
 * @example
 * ```ts
 * const amount = useLimit(perk.limit("widgets"));
 * const full = computed(
 *   () => typeof amount.value === "number" && used.value >= amount.value,
 * );
 * ```
 */
export const useLimit = (
  source: MaybeRefOrGetter<PerkLimit<unknown> | RegisteredLimitKey>,
): ComputedRef<LimitAmount | "unknown"> =>
  useObservableValue<LimitAmount | "unknown">(
    useNamedHandle(source, (perk, name) => perk.limit(name)),
    "unknown",
  );
