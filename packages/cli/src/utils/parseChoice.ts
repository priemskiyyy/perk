import type { PurchaseChoice } from "@priemskiyyy/perk-server/play";

import type { App } from "src/types/App";
import { parsePlan } from "src/utils/parsePlan";

export const parseChoice = (
  { at, of }: { at?: string | undefined; of?: string | undefined },
  app: Pick<App, "perk">,
): PurchaseChoice => ({
  ...(at === undefined ? {} : { at }),
  ...(of === undefined ? {} : { of: parsePlan(of, app) }),
});
