import type { ShopState } from "@priemskiyyy/perk-server/testing";
import { testServerEntitlementAdapter } from "@priemskiyyy/perk-server/testing";

import { contracts } from "src/contracts";
import type { Contract } from "src/types/Contract";

const STATUSES: Readonly<Record<ShopState, Contract["status"] | null>> = {
  trial: "trial",
  paid: "running",
  leaving: "canceled",
  locked: "unpaid",
  ended: "ended",
  late: null,
  paused: null,
};

const getStatus = (state: ShopState) => {
  const status = STATUSES[state];

  if (status === null) {
    throw new Error(`No contract is ${state}.`);
  }

  return status;
};

testServerEntitlementAdapter({
  name: "contracts",
  without: ["late", "paused"],
  create: () => {
    const office = new Map<string, Contract>();
    let isDown = false;

    return {
      adapter: contracts({
        webhook: { secrets: ["whsec_bWFkZS11cC1zZWNyZXQtb2YtbHVtZW4="] },
        plans: { premium: "gold" },
        api: {
          findContract: async (owner) => {
            if (isDown) {
              throw new Error("The office is closed.");
            }

            return office.get(owner) ?? null;
          },
        },
      }),
      become: (state, { start, end }) => {
        if (state === null) {
          office.delete("ada");

          return;
        }

        office.set("ada", {
          tier: "gold",
          status: getStatus(state),
          from: start,
          until: end,
        });
      },
      goDown: () => {
        isDown = true;
      },
    };
  },
});
