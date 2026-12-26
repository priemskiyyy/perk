import type { MockPurchase } from "src/types/MockPurchase";

export const replacePurchase = (
  purchases: readonly MockPurchase[],
  {
    purchase,
    change,
  }: { purchase: MockPurchase; change: Partial<MockPurchase> },
): MockPurchase[] =>
  purchases.map((one) => (one === purchase ? { ...one, ...change } : one));
