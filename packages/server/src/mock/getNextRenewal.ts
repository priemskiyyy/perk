import { renewPurchase } from "src/mock/renewPurchase";
import type { TestShop } from "src/types/internal/TestShop";
import type { MockPurchase } from "src/types/MockPurchase";
import { HOUR } from "src/utils/constants/time";

const CHARGING = HOUR;

type Renewal = {
  readonly shop: TestShop;
  readonly owner: string;
  readonly purchase: MockPurchase;
  readonly at: number;
  readonly change: MockPurchase;
};

const createRenewal = (
  purchase: MockPurchase,
): Pick<Renewal, "at" | "change"> | null => {
  const { end = null, isLeaving = false } = purchase;

  if (end === null) {
    return null;
  }

  const at = end.getTime();
  const change = renewPurchase(purchase, at);

  if (change === purchase) {
    return null;
  }

  return { at: isLeaving ? at : at + CHARGING, change };
};

export const getNextRenewal = (
  shops: ReadonlyMap<string, TestShop>,
): Renewal | null => {
  const renewals = [...shops.values()].flatMap((shop) =>
    [...shop.mock.customers].flatMap(([owner, purchases]) =>
      purchases.flatMap((purchase): Renewal[] => {
        const renewal = createRenewal(purchase);

        return renewal === null ? [] : [{ shop, owner, purchase, ...renewal }];
      }),
    ),
  );

  const [next = null] = renewals.sort((one, other) => one.at - other.at);

  return next;
};
