import type { RecurlyEntitlementLike } from "src/types/RecurlyEntitlementLike";

const PAGE_SIZE = 20;

type FakeEntitlement = RecurlyEntitlementLike & {
  object: "entitlement";
};

export const fakeRecurly = () => {
  const entitlements = new Map<string, FakeEntitlement[]>();
  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  async function* listPages(account: string) {
    const granted = entitlements.get(account) ?? [];

    let start = 0;

    do {
      calls.push(`${account} page ${start / PAGE_SIZE + 1}`);

      yield* granted.slice(start, start + PAGE_SIZE);
      start += PAGE_SIZE;
    } while (start < granted.length);
  }

  return {
    calls,
    grant: (account: string, code: string) => {
      const granted = entitlements.get(account) ?? [];

      granted.push({ object: "entitlement", customerPermission: { code } });
      entitlements.set(account, granted);
    },
    sdk: {
      listEntitlements: (account: string) => ({
        each: () => listPages(account),
      }),
      createSubscription: createForbiddenMethod("createSubscription"),
      cancelSubscription: createForbiddenMethod("cancelSubscription"),
      updateAccount: createForbiddenMethod("updateAccount"),
    },
  };
};
