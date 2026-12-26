import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export type ExportFormat = {
  label: string;
  resolution: string;
  requires: EntitlementName | null;
};
