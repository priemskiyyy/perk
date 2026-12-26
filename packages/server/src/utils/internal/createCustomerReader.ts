import type { Held } from "src/types/Held";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { ShopPlan } from "src/types/ShopPlan";
import { listHeld } from "src/utils/internal/listHeld";
import { toKnownId } from "src/utils/internal/toKnownId";

export const createCustomerReader = <TPlan extends string>({
  customers,
  sold,
  listPurchases,
  openPortal,
}: {
  customers: ShopCustomers;
  sold: readonly SoldPlan<TPlan, ShopPlan>[];
  listPurchases: (
    customer: string,
    now: Date,
  ) => Promise<readonly ShopPurchase[]>;
  openPortal: (customer: string) => Promise<string | null>;
}) => ({
  read: async (owner: string, now: Date): Promise<Held<TPlan>[]> => {
    const customer = toKnownId(await customers.idOf(owner));

    if (customer === null) {
      return [];
    }

    const purchases = await listPurchases(customer, now);

    return sold.flatMap((one) => listHeld(one, purchases));
  },
  manage: async (owner: string) => {
    const customer = toKnownId(await customers.idOf(owner));

    if (customer === null) {
      return null;
    }

    return openPortal(customer);
  },
});
