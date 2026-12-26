import { PerkServer } from "@priemskiyyy/perk-server";
import type { AccessStore } from "@priemskiyyy/perk-server";
import { drizzle, tables } from "@priemskiyyy/perk-server/drizzle";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

declare const db: NodePgDatabase;

type Transaction = Parameters<Parameters<NodePgDatabase["transaction"]>[0]>[0];

export const store: AccessStore<Transaction> = drizzle({ db });

export const sql: string = tables;

// @ts-expect-error -- a store needs a database.
drizzle({});

export { PerkServer };
