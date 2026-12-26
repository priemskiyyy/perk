import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { BuyOptions } from "src/types/BuyOptions";
import type { Handle } from "src/types/Handle";
import type { Owner } from "src/types/Owner";
import type { PurchaseChange } from "src/types/PurchaseChange";
import type { PurchaseChoice } from "src/types/PurchaseChoice";
import type { SoldAt } from "src/types/SoldAt";

/**
 * Somebody in a test who can do things, with everything that `perk.for()` has.
 * After each of them the shop sends its webhook, and the work is done.
 *
 * - `buy` is a checkout that went well.
 * - `payment.fail` is a declined card that the shop tries again, `giveUp` is
 *   when it stops trying, `succeed` a new card, and `refund` the money back.
 * - `subscription.cancel` leaves them in until the end of what they paid.
 * - `subscription.transferTo` is somebody else who signs in on the same phone.
 *
 * @example
 * ```ts
 * const ada = createTestPerk(perk).customer("ada");
 *
 * await ada.buy("premium", { at: "web", trial: "7d" });
 * await ada.subscription.cancel();
 * ```
 */
export type TestCustomer<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TPlan extends string = string,
  TAdapters = Record<string, { plans: Record<string, unknown> }>,
  TType extends string = string,
> = Handle<TSchema, TPlan, (keyof TAdapters & string) | "gift"> & {
  readonly owner: Owner<TType>;
  buy: <TBought extends TPlan>(
    plan: TBought,
    options: BuyOptions<SoldAt<TAdapters, TBought>>,
  ) => Promise<void>;
  payment: {
    fail: PurchaseChange<keyof TAdapters & string, TPlan>;
    giveUp: PurchaseChange<keyof TAdapters & string, TPlan>;
    succeed: PurchaseChange<keyof TAdapters & string, TPlan>;
    refund: PurchaseChange<keyof TAdapters & string, TPlan>;
  };
  subscription: {
    cancel: PurchaseChange<keyof TAdapters & string, TPlan>;
    uncancel: PurchaseChange<keyof TAdapters & string, TPlan>;
    pause: PurchaseChange<keyof TAdapters & string, TPlan>;
    resume: PurchaseChange<keyof TAdapters & string, TPlan>;
    switchTo: (
      plan: TPlan,
      choice?: PurchaseChoice<keyof TAdapters & string, TPlan>,
    ) => Promise<void>;
    transferTo: (
      other: string | Owner<TType>,
      choice?: PurchaseChoice<keyof TAdapters & string, TPlan>,
    ) => Promise<void>;
  };
};
