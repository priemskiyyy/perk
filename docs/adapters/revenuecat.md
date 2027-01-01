---
description: "RevenueCat's React Native SDK as Perk's entitlement authority: installation, what CustomerInfo maps to, identity through logIn and logOut, change events, refresh and what was verified."
---

# RevenueCat

`@priemskiyyy/perk-revenuecat` makes RevenueCat's React Native SDK, `react-native-purchases`, Perk's entitlement authority. You pass in the `Purchases` class your application configured, so the adapter imports no SDK and never configures it.

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-revenuecat react-native-purchases
```

`react-native-purchases` is an optional peer dependency, from 10.0.0 up to but excluding 11. Install it yourself, as RevenueCat's documentation describes for bare React Native or an Expo development build.

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import Purchases from "react-native-purchases";

Purchases.configure({ apiKey: REVENUECAT_API_KEY });

export const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

await perk.start({ identity: user?.id ?? null });
```

The schema's provider keys are RevenueCat entitlement identifiers. `perk.native` is `typeof Purchases`, `perk.snapshot` is the accepted `CustomerInfo`, and an entitlement's `native` is its `PurchasesEntitlementInfo`.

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
| `evidence.source`        | always `unknown`: the SDK does not say when it served its cache                                                                 |
| `evidence.revalidatedAt` | always `null`: a resolved read does not prove a fetch happened                                                                  |

Access comes only from RevenueCat's own active flag. An expiry is a reason to read again, never a revocation: RevenueCat may have renewed the subscription or granted a grace period.

## Identity

- A user id calls `logIn` directly, also when switching from another user, with RevenueCat's own aliasing. The current user is not logged in again.
- `null` calls `logOut`, which gives the device a new anonymous App User ID. An anonymous user is left as it is: RevenueCat rejects `logOut` for one.
- A read brackets `getCustomerInfo` between two `getAppUserID` calls. If the user changed in between, the read fails with `IDENTITY_MISMATCH` instead of labelling one user's entitlements as another's.

If your RevenueCat project never uses anonymous users, never switch Perk to `null`: switch between user ids directly. Once Perk manages `Purchases`, never call `logIn` or `logOut` yourself; see [Identity](../identity.md#subjects-switched-outside-perk).

## Updates and refresh

`addCustomerInfoUpdateListener` only asks Perk to read again, because the CustomerInfo it delivers does not say whose it is. RevenueCat calls it after SDK activity such as a purchase; there is no backend push.

`perk.refresh()` calls `invalidateCustomerInfoCache()` before reading, and that deletes what the SDK keeps on the device. Without internet the read then fails, Perk keeps the access it knows, but the next start without internet has nothing to read: a customer who pays starts with `READ_FAILED` instead of their plan. So call `refresh()` after a purchase or a restore, or when your server changed something, and not at every return to the foreground or on a timer. The SDK asks by itself when the app returns and its answer is older than about 5 minutes, and Perk hears of it. Invalidating is not supported on react-native-web.

## What it never calls

The adapter's structural type has no purchase, restore, sync or offering method, so it cannot call one. Purchases and paywalls stay on `Purchases` itself: call them there, then `perk.refresh()`.

## What was verified

The adapter runs the Perk conformance suite and its own tests against an in-process fake of `Purchases`, and its structural types are typechecked against `react-native-purchases`. By hand, not in CI, it ran in release builds against RevenueCat's Test Store on 2027-01-01, on an Android phone with react-native-purchases 12.5.2 and in an iOS simulator with 11.1.1: a cancelled and a failed purchase changed nothing, a purchase was `granted` from the SDK's listener alone, another user was `denied`, a switch behind Perk's back was `unknown` until `perk.refresh()`, a start without internet was `granted` from the SDK's cache, and a renewal kept the access. On an iPhone 12 Pro with 11.1.1 an anonymous and a new customer were `denied`, and one with a running subscription was `granted`; no purchase was made there. None of the purchases went through the App Store or Google Play.
