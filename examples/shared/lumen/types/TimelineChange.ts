import type {
  EntitlementAccess,
  LimitAmount,
  PerkDiagnostics,
} from "@priemskiyyy/perk";

export type TimelineChange =
  | { kind: "status"; status: PerkDiagnostics["status"] }
  | { kind: "subject"; identity: PerkDiagnostics["identity"] }
  | {
      kind: "access";
      name: string;
      access: { from: EntitlementAccess; to: EntitlementAccess };
    }
  | {
      kind: "amount";
      name: string;
      amount: { from: LimitAmount | "unknown"; to: LimitAmount | "unknown" };
    };
