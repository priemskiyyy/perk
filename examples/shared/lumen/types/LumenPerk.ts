import type { Perk } from "@priemskiyyy/perk";
import type { HttpSnapshot } from "@priemskiyyy/perk-http";

import type { LUMEN_SCHEMA } from "examples/shared/lumen/constants/lumenSchema";
import type { RememberedRecord } from "examples/shared/lumen/types/RememberedRecord";

export type LumenPerk = Perk<
  typeof LUMEN_SCHEMA,
  null,
  HttpSnapshot<RememberedRecord>,
  RememberedRecord
>;
