# @priemskiyyy/perk-http

Your own entitlements endpoint as [Perk](../../core)'s entitlement authority. You pass in your API client's call, so your client owns the transport, authentication, retries and response validation, and this package makes no request of its own.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-http
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { http } from "@priemskiyyy/perk-http";

export const perk = new Perk({
  adapter: http({
    request: ({ keys, signal }) => api.entitlements({ keys }, { signal }),
  }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

await perk.start();
```

`request` receives the provider keys the schema declares, the read mode and an abort signal, and resolves an `HttpSnapshot`. Validate the response before you return it, because Perk trusts the types: `parseSnapshot(await response.json())` checks every field below and says which one is wrong, or take the schema library you already use. `perk.native` is `null`, `perk.snapshot` is what `request` resolved, and an entitlement's `native` is its record, typed by your client.

A thrown `PerkError` keeps its code. Any other error fails the read with `READ_FAILED` and keeps the original as `cause`.

## The response

Your backend answers for one subject, the one its request credentials name:

```json
{
  "identity": { "id": "user_42", "key": "user_42" },
  "entitlements": {
    "premium": { "access": "granted", "recheckAt": 1790208000000 },
    "pro_exports": { "access": "denied" }
  },
  "evidence": {
    "source": "network",
    "issuedAt": 1790121600000,
    "revalidatedAt": null,
    "integrity": "unknown"
  }
}
```

| Field                         | Meaning                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `identity.id`                 | your user id, or `null` for an anonymous subject                                                                                  |
| `identity.key`                | your own key for exactly this subject. Whoever is signed out may share one only if you answer the same for all of them            |
| `entitlements[key]`           | `access` is `granted`, `denied` or `unknown`. A key you leave out is `denied`, because the answer covers the whole subject        |
| `entitlements[key].recheckAt` | when the answer may change by itself, such as an expiry, in milliseconds. Perk reads again then; it never revokes on it. Optional |
| `entitlements[key].limit`     | how many a declared `limit()` allows: a number or `"unlimited"`. Optional                                                         |
| `entitlements[key].until`     | how long an app without internet may believe a granted answer, in milliseconds. Optional, for `remembered`                        |
| `evidence`                    | what your backend can prove about the answer. Optional: without it, nothing is claimed about freshness or integrity               |

Any other field on an entitlement stays on its native record. Whoever is signed out is a subject, too, and the answer about them is complete, so give one instead of a 401 when your app has such visitors:

```json
{ "identity": { "id": null, "key": "anonymous" }, "entitlements": {} }
```

A framework-free sketch of the endpoint:

```ts
export const handleEntitlements = async (request: Request) => {
  const user = await authenticate(request);

  if (user === null) {
    return Response.json({
      identity: { id: null, key: "anonymous" },
      entitlements: {},
    });
  }

  const subscriptions = await database.activeSubscriptions(user.id);

  return Response.json(
    {
      identity: { id: user.id, key: user.id },
      entitlements: Object.fromEntries(
        subscriptions.map((subscription) => [
          subscription.entitlement,
          { access: "granted", recheckAt: subscription.renewsAt.getTime() },
        ]),
      ),
    },
    { headers: { "cache-control": "no-store" } },
  );
};
```

Decide access on the backend: the client only reads it. A `granted` in a browser is for the user interface, so protect paid resources on the server as well.

## Identity

Without `identify`, the request's credentials decide the subject, as with a session cookie or a server-side request, and `perk.identity()` rejects with `UNSUPPORTED`. `perk.start({ identity: user.id })` still checks that the backend answered for that user.

With `identify`, `perk.identity()` runs your own sign-in change, and the read that follows must prove the new user, or it fails with `IDENTITY_MISMATCH`:

```ts
http({
  request: ({ signal }) => api.entitlements({ signal }),
  identify: (id) => session.switchTo(id),
});
```

**When that user is already signed in, `identify` must do nothing, and ask no server.** `perk.start({ identity })` calls it before the first read, so an `identify` that needs the internet makes a start without it fail with `IDENTITY_FAILED`, and [`remembered`](#without-internet) never gets its turn. Keep on the device who is signed in:

```ts
identify: async (id) => {
  if (id === session.getUserId()) {
    return;
  }

  await session.switchTo(id);
},
```

When a form of your own signs people in, that has already happened by the time you call `perk.identity(user.id)`. Then there is nothing left to do, and `identify: () => {}` says so: the read still has to prove the user.

Perk clears access before it calls `identify`, so the previous user's entitlements never show for the next one.

## Limits

A record's `limit` is how many a declared [`limit()`](../../../docs/entitlements.md#limits) allows: a number, or `"unlimited"`. A denied limit reads `0`. A granted one without an amount reads `unknown`, never unlimited.

```ts
const perk = new Perk({
  adapter: http({ request }),
  schema: { premium: entitlement(), widgets: limit({ key: "max_widgets" }) },
});

perk.limit("widgets").get(); // 5 | "unlimited" | "unknown"
```

## Updates and refresh

A webhook changes your backend, and an open app does not hear of it. `watch` runs while Perk is started, and what it returns stops it. Call `invalidate` whenever the answer may have changed: the app came to the front, a push message arrived, a socket said so.

```ts
http({
  request,
  watch: (invalidate) => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        invalidate();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  },
});
```

The read that follows is an ordinary one, and changes during a read share one follow-up. After a checkout your application knows about, call `perk.refresh()` instead: `request` receives `mode: "refresh"`, the cue to skip any cache your backend or client keeps.

## Without internet

`remembered` wraps a `request` and keeps the last answer, for a start without internet:

```ts
import { http, remembered } from "@priemskiyyy/perk-http";

http({
  request: remembered({
    request: ({ signal }) => api.entitlements({ signal }),
    storage: {
      read: () => localStorage.getItem("perk"),
      write: (text) => localStorage.setItem("perk", text),
    },
  }),
});
```

Two things are up to you. `identify` asks no server for whoever is signed in already, as [above](#identity). And an answer that is a "no", such as a 401 after the session ended, is thrown as a `PerkError`, or it looks like no internet, and the last user's answer comes back:

```ts
if (response.status === 401) {
  throw new PerkError({ code: "READ_FAILED", message: "Signed out." });
}
```

| Case                                            | What happens                                                                                                           |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A start without internet                        | the last answer, with `cache` as the evidence's `source`, and never `verified`: nobody checked what lay in the storage |
| The request hangs, as in a tunnel               | the last answer after 8 seconds, or after your `patience`. Without a last answer the request goes on                   |
| It was granted until yesterday                  | `unknown`: without internet nobody can know whether it was renewed                                                     |
| It ends while the app is open and offline       | Perk's own timer notices, and it becomes `unknown`                                                                     |
| `perk.refresh()` without internet               | rejects. A refresh never answers from memory                                                                           |
| Another user on the same device                 | `IDENTITY_MISMATCH`, and `unknown`                                                                                     |
| A new version of the app asks for another key   | `unknown`, not `denied`                                                                                                |
| No end, and more than 30 days old               | does not count. `longest` changes the 30 days                                                                          |
| The storage is full, broken or holds other text | a good answer still counts, and an error stays the real error                                                          |
| The request throws a `PerkError`                | it goes through, as above                                                                                              |

The end is the record's `until`, or its `recheckAt` without one. Send `until` when your backend asks Perk to look again before the plan really ends.

Keep `patience` below the `timeout` of your Perk, which is 10 seconds by default: after that, Perk takes no answer any more. A shorter one shows the plan sooner in a tunnel, and gives a slow answer less time.

The kept text names the user and their plan, and anybody who can write it can grant themselves something on that device. It is for the user interface, as every client-side answer is: protect paid resources on the server.

## Tests

The adapter runs the Perk conformance suite twice, with fixed credentials and with `identify`, and its own tests against an in-process fake backend.
