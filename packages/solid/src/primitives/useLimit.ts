import type { LimitAmount, PerkLimit } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useNamedHandle } from "src/primitives/internal/useNamedHandle";
import { useObservableValue } from "src/primitives/internal/useObservableValue";
import type { RegisteredLimitKey } from "src/types/Register";

/**
 * Observes how many one limit allows: a number, `unlimited` or `unknown`. It
 * changes only when that amount changes. Pass a handle, which needs no
 * provider, or a name the registered Perk declares, as a value or an
 * accessor. On the server and until the component is mounted it reads
 * `unknown`.
 *
 * @example
 * ```tsx
 * const amount = useLimit(perk.limit("widgets"));
 *
 * const isFull = () => {
 *   const allowed = amount();
 *
 *   return typeof allowed === "number" && props.used >= allowed;
 * };
 *
 * <Show when={!isFull()} fallback={<Upgrade />}>
 *   <NewWidgetButton disabled={amount() === "unknown"} />
 * </Show>;
 * ```
 */
export const useLimit = (
  source:
    | PerkLimit<unknown>
    | RegisteredLimitKey
    | Accessor<PerkLimit<unknown> | RegisteredLimitKey>,
): Accessor<LimitAmount | "unknown"> =>
  useObservableValue<LimitAmount | "unknown">(
    useNamedHandle(
      () => (typeof source === "function" ? source() : source),
      (perk, name) => perk.limit(name),
    ),
    "unknown",
  );
