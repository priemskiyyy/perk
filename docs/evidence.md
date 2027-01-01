---
description: "What Perk knows about each accepted snapshot: source, issuedAt, revalidatedAt, integrity and observedAt, why a resolved read is not a revalidation, and how provider rechecks work."
---

# Evidence and rechecks

Every accepted snapshot carries evidence: what the adapter can prove about where the answer came from and how fresh it is. Missing knowledge stays `unknown` or `null`. An adapter never claims more than its provider says, and a refresh never upgrades evidence by itself.

## The fields

```ts
const status = perk.status.get();

if (status.state === "ready") {
  status.evidence;
  // { source, issuedAt, revalidatedAt, integrity, observedAt }
}
```

| Field           | Type                                                  | Meaning                                                                      |
| --------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------- |
| `source`        | `"cache" \| "network" \| "device" \| "unknown"`       | Where the provider says the answer came from; `unknown` unless it says       |
| `issuedAt`      | `number \| null`                                      | The provider's own timestamp for the snapshot, which may come from its cache |
| `revalidatedAt` | `number \| null`                                      | When a remote revalidation is proven; `null` when none is                    |
| `integrity`     | `"verified" \| "unverified" \| "failed" \| "unknown"` | The provider's verification verdict for the data                             |
| `observedAt`    | `number`                                              | When Perk accepted the snapshot, by its own clock                            |

Times are milliseconds since the epoch. Evidence is on `status.evidence` in the `ready` and `error` states. In `error`, it is the previous snapshot's evidence when that snapshot of the same subject still stands, and `null` when access is `unknown`. The other states carry none.

## Observed is not revalidated

`observedAt` is when Perk accepted the snapshot. It is not a freshness guarantee: an SDK can answer a read from a cache that is days old, and the promise resolves the same way.

`revalidatedAt` is set only when a remote revalidation is proven, never because a promise resolved. A direct request to the provider's API proves one. An SDK that may answer from its cache, and does not say when, does not. The two adapters today prove none:

| Adapter    | `source`  | `issuedAt`                 | `revalidatedAt` | `integrity`                             |
| ---------- | --------- | -------------------------- | --------------- | --------------------------------------- |
| RevenueCat | `unknown` | `customerInfo.requestDate` | `null`          | from Trusted Entitlements, when enabled |
| Adapty     | `unknown` | `null`                     | `null`          | `unknown`                               |

RevenueCat's SDK does not say when it served its cache, and Adapty's `getProfile()` falls back to its cache without saying so. Their READMEs describe the mapping in full: [RevenueCat](adapters/revenuecat.md), [Adapty](adapters/adapty.md).

`integrity` reports the verdict and never changes access. If you want a failed verification to matter, decide it in your code:

```ts
const status = perk.status.get();
const untrusted =
  status.state === "ready" && status.evidence.integrity === "failed";
```

## Showing freshness

Show what is proven, and label what is not:

```ts
import type { EntitlementEvidence } from "@priemskiyyy/perk";

const describeFreshness = (evidence: EntitlementEvidence) => {
  if (evidence.revalidatedAt !== null) {
    return `Checked with the provider at ${formatTime(evidence.revalidatedAt)}`;
  }

  if (evidence.issuedAt !== null) {
    return `Provider data from ${formatTime(evidence.issuedAt)}`;
  }

  return `Read at ${formatTime(evidence.observedAt)}, freshness unknown`;
};
```

## Rechecks

An adapter can attach a `recheckAt` to each decision: a time when the answer may change by itself, such as a subscription's expiry. RevenueCat's adapter uses an active entitlement's `expirationDateMillis`, and Adapty's an active access level's `expiresAt`.

Perk schedules one timer, 5 seconds after the earliest `recheckAt` still ahead of the snapshot's `observedAt`, and reads again when it fires. It waits that long because providers book a renewal around the expiry itself: RevenueCat answered a read in the same second with "not active", and had the renewal within two seconds. A recheck is an ordinary read:

- It never changes access by itself. The provider may have renewed the subscription, or granted a grace period: only its next answer decides.
- Every accepted snapshot replaces the timer, earlier or later.
- A switch and `dispose()` cancel it, and a failed switch leaves none behind.
- When the answer still brings no newer time, it is asked again after ever longer pauses, each as long as the time since the expiry: 10, 20, 40 seconds after it, and so on. That ends when the answer is newer, or granted without an end, and after an hour at the latest, which is 10 reads at most.
- A time that had already passed when Perk first saw it, `NaN` or `Infinity` schedules nothing, so a stale hint cannot loop.
- The timer does not keep a Node.js process alive, and a time further ahead than `setTimeout` can hold, about 24.8 days, reads at that limit and schedules again.

`perk.diagnostics.get().recheckAt` is the next recheck, or `null`; see [Diagnostics](diagnostics.md).

## The clock

`observedAt` and the recheck delay come from the Perk's `now` option, which defaults to `Date.now`. Adapters receive the same clock for the times they stamp themselves. In tests, pass a fixed clock for deterministic evidence:

```ts
const perk = new Perk({ adapter, schema, now: () => 1_000 });
```

See [Testing](testing.md#rechecks-and-the-clock).
