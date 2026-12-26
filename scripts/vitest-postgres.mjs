import { startPostgres } from "./startPostgres.mjs";

export const setup = async () => {
  const { url, stop } = await startPostgres();

  process.env.PERK_TEST_DATABASE_URL = url;

  return () => {
    delete process.env.PERK_TEST_DATABASE_URL;
    stop();
  };
};
