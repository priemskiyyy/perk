import { assertClient } from "src/postgres/assertClient";
import { createTransaction } from "src/postgres/createTransaction";
import type { Driver } from "src/types/Driver";
import type { SqlClient } from "src/types/SqlClient";
import type { SqlQuery } from "src/types/SqlQuery";

export const createSqlDriver = <TTransaction extends SqlQuery>(
  sql: SqlClient<TTransaction>,
): Driver<TTransaction> => ({
  query: async (text, values, transaction) => {
    const client = transaction ?? sql;

    assertClient(client, "unsafe");

    const rows = await client.unsafe(text, values);

    return Array.from(rows, (row) => ({ ...row }));
  },
  transaction: createTransaction((run) => sql.begin(run)),
});
