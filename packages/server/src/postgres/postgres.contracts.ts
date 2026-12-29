import type { Driver } from "@priemskiyyy/relay-postgres";
import { postgres as createJobs } from "@priemskiyyy/relay-postgres";
import { Relay } from "@priemskiyyy/relay";
import { memory } from "@priemskiyyy/relay/testing";
import { expectTypeOf } from "vitest";
import type { Sql, TransactionSql } from "postgres";

import { postgres } from "src/postgres/postgres";
import { perk } from "src/shop.fixture";
import type { AccessStore } from "src/types/AccessStore";

declare const sql: Sql;
declare const driver: Driver<{ client: number }>;

const jobs = createJobs({ sql });
const store = postgres({ store: jobs });

expectTypeOf(store).toEqualTypeOf<AccessStore<TransactionSql>>();
expectTypeOf(postgres({ store: createJobs({ driver }) })).toEqualTypeOf<
  AccessStore<{ client: number }>
>();

export const relay = new Relay({
  store: jobs,
  jobs: { perk: perk.with({ store }).jobs },
});

// @ts-expect-error -- the store in memory has no tables.
postgres({ store: memory() });

// @ts-expect-error -- a client is no store, and `sql` was the way before 0.3.
postgres({ sql });
