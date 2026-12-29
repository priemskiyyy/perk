import { PGlite } from "@electric-sql/pglite";
import { postgres } from "@priemskiyyy/relay-postgres";
import type { PostgresStore } from "@priemskiyyy/relay-postgres";
import { drizzle } from "@priemskiyyy/relay-postgres/drizzle";
import { kysely } from "@priemskiyyy/relay-postgres/kysely";
import { pg } from "@priemskiyyy/relay-postgres/pg";
import { pglite } from "@priemskiyyy/relay-postgres/pglite";
import { prisma } from "@priemskiyyy/relay-postgres/prisma";
import { drizzle as openNodeDrizzle } from "drizzle-orm/node-postgres";
import { drizzle as openPgliteDrizzle } from "drizzle-orm/pglite";
import { drizzle as openPostgresDrizzle } from "drizzle-orm/postgres-js";
import {
  CamelCasePlugin,
  Kysely,
  ParseJSONResultsPlugin,
  PostgresDialect,
} from "kysely";
import { Pool } from "pg";

import { postgres as createAccess } from "src/postgres/postgres";
import type { AccessStore } from "src/types/AccessStore";
import type { openDatabase } from "src/postgres/openDatabase.fixture";
import { openPrisma } from "src/postgres/openPrisma.fixture";

type Database = Awaited<ReturnType<typeof openDatabase>>;

export type Both<TTransaction> = {
  access: AccessStore<TTransaction>;
  jobs: PostgresStore<TTransaction>;
};

const createBoth = <TTransaction>(
  jobs: PostgresStore<TTransaction>,
): Both<TTransaction> => ({ access: createAccess({ store: jobs }), jobs });

export const openClients = (sql: Database, url: string) => {
  const pool = new Pool({ connectionString: url });
  const lite = new PGlite();
  const prismaClient = openPrisma(url);
  const nodeDrizzle = openNodeDrizzle({ client: pool });
  const postgresDrizzle = openPostgresDrizzle({ client: sql });
  const pgliteDrizzle = openPgliteDrizzle({ client: lite });

  const builder = new Kysely<object>({
    dialect: new PostgresDialect({ pool }),
    plugins: [new CamelCasePlugin(), new ParseJSONResultsPlugin()],
  });

  return {
    lite,
    clients: {
      postgres: createBoth(postgres({ sql })),
      pg: createBoth(pg({ pool })),
      pglite: createBoth(pglite({ db: lite })),
      "drizzle over pg": createBoth(drizzle({ db: nodeDrizzle })),
      "drizzle over postgres.js": createBoth(drizzle({ db: postgresDrizzle })),
      "drizzle over PGlite": createBoth(drizzle({ db: pgliteDrizzle })),
      "kysely with plugins": createBoth(kysely({ db: builder })),
      prisma: createBoth(prisma({ db: prismaClient })),
    },
    close: async () => {
      await prismaClient.$disconnect();
      await pool.end();
      await lite.close();
      await sql.end();
    },
  };
};
