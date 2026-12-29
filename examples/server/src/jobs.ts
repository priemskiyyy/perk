import { postgres } from "@priemskiyyy/relay-postgres";

import { sql } from "src/sql";

export const jobs = postgres({ sql });
