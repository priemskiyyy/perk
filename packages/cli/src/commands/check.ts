import type { ServerEntitlementAdapter } from "@priemskiyyy/perk-server";

import type { Command } from "src/types/Command";
import { createUsageError } from "src/utils/createUsageError";
import { listPlanTroubles } from "src/utils/listPlanTroubles";

const usage = "check";

type ShopReport = {
  readonly shop: string;
  readonly status: "fine" | "trouble" | "silent" | "not asked";
  readonly troubles: readonly string[];
};

const HEADLINES: Readonly<Record<ShopReport["status"], string>> = {
  fine: "sells what your plans say.",
  trouble: "does not sell what your plans say:",
  silent: "did not answer:",
  "not asked":
    "has no question that could tell. Try one purchase in its sandbox.",
};

const checkShop = async (
  shop: string,
  { check }: ServerEntitlementAdapter,
): Promise<ShopReport> => {
  if (check === undefined) {
    return { shop, status: "not asked", troubles: [] };
  }

  try {
    const troubles = await check();

    return {
      shop,
      status: troubles.length === 0 ? "fine" : "trouble",
      troubles,
    };
  } catch (error) {
    return {
      shop,
      status: "silent",
      troubles: [error instanceof Error ? error.message : `${error}`],
    };
  }
};

export const check: Command = {
  usage,
  about: "Compares your plans with what the shops really sell. It only reads.",
  run: async (words, { perk }) => {
    if (words.length > 0) {
      throw createUsageError(usage);
    }

    const plans = listPlanTroubles(perk.options);

    const shops = await Promise.all(
      Object.entries(perk.options.adapters).map(([shop, adapter]) =>
        checkShop(shop, adapter),
      ),
    );

    const isFine =
      plans.length === 0 &&
      shops.every(({ troubles }) => troubles.length === 0);

    return {
      code: isFine ? 0 : 1,
      lines: [
        ...plans,
        ...shops.flatMap(({ shop, status, troubles }) => [
          `${shop} ${HEADLINES[status]}`,
          ...troubles.map((trouble) => `  ${trouble}`),
        ]),
      ],
      json: { plans, shops },
    };
  },
};
