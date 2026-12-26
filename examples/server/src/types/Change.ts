import type { Change as AnyChange } from "@priemskiyyy/perk-server";

export type Change = AnyChange<"user" | "team", "pro" | "studio">;
