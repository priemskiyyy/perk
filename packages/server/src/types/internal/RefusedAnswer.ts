import type { CountedAnswer } from "src/types/CountedAnswer";

export type RefusedAnswer = Exclude<
  CountedAnswer,
  { readonly access: "granted" }
>;
