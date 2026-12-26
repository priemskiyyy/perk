import type { PurchaseChoice } from "src/types/PurchaseChoice";

/**
 * Something that happens to what a test customer has bought. Say which, when
 * they bought more than one thing.
 *
 * @example
 * ```ts
 * const fail: PurchaseChange<"phone" | "web", "pro"> = ada.payment.fail;
 *
 * await fail({ at: "web" });
 * ```
 */
export type PurchaseChange<
  TSource extends string = string,
  TPlan extends string = string,
> = (choice?: PurchaseChoice<TSource, TPlan>) => Promise<void>;
