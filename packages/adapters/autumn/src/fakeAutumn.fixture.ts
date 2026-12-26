import type { AutumnBalanceLike } from "src/types/AutumnBalanceLike";
import type { AutumnCheckLike } from "src/types/AutumnCheckLike";

type FakeCheck = AutumnCheckLike & { customerId: string };

export const createBalance = (
  featureId: string,
  balance: Partial<AutumnBalanceLike> = {},
): AutumnBalanceLike => ({
  featureId,
  granted: 100,
  unlimited: false,
  nextResetAt: null,
  ...balance,
});

export const fakeAutumn = (
  customers: Record<string, Record<string, Partial<AutumnCheckLike>>>,
) => {
  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const get = async ({ customerId }: { customerId: string }) => {
    calls.push(`get ${customerId}`);

    if (customers[customerId] === undefined) {
      throw new Error("There is no such customer.");
    }

    return { id: customerId };
  };

  const check = async (request: { customerId: string; featureId: string }) => {
    calls.push(`check ${JSON.stringify(request)}`);

    const { customerId, featureId } = request;

    const answer: FakeCheck = {
      customerId,
      allowed: false,
      balance: null,
      flag: null,
      ...customers[customerId]?.[featureId],
    };

    return answer;
  };

  return {
    calls,
    sdk: {
      customers: {
        get,
        getOrCreate: createForbiddenMethod("customers.getOrCreate"),
        update: createForbiddenMethod("customers.update"),
      },
      check,
      track: createForbiddenMethod("track"),
      billing: { attach: createForbiddenMethod("billing.attach") },
    },
  };
};
