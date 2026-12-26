import { describe, expect, onTestFinished, test, vi } from "vitest";

import { openApp } from "src/utils/openApp.fixture";

describe("perk gift", () => {
  test("she has it at once, and `changed` hears of it", async () => {
    const { run, looks } = openApp();
    const { code, said } = await run("gift ada premium --until 2999-01-31");

    expect(code).toBe(0);
    expect(said).toContain("closes on 2999-01-31");
    expect(said).toContain("allQuotes  yes, by premium");
    expect(looks).toEqual([{ type: "user", id: "ada" }]);
  });

  test("for ever, and taken back", async () => {
    const { run } = openApp();

    expect((await run("gift team:1 studio --for-ever")).said).toContain(
      "unlimited, by studio",
    );
    expect((await run("gift team:1 studio --revoke")).said).toContain(
      "1, for everybody",
    );
  });

  test("without `jobs` it says when `changed` hears of it", async () => {
    const { said } = await openApp().run("gift ada premium --for-ever", {
      jobs: undefined,
    });

    expect(said).toContain("within a day");
  });

  test("a day that begins this moment is over already", async () => {
    vi.useFakeTimers({ now: Date.UTC(2027, 0, 31), toFake: ["Date"] });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const { run } = openApp();
    const today = await run("gift ada premium --until 2027-01-31");
    const tomorrow = await run("gift ada premium --until 2027-02-01");

    expect(today.complained).toContain("2027-01-31 is over already.");
    expect(tomorrow.code).toBe(0);
  });

  test.each([
    ["gift ada premium", "Write: perk gift"],
    ["gift ada premium --for-ever --revoke", "Write: perk gift"],
    ["gift ada premium bob --for-ever", "Write: perk gift"],
    ["gift ada gold --for-ever", "There are: premium, studio."],
    ["gift ada free --for-ever", 'There is no plan "free"'],
    ["gift ada --for-ever", "Name a plan."],
    ["gift ada premium --until tomorrow", "is no day"],
    ["gift ada premium --until 2999-13-01", "is no day"],
    ["gift ada premium --until 2999-02-31", "is no day"],
    ["gift ada premium --until 2999", "is no day"],
    ["gift ada premium --until 2999-01", "is no day"],
    ["gift ada premium --until 2999-01-31T10:00", "is no day"],
    ["gift ada premium --until 2020-01-01", "is over already"],
    ["gift user:ada premium --for-ever", "Write ada, or user:user:ada."],
  ])("`perk %s` gives nothing", async (line, message) => {
    const { run, looks } = openApp();
    const { code, complained } = await run(line);

    expect(code).toBe(2);
    expect(complained).toContain(message);
    expect(looks).toEqual([]);
    expect((await run("why ada")).said).toContain("Nobody knows");
  });
});
