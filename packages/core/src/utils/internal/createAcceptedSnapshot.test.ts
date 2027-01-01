import { expect, test, vi } from "vitest";

import type { AdapterEntitlement } from "src/types/AdapterEntitlement";
import type { AdapterEvidence } from "src/types/AdapterEvidence";
import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import { createAcceptedSnapshot } from "src/utils/internal/createAcceptedSnapshot";

const identity = { id: "user_1", key: "user_1" };

const evidence = {
  source: "network",
  issuedAt: 1,
  revalidatedAt: 2,
  integrity: "verified",
} satisfies AdapterSnapshot["evidence"];

test("each requested key is decided once, and the result is a frozen copy stamped with when Perk observed it", () => {
  const entitlement = vi.fn(
    (key: string): AdapterEntitlement<{ key: string }> => ({
      access: key === "premium" ? "granted" : "denied",
      native: { key },
      recheckAt: null,
    }),
  );

  const snapshot: AdapterSnapshot<{ raw: true }, { key: string }> = {
    identity,
    native: { raw: true },
    entitlement,
    evidence,
  };

  const accepted = createAcceptedSnapshot(
    snapshot,
    ["premium", "exports"],
    10,
    null,
  );

  expect(entitlement.mock.calls).toEqual([["premium"], ["exports"]]);
  expect(accepted).toEqual({
    identity,
    entitlements: new Map([
      [
        "premium",
        {
          access: "granted",
          native: { key: "premium" },
          recheckAt: null,
          limit: null,
          overdueSince: null,
        },
      ],
      [
        "exports",
        {
          access: "denied",
          native: { key: "exports" },
          recheckAt: null,
          limit: null,
          overdueSince: null,
        },
      ],
    ]),
    native: { raw: true },
    evidence: { ...evidence, observedAt: 10 },
  });
  expect(Object.isFrozen(accepted.identity)).toBe(true);
  expect(Object.isFrozen(accepted.evidence)).toBe(true);
  expect(Object.isFrozen(accepted.entitlements.get("premium"))).toBe(true);
  expect(accepted.identity).not.toBe(identity);
});

test("a snapshot's entitlement is asked as a method, so a class can answer it", () => {
  class Snapshot {
    #granted = new Set(["premium"]);
    identity = { id: null, key: "anonymous-1" };
    native = null;
    evidence: AdapterEvidence = {
      source: "unknown",
      issuedAt: null,
      revalidatedAt: null,
      integrity: "unknown",
    };

    entitlement(key: string): AdapterEntitlement<null> {
      return {
        access: this.#granted.has(key) ? "granted" : "denied",
        native: null,
        recheckAt: null,
      };
    }
  }

  const accepted = createAcceptedSnapshot(new Snapshot(), ["premium"], 0, null);

  expect(accepted.entitlements.get("premium")?.access).toBe("granted");
});
