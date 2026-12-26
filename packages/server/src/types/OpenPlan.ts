import type { ActiveHeld } from "src/types/ActiveHeld";

/**
 * A plan that is open for somebody, and where they got it.
 *
 * @example
 * ```ts
 * const getWords = ({ plan, source }: OpenPlan) => `${plan}, from ${source}`;
 * ```
 */
export type OpenPlan<
  TPlan extends string = string,
  TSource extends string = string,
> = {
  readonly source: TSource;
} & Pick<ActiveHeld<TPlan>, "plan" | "by" | "ends" | "trouble" | "isTest">;
