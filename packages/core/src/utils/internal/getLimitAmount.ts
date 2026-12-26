import type { AdapterEntitlement } from "src/types/AdapterEntitlement";
import type { LimitAmount } from "src/types/LimitAmount";

export const getLimitAmount = (
  record: AdapterEntitlement | undefined,
): LimitAmount | "unknown" => {
  if (record === undefined || record.access === "unknown") {
    return "unknown";
  }

  if (record.access === "denied") {
    return 0;
  }

  return record.limit ?? "unknown";
};
