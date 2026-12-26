import type { SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";

const PLACE = /\$(\d+)/;

export const createDrizzleQuery = (
  text: string,
  values: (string | number | null)[],
): SQL => {
  const pieces = text
    .split(PLACE)
    .map((piece, index) =>
      index % 2 === 0
        ? sql.raw(piece)
        : sql`${values.at(Number.parseInt(piece, 10) - 1)}`,
    );

  return sql.join(pieces);
};
