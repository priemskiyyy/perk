export type SoldPlan<TPlan extends string, TSold> = {
  readonly plan: TPlan;
  readonly sold: TSold;
};
