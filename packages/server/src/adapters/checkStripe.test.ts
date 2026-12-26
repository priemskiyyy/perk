import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { stripe } from "src/adapters/stripe";
import type { StripeLike } from "src/types/StripeLike";

const check = async (retrieve: StripeLike["products"]["retrieve"]) => {
  const { shops } = createFakeAdapters();

  return stripe({
    webhook,
    customers: fakeCustomers,
    plans: { premium: { products: ["month", "year"] }, studio: null },
    sdk: { ...shops.stripe.client, products: { retrieve } },
  }).check?.();
};

describe("checkStripe", () => {
  test("nothing is wrong", async () => {
    expect(await check(async (name) => ({ name, active: true }))).toEqual([]);
  });

  test("an archived product, and one that is not there", async () => {
    const troubles = await check(async (id) => {
      if (id === "year") {
        throw Object.assign(new Error("No such product"), {
          statusCode: 404,
          code: "resource_missing",
        });
      }

      return { name: "Monthly", active: false };
    });

    expect(troubles).toEqual([
      expect.stringContaining('premium: "Monthly" (month) is archived'),
      expect.stringContaining("premium: Stripe has no product year."),
    ]);
  });

  test("an outage says nothing about the products", async () => {
    await expect(
      check(async () => {
        throw new Error("Stripe is down.");
      }),
    ).rejects.toThrow("Stripe is down.");
  });
});
