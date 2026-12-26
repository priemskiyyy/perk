import type { KindeAnswerLike } from "src/types/KindeAnswerLike";
import type { KindeLike } from "src/types/KindeLike";

/**
 * Options for `kinde()`: the functions of Kinde's library that your
 * application uses.
 *
 * @example
 * ```ts
 * import * as kindeUtils from "@kinde-oss/kinde-auth-react/utils";
 *
 * kinde({ sdk: kindeUtils });
 * ```
 */
export type KindeAdapterOptions<
  TSdk extends KindeLike<TAnswer>,
  TAnswer extends KindeAnswerLike,
> = {
  sdk: TSdk & KindeLike<TAnswer>;
};
