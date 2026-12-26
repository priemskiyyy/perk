import type { LimitAmount } from "@priemskiyyy/perk";
import type { Sql } from "postgres";

export const createAlbum = (
  sql: Sql,
  { owner, name, limit }: { owner: string; name: string; limit: LimitAmount },
) =>
  sql.begin(async (transaction) => {
    await transaction`select pg_advisory_xact_lock(hashtext(${owner}))`;

    const [{ count } = { count: 0 }] = await transaction<{ count: number }[]>`
      select count(*)::int as count from albums where owner = ${owner}
    `;

    if (limit !== "unlimited" && count >= limit) {
      return null;
    }

    await transaction`insert into albums (owner, name) values (${owner}, ${name})`;

    return { count: count + 1 };
  });
