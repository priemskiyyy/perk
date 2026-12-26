import { follow } from "@priemskiyyy/dock";
import { standard } from "@priemskiyyy/dock/standard";
import type {
  Held,
  ServerEntitlementAdapter,
  Webhook,
} from "@priemskiyyy/perk-server";
import { z } from "zod";

import type { Contract } from "src/types/Contract";
import type { ContractsApi } from "src/types/ContractsApi";

const TELL: Readonly<
  Record<
    Contract["status"],
    <TPlan extends string>(plan: TPlan, contract: Contract) => Held<TPlan>
  >
> = {
  trial: (plan, { from, until }) => ({
    plan,
    status: "active",
    by: "trial",
    ends: { at: until, then: "renews" },
    trouble: null,
    since: from,
    isTest: false,
  }),
  running: (plan, { from, until }) => ({
    plan,
    status: "active",
    by: "purchase",
    ends: { at: until, then: "renews" },
    trouble: null,
    since: from,
    isTest: false,
  }),
  canceled: (plan, { from, until }) => ({
    plan,
    status: "active",
    by: "purchase",
    ends: { at: until, then: "closes" },
    trouble: null,
    since: from,
    isTest: false,
  }),
  unpaid: (plan, { until }) => ({
    plan,
    status: "over",
    because: "payment",
    at: until,
    returns: null,
  }),
  ended: (plan, { until }) => ({
    plan,
    status: "over",
    because: "ended",
    at: until,
    returns: null,
  }),
};

export const contracts = <
  const TSold extends { readonly [plan: string]: string | null },
>({
  api,
  webhook: { secrets },
  plans,
}: {
  api: ContractsApi;
  webhook: Webhook;
  plans: TSold;
}): ServerEntitlementAdapter<keyof TSold & string, TSold> => {
  const names: (keyof TSold & string)[] = Object.keys(plans);

  return {
    name: "contracts",
    plans,
    sender: standard({
      secrets,
      follow: {
        owner: follow({
          on: ["contract.*"],
          data: z.object({ customer: z.string() }),
          id: ({ customer }) => customer,
        }),
      },
    }),
    tell: (owner) => ({ type: "contract.changed", data: { customer: owner } }),
    read: async (owner) => {
      const contract = await api.findContract(owner);

      if (contract === null) {
        return [];
      }

      return names
        .filter((plan) => plans[plan] === contract.tier)
        .map((plan) => TELL[contract.status](plan, contract));
    },
  };
};
