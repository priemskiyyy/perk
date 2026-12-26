import { pick, toItems } from "@priemskiyyy/dock";

import type { ActiveHeld } from "src/types/ActiveHeld";
import type { AdaptyOptions } from "src/types/AdaptyOptions";
import type { Held } from "src/types/Held";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { OverHeld } from "src/types/OverHeld";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { toDate } from "src/utils/common/toDate";
import { createAdaptySender } from "src/utils/internal/createAdaptySender";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { createOverFacts } from "src/utils/internal/createOverFacts";
import { createOwnerFollow } from "src/utils/internal/createOwnerFollow";
import { createShopError } from "src/utils/internal/createShopError";
import { createShopRequest } from "src/utils/internal/createShopRequest";
import { listSold } from "src/utils/internal/listSold";

const NAME = "Adapty";
const API_URL = "https://api.adapty.io/api/v2/server-side-api/profile/";

const HEADER_ID = /^[!-~](?:[ -~]*[!-~])?$/;

const NOBODY: readonly unknown[] = [
  "profile_does_not_exist",
  "profile_not_found",
];

const isSandbox = (environment: unknown) =>
  typeof environment === "string" && environment.toLowerCase() === "sandbox";

const isTestLevel = (profile: unknown, level: unknown) => {
  const transaction = pick(level, "store_transaction_id");

  const purchases = [
    ...toItems(pick(profile, "subscriptions")),
    ...toItems(pick(profile, "non_subscriptions")),
  ].filter(
    (purchase) =>
      transaction !== undefined &&
      pick(purchase, "store_transaction_id") === transaction,
  );

  return [level, ...purchases].some((one) =>
    isSandbox(pick(one, "environment")),
  );
};

const getBy = (level: unknown): ActiveHeld["by"] => {
  if (pick(level, "offer", "type") === "free_trial") {
    return "trial";
  }

  if (pick(level, "store") === "adapty") {
    return "gift";
  }

  return "purchase";
};

const isLate = (level: unknown) =>
  toDate(pick(level, "billing_issue_detected_at")) !== null ||
  pick(level, "cancellation_reason") === "billing_error";

const getBecause = (level: unknown): OverHeld["because"] | null => {
  if (isLate(level)) {
    return "payment";
  }

  if (toDate(pick(level, "renewal_cancelled_at")) !== null) {
    return "ended";
  }

  return null;
};

const getOver = (level: unknown, now: Date) => {
  const at = toDate(pick(level, "expires_at"));

  if (pick(level, "cancellation_reason") === "refund") {
    return createOverFacts({ because: "refunded", at, now });
  }

  const isOver = at !== null && at <= now;

  if (!isOver || pick(level, "is_in_grace_period") === true) {
    return null;
  }

  const because = getBecause(level);

  if (because === null) {
    return null;
  }

  return createOverFacts({ because, at, now });
};

const listHeld = <TPlan extends string>(
  { plan, sold }: SoldPlan<TPlan, string>,
  profile: unknown,
  now: Date,
): Held<TPlan>[] => {
  const level = toItems(pick(profile, "access_levels")).find(
    (one) => pick(one, "access_level_id") === sold,
  );

  if (level === undefined) {
    return [];
  }

  const over = getOver(level, now);

  if (over !== null) {
    return [{ plan, ...over }];
  }

  const at = toDate(pick(level, "expires_at"));
  const by = getBy(level);
  const isGrace = pick(level, "is_in_grace_period") === true;
  const isLeaving = toDate(pick(level, "renewal_cancelled_at")) !== null;

  return [
    {
      plan,
      status: "active",
      by,
      ends:
        at === null || isGrace
          ? null
          : { at, then: by === "gift" || isLeaving ? "closes" : "renews" },
      trouble: isGrace || isLate(level) ? "payment" : null,
      since: toDate(pick(level, "originally_purchased_at")),
      isTest: isTestLevel(profile, level),
    },
  ];
};

/**
 * Adapty as a shop of `PerkServer`, in place of RevenueCat and not beside it.
 * Somebody has a plan while its access level has not expired there. Your
 * owner is the customer user id, so identify people with the id that your
 * server knows.
 *
 * Adapty has no word for a pause: that looks like an end. It takes the id in
 * a header, so ids have to be plain ASCII.
 *
 * @example
 * ```ts
 * adapty({
 *   apiKey: process.env.ADAPTY_SECRET_KEY,
 *   webhook: { secrets: [process.env.ADAPTY_WEBHOOK_SECRET] },
 *   plans: { premium: "premium", studio: null },
 * });
 * ```
 */
export const adapty = <
  const TSold extends { readonly [plan: string]: string | null },
>({
  apiKey,
  webhook: { secrets },
  plans,
  fetch = globalThis.fetch,
}: AdaptyOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const request = createShopRequest({ name: NAME, apiKey, fetch });

  return {
    name: "adapty",
    plans,
    sender: createAdaptySender({
      secrets,
      follow: {
        owner: createOwnerFollow({ on: ["*"], places: [["customer_user_id"]] }),
      },
    }),
    read: async (owner, now) => {
      if (!HEADER_ID.test(owner)) {
        throw createConfigurationError(
          "Adapty takes an id in a header, so it can only be asked about ids of plain letters, digits and signs, without a space around them.",
        );
      }

      const { status, body } = await request(API_URL, {
        authorization: `Api-Key ${apiKey}`,
        "adapty-customer-user-id": owner,
      });

      if (NOBODY.includes(pick(body, "error_code"))) {
        return [];
      }

      const profile = pick(body, "data");

      if (status >= 300 || typeof profile !== "object" || profile === null) {
        throw createShopError(NAME, status);
      }

      return listSold<keyof TSold & string, string>(plans).flatMap((sold) =>
        listHeld(sold, profile, now),
      );
    },
    tell: (owner) => ({
      type: "access_level_updated",
      data: { customer_user_id: owner },
    }),
  };
};
