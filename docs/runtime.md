---
description: "The Perk runtime: constructor options, start, identity, refresh and dispose, the status object, how reads are ordered and coalesced, the per-call timeout and the injectable clock."
---

# The runtime

`new Perk(options)` creates the runtime for one entitlement authority: the adapter session, the subject it is bound to, the accepted snapshot and the status. Components and framework bindings only observe it.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";

export const perk = new Perk({
  adapter,
  schema: { premium: entitlement() },
  timeout: 5_000,
  now: () => Date.now(),
});
```

| Option    | Required | Meaning                                                                                                                                         |
| --------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `adapter` | yes      | The entitlement authority. See [Choose a provider](adapters.md)                                                                                 |
| `schema`  | yes      | The entitlements, by the names your code uses. See [Entitlements](entitlements.md)                                                              |
| `timeout` | no       | Milliseconds each provider call may take, or wait for the one before it, until it fails with `TIMEOUT`, from 1 to 2147483647. Defaults to 10000 |
| `now`     | no       | The clock behind `observedAt`, rechecks and the times adapters stamp. Defaults to `Date.now`                                                    |

Constructing a Perk validates the options and nothing else. It opens no session, registers no listener, reads nothing and starts no timer. Every entitlement is `unknown` until a snapshot is accepted.

## Lifecycle

```text
new Perk(...)                idle       every entitlement unknown
      │
  start({ identity? })       loading    session opened, subject switched, first read
      │
      ▼
    ready ◀──────────┐       refresh(), provider changes, rechecks
      │              │       each one reads again
      ├── identity(id) ──▶ loading (identity) ──▶ ready
      ▼              │
    error ───────────┘       the next successful read makes it ready again
      │
  dispose()                  disposed   session released, access unknown
```

| Method                | Returns         | What it does                                                                                                       |
| --------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `start({ identity })` | `Promise<void>` | Opens the adapter session and resolves once the first snapshot is accepted                                         |
| `identity(id)`        | `Promise<void>` | Switches the provider's subject to a user id, or to the anonymous subject with `null`. See [Identity](identity.md) |
| `refresh()`           | `Promise<void>` | Asks the adapter for its strongest revalidation and publishes the provider's decision                              |
| `dispose()`           | `void`          | Releases the session synchronously. Terminal                                                                       |

All four are bound to the instance, so `onPress={perk.refresh}` works.

### start

`start` opens the adapter session once. With `identity`, a user id or `null` for the anonymous subject, the provider switches to that subject before the first read. Without it, Perk binds to the subject the provider already has, and from then on to the exact subject the first read proved.

```ts
await perk.start({ identity: session?.user.id ?? null });
```

Calling `start` again is safe. It joins the start in progress, resolves at once when a snapshot is already accepted, and retries a failed one, switch included. It rejects with `INVALID_CONFIGURATION` when it asks for another subject than the one Perk started for: switch with `identity()` instead. Configure the provider SDK before `start`; the adapter never configures it.

### refresh

`refresh` reads again for the current subject, asking the adapter for the strongest revalidation it offers. What that means depends on the provider: RevenueCat's adapter invalidates the SDK's cache first, Adapty's reads like any other read. Whether the network was reached is on `status.evidence`, not implied by the promise.

A failed refresh rejects, keeps the subject's access and evidence, and moves the status to `error`. `refresh` and `identity` reject with `NOT_STARTED` before `start`.

### dispose

`dispose` is synchronous and idempotent. Every pending promise rejects with `DISPOSED`, every entitlement becomes `unknown`, the native values become `null`, the recheck is cancelled, and the adapter session is released. The provider SDK stays configured and signed in: Perk never signs out, logs out or deconfigures anything.

A disposed Perk stays disposed: `start`, `identity` and `refresh` reject with `DISPOSED`. Create a new one when you need one.

## One provider call at a time

Every command funnels into one queue, and the provider sees one Perk call at a time: a read never overlaps a switch, and two reads never overlap.

- A read requested while another runs waits and becomes the next read, together with every other request that arrived meanwhile. Ten change events during one slow read cost one extra read, not ten.
- A change reported during a read gets exactly one follow-up read, because the running read may predate the change.
- Concurrent `refresh()` calls, from the Perk or from any handle, share one read. A refresh is never satisfied by a weaker read already in flight: one stronger read follows it.
- A switch clears access at once, but reaches the provider only once the call in flight has settled. See [Identity](identity.md).

## Status

```ts
const status = perk.status.get();

perk.status.subscribe(() => {
  const next = perk.status.get();

  if (next.state === "error") {
    reportError(next.error);
  }
});
```

| State      | Fields                   | Meaning                                                                                                                        |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `idle`     |                          | Before `start()`. Every entitlement is `unknown`                                                                               |
| `loading`  | `operation`              | Work is in flight and no snapshot is accepted: `start`, `identity` or `refresh`                                                |
| `ready`    | `refreshing`, `evidence` | A snapshot is accepted. `refreshing` is true while a newer read is in flight                                                   |
| `error`    | `error`, `evidence`      | The last operation failed. With `evidence`, the previous snapshot of the same subject stands; with `null`, access is `unknown` |
| `disposed` |                          | Terminal                                                                                                                       |

`loading` says `refresh` when a read retries after a failed first read, or follows a rejected snapshot. While a newer operation is in flight, the status reports that operation instead of the last error, and the next successful read clears the error.

A status object is frozen and replaced only when something in it changes, so comparing it by reference is enough. Every entitlement shares this status: one snapshot decides them all.

## Native values

| Observable      | Value                                                                                         |
| --------------- | --------------------------------------------------------------------------------------------- |
| `perk.native`   | The provider SDK while a session is open; `null` before `start()` and after `dispose()`       |
| `perk.snapshot` | The provider's raw snapshot behind the accepted access, for the bound subject only, or `null` |

Purchases, paywalls and restores belong to the native SDK. After one, call `refresh()`. With the RevenueCat adapter, `perk.native` is typed as the `Purchases` class:

```ts
await perk.native.get()?.restorePurchases();
await perk.refresh();
```

Identity changes belong to `perk.identity()`, never to the SDK directly: a subject switched behind Perk's back is rejected. See [Identity](identity.md#subjects-switched-outside-perk).

## Timeout

Every provider call has a deadline: each read and each switch, not the whole start. A call that takes longer than `timeout` milliseconds fails with `TIMEOUT` and its signal is aborted. An answer that arrives later is ignored. After a read the provider is free for the next call; a switch keeps it busy until it settles, and what waits behind it fails with `TIMEOUT` after the same time. A hung SDK call therefore cannot keep the status in `loading` forever.

```ts
new Perk({ adapter, schema, timeout: 3_000 });
```

## The clock

`now` is Perk's clock. It stamps `observedAt` on every accepted snapshot, times the recheck against that stamp, and is handed to the adapter for the times the adapter stamps itself, such as when a network answer arrived. It defaults to `Date.now`.

```ts
const perk = new Perk({ adapter, schema, now: () => clock.now() });
```

Pass one when your application has its own clock, or in tests, so evidence times and rechecks stay deterministic. See [Evidence and rechecks](evidence.md).

## Where to create it

Create one Perk per application in a browser or a mobile app, at module scope or in the entry file, and start it where you know the user. On a server, create one per request so users never share a subject; see [Server](server.md).

Dispose it when its owner goes away: a test, a hot module replacement, a request. Components never dispose the Perk; unmounting `PerkProvider` releases nothing but its subscriptions.
