import type { AdaptyProfileLike } from "src/types/AdaptyProfileLike";

/**
 * The part of the Adapty SDK the adapter calls: the `adapty` instance that
 * `react-native-adapty` exports satisfies it, so the package imports no SDK.
 * Purchase, restore and paywall methods are deliberately absent: the adapter
 * cannot call them.
 *
 * @example
 * ```ts
 * import { adapty as adaptySdk } from "react-native-adapty";
 *
 * const sdk: AdaptyLike = adaptySdk;
 * ```
 */
export type AdaptyLike<TProfile extends AdaptyProfileLike = AdaptyProfileLike> =
  {
    getProfile: () => Promise<TProfile>;
    identify: (customerUserId: string) => Promise<void>;
    logout: () => Promise<void>;
    addEventListener: (
      event: "onLatestProfileLoad",
      callback: (profile: TProfile) => void,
    ) => { remove: () => void };
  };
