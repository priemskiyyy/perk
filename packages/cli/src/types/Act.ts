import type {
  BuyOptions,
  Playground,
  PurchaseChoice,
  TestCustomer,
} from "@priemskiyyy/perk-server/play";

export type Act = {
  readonly playground: Playground;
  readonly customer: TestCustomer;
  readonly word: string | undefined;
  readonly choice: PurchaseChoice;
  readonly options: Omit<BuyOptions, "at">;
};
