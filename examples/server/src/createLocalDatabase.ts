import { PGlite } from "@electric-sql/pglite";
import { pglite as access, tables } from "@priemskiyyy/perk-server/pglite";
import { schema } from "@priemskiyyy/relay-postgres";
import { pglite as jobs } from "@priemskiyyy/relay-postgres/pglite";

export const createLocalDatabase = async () => {
  const db = new PGlite();

  await db.exec(`${tables};${schema}`);

  return { access: access({ db }), jobs: jobs({ db }) };
};
