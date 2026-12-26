import type { createRelay } from "src/createRelay";

export type LumenRelay<TTransaction = unknown> = ReturnType<
  typeof createRelay<TTransaction>
>;
