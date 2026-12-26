import type { SalableEntitlementLike } from "src/types/SalableEntitlementLike";

type FakeQuery = { granteeId: string; owner?: string };

export const fakeSalable = (
  granted: Readonly<Record<string, readonly SalableEntitlementLike[]>> = {},
) => {
  const calls: FakeQuery[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    throw new Error(`${name} is not part of reading access.`);
  };

  return {
    calls,
    sdk: {
      api: {
        entitlements: {
          check: {
            get: async ({
              queryParameters,
            }: {
              queryParameters: FakeQuery;
            }) => {
              const { granteeId, owner } = queryParameters;

              const entitlements =
                granted[
                  owner === undefined ? granteeId : `${granteeId}@${owner}`
                ];

              calls.push(queryParameters);

              if (entitlements === undefined) {
                throw new Error("404: there is no such grantee.");
              }

              return {
                type: "object",
                data: { entitlements, signature: "3045" },
              };
            },
          },
          post: createForbiddenMethod("entitlements.post"),
        },
        grantees: { post: createForbiddenMethod("grantees.post") },
        carts: { post: createForbiddenMethod("carts.post") },
      },
    },
  };
};
