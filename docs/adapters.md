---
description: "Every Perk adapter: the platform it runs on, whether it manages identity or has a fixed subject, and which change events make Perk read again, with the rules every adapter follows."
---

# Choose a provider

An adapter connects Perk to one entitlement authority. Your components never see it: they read entitlements by name, and the adapter decides how to ask the provider. Changing providers changes the line where the Perk is created.

| Package                                                                                                                          | Provider               | Platform                      | Identity                                                 | Change events                               |
| -------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ----------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| [`@priemskiyyy/perk-revenuecat`](adapters/revenuecat.md)                                                                         | RevenueCat             | React Native, Expo            | Managed: `logIn`, `logOut`                               | Customer info listener                      |
| [`@priemskiyyy/perk-revenuecat-web`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/revenuecat-web)             | RevenueCat Web         | Browser                       | Managed: `changeUser`                                    | None                                        |
| [`@priemskiyyy/perk-revenuecat-capacitor`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/revenuecat-capacitor) | RevenueCat             | Capacitor                     | Managed: `logIn`, `logOut`                               | Customer info listener                      |
| [`@priemskiyyy/perk-revenuecat-rest`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/revenuecat-rest)           | RevenueCat REST API v2 | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-adapty`](adapters/adapty.md)                                                                                 | Adapty                 | React Native, Expo            | Managed: `identify`, `logout`                            | `onLatestProfileLoad`                       |
| [`@priemskiyyy/perk-adapty-capacitor`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/adapty-capacitor)         | Adapty                 | Capacitor                     | Managed: `identify`, `logout`                            | `onLatestProfileLoad`                       |
| [`@priemskiyyy/perk-superwall`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/superwall)                       | Superwall              | Expo                          | Managed: `identify`, `reset`                             | Subscription status change                  |
| [`@priemskiyyy/perk-qonversion`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/qonversion)                     | Qonversion             | React Native                  | Managed: `identify`, `logout`                            | None: call `perk.refresh()`                 |
| [`@priemskiyyy/perk-http`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/http)                                 | Your own endpoint      | Browser, React Native, server | Fixed, or managed with your `identify`                   | Yours, with `watch`                         |
| [`@priemskiyyy/perk-stripe`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/stripe)                             | Stripe Entitlements    | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-chargebee`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/chargebee)                       | Chargebee              | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-stigg`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/stigg)                               | Stigg                  | Browser                       | Managed: `setCustomerId`, `clearCustomer`                | Entitlements updated                        |
| [`@priemskiyyy/perk-stigg-node`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/stigg-node)                     | Stigg                  | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-clerk`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/clerk)                               | Clerk Billing          | Browser, Expo                 | Fixed by the session: one Perk per user and organization | Clerk's listener, and the end of each token |
| [`@priemskiyyy/perk-kinde`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/kinde)                               | Kinde billing          | Browser                       | Fixed by the session: one Perk per user and organization | None                                        |
| [`@priemskiyyy/perk-schematic`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/schematic)                       | Schematic              | Browser, React Native, server | Managed: `context(id)`                                   | Yours, with `watch`                         |
| [`@priemskiyyy/perk-autumn`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/autumn)                             | Autumn                 | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-openmeter`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/openmeter)                       | OpenMeter              | Server                        | Fixed: one customer per Perk                             | None                                        |
| [`@priemskiyyy/perk-recurly`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/recurly)                           | Recurly                | Server                        | Fixed: one account per Perk                              | None                                        |
| [`@priemskiyyy/perk-salable`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/salable)                           | Salable                | Server                        | Fixed: one grantee per Perk                              | None                                        |

Packages without a page here are documented in their README, linked from the table. [Provider survey](providers.md) explains which providers fit and why.

**Managed** means `perk.identity()` switches the provider's subject. **Fixed** means the adapter cannot choose the subject, so `perk.identity()` rejects with `UNSUPPORTED` and you create one Perk per subject, as on a [server](server.md). An adapter without change events reads when you `start`, `refresh`, or a recheck is due.

## More than one shop

Each adapter above reads one authority. When people buy at more than one place, put [`perk-server`](purchases.md) on your server and `@priemskiyyy/perk-http` in the app. It has shops for RevenueCat, Adapty, Stripe, Polar, Paddle, Lemon Squeezy, Dodo Payments, Creem and Chargebee, and takes one of your own.

## Amounts

A [`limit()`](entitlements.md) needs an adapter that knows how many: `perk-http`, `perk-schematic`, `perk-autumn` and `perk-openmeter`. Over any other one it does not compile.

## Rules every adapter follows

- **Your application owns the SDK.** An SDK adapter takes the SDK you configured, typed structurally, so the adapter package imports no SDK. It never configures, signs out or deconfigures it.
- **The provider decides.** Access comes only from the provider's own decision, such as RevenueCat's active entitlements or Adapty's `isActive`. An adapter never computes access from expirations, trials, grace periods or renewal state. An expiry is only a reason to read again.
- **Whole-subject reads.** A read returns one snapshot of one subject that answers for every requested key: `denied` when a complete answer does not grant it, `unknown` when the provider cannot tell.
- **Change events are requests to read.** An adapter calls `invalidate` when the provider reports a change, even when the callback carries data: a payload that does not say whose it is is never published.
- **Honest evidence.** An adapter claims only what the provider proves; see [Evidence and rechecks](evidence.md).
- **No purchase APIs.** An adapter never calls a purchase, restore, sync or paywall API. Call those on the SDK yourself, then `perk.refresh()`.

## Your own backend

When your backend decides access, `@priemskiyyy/perk-http` reads it through your own client: [Your own backend](your-backend.md) goes from the endpoint to a start without internet.

For anything that is no request and an answer, such as an SDK that nobody covers yet, write an adapter with `createEntitlementAdapter`, in about forty lines, and run the conformance suite over it. See [Writing an adapter](writing-an-adapter.md).
