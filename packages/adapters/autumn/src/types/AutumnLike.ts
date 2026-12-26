import type { AutumnCheckLike } from "src/types/AutumnCheckLike";

/**
 * The part of the Autumn client the adapter calls: an `Autumn` instance
 * satisfies it, so the package imports no SDK. A customer is only read, never
 * created, and a check never records usage.
 *
 * @example
 * ```ts
 * import { Autumn } from "autumn-js";
 *
 * const sdk: AutumnLike = new Autumn({ secretKey: AUTUMN_SECRET_KEY });
 * ```
 */
export type AutumnLike<TCheck extends AutumnCheckLike = AutumnCheckLike> = {
  readonly customers: {
    readonly get: (request: { customerId: string }) => Promise<unknown>;
  };
  readonly check: (request: {
    customerId: string;
    featureId: string;
  }) => Promise<TCheck>;
};
