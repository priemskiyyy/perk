import { describe, expect, test } from "vitest";

import { openApp } from "src/utils/openApp.fixture";

describe("perk why", () => {
  test("nobody knows her, and what would open what", async () => {
    const { code, said } = await openApp().run("why ada");

    expect(code).toBe(0);
    expect(said.split("\n")).toEqual([
      'Nobody knows a purchase of "ada". Does the app use the same id there?',
      "",
      "allQuotes  no, and premium or studio would open it",
      "export     no, and studio would open it",
      "widgets    1, for everybody",
    ]);
  });

  test("the plan of her team counts when it is named", async () => {
    const { perk, run } = openApp();

    await perk
      .for({ type: "team", id: "1" })
      .gift.give("studio", { until: null });

    expect((await run("why ada")).said).toContain("export     no");

    const { said } = await run("why ada team:1");

    expect(said).toContain("studio is open: you gave it to them (gift)");
    expect(said).toContain("widgets    unlimited, by studio");
  });

  test("a name that only begins like a type of owner is a person", async () => {
    const { said } = await openApp().run("why userland --json");

    expect(JSON.parse(said)).toMatchObject({
      owner: { type: "user", id: "userland" },
    });
  });

  test("a person whose id begins like a type is written in full", async () => {
    const { run } = openApp();
    const { said } = await run("why user:user:ada --json");

    expect(JSON.parse(said)).toMatchObject({
      owner: { type: "user", id: "user:ada" },
    });
    expect((await run("why user:ada")).code).toBe(2);
  });

  test("it only reads, so a typing mistake is nobody in the table", async () => {
    const { perk, run } = openApp();
    const { store } = perk.options;

    expect((await run("why adda")).code).toBe(0);
    expect(await store.get("adda")).toBeNull();
  });

  test("a program reads the whole answer", async () => {
    const { said } = await openApp().run("why ada --json");

    expect(JSON.parse(said)).toMatchObject({
      owner: { type: "user", id: "ada" },
      explained: [expect.stringContaining("Nobody knows")],
      features: { widgets: { access: "granted", limit: 1 } },
      plans: [],
      missing: [],
    });
  });

  test("a shop that is down is something to look at, and no no", async () => {
    const { perk, run } = openApp();

    const { code, said } = await run("why ada", {
      perk: perk.with({
        onTrouble: () => {},
        adapters: {
          web: {
            ...perk.options.adapters.web,
            read: async () => {
              throw new Error("down");
            },
          },
        },
      }),
    });

    expect(code).toBe(1);
    expect(said).toContain("web did not answer");
    expect(said).toContain("allQuotes  nobody knows");
  });
});
