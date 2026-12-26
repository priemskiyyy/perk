import type { Account } from "examples/shared/lumen/types/Account";
import type { AccountId } from "examples/shared/lumen/types/AccountId";

export const ACCOUNTS: Record<AccountId, Account> = {
  ada: {
    id: "ada",
    name: "Ada Lovelace",
    initials: "AL",
    email: "ada@lumen.test",
    plan: "pro",
  },
  grace: {
    id: "grace",
    name: "Grace Hopper",
    initials: "GH",
    email: "grace@lumen.test",
    plan: "free",
  },
};

export const ACCOUNT_IDS: AccountId[] = ["ada", "grace"];

export const INITIAL_ACCOUNT: AccountId = "ada";
