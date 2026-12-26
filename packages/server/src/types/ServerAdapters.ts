import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

/**
 * The shops of a server, by names of yours. Each of them names every plan.
 *
 * @example
 * ```ts
 * const adapters: ServerAdapters<"premium"> = { phone, web };
 * ```
 */
export type ServerAdapters<TPlan extends string = string> = {
  readonly [name: string]: ServerEntitlementAdapter<TPlan>;
};
