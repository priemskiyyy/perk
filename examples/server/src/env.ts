import { fileURLToPath } from "node:url";

process.loadEnvFile(fileURLToPath(new URL("../.env.example", import.meta.url)));

const read = (name: string) => {
  const { [name]: value } = process.env;

  if (value === undefined || value === "") {
    throw new Error(`${name} is missing.`);
  }

  return value;
};

export const env = {
  port: Number.parseInt(read("PORT"), 10),
  playgroundFile: read("PLAYGROUND_FILE"),
  databaseUrl: read("DATABASE_URL"),
  revenuecat: {
    apiKey: read("REVENUECAT_API_KEY"),
    secret: read("REVENUECAT_WEBHOOK_SECRET"),
  },
  polar: {
    accessToken: read("POLAR_ACCESS_TOKEN"),
    secret: read("POLAR_WEBHOOK_SECRET"),
  },
};
