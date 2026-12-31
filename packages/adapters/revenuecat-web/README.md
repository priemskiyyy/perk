# @priemskiyyy/perk-revenuecat-web

RevenueCat's web SDK, purchases-js, as [Perk](../../core)'s entitlement authority. You pass in the `Purchases` class, whose shared instance your application configured, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-revenuecat-web @revenuecat/purchases-js
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecatWeb } from "@priemskiyyy/perk-revenuecat-web";
import { Purchases } from "@revenuecat/purchases-js";

Purchases.configure({
  apiKey: REVENUECAT_WEB_API_KEY,
  appUserId: user?.id ?? Purchases.generateRevenueCatAnonymousAppUserId(),
});

export const perk = new Perk({
  adapter: revenuecatWeb({ sdk: Purchases }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

await perk.start({ identity: user?.id ?? null });
```

`perk.native` is `typeof Purchases`, so purchases go through `perk.native.get()?.getSharedInstance()`. `perk.snapshot` is the accepted `CustomerInfo`, and an entitlement's `native` is its `EntitlementInfo`.

The adapter takes the class rather than a configured instance because it needs `Purchases.generateRevenueCatAnonymousAppUserId()` to switch to the anonymous subject, and because it reads the shared instance on every call: if `Purchases.configure()` runs again, the adapter follows the instance it returned.

## What it maps

| Perk                     | purchases-js                                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `granted`                | the key is in `customerInfo.entitlements.active`                                                                                                                                 |
| `denied`                 | it is not; a complete CustomerInfo lists every active entitlement                                                                                                                |
| `native`                 | `customerInfo.entitlements.all[key]`, active or not, or `null`                                                                                                                   |
| `recheckAt`              | an active entitlement's `expirationDate`; `null` for lifetime access                                                                                                             |
| identity `key`           | the shared instance's `getAppUserId()`, read before and after every read                                                                                                         |
| identity `id`            | the App User ID, or `null` when `isAnonymous()`                                                                                                                                  |
| `evidence.issuedAt`      | `customerInfo.requestDate`                                                                                                                                                       |
| `evidence.integrity`     | always `unknown`: purchases-js has no Trusted Entitlements                                                                                                                       |
| `evidence.source`        | always `unknown`: purchases-js requests CustomerInfo on every read, but with the browser's default cache mode and through `httpConfig.proxyURL` when set, so no answer is proven |
| `evidence.revalidatedAt` | always `null`, for the same reason                                                                                                                                               |

Access comes only from RevenueCat's own active flag. An expiry is a reason to read again, never a revocation.

## Identity

- A user id calls `changeUser`, also when switching from another user or from an anonymous one. The current user is not changed again.
- `null` calls `changeUser` with a new `Purchases.generateRevenueCatAnonymousAppUserId()`, unless the user is anonymous already.
- A read brackets `getCustomerInfo` between two `getAppUserId` calls, the second on the shared instance at that moment. If the user changed in between, also through a second `Purchases.configure()`, the read fails with `IDENTITY_MISMATCH` instead of labelling one user's entitlements as another's.

`changeUser` does not alias users: purchases made while anonymous stay with that anonymous App User ID. purchases-js offers an experimental `identifyUser` that aliases; the adapter does not call it.

## Updates and refresh

purchases-js reports no CustomerInfo changes, so the adapter registers no listener. Call `perk.refresh()` after a purchase through `purchase()` or `presentPaywall()` completes. Perk also reads again at an active entitlement's expiration date.

purchases-js keeps no cache of CustomerInfo, so `perk.refresh()` reads like any other read.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of `Purchases`, and its structural types are typechecked against `@revenuecat/purchases-js` 1.63.1. It reports no changes, so the suite's two change-event checks are skipped. By hand, not in CI, it ran with purchases-js 1.85.0 in Chromium against RevenueCat's Test Store on 2026-12-31: `denied` before a test purchase, `granted` after it and `perk.refresh()`, `denied` for another user, and `READ_FAILED` with a wrong key.
