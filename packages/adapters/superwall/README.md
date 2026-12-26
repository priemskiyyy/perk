# @priemskiyyy/perk-superwall

Superwall's Expo SDK as [Perk](../../core)'s entitlement authority. You pass in the `SuperwallExpoModule` your application configured, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-superwall expo-superwall
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { superwall } from "@priemskiyyy/perk-superwall";
import { SuperwallExpoModule } from "expo-superwall";

export const perk = new Perk({
  adapter: superwall({ sdk: SuperwallExpoModule }),
  schema: { premium: entitlement() },
});
```

Start the Perk once Superwall is configured: `SuperwallProvider` configures it asynchronously, so start from a component under `<SuperwallLoaded>`, or once `useSuperwall((state) => state.isConfigured)` is true.

```ts
await perk.start({ identity: user?.id ?? null });
```

`perk.native` is the `SuperwallExpoModule`, `perk.snapshot` is the accepted `SubscriptionStatus`, and an entitlement's `native` is the active `Entitlement` Superwall listed for it.

## What it maps

| Perk           | Superwall                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `granted`      | the subscription status is `ACTIVE` and lists the entitlement id                                       |
| `denied`       | the status is `INACTIVE`, or `ACTIVE` without that id                                                  |
| `unknown`      | the status is `UNKNOWN`: Superwall has not decided yet, and an undecided status never becomes a denial |
| `native`       | the listed `Entitlement` (`{ id, type }`), or `null`                                                   |
| `recheckAt`    | always `null`: Superwall's entitlements carry no expiry                                                |
| identity `key` | `appUserId` for an identified user, the `aliasId` otherwise                                            |
| identity `id`  | `appUserId`, or `null` when Superwall has none                                                         |
| `evidence`     | unknown throughout: the status is device state, and Superwall does not say when it was last confirmed  |

The adapter reads `getSubscriptionStatus()`, not `getEntitlements()`: only the subscription status can say that Superwall has not decided, so it is the one source that never turns "not loaded yet" into "no access".

If a purchase controller, such as RevenueCat, sets Superwall's status with `setSubscriptionStatus`, that controller is the real authority: give Perk its adapter instead, and let Superwall show paywalls.

## Identity

- A user id calls `identify`, unless Superwall already has that `appUserId`.
- `null` calls `reset`, which gives the device a new alias, unless the user is anonymous already.
- A read brackets `getSubscriptionStatus` between two `getUserAttributes` calls. If the user changed in between, the read fails with `IDENTITY_MISMATCH` instead of labelling one user's access as another's.
- A read fails with `READ_FAILED` while Superwall reports neither an `appUserId` nor an `aliasId`, which means it is not configured yet.

Switch users with `perk.identity()`, not `useUser().identify()`. Superwall's React store does not see switches made through the module: call `useUser().refresh()` if you read `useUser().user`.

## Updates and refresh

`subscriptionStatusDidChange` only asks Perk to read again. Superwall offers no revalidation short of a restore, so `perk.refresh()` reads like any other read.

## What it never calls

No paywall, placement, purchase, restore, status-setting or dismiss API: `registerPlacement`, `getPresentationResult`, `purchase`, `restorePurchases`, `setSubscriptionStatus` and `dismiss` stay yours.

## Limitations

Not verified on a device: whether `getUserAttributes` reflects an `identify` as soon as it resolves. If it does not, the read after a switch fails with `IDENTITY_MISMATCH`, access stays `unknown`, and `perk.refresh()` or the next status change reads again.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of `SuperwallExpoModule`, and its structural types are typechecked against `expo-superwall` 1.4.0, including the exported `SubscriptionStatus` union that the module itself types as `any`. It has not run on a device or against Superwall's backend from this repository.
