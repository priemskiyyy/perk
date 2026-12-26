import type { LimitAmount, PerkLimit } from "@priemskiyyy/perk";

import { useNamedHandle } from "src/hooks/internal/useNamedHandle";
import { useObservableValue } from "src/hooks/internal/useObservableValue";
import type { RegisteredLimitKey } from "src/types/Register";

const getServerAmount = (): LimitAmount | "unknown" => "unknown";

/**
 * Observes how many one limit allows: a number, `unlimited` or `unknown`. It
 * renders again only when that amount changes. Pass a handle, which needs no
 * provider, or a name the registered Perk declares. On the server and the
 * hydrating render it reads `unknown`.
 *
 * @example
 * ```tsx
 * const NewWidget = ({ used }: { used: number }) => {
 *   const amount = useLimit(perk.limit("widgets"));
 *
 *   if (amount === "unknown") return <Spinner />;
 *   if (amount !== "unlimited" && used >= amount) return <Upgrade />;
 *   return <NewWidgetButton />;
 * };
 * ```
 */
export const useLimit = (
  source: PerkLimit<unknown> | RegisteredLimitKey,
): LimitAmount | "unknown" =>
  useObservableValue(
    useNamedHandle(source, (perk, name) => perk.limit(name)),
    getServerAmount,
  );
