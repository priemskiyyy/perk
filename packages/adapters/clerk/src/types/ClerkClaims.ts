/**
 * What `clerk()` reads of a session token: whose it is, the active
 * organization, and the plans and features that Clerk Billing wrote into it.
 * Your own claims stay on the native record.
 *
 * @example
 * ```ts
 * const claims: ClerkClaims = {
 *   v: 2,
 *   sub: "user_42",
 *   iat: 1767225600,
 *   exp: 1767225660,
 *   pla: "u:premium",
 *   fea: "u:exports",
 * };
 * ```
 */
export type ClerkClaims = {
  readonly [claim: string]: unknown;
  readonly sub: string;
  readonly iat: number;
  readonly exp: number;
  readonly v?: number;
  readonly sts?: string;
  readonly pla?: string;
  readonly fea?: string;
  readonly o?: { readonly id: string };
};
