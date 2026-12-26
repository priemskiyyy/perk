import type { TestCustomer } from "@priemskiyyy/perk-server/play";

export type Verb =
  | "buy"
  | `payment.${keyof TestCustomer["payment"]}`
  | `subscription.${keyof TestCustomer["subscription"]}`;
