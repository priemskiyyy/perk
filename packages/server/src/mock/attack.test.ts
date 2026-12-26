import type { Duration } from "@priemskiyyy/relay";
import { describe, expect, test, vi } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";

const { web } = perk.options.adapters;

const createCounted = (handleWebhook = () => {}) => {
  const heard: string[] = [];
  const { spec } = web.sender;

  const counted = perk.with({
    adapters: {
      web: {
        ...web,
        sender: {
          ...web.sender,
          spec: {
            ...spec,
            read: (request) => {
              heard.push("web");
              handleWebhook();

              return spec.read(request);
            },
          },
        },
      },
    },
  });

  return { heard, counted };
};

describe("an attack does what it says", () => {
  test("nothing, a webhook that gets lost, one that comes twice, and an outage", async () => {
    const { heard, counted } = createCounted();
    const plays: { heard: number; story: string[]; status: string }[] = [];

    await createTestPerk(counted).attack({
      act: async (app) => {
        heard.length = 0;
        await app.customer("ada").buy("premium", { at: "web" });

        plays.push({
          heard: heard.length,
          story: app.getStory(),
          status: app.adapters.web.status,
        });
      },
      check: async (app) => {
        const { access } = await app.customer("ada").check("allQuotes");

        expect(access).toBe("granted");
        expect(app.adapters.web.status).toBe("up");
      },
    });

    expect(plays).toEqual([
      { heard: 1, story: ["premium opened"], status: "up" },
      { heard: 0, story: [], status: "up" },
      { heard: 2, story: ["premium opened"], status: "up" },
      { heard: 1, story: [], status: "down" },
    ]);
  });

  test("the outage lasts six hours of the clock, in small steps and in a large one", async () => {
    const plays: string[][] = [];
    const steps: Duration[] = ["1h", "4h", "59m", "1m"];

    await createTestPerk(perk).attack({
      act: async (app) => {
        const { web: shop } = app.adapters;
        const start = (await app.now()).getTime();
        const seen: string[] = [];

        await app.customer("ada").buy("premium", { at: "web" });

        for (const step of steps) {
          await app.advance(step);

          const minutes = ((await app.now()).getTime() - start) / 60_000;

          seen.push(`${minutes}: ${shop.status}`);
        }

        plays.push(seen);
      },
      check: () => {},
    });

    expect(plays.at(-1)).toEqual([
      "60: down",
      "300: down",
      "359: down",
      "360: up",
    ]);

    const troubles: number[] = [];

    await createTestPerk(perk).attack({
      act: async (app) => {
        await app.customer("ada").buy("premium", { at: "web" });
        await app.advance("7h");
        troubles.push(app.troubles.length);
      },
      check: () => {},
    });

    expect(troubles.slice(0, -1)).toEqual([0, 0, 0]);
    expect(troubles.at(-1)).toBeGreaterThan(3);
  });

  test("a renewal and an end are webhooks, too, on their own day", async () => {
    const { attacks } = await createTestPerk(perk).attack({
      act: async (app) => {
        await app.customer("ada").buy("premium", { at: "web" });
        await app.advance("31d");
      },
      check: () => {},
    });

    expect(attacks).toBe(6);

    const days: number[] = [];

    const app = createTestPerk(perk, {
      changed: async () => {
        days.push((await app.now()).getTime() / 86_400_000 - start);
      },
    });

    const start = (await app.now()).getTime() / 86_400_000;
    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web", trial: "7d" });
    await ada.subscription.cancel();
    await app.advance("20d");

    expect(days.map(Math.floor)).toEqual([0, 7]);
  });

  test("a renewal during an outage comes on its day, and the shop is back on time", async () => {
    const plays: { heard: number; status: string }[] = [];
    const { heard, counted } = createCounted();

    await createTestPerk(counted).attack({
      act: async (app) => {
        heard.length = 0;

        const ada = app.customer("ada");

        await ada.buy("premium", { at: "web" });
        await app.advance("718h");
        await ada.subscription.cancel();
        await ada.subscription.uncancel();
        await app.advance("4h");
        plays.push({ heard: heard.length, status: app.adapters.web.status });
      },
      check: async (app) => {
        expect((await app.customer("ada").check("allQuotes")).access).toBe(
          "granted",
        );
      },
    });

    expect(plays[0]).toEqual({ heard: 4, status: "up" });
    expect(plays).toContainEqual({ heard: 4, status: "down" });
  });

  test("renewals keep their hour while their shop is down", async () => {
    const plays: number[][] = [];
    const clock = { now: async () => new Date(0) };
    const times: Promise<Date>[] = [];

    const { counted } = createCounted(() => {
      times.push(clock.now());
    });

    await createTestPerk(counted).attack({
      act: async (app) => {
        const start = await app.now();

        clock.now = app.now;
        times.length = 0;
        await app.customer("ada").buy("premium", { at: "web", every: "2h" });
        await app.advance("8h");

        const hours = (await Promise.all(times)).map(
          (time) => (time.getTime() - start.getTime()) / 3_600_000,
        );

        plays.push(hours);
      },
      check: () => {},
    });

    expect(plays[0]).toEqual([0, 3, 5, 7]);
    expect(plays).toHaveLength(13);
    expect(plays.filter((hours) => hours.length === 4)).toEqual(
      Array.from({ length: 5 }, () => [0, 3, 5, 7]),
    );
  });
});

test("a shop whose webhooks come twice is heard twice, each time", async () => {
  const { heard, counted } = createCounted();
  const app = createTestPerk(counted);

  app.adapters.web.webhooks = "come twice";
  await app.customer("ada").buy("premium", { at: "web" });

  expect(heard).toHaveLength(2);
  expect(app.getStory()).toEqual(["premium opened"]);
});

test("a webhook that your server refuses fails the test, and says so", async () => {
  const { counted } = createCounted(() => {
    throw new Error("This is no webhook of ours.");
  });

  const say = vi.spyOn(console, "error").mockImplementation(() => {});

  await expect(
    createTestPerk(counted).customer("ada").buy("premium", { at: "web" }),
  ).rejects.toThrow("The webhook of web was answered with 503.");
  expect(say).toHaveBeenCalledOnce();
  say.mockRestore();
});
