import type { OpenMeterEntitlementLike } from "src/types/OpenMeterEntitlementLike";

type FakeEntitlementValue = OpenMeterEntitlementLike & {
  usage?: number;
};

export const fakeOpenMeter = (
  customers: Record<string, Record<string, FakeEntitlementValue>>,
) => {
  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  return {
    calls,
    sdk: {
      customers: {
        getAccess: async (
          customer: string,
          { signal }: { signal: AbortSignal },
        ) => {
          if (signal.aborted) {
            throw new Error("The request was aborted.");
          }

          calls.push(`getAccess ${customer}`);

          const entitlements = customers[customer];

          return entitlements === undefined ? undefined : { entitlements };
        },
        create: createForbiddenMethod("customers.create"),
        update: createForbiddenMethod("customers.update"),
        delete: createForbiddenMethod("customers.delete"),
      },
      events: { ingest: createForbiddenMethod("events.ingest") },
      entitlements: { create: createForbiddenMethod("entitlements.create") },
    },
  };
};
