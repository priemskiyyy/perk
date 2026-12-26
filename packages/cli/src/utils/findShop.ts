import type { App } from "src/types/App";
import { CommandError } from "src/utils/CommandError";

const listShops = ({ adapters }: App["perk"]["options"], plan: string) =>
  Object.entries(adapters)
    .filter(([, shop]) => Reflect.get(shop.plans, plan) !== null)
    .map(([name]) => name);

export const findShop = (
  { perk }: Pick<App, "perk">,
  { plan, at }: { plan: string; at: string | undefined },
): string => {
  const shops = listShops(perk.options, plan);
  const [first, second] = at === undefined ? shops : [at];

  if (first === undefined || !shops.includes(first)) {
    throw new CommandError(
      shops.length === 0
        ? `No shop sells ${plan}. Give it instead: perk gift <owner> ${plan} --for-ever`
        : `${at} does not sell ${plan}. It is sold at: ${shops.join(", ")}.`,
    );
  }

  if (second !== undefined) {
    throw new CommandError(
      `${plan} is sold at ${shops.join(" and ")}. Say where: --at ${first}`,
    );
  }

  return first;
};
