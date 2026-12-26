# @priemskiyyy/perk-qonversion

Qonversion's React Native SDK as [Perk](../../core)'s entitlement authority. You pass in the shared instance your application initialized, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-qonversion @qonversion/react-native-sdk
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { qonversion } from "@priemskiyyy/perk-qonversion";
import Qonversion, {
  LaunchMode,
  QonversionConfigBuilder,
} from "@qonversion/react-native-sdk";

Qonversion.initialize(
  new QonversionConfigBuilder(
    QONVERSION_PROJECT_KEY,
    LaunchMode.SUBSCRIPTION_MANAGEMENT,
  ).build(),
);

export const perk = new Perk({
  adapter: qonversion({ sdk: Qonversion.getSharedInstance() }),
  schema: { premium: entitlement() },
});

await perk.start({ identity: user?.id ?? null });
```

`perk.native` is the Qonversion instance, `perk.snapshot` is the accepted map from `checkEntitlements()`, and an entitlement's `native` is its `Entitlement`.

## What it maps

| Perk           | Qonversion                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `granted`      | the map holds the entitlement id and `isActive` is true                                                                        |
| `denied`       | it is inactive, or the map has no such entitlement                                                                             |
| `native`       | the map's `Entitlement`, active or not, or `null`                                                                              |
| `recheckAt`    | an active entitlement's `expirationDate`; `null` for lifetime access                                                           |
| identity `key` | `identityId` for an identified user; the Qonversion user id, `qonversionId`, for the anonymous one                             |
| identity `id`  | `identityId`, or `null` when the user is anonymous                                                                             |
| `evidence`     | unknown throughout: `checkEntitlements()` falls back to Qonversion's database or its local cache without saying which answered |

Renewal state, grace, trials and transactions stay on the native entitlement. Access comes only from `isActive`.

## Identity

- A user id calls `identify`, unless Qonversion already has that `identityId`. Switching from one user to another calls `identify` directly.
- `null` calls `logout`, unless the user is anonymous already.
- A read brackets `checkEntitlements` between two `userInfo` calls. If the user changed in between, the read fails with `IDENTITY_MISMATCH` instead of labelling one user's access as another's.

Qonversion keeps one Qonversion user per install: in its documented flows the `qonversionId` stays the same across `identify` and `logout`. It cannot tell the anonymous subject from an identified one, so an identified subject is keyed by its `identityId`.

## Updates and refresh

The adapter sets no Qonversion listener. `setEntitlementsUpdateListener` is deprecated and writes the same single slot as `setDeferredPurchasesListener`, so setting it would replace your application's own listener. Call `perk.refresh()` after a purchase, and from your deferred purchases listener:

```ts
Qonversion.getSharedInstance().setDeferredPurchasesListener({
  onDeferredPurchaseCompleted: () => {
    perk.refresh().catch(console.warn);
  },
});
```

Qonversion offers no way to bypass its entitlements cache short of a restore or a sync, so `perk.refresh()` reads `checkEntitlements()` like any other read.

## What it never calls

No purchase, restore, sync or listener API: `purchaseWithResult`, `purchase`, `purchaseProduct`, `updatePurchase`, `restore`, `syncPurchases`, `syncHistoricalData`, `setEntitlementsUpdateListener` and `setDeferredPurchasesListener` stay yours.

## Limitations

- `logout()` returns nothing, so the adapter cannot wait for it. Not verified on a device: whether `userInfo()` reflects the logout by the time Perk reads. If it does not, the read fails with `IDENTITY_MISMATCH`, access stays `unknown`, and `perk.refresh()` reads again.
- Not verified against Qonversion's backend: what `identify` does when another user is already identified. The adapter follows the SDK's contract and calls `identify` directly.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the Qonversion instance, and its structural types are typechecked against `@qonversion/react-native-sdk` 10.11.1. The conformance checks for change events are skipped, since the adapter listens to none. It has not run on a device or against Qonversion's backend from this repository.
