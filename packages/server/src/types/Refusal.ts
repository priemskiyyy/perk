/**
 * What your API says when it says no, in the words of `check`. The plans are
 * those that would help.
 *
 * - `plan` (402): none of their plans has it.
 * - `limit` (402): they have `used` as many as they may.
 * - `unknown` (503): nobody could be asked. Show no paywall, and try again soon.
 *
 * @example
 * ```ts
 * const refusal: Refusal = await response.json();
 *
 * if (refusal.status === "limit") {
 *   showPlans(refusal.plans);
 * }
 * ```
 */
export type Refusal<
  TFeature extends string = string,
  TPlan extends string = string,
> =
  | {
      readonly status: "plan";
      readonly feature: TFeature;
      readonly plans: readonly TPlan[];
    }
  | {
      readonly status: "limit";
      readonly feature: TFeature;
      readonly limit: number;
      readonly used: number;
      readonly plans: readonly TPlan[];
    }
  | { readonly status: "unknown"; readonly feature: TFeature };
