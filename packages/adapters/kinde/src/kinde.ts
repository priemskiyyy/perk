import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
  LimitAmount,
} from "@priemskiyyy/perk";

import type { KindeAdapterOptions } from "src/types/KindeAdapterOptions";
import type { KindeAnswerLike } from "src/types/KindeAnswerLike";
import type { KindeEntitlementLike } from "src/types/KindeEntitlementLike";
import type { KindeLike } from "src/types/KindeLike";

type Records<TAnswer extends KindeAnswerLike> =
  readonly TAnswer["entitlements"][number][];

const createReadError = (message: string) =>
  new PerkError({ code: "READ_FAILED", message });

const readSubject = async (sdk: KindeLike) => {
  const token = await sdk.getDecodedToken();
  const organization = await sdk.getCurrentOrganization();

  if (token?.sub === undefined) {
    throw createReadError(
      "Kinde has no session: nobody is signed in, or it is still loading.",
    );
  }

  return { user: token.sub, organization };
};

const readAnswer = async <TAnswer extends KindeAnswerLike>(
  sdk: KindeLike<TAnswer>,
) => {
  const asked = await readSubject(sdk);
  const answer = await sdk.getEntitlements();
  const { user, organization } = await readSubject(sdk);

  if (user !== asked.user || organization !== asked.organization) {
    throw createReadError("Kinde's session changed during this read.");
  }

  if (answer.orgCode === undefined) {
    throw createReadError("Kinde's answer names no organization.");
  }

  return { identity: { id: user, key: `${user}/${answer.orgCode}` }, answer };
};

const getLimit = (
  entitlements: readonly KindeEntitlementLike[],
): LimitAmount | null => {
  const amounts = entitlements
    .map(({ entitlementLimitMax }) => entitlementLimitMax ?? null)
    .filter((amount) => amount !== null);

  return amounts.length === entitlements.length ? Math.max(...amounts) : null;
};

const getAdapterSnapshot = <TAnswer extends KindeAnswerLike>(
  { identity, answer }: { identity: AdapterIdentity; answer: TAnswer },
  revalidatedAt: number,
): AdapterSnapshot<TAnswer, Records<TAnswer>> => ({
  identity,
  native: answer,
  entitlement: (key) => {
    const records: Records<TAnswer> = answer.entitlements.filter(
      ({ featureKey }) => featureKey === key,
    );

    if (records.length === 0) {
      return { access: "denied", native: null, recheckAt: null };
    }

    return {
      access: "granted",
      native: records,
      recheckAt: null,
      limit: getLimit(records),
    };
  },
  evidence: {
    source: "network",
    issuedAt: null,
    revalidatedAt,
    integrity: "unknown",
  },
});

/**
 * Kinde's billing as Perk's entitlement authority in the application, over the
 * functions of Kinde's library. Every read asks Kinde's Account API what the
 * plans of the signed-in user and their organization open, on all pages, and
 * a feature is granted while it is on that list. A limit is the highest amount
 * that one of the feature's prices allows.
 *
 * The session decides the subject, so create one Perk per user and
 * organization, once Kinde says that somebody is signed in. Before that a read
 * fails, and everything is `unknown`. Nobody is signed in or out, and no plan
 * is ever changed.
 *
 * @example
 * ```ts
 * import * as kindeUtils from "@kinde-oss/kinde-auth-react/utils";
 *
 * const perk = new Perk({
 *   adapter: kinde({ sdk: kindeUtils }),
 *   schema: { sso: entitlement(), exports: limit() },
 * });
 * ```
 */
export const kinde = <
  TSdk extends KindeLike<TAnswer>,
  TAnswer extends KindeAnswerLike,
>({
  sdk,
}: KindeAdapterOptions<TSdk, TAnswer>): EntitlementAdapter<
  TSdk,
  TAnswer,
  Records<TAnswer>
> & { readonly limits: true } =>
  createEntitlementAdapter({
    name: "kinde",
    limits: true,
    open: ({ now }) => ({
      native: sdk,
      read: async () => getAdapterSnapshot(await readAnswer(sdk), now()),
      dispose: () => {},
    }),
  });
