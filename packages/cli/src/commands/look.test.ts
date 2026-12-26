import { describe, expect, test, vi } from "vitest";

import { openApp } from "src/utils/openApp.fixture";

describe("perk look", () => {
  test("every shop is asked now, and the worker, too", async () => {
    const { perk, run, looks } = openApp();
    const read = vi.fn(perk.options.adapters.web.read);

    const config = {
      perk: perk.with({
        adapters: { web: { ...perk.options.adapters.web, read } },
      }),
    };

    await run("why ada", config);
    expect(read).toHaveBeenCalledTimes(1);
    await run("look ada", config);
    await run("why ada", config);
    expect(read).toHaveBeenCalledTimes(2);

    const { code, said } = await run("look ada", config);

    expect(code).toBe(0);
    expect(read).toHaveBeenCalledTimes(3);
    expect(said).toContain("Your worker has the order to look, too");
    expect(said).toContain("Nobody knows a purchase");
    expect(looks).toEqual([
      { type: "user", id: "ada" },
      { type: "user", id: "ada" },
    ]);
  });

  test("a shop that is down is told, and what it said before stays", async () => {
    const { perk, run } = openApp();
    const shop = { isDown: false };
    const { web } = perk.options.adapters;

    const config = {
      perk: perk.with({
        adapters: {
          web: {
            ...web,
            read: async (owner, now) => {
              if (shop.isDown) {
                throw new Error("down");
              }

              return web.read(owner, now);
            },
          },
        },
      }),
    };

    expect((await run("look ada", config)).code).toBe(0);
    shop.isDown = true;
    expect((await run("look bob", config)).said).not.toContain(
      "What it said before",
    );

    const { code, said } = await run("look ada", config);

    expect(code).toBe(1);
    expect(said).toContain("web does not answer now.");
    expect(said).toContain("allQuotes  nobody knows");
  });

  test("one at a time", async () => {
    expect((await openApp().run("look ada bob")).code).toBe(2);
  });
});
