import { entitlement } from "@priemskiyyy/perk";
import { describe, expect, test } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import { DAY, MINUTE, SECOND } from "src/utils/constants/time";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const create = async () => {
  const { customer, now } = createTestPerk(perk);
  const ada = customer("ada");
  const start = (await now()).getTime();

  await ada.buy("premium", { at: "web" });

  return { ada, start, end: start + 30 * DAY };
};

describe("createSnapshot", () => {
  test("only what the shops just said is fresh", async () => {
    const { ada, start } = await create();

    expect((await ada.snapshot()).evidence.revalidatedAt).toBeNull();
    expect(
      (await ada.snapshot({ mode: "refresh" })).evidence.revalidatedAt,
    ).toBe(start);
  });

  test("the app is as patient with a late renewal as the server", async () => {
    const { ada, end } = await create();
    const { entitlements } = await ada.snapshot();

    expect(entitlements["allQuotes"]).toMatchObject({
      until: end + DAY,
      ends: { at: end, then: "renews" },
    });
  });

  test("the app asks again in a minute while a shop is missing, or right after an end that comes sooner", async () => {
    const { customer, adapters, advance, now } = createTestPerk(perk);
    const ada = customer("ada");
    const start = (await now()).getTime();
    const end = start + 30 * DAY;

    adapters.phone.status = "down";
    await ada.buy("premium", { at: "web" });
    await ada.subscription.cancel();

    const first = await ada.snapshot();

    expect(first.entitlements["allQuotes"]?.recheckAt).toBe(start + MINUTE);

    await advance("719h");
    await advance("59m");
    await advance("30s");

    const last = await ada.snapshot();

    expect(last.entitlements["allQuotes"]?.recheckAt).toBe(end + SECOND);
  });

  test("the app finds everything under the names that its schema gives", async () => {
    const server = new PerkServer({
      schema: { quotes: entitlement({ key: "all-quotes" }) },
      plans: { free: { quotes: true } },
      store: memory(),
      adapters: {},
    });

    const { entitlements } = await server
      .for({ type: "user", id: "ada" })
      .snapshot();

    expect(Object.keys(entitlements)).toEqual(["all-quotes"]);
  });

  test("nobody waits for a renewal that will not come", async () => {
    const { ada, end } = await create();

    await ada.subscription.cancel();

    expect((await ada.snapshot()).entitlements["allQuotes"]).toMatchObject({
      until: end,
      ends: { at: end, then: "closes" },
    });
  });
});
