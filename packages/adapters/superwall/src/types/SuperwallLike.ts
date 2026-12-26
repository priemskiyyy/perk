import type { SuperwallSubscriptionStatusLike } from "src/types/SuperwallSubscriptionStatusLike";
import type { SuperwallUserAttributesLike } from "src/types/SuperwallUserAttributesLike";

/**
 * The part of the Superwall Expo module the adapter calls: the
 * `SuperwallExpoModule` that `expo-superwall` exports satisfies it, so the
 * package imports no SDK. Paywall, purchase, restore and status-setting
 * methods are deliberately absent: the adapter cannot call them.
 *
 * @example
 * ```ts
 * import { SuperwallExpoModule } from "expo-superwall";
 *
 * const sdk: SuperwallLike = SuperwallExpoModule;
 * ```
 */
export type SuperwallLike = {
  getSubscriptionStatus: () => Promise<SuperwallSubscriptionStatusLike>;
  getUserAttributes: () => Promise<SuperwallUserAttributesLike>;
  identify: (userId: string) => Promise<void>;
  reset: () => Promise<void>;
  addListener: (
    event: "subscriptionStatusDidChange",
    listener: () => void,
  ) => { remove: () => void };
};
