import type { GrantSource } from "examples/shared/lumen/types/GrantSource";

export type Grant = { source: GrantSource; expiresAt: number | null };
