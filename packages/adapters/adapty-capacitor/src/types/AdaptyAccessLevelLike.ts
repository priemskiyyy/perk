/**
 * The fields of Adapty's `AdaptyAccessLevel` the adapter reads. Grace
 * periods, trials, renewal and refund details stay on the native record.
 *
 * @example
 * ```ts
 * const level: AdaptyAccessLevelLike = { isActive: true, expiresAt: new Date("2026-10-24") };
 * ```
 */
export type AdaptyAccessLevelLike = {
  readonly isActive: boolean;
  readonly expiresAt?: Date;
};
