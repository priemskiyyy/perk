import type { AccessStore } from "src/types/AccessStore";
import type { ServerSettings } from "src/types/internal/ServerSettings";
import type { ServerAdapters } from "src/types/ServerAdapters";

/**
 * What `perk.with()` can exchange. `adapters` names only the shops that
 * change.
 *
 * @example
 * ```ts
 * const strict = perk.with({ testPurchases: "ignore", lateRenewal: "3d" });
 * ```
 */
export type ServerExchange<
  TAdapters extends ServerAdapters,
  TTransaction,
> = ServerSettings<keyof TAdapters & string> & {
  store?: AccessStore<TTransaction>;
  adapters?: Partial<TAdapters>;
};
