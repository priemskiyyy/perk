import { standard } from "@priemskiyyy/dock/standard";

import { createMockHeld } from "src/mock/createMockHeld";
import type { MockServerAdapter } from "src/types/MockServerAdapter";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { createOwnerFollow } from "src/utils/internal/createOwnerFollow";

const SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

const createMockWebhooks = (): Pick<
  ServerEntitlementAdapter,
  "sender" | "tell"
> => ({
  sender: standard({
    secrets: [SECRET],
    follow: {
      owner: createOwnerFollow({
        on: ["customer.changed"],
        places: [["owner"]],
      }),
    },
  }),
  tell: (owner) => ({ type: "customer.changed", data: { owner } }),
});

/**
 * A shop for tests, and the adapter over it. `plans` names every plan, with
 * `null` for one that is not sold here. `like` lends it the webhooks and the
 * signature of another adapter; without it they are Standard Webhooks.
 *
 * @example
 * ```ts
 * const web = createMockAdapter({ plans: { premium: true, studio: null } });
 *
 * const perk = new PerkServer({
 *   schema,
 *   plans,
 *   store: memory(),
 *   adapters: { web: web.adapter },
 * });
 *
 * web.customers.set("ada", [{ plan: "premium" }]);
 * web.status = "down";
 * ```
 */
export const createMockAdapter = <
  const TSold extends { readonly [plan: string]: unknown },
>({
  plans,
  like = createMockWebhooks(),
}: {
  plans: TSold;
  like?: Pick<ServerEntitlementAdapter, "sender" | "tell">;
}): MockServerAdapter<keyof TSold & string, TSold> => {
  const { sender, tell } = like;

  const mock: MockServerAdapter<keyof TSold & string, TSold> = {
    customers: new Map(),
    status: "up",
    webhooks: "arrive",
    reads: [],
    adapter: {
      name: "mock",
      plans,
      sender,
      tell,
      read: async (owner) => {
        mock.reads.push(owner);

        if (mock.status === "down") {
          throw new Error("The shop is down.");
        }

        return (mock.customers.get(owner) ?? []).map(createMockHeld);
      },
      manage: async (owner) => `https://mock.test/${owner}`,
    },
  };

  return mock;
};
