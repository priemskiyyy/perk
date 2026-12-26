export type Checkout =
  | { action: "pay"; url: string }
  | { action: "manage"; url: string | null }
  | { action: "wait" };
