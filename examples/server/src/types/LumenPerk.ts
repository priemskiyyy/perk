import type { perk } from "src/perk";

export type LumenPerk<TTransaction = unknown> = ReturnType<
  typeof perk.with<TTransaction>
>;
