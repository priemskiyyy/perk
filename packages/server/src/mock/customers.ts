import type { BuyOptions } from "src/types/BuyOptions";
import type { CustomerKind } from "src/types/CustomerKind";
import type { PurchaseChange } from "src/types/PurchaseChange";

type Buyer<TPlan extends string, TSource extends string> = {
  buy: (plan: TPlan, options: BuyOptions<TSource>) => Promise<void>;
  payment: Record<"fail" | "giveUp" | "refund", PurchaseChange<TSource, TPlan>>;
  subscription: Record<"cancel" | "pause", PurchaseChange<TSource, TPlan>>;
};

type Become = <TPlan extends string, TSource extends string>(
  customer: Buyer<NoInfer<TPlan>, NoInfer<TSource>>,
  plan: TPlan,
  at: TSource,
) => Promise<void>;

const createBuyer =
  (options: Omit<BuyOptions, "at"> = {}): Become =>
  (customer, plan, at) =>
    customer.buy(plan, { ...options, at });

const createChanged =
  (
    change: <TPlan extends string, TSource extends string>(
      customer: Buyer<TPlan, TSource>,
    ) => PurchaseChange<TSource, TPlan>,
  ): Become =>
  async (customer, plan, at) => {
    await customer.buy(plan, { at });
    await change(customer)({ at, of: plan });
  };

/**
 * Everybody you will meet, for a loop in a test and for the stories of a
 * paywall. Each one makes a test customer such a person.
 *
 * @example
 * ```ts
 * for (const [name, become] of Object.entries(customers)) {
 *   test(name, async () => {
 *     const ada = createTestPerk(perk).customer("ada");
 *
 *     await become(ada, "premium", "web");
 *     expect(renderPaywall(await ada.state())).toMatchSnapshot();
 *   });
 * }
 * ```
 */
export const customers: Readonly<Record<CustomerKind, Become>> = {
  "never paid": async () => {},
  "on a trial": createBuyer({ trial: "7d" }),
  subscriber: createBuyer(),
  "paid for ever": createBuyer({ every: null }),
  "in a family": createBuyer({ by: "family" }),
  tester: createBuyer({ isTest: true }),
  leaving: createChanged(({ subscription }) => subscription.cancel),
  "card declined": createChanged(({ payment }) => payment.fail),
  "locked out": createChanged(({ payment }) => payment.giveUp),
  "money back": createChanged(({ payment }) => payment.refund),
  paused: createChanged(({ subscription }) => subscription.pause),
};
