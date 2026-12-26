import type {
  EntitlementAccess,
  LimitAmount,
  PerkDiagnostics,
} from "@priemskiyyy/perk";

export type DevtoolsEntry =
  | { kind: "STATUS"; status: PerkDiagnostics["status"] }
  | { kind: "SUBJECT"; identity: PerkDiagnostics["identity"] }
  | {
      kind: "ACCESS";
      name: string;
      access: { from: EntitlementAccess; to: EntitlementAccess };
    }
  | {
      kind: "AMOUNT";
      name: string;
      amount: { from: LimitAmount | "unknown"; to: LimitAmount | "unknown" };
    };
