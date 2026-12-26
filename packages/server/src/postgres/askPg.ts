import { assertClient } from "src/postgres/assertClient";
import type { PgQuery } from "src/types/PgQuery";
import type { Row } from "src/types/Row";

export const askPg = async (
  client: PgQuery,
  text: string,
  values: (string | number | null)[],
): Promise<Row[]> => {
  assertClient(client, "query");

  const { rows } = await client.query(text, values);

  return rows.map((row) => ({ ...row }));
};
