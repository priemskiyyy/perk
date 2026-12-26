import type { EntitlementSchema } from "@priemskiyyy/perk";

import { createMockHeld } from "src/mock/createMockHeld";
import { createTestCustomer } from "src/mock/createTestCustomer";
import { createPlayShops } from "src/play/createPlayShops";
import { isThisMachine } from "src/play/isThisMachine";
import { sendWebhook } from "src/play/sendWebhook";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { Playground } from "src/types/Playground";
import type { PlaygroundOptions } from "src/types/PlaygroundOptions";
import type { ServerAdapters } from "src/types/ServerAdapters";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * Your server on your own machine, with no account at any shop. Start your
 * app with its `perk`, and let things happen to somebody: they buy, their card
 * is declined, they cancel. Your server gets a signed webhook for each, so the
 * real app, the paywall and the letters react.
 *
 * It opens every plan for free, so it refuses to work in production, and it
 * sends nothing to another machine.
 *
 * @example
 * ```ts
 * export const playground = createPlayground(perk);
 *
 * await playground.customer("ada").buy("premium", { at: "web" });
 * await playground.customer("ada").payment.fail();
 * ```
 */
export function createPlayground<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
>(
  perk: PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
  options?: PlaygroundOptions,
): Playground<TSchema, TPlans, TAdapters, TOwners, TTransaction>;

export function createPlayground(
  real: LooseServer,
  {
    webhooks = "http://localhost:3000/perk/webhooks",
    file = ".perk/shops.json",
    fetch = globalThis.fetch,
  }: PlaygroundOptions = {},
): object {
  if (process.env["NODE_ENV"] === "production") {
    throw createConfigurationError(
      "A playground gives every plan away for nothing, so it does not open in production.",
    );
  }

  if (!isThisMachine(webhooks)) {
    throw createConfigurationError(
      `A playground sends its webhooks only to this machine, and "${webhooks}" is another one.`,
    );
  }

  const { adapters, owners = ["user"] } = real.options;
  const shops = createPlayShops(Object.keys(adapters), file);

  const perk = real.with({
    adapters: Object.fromEntries(
      Object.entries(adapters).map(([name, { plans, sender, tell }]) => [
        name,
        {
          name: "playground",
          plans,
          sender,
          tell,
          read: async (owner: string) =>
            (shops.get(name)?.get(owner) ?? []).map(createMockHeld),
          manage: async (owner: string) => `https://${name}.test/${owner}`,
          check: async () => {
            throw createConfigurationError(
              "This is a playground, and asks no real shop. Check the perk that does.",
            );
          },
        },
      ]),
    ),
  });

  const tell = async (name: string, owner: string) => {
    const adapter = adapters[name];

    if (adapter === undefined) {
      return;
    }

    await sendWebhook(adapter, {
      url: `${webhooks.replace(/\/+$/, "")}/${name}`,
      owner,
      fetch,
    });
  };

  return {
    perk,
    customer: (who: string | Owner, ...others: Owner[]) => {
      const owner =
        typeof who === "string" ? { type: owners[0], id: who } : who;

      return createTestCustomer(
        { now: () => Date.now(), shops, tell },
        { owner, owners, handle: perk.for(owner, ...others) },
      );
    },
  };
}
