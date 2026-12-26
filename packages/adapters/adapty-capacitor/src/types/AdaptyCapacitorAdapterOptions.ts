import type { AdaptyAccessLevelLike } from "src/types/AdaptyAccessLevelLike";
import type { AdaptyCapacitorLike } from "src/types/AdaptyCapacitorLike";
import type { AdaptyProfileLike } from "src/types/AdaptyProfileLike";

/**
 * Options for `adaptyCapacitor()`: the `adapty` instance the application
 * already activated. The adapter never activates it.
 *
 * @example
 * ```ts
 * adaptyCapacitor({ sdk: adapty });
 * ```
 */
export type AdaptyCapacitorAdapterOptions<
  TSdk extends AdaptyCapacitorLike<TProfile>,
  TProfile extends AdaptyProfileLike<TAccessLevel>,
  TAccessLevel extends AdaptyAccessLevelLike,
> = {
  sdk: TSdk & AdaptyCapacitorLike<TProfile & AdaptyProfileLike<TAccessLevel>>;
};
