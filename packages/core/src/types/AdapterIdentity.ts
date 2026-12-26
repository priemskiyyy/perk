/**
 * The provider subject a snapshot belongs to. `id` is the application's user
 * id, or `null` for the provider's anonymous subject. `key` is the provider's
 * opaque key for that exact subject, such as a RevenueCat App User ID or an
 * Adapty profile id: two anonymous subjects never share one.
 *
 * @example
 * ```ts
 * const user: AdapterIdentity = { id: "user_42", key: "user_42" };
 * const anonymous: AdapterIdentity = { id: null, key: "$RCAnonymousID:8f2c" };
 * ```
 */
export type AdapterIdentity = {
  readonly id: string | null;
  readonly key: string;
};
