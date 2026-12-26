import type { ChargebeeCustomerEntitlementLike } from "src/types/ChargebeeCustomerEntitlementLike";

export type FakeCustomerEntitlement = ChargebeeCustomerEntitlementLike & {
  customer_id: string;
  value?: string;
  name?: string;
};

type Input = {
  limit: number;
  offset?: string;
  consolidate_entitlements: boolean;
};

export const fakeChargebee = () => {
  const state = {
    entitlements: new Map<string, FakeCustomerEntitlement[]>(),
  };

  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const sdk = {
    customerEntitlement: {
      entitlementsForCustomer: async (customerId: string, input: Input) => {
        calls.push(
          `entitlementsForCustomer ${customerId} ${input.offset ?? "start"} ${input.consolidate_entitlements ? "consolidated" : "per subscription"}`,
        );

        const entitlements = state.entitlements.get(customerId) ?? [];
        const start = Number(input.offset ?? "0");
        const end = start + input.limit;

        return {
          list: entitlements
            .slice(start, end)
            .map((entitlement) => ({ customer_entitlement: entitlement })),
          ...(end < entitlements.length ? { next_offset: `${end}` } : {}),
          headers: {},
          httpStatusCode: 200,
        };
      },
    },
    customer: {
      update: createForbiddenMethod("customer.update"),
      delete: createForbiddenMethod("customer.delete"),
    },
    subscription: {
      createWithItems: createForbiddenMethod("subscription.createWithItems"),
      updateForItems: createForbiddenMethod("subscription.updateForItems"),
      cancelForItems: createForbiddenMethod("subscription.cancelForItems"),
    },
    hostedPage: {
      checkoutNewForItems: createForbiddenMethod(
        "hostedPage.checkoutNewForItems",
      ),
    },
    invoice: { create: createForbiddenMethod("invoice.create") },
  };

  return {
    sdk,
    state,
    calls,
    grant: (
      customerId: string,
      entitlement: Omit<FakeCustomerEntitlement, "customer_id">,
    ) => {
      const entitlements = state.entitlements.get(customerId) ?? [];

      entitlements.push({ customer_id: customerId, ...entitlement });
      state.entitlements.set(customerId, entitlements);
    },
  };
};
