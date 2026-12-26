import type { Handle } from "src/types/Handle";
import type { MockCustomers } from "src/types/internal/MockCustomers";
import type { TestTools } from "src/types/internal/TestTools";
import type { MockPurchase } from "src/types/MockPurchase";
import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PurchaseChange } from "src/types/PurchaseChange";
import type { PurchaseChoice } from "src/types/PurchaseChoice";
import type { TestCustomer } from "src/types/TestCustomer";
import { replacePurchase } from "src/mock/replacePurchase";
import { toMilliseconds } from "src/utils/common/toMilliseconds";
import { createOwnerKey } from "src/utils/internal/createOwnerKey";

const getEnd = ({ every }: MockPurchase, now: Date) => {
  if (every === undefined || every === null) {
    return null;
  }

  return new Date(now.getTime() + toMilliseconds(every));
};

const canChange = ({ state }: MockPurchase) =>
  state !== "ended" && state !== "refunded";

const findPurchase = (
  shops: ReadonlyMap<string, MockCustomers>,
  { owner, id }: { owner: string; id: string },
  { at, of }: PurchaseChoice,
) => {
  const found = [...shops]
    .filter(([shop]) => at === undefined || shop === at)
    .flatMap(([shop, customers]) => {
      const purchases = customers.get(owner) ?? [];

      return purchases
        .filter(canChange)
        .filter(({ plan }) => of === undefined || plan === of)
        .map((purchase) => ({ shop, customers, purchases, purchase }));
    });

  const [first, second] = found;

  if (first === undefined) {
    const what = of === undefined ? "nothing" : `no ${of}`;
    const place = at === undefined ? "" : ` at ${at}`;

    throw new Error(`${id} has bought ${what}${place} that could change.`);
  }

  if (second !== undefined) {
    const purchases = found.map(
      ({ shop, purchase }) => `${purchase.plan} at ${shop}`,
    );

    throw new Error(
      `${id} has bought ${purchases.join(" and ")}. Say which: { at: "${first.shop}", of: "${first.purchase.plan}" }.`,
    );
  }

  return first;
};

export const createTestCustomer = (
  { now, shops, tell }: TestTools,
  {
    owner,
    owners,
    handle,
  }: { owner: Owner; owners: OwnerTypes; handle: Handle },
): TestCustomer => {
  const { id } = owner;
  const key = createOwnerKey(owner, owners);

  const getNow = async () => new Date(await now());

  const change =
    (
      createChange: (
        purchase: MockPurchase,
        now: Date,
      ) => Partial<MockPurchase>,
    ): PurchaseChange =>
    async (choice = {}) => {
      const time = await getNow();

      const { shop, customers, purchases, purchase } = findPurchase(
        shops,
        { owner: key, id },
        choice,
      );

      customers.set(
        key,
        replacePurchase(purchases, {
          purchase,
          change: createChange(purchase, time),
        }),
      );

      await tell(shop, key);
    };

  return {
    ...handle,
    owner,
    buy: async (
      plan,
      { at, every = "30d", trial, by = "purchase", isTest = false },
    ) => {
      const customers = shops.get(at);

      if (customers === undefined) {
        throw new Error(`There is no shop "${at}".`);
      }

      const start = await getNow();

      const others = (customers.get(key) ?? []).filter(
        (one) => one.plan !== plan,
      );

      customers.set(key, [
        ...others,
        {
          plan,
          state: "paid",
          start,
          end: getEnd({ plan, every: trial ?? every }, start),
          every,
          by: trial === undefined ? by : "trial",
          isLeaving: false,
          isTest,
        },
      ]);

      await tell(at, key);
    },
    payment: {
      fail: change((_, now) => ({ state: "late", end: now })),
      giveUp: change((_, now) => ({ state: "locked", end: now })),
      succeed: change((purchase, now) => ({
        state: "paid",
        end: getEnd(purchase, now),
        by: purchase.by === "family" ? "family" : "purchase",
        isLeaving: false,
      })),
      refund: change((_, now) => ({ state: "refunded", end: now })),
    },
    subscription: {
      cancel: change(() => ({ isLeaving: true })),
      uncancel: change(() => ({ isLeaving: false })),
      pause: change((_, now) => ({ state: "paused", end: now })),
      resume: change((purchase, now) => ({
        state: "paid",
        end: getEnd(purchase, now),
      })),
      switchTo: (plan, choice) => change(() => ({ plan }))(choice),
      transferTo: async (other, choice = {}) => {
        const { shop, customers, purchases, purchase } = findPurchase(
          shops,
          { owner: key, id },
          choice,
        );

        const to = createOwnerKey(
          typeof other === "string" ? { type: owners[0], id: other } : other,
          owners,
        );

        customers.set(
          key,
          purchases.filter((one) => one !== purchase),
        );
        customers.set(to, [...(customers.get(to) ?? []), purchase]);

        await tell(shop, key);
        await tell(shop, to);
      },
    },
  };
};
