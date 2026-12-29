import { PGlite } from "@electric-sql/pglite";
import { postgres, tables } from "@priemskiyyy/perk-server/postgres";
import { schema } from "@priemskiyyy/relay-postgres";
import { pglite } from "@priemskiyyy/relay-postgres/pglite";

export const createLocalDatabase = async () => {
  const db = new PGlite();

  await db.exec(`${tables};${schema}`);

  const jobs = pglite({ db });

  return { access: postgres({ store: jobs }), jobs };
};
