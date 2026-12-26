---
description: "Every PerkError code: when Perk raises it, the state it leaves access and the status in, and how to recover, with a retry pattern that never turns a failure into a denial."
---

# Errors and recovery

A failure is never a denial. When something goes wrong, access keeps the last decision Perk accepted for the same subject, or stays `unknown`, and the error is reported where you can see it. Every error Perk creates is a `PerkError` with a `code`.

```ts
import { PerkError } from "@priemskiyyy/perk";

try {
  await perk.refresh();
} catch (error) {
  if (error instanceof PerkError) {
    error.code; // "READ_FAILED"
    error.cause; // what the adapter or the provider SDK threw, as thrown
  }
}
```

## Where errors appear

| Where                                         | What                                                                                            |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| The promise of `start`, `identity`, `refresh` | The error of the operation it waited for                                                        |
| `perk.status.get().error`                     | The same object, while `state` is `error`: the last operation failed                            |
| Thrown synchronously                          | Configuration mistakes: invalid options, an undeclared entitlement, a hook without its provider |

The status shows an error only while nothing else is in flight. A newer operation takes over the status, and the next successful read clears the error.

## Codes

| Code                    | When                                                                                                                                                                                                                    | State afterwards                                                                                | Recover                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `INVALID_CONFIGURATION` | An invalid timeout, an empty name or provider key, an undeclared entitlement, an empty identity, `start()` again for another subject, `start()` from inside the adapter's `open`, a hook by name without `PerkProvider` | Nothing changed                                                                                 | Fix the call                                                                            |
| `NOT_STARTED`           | `identity()` or `refresh()` before `start()`                                                                                                                                                                            | Nothing changed                                                                                 | Call `start()` first                                                                    |
| `DISPOSED`              | Any command after `dispose()`, and every promise still pending when it ran                                                                                                                                              | Disposed, for good                                                                              | Create a new Perk                                                                       |
| `UNSUPPORTED`           | `identity()` on an adapter that cannot switch subjects                                                                                                                                                                  | Nothing changed; access is kept                                                                 | One Perk per subject                                                                    |
| `SUPERSEDED`            | A newer identity switch replaced the operation: an older switch, or a read of the previous subject                                                                                                                      | The newer switch is in charge                                                                   | Nothing to do: await the newest switch                                                  |
| `TIMEOUT`               | A read or a switch did not answer within `timeout`, or a call before it still has not                                                                                                                                   | As for `READ_FAILED` when a read timed out, as for `IDENTITY_FAILED` when a switch did          | Retry, as below                                                                         |
| `OPEN_FAILED`           | The adapter's `open` threw                                                                                                                                                                                              | `error` with no evidence; the Perk is not started                                               | `start()` opens again                                                                   |
| `IDENTITY_FAILED`       | The adapter's switch threw                                                                                                                                                                                              | Access `unknown`, `error` with no evidence; the previous subject is not restored                | `identity(id)`, or `start()`, which retries the switch                                  |
| `READ_FAILED`           | The adapter's read threw, or its snapshot could not answer for a key                                                                                                                                                    | With a snapshot of the same subject, access and evidence stay; without one, access is `unknown` | `refresh()`, or `start()` without a snapshot                                            |
| `IDENTITY_MISMATCH`     | A read came back for another subject than the one Perk is bound to or asked for                                                                                                                                         | Access `unknown`, snapshot and recheck cleared, `error` with no evidence                        | `identity(id)` or `start()`; see [Identity](identity.md#subjects-switched-outside-perk) |

An adapter that throws a `PerkError` keeps its code. Anything else it throws becomes `OPEN_FAILED`, `IDENTITY_FAILED` or `READ_FAILED`, with the original as `cause`.

## Timeouts

Each provider call, a read or a switch, has `timeout` milliseconds, 10000 by default. A call that takes longer fails with `TIMEOUT` and its signal is aborted. Perk stops waiting even when the adapter ignores the signal, and ignores the late answer.

A read that took too long frees the provider for the next call. A switch does not: until it settles nobody knows which subject the SDK ends up with, so what you ask for next waits for it, again for `timeout` milliseconds at most, and then fails with `TIMEOUT`, too. When the SDK answers in the end, the next command goes through. A hung SDK call can therefore not keep the status in `loading` forever.

## Retrying

Most read failures heal on the next read: a provider change event and a recheck both trigger one. To retry on your own, back off, and pick the command by whether a snapshot still stands:

```ts
let attempt = 0;

perk.status.subscribe(() => {
  const status = perk.status.get();

  if (status.state === "ready" && !status.refreshing) {
    attempt = 0;

    return;
  }

  if (status.state !== "error") {
    return;
  }

  const delay = Math.min(1_000 * 2 ** attempt, 60_000);
  const retry = status.evidence === null ? perk.start : perk.refresh;

  attempt += 1;
  setTimeout(() => {
    retry().catch(() => {});
  }, delay);
});
```

Without evidence there is no accepted snapshot, so `start()` retries whatever failed: opening the session, the switch, or the first read. With evidence, a snapshot of the subject stands and `refresh()` reads again. Each failed attempt publishes a new error status, which schedules the next attempt with twice the delay, and only a settled `ready` resets the counter: a retry in flight also reads `ready`, with `refreshing` set.

## Unhandled rejections

`start`, `identity` and `refresh` return promises that reject on failure. When you do not await one, give it a `catch`, or your platform reports an unhandled rejection. The failure is on `perk.status` either way.

```ts
perk.start({ identity: user?.id ?? null }).catch(reportError);
```
