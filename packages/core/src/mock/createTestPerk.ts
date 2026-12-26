import { createMockAdapter } from "src/mock/createMockAdapter";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { TestAccess } from "src/types/TestAccess";
import type { TestPerk } from "src/types/TestPerk";
import { Perk } from "src/utils/Perk";
import { PerkError } from "src/utils/PerkError";

const getProviderKey = (schema: EntitlementSchema, name: string) => {
  const definition = Object.hasOwn(schema, name) ? schema[name] : undefined;

  if (definition === undefined) {
    throw new PerkError({
      code: "INVALID_CONFIGURATION",
      message: `Perk has no entitlement or limit named "${name}".`,
    });
  }

  return definition.key ?? name;
};

/**
 * Your own Perk with the mock provider behind it, for the tests of your
 * components. It has the type of yours, so it fits where yours is registered,
 * and a test says who may what by the names of your schema. What it does not
 * name is denied.
 *
 * Only `native` and `snapshot` are the mock's and not your provider's. Test
 * what reads those with your own adapter, over a fake of its SDK.
 *
 * @example
 * ```tsx
 * const { perk, change } = createTestPerk(app, { premium: "granted", albums: 3 });
 *
 * await perk.start({ identity: "ada" });
 * render(<PerkProvider perk={perk}><Albums /></PerkProvider>);
 *
 * await act(async () => change({ premium: "denied" }));
 * ```
 */
export function createTestPerk<
  TSchema extends EntitlementSchema,
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
>(
  perk: Perk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>,
  access?: TestAccess<TSchema>,
): TestPerk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>;

export function createTestPerk(
  { schema }: { schema: EntitlementSchema },
  access: TestAccess = {},
): object {
  const provider = createMockAdapter();

  const decide = (decisions: TestAccess) => {
    for (const [name, decision] of Object.entries(decisions)) {
      if (decision === undefined) {
        continue;
      }

      const key = getProviderKey(schema, name);

      if (typeof decision === "number" || decision === "unlimited") {
        provider.entitlements.delete(key);
        provider.limits.set(key, decision);
      } else {
        provider.entitlements.set(key, decision);
      }
    }
  };

  decide(access);

  return {
    perk: new Perk({ adapter: provider.adapter, schema }),
    provider,
    change: (decisions: TestAccess) => {
      decide(decisions);
      provider.update();
    },
  };
}
