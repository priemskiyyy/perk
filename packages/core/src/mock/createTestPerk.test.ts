import { expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { createTestPerk } from "src/mock/createTestPerk";
import type { TestAccess } from "src/types/TestAccess";
import { entitlement } from "src/utils/entitlement";
import { limit } from "src/utils/limit";
import { Perk } from "src/utils/Perk";
import { PerkError } from "src/utils/PerkError";

const real = new Perk({
  adapter: createMockAdapter().adapter,
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
    albums: limit({ key: "max_albums" }),
  },
});

test("a test says by the names of the app who may what, and the rest is denied", async () => {
  const { perk } = createTestPerk(real, { exports: "granted", albums: 3 });

  await perk.start({ identity: "ada" });

  expect(perk.entitlement("exports").get()).toBe("granted");
  expect(perk.entitlement("premium").get()).toBe("denied");
  expect(perk.limit("albums").get()).toBe(3);
});

test("without a word nothing is granted, and the real Perk stays as it was", async () => {
  const { perk } = createTestPerk(real);

  await perk.start();

  expect(perk.entitlement("premium").get()).toBe("denied");
  expect(perk.limit("albums").get()).toBe(0);
  expect(real.status.get().state).toBe("idle");
});

test("what changes later reaches the open app", async () => {
  const { perk, change } = createTestPerk(real, { premium: "denied" });

  await perk.start();
  change({ premium: "granted", albums: "unlimited" });

  await expect.poll(() => perk.entitlement("premium").get()).toBe("granted");
  expect(perk.limit("albums").get()).toBe("unlimited");

  change({ albums: "unknown", premium: undefined });

  await expect.poll(() => perk.limit("albums").get()).toBe("unknown");
  expect(perk.entitlement("premium").get()).toBe("granted");

  change({ albums: 2 });

  await expect.poll(() => perk.limit("albums").get()).toBe(2);
});

test.each<[string]>([["gold"], ["toString"]])(
  "a name that the schema does not have throws, also without types: %s",
  (name) => {
    const untyped: Perk = real;
    const access: TestAccess = { [name]: "granted" };

    expect(() => createTestPerk(untyped, access)).toThrow(
      new PerkError({
        code: "INVALID_CONFIGURATION",
        message: `Perk has no entitlement or limit named "${name}".`,
      }),
    );
  },
);
