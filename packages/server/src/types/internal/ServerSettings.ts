import type { Duration } from "@priemskiyyy/relay";

export type ServerSettings<TSource extends string> = {
  lateRenewal?: Duration;
  testPurchases?: "open" | "ignore";
  onTrouble?: (trouble: { adapter: TSource; error: unknown }) => void;
  now?: () => number | Promise<number>;
};
