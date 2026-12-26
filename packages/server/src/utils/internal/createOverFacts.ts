import type { OverFacts } from "src/types/internal/HeldFacts";

export const createOverFacts = ({
  because,
  at,
  now,
  returns = null,
}: {
  because: OverFacts["because"];
  at: Date | null;
  now: Date;
  returns?: Date | null;
}): OverFacts => ({
  status: "over",
  because,
  at: at !== null && at <= now ? at : null,
  returns,
});
