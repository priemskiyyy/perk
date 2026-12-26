---
description: "How Perk binds access to one subject: starting with an identity, switching users and the anonymous subject, supersession, failed switches, IDENTITY_MISMATCH and recovery."
---

# Identity

An access decision belongs to one subject: the user, or the anonymous device user, that the provider answered for. Perk guarantees that one subject's access is never shown for another, even when users switch quickly, reads are slow, or the SDK is switched without Perk.

## Subjects

A snapshot names its subject with an `AdapterIdentity`:

| Field | Meaning                                                                                                    |
| ----- | ---------------------------------------------------------------------------------------------------------- |
| `id`  | Your application's user id, or `null` for the provider's anonymous subject                                 |
| `key` | The provider's opaque key for that exact subject, such as a RevenueCat App User ID or an Adapty profile id |

Two anonymous subjects never share a key. When a device signs out and a new anonymous user appears, its key is new, and Perk treats it as another subject. Only when your own backend gives the same answer to everybody who is signed out, one key such as `anonymous` is enough.

## Starting with an identity

```ts
await perk.start({ identity: user?.id ?? null });
```

With an identity, an adapter that manages the subject switches the provider to it before the first read, and the first read must prove it. Without one, Perk binds to whatever subject the provider already has, and from then on to the exact subject key the first read proved.

An adapter that cannot choose the subject, such as one bound to a server request, only checks: the first read must come back for the requested id, or the start fails with `IDENTITY_MISMATCH`.

## Switching subjects

```ts
await perk.identity("user_42");
await perk.identity(null);
```

`identity(id)` makes a user id, or `null` for the anonymous subject, the provider's current subject. In order:

1. Every entitlement becomes `unknown`, the native records and the raw snapshot become `null`, the evidence and the recheck are cleared, and the status becomes `loading` with operation `identity`. Listeners hear about it before the provider is called.
2. Every read of the previous subject is superseded: its promise rejects with `SUPERSEDED`, and its answer is never published.
3. The provider is called once any call still in flight has settled. Perk never switches the provider while a read is running.
4. One read follows, and it must prove the new subject. The promise resolves when that snapshot is accepted.

Asking for the subject Perk is already bound to does nothing: no provider call, no clearing, no read. So when somebody signs in again after their session ended, call `perk.refresh()` as well. Asking twice for the same pending switch shares one provider call and one promise.

### The latest switch wins

Users switch faster than providers answer. When a sign-in replaces another sign-in, only the latest request reaches the provider:

```ts
const toB = perk.identity("user_b");
const toC = perk.identity("user_c");

await toC;
await toB.catch(() => {}); // rejected with SUPERSEDED
```

A switch that was still waiting when a newer one arrived never reaches the provider. A switch already running is left to settle, and its result is discarded. Only the newest subject's snapshot is ever published.

### Anonymous subjects

`null` asks for the provider's anonymous subject. Asking for it while already anonymous creates no second anonymous subject: the adapter contract requires it. The RevenueCat adapter skips `logOut` for an anonymous user, which RevenueCat rejects, and the Adapty adapter skips `logout` for an anonymous profile, which would create a new one.

If your provider project never uses anonymous users, never switch to `null`: switch between user ids directly.

## Wiring it to sign-in

Switch where your authentication state changes, not in render:

```ts
import { PerkError } from "@priemskiyyy/perk";

auth.onChange((user) => {
  perk.identity(user?.id ?? null).catch((error: unknown) => {
    if (error instanceof PerkError && error.code === "SUPERSEDED") {
      return;
    }

    reportError(error);
  });
});
```

`SUPERSEDED` only says a newer switch took over, so it is safe to ignore. `identity` rejects with `NOT_STARTED` before `start()`: start the Perk first, with the user you already know.

## When a switch fails

A switch that throws fails with `IDENTITY_FAILED`, and one that does not answer in time with `TIMEOUT`. Access stays `unknown`, the status is `error` with no evidence, and the previous subject is never restored: showing the previous user's access for the user who asked to switch would be the bug Perk exists to prevent. Reads that were queued behind the switch fail with it. A switch that did not answer in time keeps the SDK busy until it settles: another one waits for it, for `timeout` milliseconds at most, and never runs beside it.

Retry the switch with `perk.identity(id)`, or with `perk.start()`, which retries the switch Perk was last asked for before it reads.

## Subjects switched outside Perk

Once Perk manages an SDK, change users only with `perk.identity()`. Purchases, restores and paywalls may still be called on the SDK directly.

When the SDK is switched without Perk, for example by calling `Purchases.logIn` directly, the next read comes back for a subject Perk is not bound to. Perk rejects it with `IDENTITY_MISMATCH`: every entitlement becomes `unknown`, the snapshot and the recheck are cleared, and the status is `error` with no evidence. The RevenueCat adapter also fails a read with `IDENTITY_MISMATCH` when the App User ID changes while the read runs, instead of labelling one user's entitlements with another user's id.

To recover, tell Perk which subject you mean:

```ts
await perk.identity(user?.id ?? null);
```

After a mismatch, asking for the subject Perk was bound to switches the provider back to it, so this works for the previous user too. With an adapter that manages identity, `perk.start()` does the same for the bound subject; with one that cannot switch, it reads again.

## Adapters that cannot switch

An adapter without an identity method, such as one bound to a server request, has a fixed subject: `perk.identity()` rejects with `UNSUPPORTED` and access is kept. Create one Perk per subject instead. See [Server](server.md).
