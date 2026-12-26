/**
 * What your API says when it says no. Match it in the app: the plans are
 * those that would help, and `ACCESS_UNKNOWN` is no reason to show a paywall,
 * because nobody could be asked. Try that again soon.
 *
 * @example
 * ```ts
 * const refusal: Refusal = await response.json();
 *
 * if (refusal.code === "LIMIT_REACHED") {
 *   showPlans(refusal.plans);
 * }
 * ```
 */
export type Refusal<
  TFeature extends string = string,
  TPlan extends string = string,
> =
  | {
      readonly code: "NOT_INCLUDED";
      readonly feature: TFeature;
      readonly plans: readonly TPlan[];
    }
  | {
      readonly code: "LIMIT_REACHED";
      readonly feature: TFeature;
      readonly limit: number;
      readonly used: number;
      readonly plans: readonly TPlan[];
    }
  | { readonly code: "ACCESS_UNKNOWN"; readonly feature: TFeature };
