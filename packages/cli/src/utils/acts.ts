import type {
  PurchaseChange,
  TestCustomer,
} from "@priemskiyyy/perk-server/play";

import type { Act } from "src/types/Act";
import type { Verb } from "src/types/Verb";
import { CommandError } from "src/utils/CommandError";
import { findShop } from "src/utils/findShop";
import { parseOwner } from "src/utils/parseOwner";
import { parsePlan } from "src/utils/parsePlan";

const createAct =
  (getChange: (customer: TestCustomer) => PurchaseChange) =>
  async ({ customer, word, choice }: Act) => {
    if (word !== undefined) {
      throw new CommandError(
        `Nobody knows what "${word}" is for here. For a shop, write --at ${word}, and for one of several plans --of ${word}.`,
      );
    }

    await getChange(customer)(choice);
  };

export const acts: Readonly<Record<Verb, (act: Act) => Promise<void>>> = {
  buy: async ({ playground, customer, word, choice, options }) => {
    const plan = parsePlan(word, playground);

    await customer.buy(plan, {
      ...options,
      at: findShop(playground, { plan, at: choice.at }),
    });
  },
  "payment.fail": createAct(({ payment }) => payment.fail),
  "payment.giveUp": createAct(({ payment }) => payment.giveUp),
  "payment.succeed": createAct(({ payment }) => payment.succeed),
  "payment.refund": createAct(({ payment }) => payment.refund),
  "subscription.cancel": createAct(({ subscription }) => subscription.cancel),
  "subscription.uncancel": createAct(
    ({ subscription }) => subscription.uncancel,
  ),
  "subscription.pause": createAct(({ subscription }) => subscription.pause),
  "subscription.resume": createAct(({ subscription }) => subscription.resume),
  "subscription.switchTo": async ({ playground, customer, word, choice }) => {
    await customer.subscription.switchTo(parsePlan(word, playground), choice);
  },
  "subscription.transferTo": async ({ playground, customer, word, choice }) => {
    if (word === undefined) {
      throw new CommandError("Say to whom.");
    }

    await customer.subscription.transferTo(
      parseOwner(word, playground),
      choice,
    );
  },
};
