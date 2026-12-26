import { EventEmitter, once } from "node:events";
import { describe, expect, test } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";

describe("the order of changes", () => {
  test("two at once about one owner are heard one after the other", async () => {
    const steps: string[] = [];

    const app = createTestPerk(perk, {
      changed: async ({ plan }) => {
        steps.push(`${plan} begins`);
        await app.customer("ada").state();
        steps.push(`${plan} ends`);
      },
    });

    await app.customer("ada").buy("studio", { at: "web" });

    expect(steps).toHaveLength(4);
    expect(steps[1]).toBe(steps[0]?.replace("begins", "ends"));
    expect(steps[3]).toBe(steps[2]?.replace("begins", "ends"));
  });

  test("one owner does not wait for the letters of another one", async () => {
    const letters = new EventEmitter();
    const both = once(letters, "both");
    const begun = new Set<string>();
    const heard: string[] = [];

    const app = createTestPerk(perk, {
      changed: async ({ owner }) => {
        begun.add(owner.id);

        if (begun.size === 2) {
          letters.emit("both");
        }

        await both;
        heard.push(owner.id);
      },
    });

    app.adapters.web.webhooks = "get lost";

    for (const name of ["ada", "bob"]) {
      await app.customer(name).buy("premium", { at: "web" });
      await app.jobs.look({ type: "user", id: name });
    }

    await app.run();

    expect(heard.sort()).toEqual(["ada", "bob"]);
  });

  test("one that failed comes later, and Perk knows how it is by then", async () => {
    const heard: string[] = [];
    const mail = { isDown: true };

    const app = createTestPerk(perk, {
      changed: async ({ kind, plan }) => {
        if (kind === "opened" && mail.isDown) {
          throw new Error("The mail service is down.");
        }

        const { plans } = await app.customer("ada").state();
        const isOpen = plans.some((open) => open.plan === plan);

        heard.push(`${kind}, and it is ${isOpen ? "open" : "closed"}`);
      },
    });

    const ada = app.customer("ada");

    await ada.buy("premium", { at: "web" });
    await ada.payment.refund();
    mail.isDown = false;
    await app.advance("1h");

    expect(heard).toEqual([
      "closed, and it is closed",
      "opened, and it is closed",
    ]);
  });
});
