import type { AdaptyAccessLevelLike } from "src/types/AdaptyAccessLevelLike";
import type { AdaptyLike } from "src/types/AdaptyLike";
import type { AdaptyProfileLike } from "src/types/AdaptyProfileLike";

/**
 * Options for `adapty()`: the `adapty` instance the application already
 * activated. The adapter never activates it.
 *
 * @example
 * ```ts
 * adapty({ sdk: adaptySdk });
 * ```
 */
export type AdaptyAdapterOptions<
  TSdk extends AdaptyLike<TProfile>,
  TProfile extends AdaptyProfileLike<TAccessLevel>,
  TAccessLevel extends AdaptyAccessLevelLike,
> = {
  sdk: TSdk & AdaptyLike<TProfile & AdaptyProfileLike<TAccessLevel>>;
};
