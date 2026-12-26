import type { Owner, Owns } from "@priemskiyyy/perk-server";

import type { Checkout } from "src/types/Checkout";
import type { LumenPerk } from "src/types/LumenPerk";

export const createCheckout = async <TTransaction>(
  perk: LumenPerk<TTransaction>,
  { owner, plan }: { owner: Owner<"user" | "team">; plan: "pro" | "studio" },
): Promise<Checkout> => {
  const mine = perk.for(owner);
  const { status } = await mine.owns(plan);

  const pay = (): Checkout => ({
    action: "pay",
    url: `https://lumen.test/checkout/${plan}`,
  });

  const wait = (): Checkout => ({ action: "wait" });

  const manage = async (): Promise<Checkout> => {
    const page = await mine.manage();

    return { action: "manage", url: page?.url ?? null };
  };

  const answers: Readonly<
    Record<Owns["status"], () => Checkout | Promise<Checkout>>
  > = { no: pay, unknown: wait, yes: manage, another: manage, paused: manage };

  return answers[status]();
};
