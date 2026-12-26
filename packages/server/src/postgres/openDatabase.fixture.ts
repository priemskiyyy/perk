import createClient from "postgres";

import { tables } from "src/postgres/tables";

const getServer = () => {
  const { PERK_TEST_DATABASE_URL: server } = process.env;

  if (server === undefined) {
    throw new Error("Run these tests with `pnpm test:postgres`.");
  }

  return new URL(server);
};

export const openDatabase = async (name: string) => {
  const url = getServer();
  const admin = createClient(url.href, { max: 1 });

  await admin.unsafe(`create database ${name}`);
  await admin.end();

  url.pathname = `/${name}`;

  const sql = createClient(url.href, { max: 20, onnotice: () => {} });

  await sql.unsafe(tables);

  return sql;
};
