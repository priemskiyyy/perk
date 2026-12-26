import { Perk } from "@priemskiyyy/perk";
import { http, remembered } from "@priemskiyyy/perk-http";

import { readAnswer } from "src/page/readAnswer";
import { session } from "src/page/session";
import { schema } from "src/schema";

export const perk = new Perk({
  schema,
  adapter: http({
    identify: session.switchTo,
    watch: (invalidate) => session.listen(() => invalidate()),
    request: remembered({
      request: readAnswer,
      storage: {
        read: () => localStorage.getItem("perk"),
        write: (text) => localStorage.setItem("perk", text),
      },
    }),
  }),
});
