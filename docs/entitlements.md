---
description: "Declaring entitlements and limits in a Perk schema, mapping names to provider keys, handles with get and subscribe, and why unknown is a state of its own that never becomes denied."
---

# Entitlements

An entitlement is one thing your code checks access to: premium, exports, a priority queue. When the question is how many, it is a [limit](#limits). Perk never computes it. The provider decides, and Perk keeps that decision typed, reactive and attached to the right user.

## Declaring the schema

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";

export const perk = new Perk({
  adapter,
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
    teamExports: entitlement({ key: "pro_exports" }),
  },
});
```

The schema's keys are the names your code uses. `key` is the provider's name for the entitlement, when it differs; without it, the name is the provider key. Perk applies no case conversion, prefix or namespace.

Two names may share one provider key, as `exports` and `teamExports` do. Perk asks the provider for each provider key once, and both names follow the same decision.

Names are ordinary strings: `constructor` or `toString` is an entitlement like any other, never a property of `Object.prototype`. An empty name or an empty provider key throws `INVALID_CONFIGURATION` when the Perk is constructed.

## Handles

`perk.entitlement(name)` returns the handle for one entitlement. It returns the same object for a name every time, and getting it reads nothing from the provider.

```ts
const premium = perk.entitlement("premium");

premium.get(); // "unknown" | "granted" | "denied"

const stop = premium.subscribe(() => {
  render(premium.get());
});

stop();
```

| Member          | Meaning                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------- |
| `get()`         | The current access, read synchronously. Never reads from the provider.                       |
| `subscribe(fn)` | Calls `fn` when the access changes. Returns a function that removes the listener.            |
| `status`        | The Perk's status, the same observable as `perk.status`, shared by every entitlement         |
| `native`        | An observable of the provider's own record for this entitlement, or `null`                   |
| `refresh()`     | The same as `perk.refresh()`: one read for the whole subject, since one snapshot decides all |

A listener receives no arguments and is not called when it subscribes: it reads `get()` for the latest value. It runs only when that entitlement's access changes. A read that starts or ends, or a new snapshot with the same decision, does not call it. A listener that throws stops neither the other listeners nor later updates; its error is rethrown in a microtask, where your error reporting sees it.

An undeclared name is a type error, and throws `INVALID_CONFIGURATION` at runtime:

```ts
// @ts-expect-error: "gold" is not declared.
perk.entitlement("gold");
```

## The three access states

| Access    | Meaning                                                           |
| --------- | ----------------------------------------------------------------- |
| `granted` | The provider's accepted snapshot grants it to the current subject |
| `denied`  | The provider's accepted snapshot does not grant it                |
| `unknown` | Perk holds no accepted decision for the current subject, for now  |

An entitlement is `unknown`:

- before `start()`, and until the first snapshot is accepted,
- from the moment a switch to another user begins until that user's snapshot is accepted,
- after a failed first read, until a read succeeds,
- after a read came back for another subject than the one Perk is bound to,
- after `dispose()`,
- when the provider itself cannot decide, and its adapter says so.

A `denied` comes only from a provider answer that covers the whole subject. When the provider lists the active entitlements and the key is not among them, the key is `denied`; when the provider cannot tell, the adapter answers `unknown`.

## Why unknown is never denied

A boolean `isPremium` has to be `false` while nothing is known yet, and that `false` looks exactly like a real "no". The upgrade screen flashes for a paying user on every cold start, a failed request downgrades them, and a user who just signed in briefly sees someone else's state or none at all.

Perk keeps the three states apart, and nothing in Perk turns `unknown` into `denied`. Render something neutral for `unknown`, such as a placeholder, and decide only on `granted` and `denied`:

```tsx
const access = useEntitlement("exports");

if (access === "unknown") {
  return <Skeleton />;
}

if (access === "denied") {
  return <Upgrade />;
}

return <ExportButton />;
```

A failure stays visible on `perk.status` as an error, never as a denial: see [Errors and recovery](errors.md).

## Limits

Some plans answer "how many" rather than "yes or no": five widgets, three seats. Declare those with `limit()`, in the same schema:

```ts
import { entitlement, limit, Perk } from "@priemskiyyy/perk";

const perk = new Perk({
  adapter: http({ request }),
  schema: {
    premium: entitlement(),
    widgets: limit({ key: "max_widgets" }),
  },
});

perk.limit("widgets").get(); // 5 | "unlimited" | "unknown"
```

`perk.limit(name)` returns a handle with the same members as an entitlement's. Its value is a plain number, so a listener runs only when the amount changes.

| The provider says            | `get()`       |
| ---------------------------- | ------------- |
| granted, and 5               | `5`           |
| granted, and unlimited       | `"unlimited"` |
| denied                       | `0`           |
| unknown, or no answer so far | `"unknown"`   |
| granted, without an amount   | `"unknown"`   |

A missing amount is never read as unlimited: that would give away what nobody decided.

Perk does not count. How many widgets exist is your application's number, so compare the two where you need the answer:

```ts
const canAddWidget = (used: number) => {
  const amount = perk.limit("widgets").get();

  if (amount === "unknown") {
    return null;
  }

  return amount === "unlimited" || used < amount;
};
```

The authority has to know amounts. Its adapter says so with `limits: true`, as `http` and the mock do; over any other adapter, a schema with `limit()` does not compile, because such a limit would stay `unknown` for ever. Neither does `perk.entitlement("widgets")` or `perk.limit("premium")`: a limit is no yes, and an entitlement is no number.

## Native records

Perk keeps no provider-specific field, but it keeps the provider's own objects for the accepted snapshot:

```ts
perk.native.get(); // the SDK, while a session is open
perk.snapshot.get(); // the provider's raw snapshot, such as RevenueCat's CustomerInfo
perk.entitlement("premium").native.get(); // the provider's record for premium
```

Use them for provider-specific details, such as a renewal date or the store a purchase came from. Decide access with `get()`: the native record may describe an entitlement the provider no longer grants. All three are typed by the adapter; see [TypeScript](typescript.md).

## Reading outside components

Handles work anywhere, not only in framework code:

```ts
router.beforeEach((to) => {
  if (
    to.meta.premium === true &&
    perk.entitlement("premium").get() !== "granted"
  ) {
    return "/upgrade";
  }
});
```

A guard like this sends a user whose access is still `unknown` to the upgrade page. Wait for the first snapshot where that matters: `await perk.start()` resolves once one is accepted.

A client-side `granted` is for the user interface. Protect server resources on the server, with a Perk per request; see [Server](server.md).
