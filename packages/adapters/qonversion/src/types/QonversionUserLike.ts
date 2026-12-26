/**
 * The fields of Qonversion's `User` the adapter reads: the Qonversion user
 * id, and `identityId`, the application's user id, absent while anonymous.
 *
 * @example
 * ```ts
 * const user: QonversionUserLike = await Qonversion.getSharedInstance().userInfo();
 * ```
 */
export type QonversionUserLike = {
  readonly qonversionId: string;
  readonly identityId?: string | null;
};
