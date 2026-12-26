import type { AdapterEvidence, AdapterIdentity } from "@priemskiyyy/perk";

import type { HttpEntitlement } from "src/types/HttpEntitlement";

/**
 * What the application's client resolves for one read: the subject the
 * backend answered for, its decisions by provider key, and what the client
 * can prove about the answer. A key the record leaves out is `denied`,
 * because the backend answers for the whole subject. Without `evidence`,
 * nothing is claimed about freshness or integrity.
 *
 * @example
 * ```ts
 * const snapshot: HttpSnapshot = {
 *   identity: { id: "user_42", key: "user_42" },
 *   entitlements: { premium: { access: "granted", recheckAt: null } },
 * };
 * ```
 */
export type HttpSnapshot<
  TEntitlement extends HttpEntitlement = HttpEntitlement,
> = {
  readonly identity: AdapterIdentity;
  readonly entitlements: { readonly [key: string]: TEntitlement };
  readonly evidence?: AdapterEvidence | undefined;
};
