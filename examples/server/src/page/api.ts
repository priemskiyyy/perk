import { hc } from "hono/client";

import type { createApi } from "src/createApi";

export const api = hc<ReturnType<typeof createApi>>("/");
