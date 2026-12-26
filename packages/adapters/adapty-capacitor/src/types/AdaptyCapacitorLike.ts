import type { AdaptyProfileLike } from "src/types/AdaptyProfileLike";

/**
 * The part of the Adapty Capacitor plugin the adapter calls: the `adapty`
 * instance that `@adapty/capacitor` exports satisfies it, so the package
 * imports no SDK. Methods take option objects, and a listener arrives as a
 * handle whose removal is asynchronous. Purchase, restore and paywall methods
 * are deliberately absent: the adapter cannot call them.
 *
 * @example
 * ```ts
 * import { adapty } from "@adapty/capacitor";
 *
 * const sdk: AdaptyCapacitorLike = adapty;
 * ```
 */
export type AdaptyCapacitorLike<
  TProfile extends AdaptyProfileLike = AdaptyProfileLike,
> = {
  getProfile: () => Promise<TProfile>;
  identify: (options: { customerUserId: string }) => Promise<void>;
  logout: () => Promise<void>;
  addListener: (
    event: "onLatestProfileLoad",
    listener: (event: { profile: TProfile }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
};
