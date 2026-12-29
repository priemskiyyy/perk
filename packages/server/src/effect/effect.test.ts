import { Context, Effect, Exit } from "effect";
import { describe, expect, test } from "vitest";

import { effect } from "src/effect/effect";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";

class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}

const create = () => {
  const test = createTestPerk(perk);

  const { need, ask } = effect({
    perk: test.perk,
    owners: Effect.map(CurrentUser, ({ id }) => [{ type: "user", id }]),
  });

  const run = <TValue>(
    program: Effect.Effect<TValue, never, CurrentUser>,
    id = "ada",
  ) => Effect.runPromise(Effect.provideService(program, CurrentUser, { id }));

  return { ...test, need, ask, run };
};

describe("effect", () => {
  test("a no is an error with the plans that would help", async () => {
    const { need, run, customer } = create();

    const quotes = need("allQuotes").pipe(
      Effect.map(({ from }) => `by ${from?.plan}`),
      Effect.catchTag("NotIncluded", ({ plans }) =>
        Effect.succeed(`buy ${plans.join(" or ")}`),
      ),
      Effect.catchTag("AccessUnknown", () => Effect.succeed("later")),
    );

    expect(await run(quotes)).toBe("buy premium or studio");

    await customer("ada").buy("premium", { at: "web" });

    expect(await run(quotes)).toBe("by premium");
    expect(await run(quotes, "bob")).toBe("buy premium or studio");
  });

  test("a limit is counted, and only a limit can be reached", async () => {
    const { need, run, customer } = create();

    const add = (used: number) =>
      need("widgets", { used }).pipe(
        Effect.map(({ left }) => `${left} left`),
        Effect.catchTag("LimitReached", ({ limit, used: many, plans }) =>
          Effect.succeed(`${many} of ${limit}, or ${plans.join()}`),
        ),
        Effect.catchTag(["NotIncluded", "AccessUnknown"], () =>
          Effect.succeed("no"),
        ),
      );

    await customer("ada").buy("premium", { at: "web" });

    expect(await run(add(3))).toBe("2 left");
    expect(await run(add(5))).toBe("5 of 5, or studio");
  });

  test("without a count, a limit lets nobody in, and that is a defect", async () => {
    const { need } = create();

    const asked = [
      // @ts-expect-error -- a column that is not there counts nothing.
      need("widgets", { used: null }),
      // @ts-expect-error -- without its count, a limit does not compile.
      need("widgets"),
    ];

    for (const one of asked) {
      const exit = await Effect.runPromiseExit(
        Effect.provideService(one, CurrentUser, { id: "ada" }),
      );

      expect(Exit.hasDies(exit)).toBe(true);
    }
  });

  test("an outage is no no", async () => {
    const { need, run, adapters } = create();

    adapters.web.status = "down";
    adapters.phone.status = "down";

    const quotes = need("allQuotes").pipe(
      Effect.as("yes"),
      Effect.catchTag("AccessUnknown", ({ feature }) =>
        Effect.succeed(`nobody knows about ${feature}`),
      ),
      Effect.catchTag("NotIncluded", () => Effect.succeed("no")),
    );

    expect(await run(quotes)).toBe("nobody knows about allQuotes");
  });

  test("everything else is one word away", async () => {
    const { ask, run, customer } = create();

    await customer("ada").buy("premium", { at: "web" });

    expect(await run(ask((ada) => ada.owns("premium")))).toMatchObject({
      status: "yes",
    });
  });

  test("a database that fails is a defect, and no reason", async () => {
    const { perk: server } = create();

    const { need } = effect({
      perk: server.with({
        store: {
          ...server.options.store,
          get: async () => {
            throw new Error("The database is down.");
          },
        },
      }),
      owners: Effect.succeed([{ type: "user", id: "ada" }]),
    });

    const exit = await Effect.runPromiseExit(need("allQuotes"));

    expect(Exit.hasDies(exit)).toBe(true);
    expect(Exit.hasFails(exit)).toBe(false);
  });
});
