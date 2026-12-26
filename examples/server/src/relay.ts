import { postgres } from "@priemskiyyy/relay-postgres";

import { createRelay } from "src/createRelay";
import { perk } from "src/perk";
import { sql } from "src/sql";

export const relay = createRelay({ perk, store: postgres({ sql }) });
