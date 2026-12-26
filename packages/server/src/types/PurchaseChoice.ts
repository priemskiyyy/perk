/**
 * Which purchase of a test customer something happens to, when they have more
 * than one: the shop that they bought `at`, the plan that it is `of`, or both.
 *
 * @example
 * ```ts
 * const choice: PurchaseChoice<"phone" | "web", "pro"> = { at: "web", of: "pro" };
 * ```
 */
export type PurchaseChoice<
  TSource extends string = string,
  TPlan extends string = string,
> = {
  at?: TSource;
  of?: TPlan;
};
