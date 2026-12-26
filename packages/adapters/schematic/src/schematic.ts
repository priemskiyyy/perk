import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterEntitlement,
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { SchematicAdapterOptions } from "src/types/SchematicAdapterOptions";
import type { SchematicCheck } from "src/types/SchematicCheck";
import { SCHEMATIC_CHECK_URL } from "src/utils/constants/api";
import { readChecks } from "src/utils/internal/readChecks";

const AFTER_RESET = 60_000;

type Checks = { readonly [flag: string]: SchematicCheck };

const getLimit = ({ entitlement, feature_allocation }: SchematicCheck) => {
  if (entitlement?.value_type === "unlimited") {
    return "unlimited";
  }

  return entitlement?.allocation ?? feature_allocation ?? null;
};

const getResetAt = ({
  entitlement,
  feature_usage_reset_at,
}: SchematicCheck) => {
  const at = Date.parse(
    entitlement?.metric_reset_at ?? feature_usage_reset_at ?? "",
  );

  return Number.isNaN(at) ? null : at + AFTER_RESET;
};

const getEntitlement = (
  check: SchematicCheck | undefined,
): AdapterEntitlement<SchematicCheck> => {
  if (check === undefined) {
    return { access: "unknown", native: null, recheckAt: null };
  }

  const { value, flag_id = null, error = null } = check;

  if (flag_id === null || error !== null) {
    return { access: "unknown", native: check, recheckAt: null };
  }

  return {
    access: value ? "granted" : "denied",
    native: check,
    recheckAt: getResetAt(check),
    limit: getLimit(check),
  };
};

const getAdapterSnapshot = (
  checks: readonly SchematicCheck[],
  {
    identity,
    revalidatedAt,
  }: { identity: AdapterIdentity; revalidatedAt: number },
): AdapterSnapshot<Checks, SchematicCheck> => {
  const byFlag = new Map(checks.map((check) => [check.flag, check]));

  return {
    identity,
    native: Object.fromEntries(byFlag),
    entitlement: (key) => getEntitlement(byFlag.get(key)),
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt,
      integrity: "unknown",
    },
  };
};

/**
 * Schematic as Perk's entitlement authority, over the API that its own client
 * asks. Schematic decides access. What it did not say is `unknown`, and so is
 * a flag it has not got. A limit is the allocation of a metered feature; once
 * it is used up, Schematic says no.
 *
 * Every read asks for the company and the user that `context` names, so an
 * answer can only belong to them. No event, usage or billing API is ever
 * called.
 *
 * @example
 * ```ts
 * const perk = new Perk({
 *   adapter: schematic({
 *     apiKey: SCHEMATIC_PUBLISHABLE_KEY,
 *     context: (id) => ({ company: { id: team.id }, user: { id: id ?? visitorId } }),
 *   }),
 *   schema: { premium: entitlement(), exports: limit() },
 * });
 *
 * await perk.start({ identity: user?.id ?? null });
 * ```
 */
export const schematic = ({
  apiKey,
  context,
  getContextSignature,
  watch,
  fetch = globalThis.fetch,
}: SchematicAdapterOptions): EntitlementAdapter<
  null,
  Checks,
  SchematicCheck
> & { readonly limits: true } => {
  if (apiKey === "") {
    throw new PerkError({
      code: "INVALID_CONFIGURATION",
      message: "Schematic needs a nonempty apiKey.",
    });
  }

  return createEntitlementAdapter({
    name: "schematic",
    limits: true,
    open: ({ invalidate, now }) => {
      let subject: string | null = null;

      return {
        native: null,
        read: async ({ signal }) => {
          const who = context(subject);
          const identity = { id: subject, key: JSON.stringify([subject, who]) };
          const signature = await getContextSignature?.(who, { signal });

          const response = await fetch(SCHEMATIC_CHECK_URL, {
            method: "POST",
            headers: {
              "content-type": "application/json;charset=UTF-8",
              "x-schematic-api-key": apiKey,
              ...(signature === undefined
                ? {}
                : { "x-schematic-context-sig": signature }),
            },
            body: JSON.stringify(who),
            signal,
          });

          return getAdapterSnapshot(await readChecks(response), {
            identity,
            revalidatedAt: now(),
          });
        },
        identity: async (id, { signal }) => {
          if (signal.aborted) {
            return;
          }

          subject = id;
        },
        dispose: watch === undefined ? () => {} : watch(() => invalidate()),
      };
    },
  });
};
