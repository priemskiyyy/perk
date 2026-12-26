import { entitlement } from "@priemskiyyy/perk";
import { memory, PerkServer } from "@priemskiyyy/perk-server";
import { createMockAdapter } from "@priemskiyyy/perk-server/mock";
import { describe, expect, test } from "vitest";

import { createPerk, openApp } from "src/utils/openApp.fixture";

const { adapters } = createPerk().options;

const createChecked = (check: () => Promise<string[]>) =>
  createPerk().with({
    adapters: {
      phone: { ...adapters.phone, check: async () => [] },
      web: { ...adapters.web, check },
    },
  });

describe("perk check", () => {
  test("a shop without a question says so, and that is no trouble", async () => {
    const { code, said } = await openApp().run("check", {
      perk: createPerk(),
    });

    expect(code).toBe(0);
    expect(said).toContain("web has no question that could tell");
  });

  test("a playground knows nothing of the real shops, and says so", async () => {
    const { code, said } = await openApp().run("check");

    expect(code).toBe(1);
    expect(said).toContain("This is a playground, and asks no real shop.");
  });

  test("all is fine", async () => {
    const { code, said } = await openApp().run("check", {
      perk: createChecked(async () => []),
    });

    expect(code).toBe(0);
    expect(said).toBe(
      "phone sells what your plans say.\nweb sells what your plans say.",
    );
  });

  test("what the shop says is wrong", async () => {
    const perk = createChecked(async () => ["premium: there is no month."]);

    expect(await openApp().run("check", { perk })).toMatchObject({
      code: 1,
      said: expect.stringContaining("  premium: there is no month."),
    });

    const { said } = await openApp().run("check --json", { perk });

    expect(JSON.parse(said)).toEqual({
      plans: [],
      shops: [
        { shop: "phone", status: "fine", troubles: [] },
        {
          shop: "web",
          status: "trouble",
          troubles: ["premium: there is no month."],
        },
      ],
    });
  });

  test("plans that nobody sells are trouble, too, when every shop is fine", async () => {
    const { adapter } = createMockAdapter({
      plans: { premium: "month", studio: null },
    });

    const perk = new PerkServer({
      schema: { quotes: entitlement() },
      plans: {
        free: { quotes: false },
        premium: { quotes: true },
        studio: { includes: ["premium"] },
      },
      store: memory(),
      adapters: { web: { ...adapter, check: async () => [] } },
    });

    expect(await openApp().run("check", { perk })).toMatchObject({
      code: 1,
      said: "studio: no shop sells it, so only a gift opens it.\nweb sells what your plans say.",
    });
  });

  test("it takes no words", async () => {
    expect(await openApp().run("check web")).toMatchObject({
      code: 2,
      complained: expect.stringContaining("Write: perk check"),
    });
  });

  test("a shop that is down is not fine", async () => {
    const perk = createChecked(async () => {
      throw new Error("The key is wrong.");
    });

    expect(await openApp().run("check", { perk })).toMatchObject({
      code: 1,
      said: expect.stringContaining("web did not answer:\n  The key is wrong."),
    });
  });
});
