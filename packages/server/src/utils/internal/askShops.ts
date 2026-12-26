import type { ServerContext } from "src/types/internal/ServerContext";
import type { ShopAnswer } from "src/types/internal/ShopAnswer";
import { askShop } from "src/utils/internal/askShop";

export const askShops = async (
  context: Pick<ServerContext<never>, "adapters" | "rules">,
  {
    sources,
    owner,
    now,
  }: { sources: readonly string[]; owner: string; now: number },
): Promise<ShopAnswer[]> => {
  const answers = await Promise.allSettled(
    sources.map((source) => askShop(context, { source, owner, now })),
  );

  return answers.flatMap((answer) =>
    answer.status === "fulfilled" ? [answer.value] : [],
  );
};
