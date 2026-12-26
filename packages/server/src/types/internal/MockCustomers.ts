import type { MockPurchase } from "src/types/MockPurchase";

export type MockCustomers = {
  readonly get: (owner: string) => MockPurchase[] | undefined;
  readonly set: (owner: string, purchases: MockPurchase[]) => unknown;
};
