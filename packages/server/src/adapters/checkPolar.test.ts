import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { polar } from "src/adapters/polar";
import type { PolarPlan } from "src/types/PolarPlan";
import type { PolarProductLike } from "src/types/PolarProductLike";

const createProduct = (id: string, benefits: string[]): PolarProductLike => ({
  id,
  name: `The ${id}`,
  organization_id: "org_1",
  benefits: benefits.map((benefit) => ({ id: benefit })),
});

const check = async (
  products: PolarProductLike[],
  {
    gracePeriod = 7,
    premium = { benefit: "ben_1", products: ["month", "year"] },
    studio = null,
  }: {
    gracePeriod?: number;
    premium?: PolarPlan | null;
    studio?: PolarPlan | null;
  } = {},
) => {
  const { shops } = createFakeAdapters();
  const asked: string[] = [];

  const adapter = polar({
    webhook,
    plans: { premium, studio },
    sdk: {
      ...shops.polar.client,
      products: {
        iterList: async function* (search) {
          const sought = "id" in search ? search.id : search.benefit_id;

          yield* products.filter(({ id, benefits }) => {
            const own = "id" in search ? [id] : benefits.map((one) => one.id);

            return (
              sought.length === 0 || own.some((one) => sought.includes(one))
            );
          });
        },
      },
      organizations: {
        get: async (id) => {
          asked.push(id);

          return {
            subscription_settings: {
              benefit_revocation_grace_period: id === "org_1" ? gracePeriod : 7,
            },
          };
        },
      },
    },
  });

  return { asked, troubles: await adapter.check?.() };
};

const month = createProduct("month", ["ben_1"]);
const year = createProduct("year", ["ben_1", "ben_2"]);

describe("checkPolar", () => {
  test("nothing is wrong, and one question for each organization is enough", async () => {
    expect(await check([month, year])).toEqual({
      asked: ["org_1"],
      troubles: [],
    });
  });

  test("a product that is not there, and one that opens nothing", async () => {
    const { troubles } = await check([createProduct("month", ["ben_2"])]);

    expect(troubles).toEqual([
      expect.stringContaining(
        'premium: "The month" (month) does not grant the benefit ben_1',
      ),
      "premium: Polar has no product year.",
    ]);
  });

  test("a product that opens the plan, and that nobody named", async () => {
    const { troubles } = await check([
      month,
      year,
      createProduct("team", ["ben_9", "ben_1"]),
      createProduct("other", ["ben_3"]),
    ]);

    expect(troubles).toEqual([
      expect.stringContaining('premium: "The team" (team) grants'),
    ]);
  });

  test("a product of another plan is not forgotten", async () => {
    const { troubles } = await check(
      [month, year, createProduct("big", ["ben_3"])],
      { studio: { benefit: "ben_3", products: ["big"] } },
    );

    expect(troubles).toEqual([]);
  });

  test.each([
    ["no plan at all", null, []],
    ["no product", { benefit: "ben_1", products: [] }, ["org_1"]],
  ])(
    "%s to ask about is no question about everything",
    async (_, premium, organizations) => {
      const foreign = createProduct("foreign", ["ben_9"]);

      const { asked } = await check(
        [month, { ...foreign, organization_id: "org_2" }],
        { premium },
      );

      expect(asked).toEqual(organizations);
    },
  );

  test("a grace period that is off, also in one organization of two", async () => {
    const elsewhere = { ...year, organization_id: "org_2" };

    for (const products of [
      [month, year],
      [month, elsewhere],
    ]) {
      const { troubles } = await check(products, { gracePeriod: 0 });

      expect(troubles).toEqual([
        expect.stringContaining("The grace period is off"),
      ]);
    }
  });
});
