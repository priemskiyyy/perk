---
description: "How to write a Perk adapter for a custom backend or another provider: the open, read, identity and dispose contract, honest evidence, what an adapter never does, and the conformance suite."
---

# Writing an adapter

An adapter translates one entitlement authority into Perk's contract. It reads whole-subject snapshots, switches the subject when the provider can, and reports that something changed. The core owns everything else: ordering, coalescing, deadlines, identity safety and publication.

## The contract

```ts
import { createEntitlementAdapter } from "@priemskiyyy/perk";
import type { AdapterSnapshot } from "@priemskiyyy/perk";

export const backend = ({ api }: { api: Api }) =>
  createEntitlementAdapter<Api, EntitlementsResponse, null>({
    name: "backend",
    open: ({ invalidate, now }) => {
      const stop = api.onEntitlementsChanged(invalidate);

      return {
        native: api,
        read: async ({
          signal,
        }): Promise<AdapterSnapshot<EntitlementsResponse, null>> => {
          const response = await api.entitlements({ signal });
          const decisions = new Map(Object.entries(response.entitlements));

          return {
            identity: { id: response.subject, key: response.subject },
            native: response,
            entitlement: (key) => ({
              access: decisions.get(key) === true ? "granted" : "denied",
              native: null,
              recheckAt: null,
            }),
            evidence: {
              source: "network",
              issuedAt: null,
              revalidatedAt: now(),
              integrity: "unknown",
            },
          };
        },
        dispose: stop,
      };
    },
  });
```

- `open` runs when Perk starts, and receives the provider keys the schema declares, `invalidate`, and `now`, Perk's clock. Creating the adapter must touch nothing.
- `read` returns one snapshot of one subject. `entitlement(key)` must answer for any key: `denied` when a complete provider answer does not grant it, `unknown` when the provider cannot tell. Look provider maps up by own keys only, through `new Map(Object.entries(...))` or `Object.hasOwn`, so a key such as `constructor` is never found on `Object.prototype`.
- `limits: true` beside `name` says that the provider knows amounts. Only then does a schema with [`limit()`](entitlements.md#limits) compile over the adapter, and a granted answer for a limit carries `limit`: a number, or `"unlimited"`. When the provider grants a limit without saying how many, answer `null`, and Perk reads `unknown`. Never invent an amount.
- `identity` makes a user id, or `null` for the anonymous subject, the provider's current subject. It must do nothing when that subject is already current: switching to anonymous twice must not create a second anonymous subject. Check `signal.aborted` after the last await before the call that changes the subject, and return when it is set, so a switch Perk has superseded, timed out or disposed never reaches the provider. Use the property, not `throwIfAborted()` or `reason`: React Native's AbortSignal has neither. Omit it when the adapter cannot choose the subject; `perk.identity()` then rejects with `UNSUPPORTED`.
- `identity.key` is the provider's opaque key for the exact subject, and `identity.id` the application's user id, or `null` when anonymous. The read after a switch proves the subject, so a switch returns nothing.
- `invalidate` only asks Perk to read again. Call it for every provider change, even when the callback carries data: a payload that does not say whose it is must never be published as a snapshot.
- `dispose` removes exactly what `open` added. Never deconfigure or sign out the provider.

## Evidence

Claim only what the provider proves. `source` is `unknown` unless the provider says where the data came from. `issuedAt` is the provider's own timestamp for the snapshot. `revalidatedAt` is set only when a remote revalidation is proven, never because a promise resolved: a direct request to the provider's API proves one, an SDK that may answer from its cache does not. Stamp it with the `now` that `open` received, never `Date.now()`, so an application's clock and its tests stay in charge. `integrity` reports the provider's verification verdict and never changes access.

## What an adapter never does

It never configures the SDK, never calls a purchase, restore, sync or paywall API, never computes access from expirations, trials or grace periods, and never branches on anything but the provider's own access decision. A `recheckAt` is a hint to read again at a time the answer may change by itself, never a revocation.

## Testing

Run the conformance suite over a fake of your SDK in `src/conformance.test.ts`:

```ts
import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

testEntitlementAdapter({
  name: "backend",
  identity: "fixed",
  create: () => {
    const fake = fakeApi();

    return {
      adapter: backend({ api: fake.api }),
      keys: ["premium"],
      provider: {
        update: fake.emitChange,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
```

Leave `provider` out when the provider reports no changes, such as a REST API: the two change-event checks are then skipped, and reported as skipped.

It checks what types cannot: a decision for every requested key in both read modes, real subject keys, times and amounts, a listener that disposal removes, and silence after disposal. For managed adapters it checks the switches, too: reads prove them, a repeated one does nothing, and each anonymous subject gets its own key. Add your own tests for the mapping, the evidence, and that no purchase API is ever called. Passing over a fake proves nothing about a device: say in the README what the tests ran against.
