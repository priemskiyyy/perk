/**
 * How a plan is sold at Polar. The benefit decides whether somebody has it,
 * because Polar grants that to whoever paid once, too. The products say until
 * when: name each of them, such as the monthly and the yearly one.
 *
 * @example
 * ```ts
 * const premium: PolarPlan = {
 *   benefit: "ben_1",
 *   products: ["prod_month", "prod_year"],
 * };
 * ```
 */
export type PolarPlan = {
  readonly benefit: string;
  readonly products: readonly string[];
};
