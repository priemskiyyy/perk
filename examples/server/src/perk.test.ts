import { PerkServer } from "@priemskiyyy/perk-server";
import { createTestPerk, customers } from "@priemskiyyy/perk-server/mock";
import { Effect } from "effect";
import { describe, expect, test } from "vitest";

import { createCheckout } from "src/createCheckout";
import { createSupport } from "src/createSupport";
import { createProgram, CurrentUser } from "src/createProgram";
import { createOtherShops } from "src/otherShops";
import { perk } from "src/perk";

describe("Lumen", () => {
  test("she cancels, and is out when it ends", async () => {
    const { customer, advance, getStory } = createTestPerk(perk);
    const ada = customer("ada");

    await ada.buy("pro", { at: "web", trial: "7d" });
    await advance("20d");
    await ada.subscription.cancel();
    await advance("30d");

    expect(await ada.check("filters")).toMatchObject({
      access: "denied",
      was: { because: "ended" },
    });
    expect(getStory()).toEqual(["pro opened", "pro closed"]);
  });

  test("a card that works again keeps her in, whatever goes wrong", async () => {
    await createTestPerk(perk).attack({
      act: async ({ customer }) => {
        const ada = customer("ada");

        await ada.buy("pro", { at: "web" });
        await ada.payment.fail();
        await ada.payment.succeed();
      },
      check: async ({ customer }) => {
        const { access } = await customer("ada").check("filters");

        expect(access).toBe("granted");
      },
    });
  });

  test.each(Object.entries(customers))(
    "a customer of the kind %s gets an answer to everything",
    async (_, become) => {
      const ada = createTestPerk(perk).customer("ada");

      await become(ada, "pro", "web");

      const { features } = await ada.state();

      expect(features.filters.access).not.toBe("unknown");
      expect(features.albums.access).not.toBe("unknown");
    },
  );
});

describe("before a checkout", () => {
  test("whoever pays on the phone does not pay again on the web", async () => {
    const { perk: server, customer, adapters } = createTestPerk(perk);

    const start = (id: string) =>
      createCheckout(server, { owner: { type: "user", id }, plan: "studio" });

    expect(await start("ada")).toMatchObject({ action: "pay" });

    await customer("ada").buy("pro", { at: "phone" });
    expect(await start("ada")).toMatchObject({ action: "manage" });

    adapters.phone.status = "down";
    expect(await start("ada")).toMatchObject({ action: "manage" });
    expect(await start("grace")).toEqual({ action: "wait" });
  });
});

describe("support", () => {
  test("says thank you with a plan, and takes it back", async () => {
    const { perk: server, now } = createTestPerk(perk);
    const support = createSupport(server);
    const { check } = server.for({ type: "user", id: "ada" });
    const today = await now();

    await support.thank("ada", new Date(today.getTime() + 86_400_000));
    expect(await check("filters")).toMatchObject({
      access: "granted",
      from: { source: "gift", ends: { then: "closes" } },
    });
    expect((await support.explain("ada")).join("\n")).toContain("gift");

    await support.takeBack("ada");
    expect((await check("filters")).access).toBe("denied");
    await support.forget("ada");
  });
});

describe("in Effect", () => {
  test("a no is an error with the plans that would help", async () => {
    const { perk: server, customer } = createTestPerk(perk);

    const run = () =>
      Effect.runPromise(
        createProgram(server).pipe(
          Effect.orDie,
          Effect.provideService(CurrentUser, { id: "ada" }),
        ),
      );

    expect(await run()).toBe("Try studio");
    await customer("ada").buy("studio", { at: "web" });
    expect(await run()).toBe("6000 px");
  });
});

describe("with Stripe and Adapty instead", () => {
  test("nothing else changes", async () => {
    const webhook = { secrets: ["whsec_bWFkZS11cC1zZWNyZXQtb2YtbHVtZW4="] };

    const adapters = createOtherShops({
      apiKey: "secret_live_made_up",
      webhook,
      customers: { idOf: async () => null, ownerOf: async () => null },
      sdk: {
        subscriptions: { list: async function* () {} },
        products: { retrieve: async () => ({ name: "Pro", active: true }) },
        billingPortal: { sessions: { create: async () => ({ url: "" }) } },
      },
    });

    const { customer } = createTestPerk(
      new PerkServer({ ...perk.options, adapters }),
    );

    const ada = customer("ada");

    await ada.buy("studio", { at: "web" });
    expect((await ada.check("hdExport")).access).toBe("granted");
  });
});
