import type { Refusal } from "@priemskiyyy/perk-server/hono";
import { z } from "zod";

const plans = z.array(z.string());

const refusal: z.ZodType<Refusal> = z.discriminatedUnion("status", [
  z.object({ status: z.literal("plan"), feature: z.string(), plans }),
  z.object({
    status: z.literal("limit"),
    feature: z.string(),
    limit: z.number(),
    used: z.number(),
    plans,
  }),
  z.object({ status: z.literal("unknown"), feature: z.string() }),
]);

export const parseRefusal = (body: unknown) => refusal.parse(body);
