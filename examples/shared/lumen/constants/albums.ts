import type { LimitAmount } from "@priemskiyyy/perk";

import type { Plan } from "examples/shared/lumen/types/Plan";

export const ALBUM_LIMITS: Record<Plan, LimitAmount> = {
  free: 3,
  pro: "unlimited",
};

export const INITIAL_ALBUMS = 2;
