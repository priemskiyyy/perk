import type { AdapterReadRequest } from "@priemskiyyy/perk";

/**
 * What one read hands the application's client: the provider keys the schema
 * declares, the read mode, where `refresh` asks the backend to skip any cache
 * it keeps, and the signal that aborts once Perk no longer needs the answer.
 *
 * @example
 * ```ts
 * const request = ({ keys, signal }: HttpRequest) => api.entitlements({ keys }, { signal });
 * ```
 */
export type HttpRequest = {
  readonly keys: readonly string[];
  readonly mode: AdapterReadRequest["mode"];
  readonly signal: AbortSignal;
};
