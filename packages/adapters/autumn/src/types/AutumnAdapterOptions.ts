import type { AutumnCheckLike } from "src/types/AutumnCheckLike";
import type { AutumnLike } from "src/types/AutumnLike";

/**
 * Options for `autumn()`: the Autumn client the server created, and the
 * customer the Perk reads, by your own id. The subject is fixed: create one
 * Perk per request.
 *
 * @example
 * ```ts
 * autumn({ sdk: autumnClient, customer: "user_42" });
 * ```
 */
export type AutumnAdapterOptions<
  TSdk extends AutumnLike<TCheck>,
  TCheck extends AutumnCheckLike,
> = {
  sdk: TSdk & AutumnLike<TCheck>;
  customer: string;
};
