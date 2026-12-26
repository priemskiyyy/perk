import type { CountedAnswer } from "src/types/CountedAnswer";
import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { Handle } from "src/types/Handle";

export const checkFeature = async (
  mine: Handle,
  {
    feature,
    counted,
  }: { feature: string; counted?: { used: number } | undefined },
): Promise<EntitlementAnswer | CountedAnswer> => {
  if (counted === undefined) {
    return mine.check(feature);
  }

  return mine.check(feature, counted);
};
