---
description: "Fix common Perk problems: entitlements that stay unknown, IDENTITY_MISMATCH after sign-in, start or identity rejecting, access that does not update after a purchase, untyped names and hooks outside a provider."
---

# Troubleshooting

## Every entitlement stays `unknown`

Check the status first: `perk.status.get()`.

| Status                    | Cause and fix                                                                                                                                       |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `idle`                    | `start()` was never called. Call it where you know the user.                                                                                        |
| `loading` for a long time | A provider call has not answered. Look for an SDK that was never configured or a network that hangs; the call fails with `TIMEOUT` after `timeout`. |
| `error`                   | The operation failed. `status.error.code` and `status.error.cause` say why; see [Errors and recovery](errors.md).                                   |
| `ready`                   | The provider itself could not decide, and its adapter said so. RevenueCat's and Adapty's adapters always decide.                                    |
| `disposed`                | The Perk was disposed. Create a new one.                                                                                                            |

In React, the hooks read `unknown` on the server and during hydration by design; they read the real state right after. See [React](react.md#server-rendering-and-hydration).

## `IDENTITY_MISMATCH` after a sign-in

Something changed the provider's user without Perk, usually a direct `Purchases.logIn`, `logOut`, `adapty.identify` or `logout` call. Remove it and call `perk.identity(user.id)` instead. To recover the current session, call `perk.identity()` with the user you mean; see [Identity](identity.md#subjects-switched-outside-perk).

With RevenueCat, the read also fails with `IDENTITY_MISMATCH` when the App User ID changes while it runs.

## `start()` rejects with `INVALID_CONFIGURATION`

- "Perk has already started for another subject": `start` was called again with another identity. Switch users with `identity()`; `start` only starts.
- "An identity is a nonempty user id": pass the user id, or `null` for an anonymous user, never `""`.
- "perk.start() was called while the adapter was opening": the adapter's `open` called `start` again. Start the Perk once, outside the adapter.

## `identity()` rejects

- `NOT_STARTED`: call `start()` first, with the user you already know.
- `UNSUPPORTED`: the adapter cannot switch subjects. With `@priemskiyyy/perk-http`, pass [`identify`](your-backend.md#_3-who-is-signed-in). On a server, where a request decides the subject, create one Perk per request.
- `SUPERSEDED`: a newer switch replaced this one. Nothing is wrong; ignore it.
- `IDENTITY_FAILED`: the provider's switch threw. `error.cause` holds its error. Retry with `identity()` or `start()`.

## Somebody who paid is locked out without internet

`start()` failed with `IDENTITY_FAILED`: your `identify` asked the server, although that user was signed in already. It runs before the first read, so `remembered` had no chance to answer. Return early for the user that the device knows; see [Your own backend](your-backend.md#_3-who-is-signed-in).

## After a sign-out the status says `IDENTITY_MISMATCH`

With `remembered`: your backend answered 401, and your client threw an ordinary error. That looks like no internet, so the last user's answer came back, and Perk refused it. Throw a `PerkError` for a 401, or answer for the anonymous subject; see [Your own backend](your-backend.md#_1-what-your-backend-answers).

## Access does not update after a purchase

Call `perk.refresh()` when the purchase or restore flow finishes. The SDK's listener makes Perk read again after SDK activity, but only `refresh()` asks for the strongest read the adapter can do. See [React Native and Expo](react-native.md#purchases-restores-and-paywalls).

## The status says `error`, but access is still `granted`

A refresh failed, and the previous snapshot of the same subject still stands: `status.evidence` is not `null`. Perk keeps the last accepted decision rather than turning a failure into a denial. The next successful read clears the error.

## `if (premium)` lets everybody in

Access is one of three words, and `"denied"` is a word, too: `useEntitlement("premium")` is always truthy. Compare it, `premium === "granted"`, and say what happens for `unknown`: that is somebody whose plan nobody knows yet, and not somebody without one.

## A hook throws "must be used within a PerkProvider"

A hook that takes a name reads the Perk from `PerkProvider`. Render it inside one, or pass the handle: `useEntitlement(perk.entitlement("premium"))`.

## Hook names are `string`, not my entitlement names

The `Register` augmentation is missing, or its module name is not `@priemskiyyy/perk-react`. Add it once, in a file TypeScript includes:

```ts
declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
```

TypeScript applies the augmentation only when some file in the compilation imports `@priemskiyyy/perk-react`, which a component using the hooks does. If the file that augments `Register` is compiled on its own and reports "Invalid module name in augmentation", import the package there:

```ts
import type {} from "@priemskiyyy/perk-react";
```

## A recheck did not happen

A recheck is scheduled only for a `recheckAt` ahead of the snapshot's `observedAt`, and a switch or `dispose()` cancels it. A lifetime entitlement has none. `perk.diagnostics.get().recheckAt` shows the next one.

## `OPEN_FAILED`

The adapter's `open` threw, and `error.cause` holds what it threw. Configure the SDK before `start()`: an adapter never configures it. A later `start()` opens again.
