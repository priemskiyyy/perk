import { describe, expect, test } from "vitest";

import { createPerk, openApp } from "src/utils/openApp.fixture";

describe("perk", () => {
  test.each(["", "--help", "why --help"])(
    "`perk %s` shows every command",
    async (line) => {
      const { code, said } = await openApp().run(line);

      expect(code).toBe(0);

      for (const name of ["why", "look", "gift", "check", "play"]) {
        expect(said).toContain(`perk ${name}`);
      }
    },
  );

  test("a config without jobs and without a playground is fine", async () => {
    const config = { jobs: undefined, playground: undefined };

    expect((await openApp().run("why ada", config)).code).toBe(0);
  });

  test("a command that is not there", async () => {
    const { code, complained } = await openApp().run("pay ada");

    expect(code).toBe(2);
    expect(complained).toContain('no command "pay"');
  });

  test("a program gets its trouble as JSON, too", async () => {
    const { code, said, complained } = await openApp().run("why --json");

    expect(code).toBe(2);
    expect(complained).toBe("");
    expect(JSON.parse(said)).toEqual({
      error: "Write: perk why <owner> [team:<id> ...]",
    });
  });

  test.each([
    [{ perk: undefined }, "exports no `perk`"],
    [{ perk: { for: "ada" } }, "exports no `perk`"],
    [{ perk: { for: () => {}, options: {} } }, "exports no `perk`"],
    [{ perk: { with: () => {}, options: {} } }, "exports no `perk`"],
    [{ perk: { for: () => {}, with: () => {} } }, "exports no `perk`"],
    [{ jobs: {} }, "`jobs` in perk.config"],
    [{ playground: createPerk() }, "`playground` in perk.config"],
    [
      { playground: { customer: () => {}, perk: {} } },
      "`playground` in perk.config",
    ],
  ])("a config that is wrong: %o", async (config, message) => {
    const { code, complained } = await openApp().run("why ada", config);

    expect(code).toBe(2);
    expect(complained).toContain(message);
  });

  test("another config, wherever the flag stands", async () => {
    const { run, configs } = openApp();

    const answer = await run("why ada");

    expect(answer.code).toBe(0);
    expect(await run("--config perk.real.ts why ada")).toEqual(answer);
    expect(await run("why --config=perk.real.ts ada")).toEqual(answer);

    expect(configs).toEqual([null, "perk.real.ts", "perk.real.ts"]);
  });

  test.each([
    "why ada --config",
    "why ada --config=",
    "why ada --config --json",
    "check --config --loud",
  ])("%s says that a file is missing", async (line) => {
    const { run, configs } = openApp();
    const { code, said, complained } = await run(line);

    expect(code).toBe(2);
    expect(`${said}${complained}`).toContain("--config needs a file");
    expect(configs).toEqual([]);
  });

  test("an unknown flag is not swallowed", async () => {
    const { code, complained } = await openApp().run("why ada --loud");

    expect(code).toBe(2);
    expect(complained).toContain("--loud");
  });
});
