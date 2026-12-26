import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
import type { AccountId } from "examples/shared/lumen/types/AccountId";

export const formatAccount = (account: AccountId | null) =>
  account === null ? "Guest" : ACCOUNTS[account].name;
