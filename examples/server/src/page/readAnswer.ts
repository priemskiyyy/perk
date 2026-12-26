import { PerkError } from "@priemskiyyy/perk";
import type { HttpRequest } from "@priemskiyyy/perk-http";
import { parseResponse } from "hono/client";

import { api } from "src/page/api";
import { session } from "src/page/session";

export const readAnswer = async ({
  mode,
  signal,
}: Pick<HttpRequest, "mode" | "signal">) => {
  const response = await api.perk.entitlements.$get(
    { query: { mode } },
    { init: { signal } },
  );

  const status: number = response.status;

  if (status === 401) {
    session.end();

    throw new PerkError({
      code: "READ_FAILED",
      message: "Nobody is signed in any more.",
    });
  }

  return parseResponse(response);
};
