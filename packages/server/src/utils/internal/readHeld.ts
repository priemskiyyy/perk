import type { Held } from "src/types/Held";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { READ_TIMEOUT } from "src/utils/constants/timeout";
import { isHeld } from "src/utils/internal/isHeld";

export const readHeld = async (
  adapter: ServerEntitlementAdapter,
  { owner, now }: { owner: string; now: number },
): Promise<readonly Held[]> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          `${adapter.name} did not answer within ${READ_TIMEOUT} milliseconds.`,
        ),
      );
    }, READ_TIMEOUT);
  });

  try {
    const held: unknown = await Promise.race([
      adapter.read(owner, new Date(now)),
      timeout,
    ]);

    if (!Array.isArray(held) || !held.every(isHeld)) {
      throw new Error(
        `${adapter.name} answered in a way that perk-server cannot read.`,
      );
    }

    return held;
  } finally {
    clearTimeout(timer);
  }
};
