# @priemskiyyy/perk-stigg

Stigg's browser client as [Perk](../../core)'s entitlement authority. You pass in the client your application initialized, so this package imports no SDK. For the server, use [`@priemskiyyy/perk-stigg-node`](../stigg-node).

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-stigg @stigg/js-client-sdk
```

## Create a Perk

Initialize Stigg without a `customerId`, and let Perk set the customer:

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { stigg } from "@priemskiyyy/perk-stigg";
import { Stigg } from "@stigg/js-client-sdk";

const client = Stigg.initialize({ apiKey: STIGG_CLIENT_API_KEY });

export const perk = new Perk({
  adapter: stigg({ sdk: client }),
  schema: { premium: entitlement({ key: "feature-premium" }) },
});

await perk.start({ identity: customer?.id ?? null });
```

`perk.native` is the Stigg client, `perk.snapshot` is Stigg's `BooleanEntitlement` answer for every requested feature, keyed by feature id, and an entitlement's `native` is its answer, with the denial reason.

## What it maps

| Perk            | Stigg                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| entitlement key | the feature id                                                                                              |
| `granted`       | `getBooleanEntitlement` answers `hasAccess`                                                                 |
| `denied`        | it answers no access, such as for a feature the customer's subscription does not include                    |
| `unknown`       | the answer `isFallback`: no customer is loaded, or Stigg could not load it, whatever the fallback says      |
| `native`        | the `BooleanEntitlement` answer                                                                             |
| `recheckAt`     | always `null`                                                                                               |
| identity        | the customer Perk set, `{ id, key }` both its id; without one, the one anonymous subject                    |
| `evidence`      | unknown throughout: answers come from the entitlements Stigg loaded, and a reload may be served by its edge |

Numeric, metered, enum and credit entitlements stay on the client: Perk reads boolean access only.

## Identity

- A user id calls `setCustomerId`, which Stigg skips for the customer it already has.
- `null` calls `clearCustomer`. Stigg has no anonymous subjects, so without a customer Perk is on one anonymous subject, and every entitlement is Stigg's fallback, so `unknown`.
- Stigg offers no way to read its current customer, so a read names the customer Perk set. A read fails with `IDENTITY_MISMATCH` when Stigg has a customer that Perk did not set, such as one passed to `Stigg.initialize()`. A customer set through Stigg directly after Perk set its own cannot be detected: switch customers only with `perk.identity()`.
- `setCustomerId` is called with the customer id alone, and Stigg drops a customer token or resource id set before. If your Stigg environment requires customer tokens, this adapter cannot switch customers yet.

## Updates and refresh

`entitlementsUpdated` only asks Perk to read again. `perk.refresh()` calls Stigg's `refresh()`, which reloads the customer's entitlements, before reading.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the Stigg client, and its structural types are typechecked against `@stigg/js-client-sdk` 6.10.0 and 5.1.0. It has not run in a browser or against Stigg's API from this repository.
