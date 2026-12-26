import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { Plan } from "examples/shared/lumen/types/Plan";

export type Account = {
  id: AccountId;
  name: string;
  initials: string;
  email: string;
  plan: Plan;
};
