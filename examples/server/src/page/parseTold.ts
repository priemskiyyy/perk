import { z } from "zod";

const told = z.object({ plan: z.string(), kind: z.string() });

export const parseTold = (message: unknown) => told.parse(message);
