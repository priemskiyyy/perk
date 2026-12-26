import { PGlite } from "@electric-sql/pglite";
import type { RelayStore } from "@priemskiyyy/relay";
import { postgres as postgresJobs } from "@priemskiyyy/relay-postgres";
import { drizzle as drizzleJobs } from "@priemskiyyy/relay-postgres/drizzle";
import { kysely as kyselyJobs } from "@priemskiyyy/relay-postgres/kysely";
import { pg as pgJobs } from "@priemskiyyy/relay-postgres/pg";
import { pglite as pgliteJobs } from "@priemskiyyy/relay-postgres/pglite";
import { prisma as prismaJobs } from "@priemskiyyy/relay-postgres/prisma";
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

import { drizzle } from "src/postgres/drizzle";
import { kysely } from "src/postgres/kysely";
import { pg } from "src/postgres/pg";
import { pglite } from "src/postgres/pglite";
import { postgres } from "src/postgres/postgres";
import type { AccessStore } from "src/types/AccessStore";
import type { openDatabase } from "src/postgres/openDatabase.fixture";
import { openPrisma } from "src/postgres/openPrisma.fixture";
import { prisma } from "src/postgres/prisma";

type Database = Awaited<ReturnType<typeof openDatabase>>;

export type Both<TTransaction> = {
  access: AccessStore<TTransaction>;
  jobs: RelayStore<TTransaction>;
};

const createBoth = <TTransaction>(both: Both<TTransaction>) => both;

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
      postgres: createBoth({
        access: postgres({ sql }),
        jobs: postgresJobs({ sql }),
      }),
      pg: createBoth({ access: pg({ pool }), jobs: pgJobs({ pool }) }),
      pglite: createBoth({
        access: pglite({ db: lite }),
        jobs: pgliteJobs({ db: lite }),
      }),
      "drizzle over pg": createBoth({
        access: drizzle({ db: nodeDrizzle }),
        jobs: drizzleJobs({ db: nodeDrizzle }),
      }),
      "drizzle over postgres.js": createBoth({
        access: drizzle({ db: postgresDrizzle }),
        jobs: drizzleJobs({ db: postgresDrizzle }),
      }),
      "drizzle over PGlite": createBoth({
        access: drizzle({ db: pgliteDrizzle }),
        jobs: drizzleJobs({ db: pgliteDrizzle }),
      }),
      "kysely with plugins": createBoth({
        access: kysely({ db: builder }),
        jobs: kyselyJobs({ db: builder }),
      }),
      prisma: createBoth({
        access: prisma({ db: prismaClient }),
        jobs: prismaJobs({ db: prismaClient }),
      }),
    },
    close: async () => {
      await prismaClient.$disconnect();
      await pool.end();
      await lite.close();
      await sql.end();
    },
  };
};
