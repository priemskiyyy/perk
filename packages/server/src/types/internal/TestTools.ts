import type { MockCustomers } from "src/types/internal/MockCustomers";

export type TestTools = {
  readonly now: () => number | Promise<number>;
  readonly shops: ReadonlyMap<string, MockCustomers>;
  readonly tell: (shop: string, owner: string) => Promise<void>;
};
