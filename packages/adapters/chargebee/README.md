# @priemskiyyy/perk-chargebee

Chargebee's entitlements as [Perk](../../core)'s entitlement authority on the server. You pass in the Chargebee client your server configured and the customer to read, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-chargebee chargebee
```

## One Perk per request

The subject is the Chargebee customer you name, fixed for the Perk's life. Create a Perk for the request, start it, read it, and dispose it. Never share one across requests or customers.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { chargebee } from "@priemskiyyy/perk-chargebee";
import Chargebee from "chargebee";

const client = new Chargebee({
  site: CHARGEBEE_SITE,
  apiKey: CHARGEBEE_API_KEY,
});

const schema = { premium: entitlement(), exports: entitlement() };

export const getPremiumAccess = async (customer: string) => {
  const perk = new Perk({
    adapter: chargebee({ sdk: client, customer }),
    schema,
  });

  try {
    await perk.start();

    return perk.entitlement("premium").get();
  } finally {
    perk.dispose();
  }
};
```

`perk.native` is the Chargebee client, `perk.snapshot` is the customer's list of `CustomerEntitlement`, and an entitlement's `native` is its record, with the entitlement level in `value` and `name`. `perk.identity()` rejects with `UNSUPPORTED`.

Your Chargebee API key stays on the server. Never ship it, or this adapter, to a browser or an app.

## What it maps

| Perk                     | Chargebee                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------- |
| entitlement key          | `feature_id`                                                                                      |
| `granted`                | the feature's customer entitlement has `is_enabled`                                               |
| `denied`                 | it is disabled, or the customer's active and non-renewing subscriptions give no entitlement to it |
| `native`                 | the customer entitlement, or `null`                                                               |
| `recheckAt`              | always `null`                                                                                     |
| identity                 | `{ id: customer, key: customer }`                                                                 |
| `evidence.source`        | `network`: every read calls Chargebee's API, and the client keeps no cache                        |
| `evidence.revalidatedAt` | when the last page arrived, by Perk's clock                                                       |
| `evidence.issuedAt`      | `null`: the list carries no timestamp                                                             |
| `evidence.integrity`     | `unknown`                                                                                         |

Reads ask for `consolidate_entitlements`, Chargebee's own view of each feature across all of the customer's subscriptions, so Chargebee decides how subscriptions combine and Perk never does. The adapter pages through the whole list, 100 records at a time.

Chargebee documents this list as eventually consistent: a subscription change can take a moment to show. A Perk reads what Chargebee answers at that moment.

## Updates, refresh and aborts

Chargebee pushes changes through webhooks, not through the client, so the adapter reports no changes. Every read is a fresh API read, so `perk.refresh()` reads the same way `perk.start()` does.

The Chargebee client takes no abort signal. When Perk gives up on a read, the adapter stops paging, and the request already in flight still completes.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the Chargebee client, and its structural types are typechecked against `chargebee` 3.33.0. Chargebee's own library, answered by the tests instead of the network, reads the same through it on every page. It has not run against Chargebee's API from this repository.
