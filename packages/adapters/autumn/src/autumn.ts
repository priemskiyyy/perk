import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterEntitlement,
  AdapterSnapshot,
  EntitlementAdapter,
  LimitAmount,
} from "@priemskiyyy/perk";

import type { AutumnAdapterOptions } from "src/types/AutumnAdapterOptions";
import type { AutumnBalanceLike } from "src/types/AutumnBalanceLike";
import type { AutumnCheckLike } from "src/types/AutumnCheckLike";
import type { AutumnLike } from "src/types/AutumnLike";

type Checks<TCheck> = { readonly [feature: string]: TCheck };

const getLimit = (
  balance: AutumnBalanceLike | null,
  key: string,
): LimitAmount | null => {
  if (balance === null || balance.featureId !== key) {
    return null;
  }

  return balance.unlimited ? "unlimited" : balance.granted;
};

const isAnswer = ({ allowed, balance, flag }: AutumnCheckLike) =>
  !allowed || balance !== null || flag !== null;

const getEntitlement = <TCheck extends AutumnCheckLike>(
  check: TCheck | undefined,
  key: string,
): AdapterEntitlement<TCheck> => {
  if (check === undefined) {
    return { access: "unknown", native: null, recheckAt: null };
  }

  if (!isAnswer(check)) {
    return { access: "unknown", native: check, recheckAt: null };
  }

  const { allowed, balance, flag } = check;

  return {
    access: allowed ? "granted" : "denied",
    native: check,
    recheckAt: flag?.expiresAt ?? balance?.nextResetAt ?? null,
    limit: getLimit(balance, key),
  };
};

const readChecks = async <TCheck extends AutumnCheckLike>(
  sdk: AutumnLike<TCheck>,
  {
    customer,
    keys,
    signal,
  }: { customer: string; keys: readonly string[]; signal: AbortSignal },
) => {
  await sdk.customers.get({ customerId: customer });

  if (signal.aborted) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "Perk stopped waiting for this read.",
    });
  }

  return Promise.all(
    keys.map(async (featureId): Promise<[string, TCheck]> => [
      featureId,
      await sdk.check({ customerId: customer, featureId }),
    ]),
  );
};

const getAdapterSnapshot = <TCheck extends AutumnCheckLike>(
  checks: readonly (readonly [string, TCheck])[],
  customer: string,
  revalidatedAt: number,
): AdapterSnapshot<Checks<TCheck>, TCheck> => {
  const byFeature = new Map(checks);

  return {
    identity: { id: customer, key: customer },
    native: Object.fromEntries(checks),
    entitlement: (key) => getEntitlement(byFeature.get(key), key),
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt,
      integrity: "unknown",
    },
  };
};

/**
 * Autumn as Perk's entitlement authority on the server, for one customer,
 * over the Autumn client the server created. Autumn decides access: every
 * requested feature is one `check`, which never records usage. When Autumn
 * allows everything because a service behind it is down, it names neither a
 * flag nor a balance. That is no answer: a feature that Autumn never answered
 * is `unknown`, and for one that it did the read fails, so everybody keeps
 * what they had. A limit is the granted amount of the feature's own balance.
 *
 * The customer has to exist: it is read first, so that a check never creates
 * one. The subject is fixed, so a Perk serves one request.
 *
 * @example
 * ```ts
 * import { Autumn } from "autumn-js";
 *
 * const client = new Autumn({ secretKey: AUTUMN_SECRET_KEY });
 *
 * const perk = new Perk({
 *   adapter: autumn({ sdk: client, customer: user.id }),
 *   schema: { premium: entitlement(), messages: limit() },
 * });
 * ```
 */
export const autumn = <
  TSdk extends AutumnLike<TCheck>,
  TCheck extends AutumnCheckLike,
>({
  sdk,
  customer,
}: AutumnAdapterOptions<TSdk, TCheck>): EntitlementAdapter<
  TSdk,
  Checks<TCheck>,
  TCheck
> & { readonly limits: true } =>
  createEntitlementAdapter({
    name: "autumn",
    limits: true,
    open: ({ keys, now }) => {
      const answered = new Set<string>();

      return {
        native: sdk,
        read: async ({ signal }) => {
          const checks = await readChecks(sdk, { customer, keys, signal });

          for (const [feature, check] of checks) {
            if (!isAnswer(check) && answered.has(feature)) {
              throw new PerkError({
                code: "READ_FAILED",
                message: `Autumn allows "${feature}" without a flag or a balance, as it does for everybody while a service is down.`,
              });
            }
          }

          for (const [feature, check] of checks) {
            if (isAnswer(check)) {
              answered.add(feature);
            }
          }

          return getAdapterSnapshot(checks, customer, now());
        },
        dispose: () => {},
      };
    },
  });
