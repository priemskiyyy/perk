---
description: "perk.diagnostics: a passive, observable view of the runtime for inspectors and logs, with the adapter, the status, the subject's kind, the next recheck, every entitlement and every limit, and no user id or provider payload."
---

# Diagnostics

`perk.diagnostics` describes the runtime right now, for an inspector, a log line or a support report. It is an observable like every other: read it with `get`, and hear about changes with `subscribe`.

```ts
perk.diagnostics.subscribe(() => {
  logger.debug("perk", perk.diagnostics.get());
});
```

## What it holds

```json
{
  "adapter": "http",
  "status": {
    "state": "ready",
    "refreshing": false,
    "evidence": {
      "source": "unknown",
      "issuedAt": 1790251200000,
      "revalidatedAt": null,
      "integrity": "verified",
      "observedAt": 1790251200412
    }
  },
  "identity": { "kind": "identified" },
  "recheckAt": 1792843200000,
  "entitlements": [
    {
      "name": "premium",
      "key": "premium",
      "access": "granted",
      "recheckAt": 1792843200000
    },
    {
      "name": "exports",
      "key": "pro_exports",
      "access": "denied",
      "recheckAt": null
    }
  ],
  "limits": [
    {
      "name": "widgets",
      "key": "max_widgets",
      "limit": 5,
      "recheckAt": 1792843200000
    }
  ]
}
```

| Field          | Meaning                                                                                                                                              |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `adapter`      | The adapter's name, for messages only                                                                                                                |
| `status`       | The same object as `perk.status.get()`                                                                                                               |
| `identity`     | `{ kind: "identified" }` or `{ kind: "anonymous" }` for the subject of the accepted snapshot, or `null` without one                                  |
| `recheckAt`    | When Perk reads again by itself: 5 seconds after the earliest provider hint still ahead, a [repeat after an expiry](evidence.md#rechecks), or `null` |
| `entitlements` | Every declared name, in schema order, with its provider key, access and the provider's `recheckAt`                                                   |
| `limits`       | Every declared limit, with its provider key, `limit` as its handle reads it, and the provider's `recheckAt`                                          |

## Safe to log

Diagnostics name no user and carry no provider payload. `identity` says whether the subject is anonymous, never who it is: no user id, no provider key such as an App User ID. The provider's snapshot and records stay on `perk.snapshot` and each handle's `native`, which you read only when you mean to.

One field comes from outside Perk: in the `error` state, `status.error` is a `PerkError` whose `cause` is what the adapter or the provider SDK threw, as thrown. `JSON.stringify` leaves an error's message and cause out, but a logger with its own error serializer may include them. Log `status.error.code` when that matters.

## Passive

Reading or observing diagnostics starts nothing: no session, no read, no timer, and no change to when Perk reads again. Before `start()`, diagnostics describe an idle Perk with every entitlement `unknown`.

`get()` returns the same frozen object until something in the runtime changes, so it is safe as an external store snapshot, such as React's `useSyncExternalStore`.
