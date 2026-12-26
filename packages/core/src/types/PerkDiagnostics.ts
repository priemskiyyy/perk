import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementEvidence } from "src/types/EntitlementEvidence";
import type { LimitAmount } from "src/types/LimitAmount";
import type { PerkErrorCode } from "src/types/PerkErrorCode";
import type { PerkStatus } from "src/types/PerkStatus";

/**
 * What a Perk looks like right now, for an inspector or a log. It names no
 * user and carries no provider payload, so it is safe to log: `identity` only
 * says whether the bound subject is anonymous, an error keeps only its code
 * and message, and `recheckAt` is when Perk reads again by itself, from the
 * earliest provider hint still ahead.
 *
 * @example
 * ```ts
 * perk.diagnostics.subscribe(() => logger.debug("perk", perk.diagnostics.get()));
 * ```
 */
export type PerkDiagnostics = {
  readonly adapter: string;
  readonly status:
    | Exclude<PerkStatus, { readonly state: "error" }>
    | {
        readonly state: "error";
        readonly error: {
          readonly code: PerkErrorCode;
          readonly message: string;
        };
        readonly evidence: EntitlementEvidence | null;
      };
  readonly identity: { readonly kind: "identified" | "anonymous" } | null;
  readonly recheckAt: number | null;
  readonly entitlements: readonly {
    readonly name: string;
    readonly key: string;
    readonly access: EntitlementAccess;
    readonly recheckAt: number | null;
  }[];
  readonly limits: readonly {
    readonly name: string;
    readonly key: string;
    readonly limit: LimitAmount | "unknown";
    readonly recheckAt: number | null;
  }[];
};
