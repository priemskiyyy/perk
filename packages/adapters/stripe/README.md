# @priemskiyyy/perk-stripe

Stripe Entitlements as [Perk](../../core)'s entitlement authority on the server. You pass in the Stripe client your server created and the customer to read, so this package imports no SDK.

It reads Stripe's own entitlements, for one customer in one request. When people also pay somewhere else, or your plans decide what a subscription opens, use [`@priemskiyyy/perk-server`](../../server) instead.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-stripe stripe
```

## One Perk per request

The subject is the Stripe customer you name, fixed for the Perk's life. Create a Perk for the request, start it, read it, and dispose it. Never share one across requests or customers.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { stripe } from "@priemskiyyy/perk-stripe";
import Stripe from "stripe";

const client = new Stripe(STRIPE_SECRET_KEY);

const schema = {
  premium: entitlement(),
  exports: entitlement({ key: "pro_exports" }),
};

export const getPremiumAccess = async (customer: string) => {
  const perk = new Perk({ adapter: stripe({ sdk: client, customer }), schema });

  try {
    await perk.start();

    return perk.entitlement("premium").get();
  } finally {
    perk.dispose();
  }
};
```

`perk.native` is the Stripe client, `perk.snapshot` is the customer's list of `Stripe.Entitlements.ActiveEntitlement`, and an entitlement's `native` is its active entitlement record. `perk.identity()` rejects with `UNSUPPORTED`.

Your Stripe secret key stays on the server. Never ship it, or this adapter, to a browser or an app.

## What it maps

| Perk                     | Stripe                                                                       |
| ------------------------ | ---------------------------------------------------------------------------- |
| `granted`                | the customer's active entitlements list a feature with this `lookup_key`     |
| `denied`                 | they do not; the adapter pages through the whole list, 100 records at a time |
| `native`                 | the active entitlement record, or `null`                                     |
| `recheckAt`              | always `null`: active entitlements carry no end date                         |
| identity                 | `{ id: customer, key: customer }`                                            |
| `evidence.source`        | `network`: every read calls Stripe's API, and the client keeps no cache      |
| `evidence.revalidatedAt` | when the last page arrived, by Perk's clock                                  |
| `evidence.issuedAt`      | `null`: the list carries no timestamp                                        |
| `evidence.integrity`     | `unknown`                                                                    |

Access comes only from Stripe's active entitlements. Subscriptions, invoices and payment state are Stripe's to turn into entitlements.

## Updates, refresh and aborts

Stripe pushes changes through webhooks, not through the client, so the adapter reports no changes. Every read is a fresh API read, so `perk.refresh()` reads the same way `perk.start()` does.

The Stripe client takes no abort signal. When Perk gives up on a read, the adapter stops paging, and the request already in flight still completes.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the Stripe client, and its structural types are typechecked against `stripe` 23.4.0, 23.0.0 and 22.6.2. Stripe's own library, answered by the tests instead of the network, reads the same through it on every page. Stripe's `stripe-mock`, which checks each request against their description of the API, takes it, too. By hand, not in CI, it ran with stripe 23.4.0 against a Stripe sandbox on 2026-12-31: `denied` before a subscription, `granted` with it, `denied` after cancelling it, and `READ_FAILED` for an unknown customer and a wrong key.
