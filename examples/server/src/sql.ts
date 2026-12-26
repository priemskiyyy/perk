import postgres from "postgres";

import { env } from "src/env";

export const sql = postgres(env.databaseUrl);
