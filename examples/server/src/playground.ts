import { memory } from "@priemskiyyy/perk-server";
import { createPlayground } from "@priemskiyyy/perk-server/play";

import { env } from "src/env";
import { perk as real } from "src/perk";

export const playground = createPlayground(real.with({ store: memory() }), {
  webhooks: `http://localhost:${env.port}/perk/webhooks`,
  file: env.playgroundFile,
});

export const { perk } = playground;
