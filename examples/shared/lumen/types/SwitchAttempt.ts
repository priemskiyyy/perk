import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { SwitchResult } from "examples/shared/lumen/types/SwitchResult";

export type SwitchAttempt = {
  id: number;
  account: AccountId | null;
  at: number;
  result: SwitchResult;
};
