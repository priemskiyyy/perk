import type { CountedAnswer } from "src/types/CountedAnswer";
import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { Handle } from "src/types/Handle";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";

export const checkFeature = async (
  mine: Handle,
  {
    feature,
    counted,
  }: { feature: string; counted?: { used: number } | undefined },
): Promise<EntitlementAnswer | CountedAnswer> => {
  if (counted === undefined) {
    const answer = await mine.check(feature);

    if (answer.access === "granted" && "limit" in answer) {
      throw createConfigurationError(
        `"${feature}" is a limit, and needs its count: { used }.`,
      );
    }

    return answer;
  }

  return mine.check(feature, counted);
};
