/**
 * What the entitlement authority decided for the current subject.
 *
 * `unknown` means Perk holds no accepted decision: before `start()`, while the
 * subject is switching, after a failed first read, or when the provider itself
 * cannot tell. It is never a denial, and nothing in Perk turns it into one.
 *
 * @example
 * ```ts
 * const access: EntitlementAccess = perk.entitlement("premium").get();
 *
 * if (access === "unknown") showSpinner();
 * ```
 */
export type EntitlementAccess = "unknown" | "granted" | "denied";
