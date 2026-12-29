import { describe, expect, test } from "vitest";

import { openApp } from "src/utils/openApp.fixture";

describe("perk play", () => {
  test("she buys, her card is declined, she is locked out, and comes back", async () => {
    const { run, webhooks } = openApp();
    const { said } = await run("play ada buy studio");

    expect(said).toContain("studio is open: they pay (web), renews on");
    expect(said).toContain(
      "Your server took the webhook. If nothing changes there, its worker does not run.",
    );
    expect((await run("play ada payment.fail")).said).toContain(
      "but the last payment failed",
    );
    expect((await run("play ada payment.giveUp")).said).toContain(
      "studio is over (web): their card was declined",
    );
    expect((await run("play ada payment.succeed")).said).toContain(
      "studio is open",
    );
    expect(webhooks).toEqual(
      Array.from({ length: 4 }, () => "/perk/webhooks/web"),
    );
  });

  test("a team buys, and its people are in", async () => {
    const { run } = openApp();

    const { said } = await run("play team:1 buy studio --at web --json");

    expect(JSON.parse(said)).toMatchObject({
      owner: { type: "team", id: "1" },
    });
    expect((await run("why ada team:1")).said).toContain("studio is open");
    expect((await run("why ada")).said).toContain("Nobody knows");
  });

  test.each([
    ["subscription.cancel", "closes on"],
    ["payment.refund", "got their money back"],
    ["subscription.pause", "they paused it"],
    ["subscription.switchTo studio", "studio is open"],
    ["subscription.transferTo bob", "Nobody knows a purchase"],
  ])("`perk play ada %s`", async (words, message) => {
    const { run } = openApp();

    await run("play ada buy premium --at web");

    const { code, said } = await run(`play ada ${words}`);

    expect(code).toBe(0);
    expect(said).toContain(message);
  });

  test("bob has what she gave him, and a team can have it, too", async () => {
    const { run } = openApp();

    await run("play ada buy premium --at phone");
    await run("play ada subscription.transferTo team:1");

    expect((await run("why team:1")).said).toContain("premium is open");
    expect((await run("why ada")).said).toContain("Nobody knows");
  });

  test("without a word about it she pays with real money, for herself", async () => {
    const { said } = await openApp().run("play ada buy studio --json");
    const { explained }: { explained: string[] } = JSON.parse(said);

    expect(explained).toEqual([
      expect.stringMatching(
        /^studio is open: they pay \(web\), renews on [\d-]+$/,
      ),
    ]);
  });

  test("two purchases: only the one at the named shop is over", async () => {
    const { run } = openApp();

    await run("play ada buy premium --at web");
    await run("play ada buy premium --at phone");

    const { said } = await run("play ada payment.refund --at web");

    expect(said).toContain("they got their money back");
    expect((await run("why ada")).said).toContain("premium is open");
    expect((await run("why ada")).said).toContain("(phone)");
  });

  test("two plans at one shop: only the named one is over", async () => {
    const { run } = openApp();

    await run("play ada buy premium --at web");
    await run("play ada buy studio --at web");

    expect((await run("play ada payment.refund")).complained).toContain(
      "ada has bought premium at web and studio at web. Say which",
    );

    await run("play ada payment.refund --of studio");

    const { said } = await run("why ada");

    expect(said).toContain("premium is open");
    expect(said).toContain("studio is over");
  });

  test.each([
    ["--trial 7d", "a free trial"],
    ["--for-ever", "without an end that we know"],
    ["--family", "somebody in their family pays"],
    ["--test", "with test money"],
    ["--every 365d", "they pay"],
    ["--every 1.5h", "they pay"],
  ])("she buys with %s", async (words, message) => {
    const { said } = await openApp().run(`play ada buy studio ${words}`);

    expect(said).toContain(message);
  });

  test.each([
    ["play ada", "Write: perk play"],
    ["play ada buy studio web", "Write: perk play"],
    ["play ada explode", '"explode" cannot happen here'],
    ["play ada toString", '"toString" cannot happen here'],
    ["play ada buy", "Name a plan."],
    ["play ada buy gold", 'There is no plan "gold"'],
    ["play ada buy premium", "Say where: --at phone"],
    ["play ada buy studio --at phone", "phone does not sell studio"],
    ["play ada buy studio --at kiosk", "kiosk does not sell studio"],
    ["play ada buy studio --every month", "is no time"],
    ["play ada buy studio --trial 1w", "is no time"],
    ["play ada buy studio --every 1d --for-ever", "Either --every or"],
    ["play ada payment.fail", "has bought nothing"],
    ["play ada payment.fail --of premium", "has bought no premium"],
    ["play ada payment.fail --of gold", 'There is no plan "gold"'],
    ["play ada payment.fail web", "write --at web"],
    ["play ada buy premium --at web --of studio", "--of is not for buy."],
    ["play ada payment.fail --trial 7d", "--trial is not for payment.fail."],
    ["play ada payment.fail --test", "--test is not for payment.fail."],
    ["play ada subscription.transferTo", "Say to whom."],
  ])("`perk %s` does nothing", async (line, message) => {
    const { run, webhooks } = openApp();
    const { code, complained } = await run(line);

    expect(code).toBe(2);
    expect(complained).toContain(message);
    expect(webhooks).toEqual([]);
  });

  test("without a playground nothing can happen", async () => {
    const { code, complained } = await openApp().run("play ada buy studio", {
      playground: null,
    });

    expect(code).toBe(2);
    expect(complained).toContain("There is no playground");
  });
});
