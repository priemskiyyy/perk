# @priemskiyyy/perk-revenuecat-capacitor

RevenueCat's Capacitor plugin as [Perk](../../core)'s entitlement authority. You pass in the `Purchases` plugin your application configured, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-revenuecat-capacitor @revenuecat/purchases-capacitor
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecatCapacitor } from "@priemskiyyy/perk-revenuecat-capacitor";
import { Purchases } from "@revenuecat/purchases-capacitor";

await Purchases.configure({ apiKey: REVENUECAT_API_KEY });

export const perk = new Perk({
  adapter: revenuecatCapacitor({ sdk: Purchases }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

await perk.start({ identity: user?.id ?? null });
```

`perk.native` is the `Purchases` plugin, `perk.snapshot` is the accepted `CustomerInfo`, and an entitlement's `native` is its `PurchasesEntitlementInfo`.

## What it maps

| Perk                     | RevenueCat                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `granted`                | the key is in `customerInfo.entitlements.active`                                                                                |
| `denied`                 | it is not; a complete CustomerInfo lists every active entitlement                                                               |
| `native`                 | `customerInfo.entitlements.all[key]`, active or not, or `null`                                                                  |
| `recheckAt`              | an active entitlement's `expirationDateMillis`; `null` for lifetime access                                                      |
| identity `key`           | `getAppUserID()`, read before and after every read                                                                              |
| identity `id`            | the App User ID, or `null` when `isAnonymous()`                                                                                 |
| `evidence.issuedAt`      | `customerInfo.requestDate`                                                                                                      |
| `evidence.integrity`     | Trusted Entitlements: `VERIFIED` and `VERIFIED_ON_DEVICE` are `verified`, `NOT_REQUESTED` is `unverified`, `FAILED` is `failed` |
| `evidence.source`        | always `unknown`: the plugin does not say when it served its cache                                                              |
| `evidence.revalidatedAt` | always `null`: a resolved read does not prove a fetch happened                                                                  |

Access comes only from RevenueCat's own active flag. An expiry is a reason to read again, never a revocation: RevenueCat may have renewed the subscription or granted a grace period.

## Identity

- A user id calls `logIn({ appUserID })` directly, also when switching from another user, with RevenueCat's own aliasing. The current user is not logged in again.
- `null` calls `logOut()`, which gives the device a new anonymous App User ID. An anonymous user is left as it is: RevenueCat rejects `logOut` for one.
- A read brackets `getCustomerInfo` between two `getAppUserID` calls. If the user changed in between, the read fails with `IDENTITY_MISMATCH` instead of labelling one user's entitlements as another's.

## Updates and refresh

`addCustomerInfoUpdateListener` only asks Perk to read again. The plugin answers with the listener's callback id asynchronously, so a dispose before the id arrives removes the listener once it does. If the plugin rejects the registration, Perk still reads but hears of no changes; a rejected removal is dropped, and the listener stays silent after dispose either way.

`perk.refresh()` calls `invalidateCustomerInfoCache()` before reading, and that deletes what the SDK keeps on the device. Without internet the read then fails, Perk keeps the access it knows, but the next start without internet has nothing to read: a customer who pays starts with `READ_FAILED` instead of their plan. So call `refresh()` after a purchase or a restore, or when your server changed something, and not at every return to the foreground or on a timer. The SDK asks by itself when the app returns and its answer is older than about 5 minutes, and Perk hears of it.

On the web platform the plugin rejects every call unless its mocking is enabled. In a browser, use `@priemskiyyy/perk-revenuecat-web` over purchases-js instead.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the `Purchases` plugin, and its structural types are typechecked against `@revenuecat/purchases-capacitor` 15.4.0, 14.2.0 and 13.6.0. It has not run on a device or against RevenueCat's backend from this repository.
