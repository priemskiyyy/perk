import { createPlayground } from "@priemskiyyy/perk-server/play";

import { server } from "app/server";

export const playground = createPlayground(server, {
  webhooks: "http://localhost:1/perk/webhooks",
});
