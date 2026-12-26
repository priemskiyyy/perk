import type { EntitlementEvidence } from "src/types/EntitlementEvidence";
import type { PerkError } from "src/utils/PerkError";

/**
 * Where the runtime stands. One snapshot decides every entitlement, so every
 * entitlement shares this status.
 *
 * - `idle`: before `start()`. Every entitlement is `unknown`.
 * - `loading`: work is in flight and no snapshot is accepted, so access is
 *   `unknown`. `operation` says what is loading.
 * - `ready`: a snapshot is accepted. `refreshing` is true while a newer read
 *   is in flight; access keeps its accepted values meanwhile.
 * - `error`: the last operation failed. With `evidence`, the previous
 *   snapshot of the same subject still stands; without it, access is
 *   `unknown`. A failure is never a denial.
 * - `disposed`: terminal.
 *
 * @example
 * ```ts
 * const status = perk.status.get();
 *
 * if (status.state === "error") console.warn(status.error.code, status.error.cause);
 * ```
 */
export type PerkStatus =
  | { readonly state: "idle" }
  | {
      readonly state: "loading";
      readonly operation: "start" | "identity" | "refresh";
    }
  | {
      readonly state: "ready";
      readonly refreshing: boolean;
      readonly evidence: EntitlementEvidence;
    }
  | {
      readonly state: "error";
      readonly error: PerkError;
      readonly evidence: EntitlementEvidence | null;
    }
  | { readonly state: "disposed" };
