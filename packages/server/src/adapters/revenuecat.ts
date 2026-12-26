import { pick, toItems } from "@priemskiyyy/dock";
import { revenuecat as createSender } from "@priemskiyyy/dock/revenuecat";

import type { ActiveHeld } from "src/types/ActiveHeld";
import type { Held } from "src/types/Held";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { RevenueCatOptions } from "src/types/RevenueCatOptions";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { toDate } from "src/utils/common/toDate";
import { createOverFacts } from "src/utils/internal/createOverFacts";
import { createOwnerFollow } from "src/utils/internal/createOwnerFollow";
import { createShopError } from "src/utils/internal/createShopError";
import { createShopRequest } from "src/utils/internal/createShopRequest";
import { listSold } from "src/utils/internal/listSold";

const NAME = "RevenueCat";
const API_URL = "https://api.revenuecat.com/v1/subscribers";
const ANONYMOUS = "$RCAnonymousID:";

const getPurchase = (subscriber: unknown, entitlement: unknown): unknown => {
  const product = pick(entitlement, "product_identifier");

  if (typeof product !== "string") {
    return null;
  }

  return (
    pick(subscriber, "subscriptions", product) ??
    toItems(pick(subscriber, "non_subscriptions", product)).at(-1)
  );
};

const getEnd = (entitlement: unknown) => {
  const end = toDate(pick(entitlement, "expires_date"));
  const grace = toDate(pick(entitlement, "grace_period_expires_date"));

  if (end === null || grace === null || grace < end) {
    return end;
  }

  return grace;
};

const getBy = (purchase: unknown): ActiveHeld["by"] => {
  if (pick(purchase, "store") === "promotional") {
    return "gift";
  }

  if (pick(purchase, "ownership_type") === "FAMILY_SHARED") {
    return "family";
  }

  if (pick(purchase, "period_type") === "trial") {
    return "trial";
  }

  return "purchase";
};

const getOver = (purchase: unknown, at: Date, now: Date) => {
  const refunded = toDate(pick(purchase, "refunded_at"));
  const returns = toDate(pick(purchase, "auto_resume_date"));

  if (refunded !== null) {
    return createOverFacts({ because: "refunded", at: refunded, now });
  }

  if (toDate(pick(purchase, "billing_issues_detected_at")) !== null) {
    return createOverFacts({ because: "payment", at, now });
  }

  if (returns !== null) {
    return createOverFacts({ because: "paused", at, now, returns });
  }

  if (toDate(pick(purchase, "unsubscribe_detected_at")) !== null) {
    return createOverFacts({ because: "ended", at, now });
  }

  return null;
};

const listHeld = <TPlan extends string>(
  { plan, sold }: SoldPlan<TPlan, string>,
  subscriber: unknown,
  now: Date,
): Held<TPlan>[] => {
  const entitlement = pick(subscriber, "entitlements", sold);

  if (entitlement === undefined || entitlement === null) {
    return [];
  }

  const purchase = getPurchase(subscriber, entitlement);
  const at = getEnd(entitlement);

  const over = at !== null && at <= now ? getOver(purchase, at, now) : null;

  if (over !== null) {
    return [{ plan, ...over }];
  }

  const by = getBy(purchase);
  const isLate = toDate(pick(purchase, "billing_issues_detected_at")) !== null;
  const isLeaving = toDate(pick(purchase, "unsubscribe_detected_at")) !== null;

  return [
    {
      plan,
      status: "active",
      by,
      ends:
        at === null
          ? null
          : {
              at,
              then: by === "gift" || isLeaving || isLate ? "closes" : "renews",
            },
      trouble: isLate ? "payment" : null,
      since: toDate(
        pick(purchase, "original_purchase_date") ??
          pick(entitlement, "purchase_date"),
      ),
      isTest: pick(purchase, "is_sandbox") === true,
    },
  ];
};

/**
 * RevenueCat as a shop of `PerkServer`, for the App Store, Google Play and
 * whatever else it sells through. Somebody has a plan while its entitlement
 * has not expired there. Your owner is the App User ID, so log people in with
 * the id that your server knows.
 *
 * It asks the first version of their API with a secret key, because only that
 * one says why something ended.
 *
 * @example
 * ```ts
 * revenuecat({
 *   apiKey: process.env.REVENUECAT_SECRET_KEY,
 *   webhook: { secrets: [process.env.REVENUECAT_WEBHOOK_SECRET] },
 *   plans: { premium: "pro", studio: null },
 * });
 * ```
 */
export const revenuecat = <
  const TSold extends { readonly [plan: string]: string | null },
>({
  apiKey,
  webhook: { secrets },
  plans,
  anonymous = "ignore",
  fetch = globalThis.fetch,
}: RevenueCatOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const request = createShopRequest({ name: NAME, apiKey, fetch });

  const getSubscriber = async (owner: string) => {
    const { status, body } = await request(
      `${API_URL}/${encodeURIComponent(owner)}`,
      { authorization: `Bearer ${apiKey}` },
    );

    const subscriber = pick(body, "subscriber");

    if (
      status >= 300 ||
      typeof subscriber !== "object" ||
      subscriber === null
    ) {
      throw createShopError(NAME, status);
    }

    return subscriber;
  };

  return {
    name: "revenuecat",
    plans,
    sender: createSender({
      secrets,
      follow: {
        owner: createOwnerFollow({
          on: ["*"],
          places: [
            ["app_user_id"],
            ["original_app_user_id"],
            ["aliases"],
            ["transferred_from"],
            ["transferred_to"],
          ],
          isWanted: (id) => anonymous === "keep" || !id.startsWith(ANONYMOUS),
        }),
      },
    }),
    read: async (owner, now) => {
      const subscriber = await getSubscriber(owner);

      return listSold<keyof TSold & string, string>(plans).flatMap((sold) =>
        listHeld(sold, subscriber, now),
      );
    },
    manage: async (owner) => {
      const url = pick(await getSubscriber(owner), "management_url");

      if (typeof url !== "string") {
        return null;
      }

      return url;
    },
    tell: (owner) => ({ type: "RENEWAL", data: { app_user_id: owner } }),
  };
};
