import type { EntitlementAccess } from "@priemskiyyy/perk";

export type DevtoolsDecision = {
  name: string;
  key: string;
  access: EntitlementAccess;
  text: string;
  recheckAt: number | null;
};
