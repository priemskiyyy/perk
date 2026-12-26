import type { MockPurchase } from "src/types/MockPurchase";

/**
 * A shop for tests. Its state is plain and mutable: set `status` to take it
 * down, `webhooks` to lose them, and `customers` to change who has what.
 * `reads` is whom it was asked about, in the order of the questions.
 *
 * @example
 * ```ts
 * const { web } = createTestPerk(perk).adapters;
 *
 * web.status = "down";
 * ```
 */
export type MockShop<TPlan extends string = string> = {
  customers: Map<string, MockPurchase<TPlan>[]>;
  status: "up" | "down";
  webhooks: "arrive" | "get lost" | "come twice";
  reads: string[];
};
