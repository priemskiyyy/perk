import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export type Filter = {
  label: string;
  requires: EntitlementName | null;
  css: string;
};
