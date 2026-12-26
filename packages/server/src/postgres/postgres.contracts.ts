import type { Driver as RelayDriver } from "@priemskiyyy/relay-postgres";
import { postgres as createJobs } from "@priemskiyyy/relay-postgres";
import { Relay } from "@priemskiyyy/relay";
import { expectTypeOf } from "vitest";
import type { Sql, TransactionSql } from "postgres";

import { postgres } from "src/postgres/postgres";
import { perk } from "src/shop.fixture";
import type { AccessStore } from "src/types/AccessStore";

declare const sql: Sql;
declare const relayDriver: RelayDriver<{ client: number }>;

const store = postgres({ sql });

expectTypeOf(store).toEqualTypeOf<AccessStore<TransactionSql>>();
expectTypeOf(postgres({ driver: relayDriver })).toEqualTypeOf<
  AccessStore<{ client: number }>
>();

export const relay = new Relay({
  store: createJobs({ sql }),
  jobs: { perk: perk.with({ store }).jobs },
});

// @ts-expect-error -- this is no client of a database.
postgres({ sql: { query: async () => [] } });
