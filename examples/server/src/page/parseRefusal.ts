import type { Refusal } from "@priemskiyyy/perk-server/hono";
import { z } from "zod";

const plans = z.array(z.string());

const refusal: z.ZodType<Refusal> = z.discriminatedUnion("code", [
  z.object({ code: z.literal("NOT_INCLUDED"), feature: z.string(), plans }),
  z.object({
    code: z.literal("LIMIT_REACHED"),
    feature: z.string(),
    limit: z.number(),
    used: z.number(),
    plans,
  }),
  z.object({ code: z.literal("ACCESS_UNKNOWN"), feature: z.string() }),
]);

export const parseRefusal = (body: unknown) => refusal.parse(body);
