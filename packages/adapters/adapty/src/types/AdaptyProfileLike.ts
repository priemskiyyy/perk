import type { AdaptyAccessLevelLike } from "src/types/AdaptyAccessLevelLike";

/**
 * The fields of Adapty's `AdaptyProfile` the adapter reads: the profile id,
 * which is the subject's key, the application's `customerUserId`, absent for
 * an anonymous profile, and the access levels by id.
 *
 * @example
 * ```ts
 * const profile: AdaptyProfileLike = await adapty.getProfile();
 * ```
 */
export type AdaptyProfileLike<
  TAccessLevel extends AdaptyAccessLevelLike = AdaptyAccessLevelLike,
> = {
  readonly profileId: string;
  readonly customerUserId?: string;
  readonly accessLevels?: { readonly [id: string]: TAccessLevel };
};
