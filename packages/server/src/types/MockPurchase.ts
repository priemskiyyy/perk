import type { Duration } from "@priemskiyyy/relay";

import type { MockState } from "src/types/MockState";

/**
 * Something that a customer of a mock shop has or had. What you leave out is
 * paid, and for ever.
 *
 * @example
 * ```ts
 * const purchase: MockPurchase = { plan: "premium", state: "late" };
 * ```
 */
export type MockPurchase<TPlan extends string = string> = {
  plan: TPlan;
  state?: MockState;
  start?: Date;
  end?: Date | null;
  every?: Duration | null;
  by?: "purchase" | "trial" | "family";
  isLeaving?: boolean;
  isTest?: boolean;
};
