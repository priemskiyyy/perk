/**
 * What `polar()` reads of a product, to check your plans against it.
 *
 * @example
 * ```ts
 * const product: PolarProductLike = {
 *   id: "prod_1",
 *   name: "Premium, monthly",
 *   organization_id: "org_1",
 *   benefits: [{ id: "ben_1" }],
 * };
 * ```
 */
export type PolarProductLike = {
  id: string;
  name: string;
  organization_id: string;
  benefits: { id: string }[];
};
