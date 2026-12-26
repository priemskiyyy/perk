import {
  createFakeFetch,
  createFakeShop,
  FAR,
} from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";

const LATE: readonly Life["state"][] = ["late", "locked"];
const LEFT: readonly Life["state"][] = ["leaving", "ended"];

const createSubscriber = (life: Life | undefined) => {
  if (life === undefined) {
    return { entitlements: {}, subscriptions: {}, management_url: null };
  }

  const { state, start, end } = life;

  return {
    management_url: "https://apps.apple.com/account/subscriptions",
    entitlements: {
      pro: {
        expires_date: end,
        grace_period_expires_date: state === "late" ? FAR : null,
        product_identifier: "p",
        purchase_date: start,
      },
    },
    subscriptions: {
      p: {
        store: "app_store",
        period_type: state === "trial" ? "trial" : "normal",
        original_purchase_date: start,
        is_sandbox: false,
        billing_issues_detected_at: LATE.includes(state) ? end : null,
        unsubscribe_detected_at: LEFT.includes(state) ? start : null,
        refunded_at: state === "refunded" ? end : null,
        auto_resume_date: state === "paused" ? FAR : null,
      },
    },
  };
};

export const createFakeRevenueCat = (): FakeShop<typeof fetch> =>
  createFakeShop((find) =>
    createFakeFetch(({ url }) => {
      const id = decodeURIComponent(url.split("/").at(-1) ?? "");

      return Response.json({ subscriber: createSubscriber(find(id)) });
    }),
  );
