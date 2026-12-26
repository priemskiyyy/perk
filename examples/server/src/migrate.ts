import { tables } from "@priemskiyyy/perk-server/postgres";
import { schema } from "@priemskiyyy/relay-postgres";

import { sql } from "src/sql";

await sql.unsafe(tables);
await sql.unsafe(schema);
await sql.end();
