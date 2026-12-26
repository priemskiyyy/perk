import type { EntitlementKey } from "@priemskiyyy/perk";

import type { LUMEN_SCHEMA } from "examples/shared/lumen/constants/lumenSchema";

export type EntitlementName = EntitlementKey<typeof LUMEN_SCHEMA>;
