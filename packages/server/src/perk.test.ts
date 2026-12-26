import { Perk } from "@priemskiyyy/perk";
import { http, remembered } from "@priemskiyyy/perk-http";
import type { Duration } from "@priemskiyyy/relay";
import { describe, expect, onTestFinished, test, vi } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { perk as server, schema } from "src/shop.fixture";

const start = () => {
  const { perk, customer, advance, now } = createTestPerk(server);
  const disk: { text: string | null } = { text: null };

  const phone = { user: "ada", isOnline: true, now: 0, comeToFront: () => {} };

  const open = async () => {
    phone.now = (await now()).getTime();

    const app = new Perk({
      schema,
      now: () => phone.now,
      adapter: http({
        watch: (invalidate) => {
          phone.comeToFront = invalidate;

          return () => {};
        },
        identify: (id: string | null) => {
          phone.user = id ?? "nobody";
        },
        request: remembered({
          now: () => phone.now,
          storage: {
            read: () => disk.text,
            write: (text) => {
              disk.text = text;
            },
          },
          request: async ({ mode }) => {
            if (!phone.isOnline) {
              throw new Error("There is no internet.");
            }

            const snapshot = await perk
              .for({ type: "user", id: phone.user })
              .snapshot({ mode });

            return JSON.parse(JSON.stringify(snapshot));
          },
        }),
      }),
    });

    onTestFinished(() => {
      app.dispose();
    });

    return app;
  };

  return {
    phone,
    open,
    ada: customer("ada"),
    advance: async (time: Duration) => {
      await advance(time);
      phone.now = (await now()).getTime();
    },
  };
};

const show = (app: Perk<typeof schema>) => [
  app.entitlement("allQuotes").get(),
  app.limit("widgets").get(),
];

describe("the Perk of your app", () => {
  test("she pays on the web, and the phone knows it after one refresh", async () => {
    const { open, ada } = start();
    const app = await open();

    await app.start();
    expect(show(app)).toEqual(["denied", 1]);

    await ada.buy("premium", { at: "web" });
    await app.refresh();
    expect(show(app)).toEqual(["granted", 5]);
  });

  test("an unlimited limit comes through, too", async () => {
    const { open, ada } = start();
    const app = await open();

    await ada.buy("studio", { at: "web" });
    await app.start();

    expect(show(app)).toEqual(["granted", "unlimited"]);
  });

  test("no internet at the start: in while it is paid, and then nobody knows", async () => {
    const { open, ada, phone, advance } = start();
    const first = await open();

    await ada.buy("premium", { at: "web" });
    await first.start();
    await first.refresh();
    first.dispose();

    phone.isOnline = false;
    await advance("20d");

    const second = await open();

    await second.start();
    expect(show(second)).toEqual(["granted", 5]);
    expect(second.status.get()).toMatchObject({
      evidence: { source: "cache" },
    });
    second.dispose();

    await advance("12d");

    const third = await open();

    await expect(third.start()).rejects.toThrow();
    expect(show(third)[0]).toBe("unknown");
  });

  test("the end comes while she reads without internet: that is no yes for ever", async () => {
    const { open, ada, phone, advance } = start();
    const app = await open();

    await ada.buy("premium", { at: "web", every: "1d" });
    await ada.subscription.cancel();
    await app.start();
    await app.refresh();
    expect(show(app)[0]).toBe("granted");

    phone.isOnline = false;
    await advance("3d");
    phone.comeToFront();
    await vi.waitFor(() => expect(show(app)[0]).toBe("unknown"));

    phone.isOnline = true;
    await app.refresh();
    expect(show(app)[0]).toBe("denied");
  });

  test("bob signs in on the phone of ada without internet, and does not get hers", async () => {
    const { open, ada, phone } = start();
    const app = await open();

    await ada.buy("premium", { at: "web" });
    await app.start();
    await app.refresh();

    phone.isOnline = false;
    await expect(app.identity("bob")).rejects.toThrow();

    expect(show(app)[0]).toBe("unknown");
  });
});
