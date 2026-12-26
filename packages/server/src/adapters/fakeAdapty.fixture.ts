import { createFakeFetch, createFakeShop } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";

const LATE: readonly Life["state"][] = ["late", "locked"];
const LEFT: readonly Life["state"][] = ["leaving", "ended", "paused"];

const createProfile = ({ state, start, end }: Life) => ({
  access_levels: [
    {
      access_level_id: "pro",
      store: "app_store",
      store_transaction_id: "t1",
      expires_at: end,
      originally_purchased_at: start,
      offer: state === "trial" ? { type: "free_trial" } : null,
      billing_issue_detected_at: LATE.includes(state) ? end : null,
      is_in_grace_period: state === "late",
      renewal_cancelled_at: LEFT.includes(state) ? start : null,
      cancellation_reason: state === "refunded" ? "refund" : null,
    },
  ],
  subscriptions: [{ store_transaction_id: "t1", environment: "Production" }],
});

export const createFakeAdapty = (): FakeShop<typeof fetch> =>
  createFakeShop((find) =>
    createFakeFetch(({ headers }) => {
      const life = find(headers.get("adapty-customer-user-id") ?? "");

      if (life === undefined) {
        return Response.json(
          { error_code: "profile_does_not_exist" },
          { status: 404 },
        );
      }

      return Response.json({ data: createProfile(life) });
    }),
  );
