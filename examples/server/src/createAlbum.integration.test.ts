import postgres from "postgres";
import { afterAll, beforeAll, expect, test } from "vitest";

import { createAlbum } from "src/createAlbum";

const AT_ONCE = 6;

const sql = postgres(process.env["PERK_TEST_DATABASE_URL"] ?? "", { max: 10 });

const createWithoutLock: typeof createAlbum = (_, { owner, name, limit }) =>
  sql.begin(async (transaction) => {
    const [{ count } = { count: 0 }] = await transaction<{ count: number }[]>`
      select count(*)::int as count from albums where owner = ${owner}
    `;

    await transaction`select pg_sleep(0.1)`;

    if (limit !== "unlimited" && count >= limit) {
      return null;
    }

    await transaction`insert into albums (owner, name) values (${owner}, ${name})`;

    return { count: count + 1 };
  });

const createAtOnce = async (create: typeof createAlbum, owner: string) => {
  await Promise.all(
    Array.from({ length: AT_ONCE }, (_, index) =>
      create(sql, { owner, name: `Album ${index}`, limit: 3 }),
    ),
  );

  return sql`select name from albums where owner = ${owner}`;
};

beforeAll(async () => {
  await sql`create table albums (owner text not null, name text not null)`;
});

afterAll(async () => {
  await sql.end();
});

test("six at the same moment make three, because each waits for the one before", async () => {
  expect(await createAtOnce(createAlbum, "ada")).toHaveLength(3);
});

test("a transaction alone is not enough: all of them count before anybody creates", async () => {
  expect(await createAtOnce(createWithoutLock, "grace")).toHaveLength(6);
});

test("without a limit there is always room", async () => {
  for (const count of [1, 2, 3, 4]) {
    expect(
      await createAlbum(sql, { owner: "eve", name: "New", limit: "unlimited" }),
    ).toEqual({ count });
  }
});
