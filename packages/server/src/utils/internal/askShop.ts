import type { ServerContext } from "src/types/internal/ServerContext";
import type { ShopAnswer } from "src/types/internal/ShopAnswer";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { readHeld } from "src/utils/internal/readHeld";

export const askShop = async (
  {
    adapters,
    rules: { marks },
  }: Pick<ServerContext<never>, "adapters" | "rules">,
  { source, owner, now }: { source: string; owner: string; now: number },
): Promise<ShopAnswer> => {
  const adapter = adapters.get(source);
  const sold = marks.get(source);

  if (adapter === undefined || sold === undefined) {
    throw createConfigurationError(`There is no adapter "${source}".`);
  }

  const held = await readHeld(adapter, { owner, now });

  return { source, facts: { held, asked: now, sold } };
};
