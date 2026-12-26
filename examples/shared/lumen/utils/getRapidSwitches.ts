import type { AccountId } from "examples/shared/lumen/types/AccountId";

export const getRapidSwitches = (
  account: AccountId | null,
): (AccountId | null)[] => {
  if (account === null) {
    return ["ada", null, "grace"];
  }

  return [account === "ada" ? "grace" : "ada", account, null];
};
