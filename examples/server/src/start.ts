import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";

import { createApi } from "src/createApi";
import { createNews } from "src/createNews";
import { createWorker } from "src/createWorker";
import { env } from "src/env";
import type { LumenPerk } from "src/types/LumenPerk";
import type { LumenRelay } from "src/types/LumenRelay";
import type { Mail } from "src/types/Mail";

const mail: Mail = {
  send: async ({ to, subject }) => {
    process.stdout.write(`A letter to ${to}: ${subject}\n`);
  },
};

export const start = <TTransaction>({
  perk,
  relay,
  hostname,
}: {
  perk: LumenPerk<TTransaction>;
  relay: LumenRelay<TTransaction>;
  hostname: string;
}) => {
  const news = createNews();

  const api = createApi({ perk, relay, news }).use(
    serveStatic({ root: "dist" }),
  );

  const worker = createWorker(relay, { mail, news });

  worker.start();

  const { port } = env;

  serve({ fetch: api.fetch, hostname, port }, () => {
    process.stdout.write(`Lumen runs at http://${hostname}:${port}\n`);
  });

  process.once("SIGTERM", () => {
    worker.stop().then(
      () => process.exit(),
      (error: unknown) => {
        console.error("The worker did not stop in order.", error);
        process.exit(1);
      },
    );
  });
};
