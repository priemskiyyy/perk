# @priemskiyyy/perk-stigg-node

Stigg as [Perk](../../core)'s entitlement authority on the server. You pass in the Stigg Node client your server initialized and the customer to read, so this package imports no SDK. For the browser, use [`@priemskiyyy/perk-stigg`](../stigg).

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-stigg-node @stigg/node-server-sdk
```

## One Perk per request

The subject is the Stigg customer you name, fixed for the Perk's life. Create a Perk for the request, start it, read it, and dispose it. Never share one across requests or customers.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { stiggNode } from "@priemskiyyy/perk-stigg-node";
import { Stigg } from "@stigg/node-server-sdk";

const client = Stigg.initialize({ apiKey: STIGG_SERVER_API_KEY });

await client.waitForInitialization();

const schema = { premium: entitlement({ key: "feature-premium" }) };

export const getPremiumAccess = async (customer: string) => {
  const perk = new Perk({
    adapter: stiggNode({ sdk: client, customer }),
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

`perk.native` is the Stigg client, `perk.snapshot` is Stigg's `BooleanEntitlement` answer for every requested feature, keyed by feature id, and an entitlement's `native` is its answer, with the denial reason. `perk.identity()` rejects with `UNSUPPORTED`.

Your Stigg server API key stays on the server. Never ship it, or this adapter, to a browser or an app.

## What it maps

| Perk            | Stigg                                                                                                    |
| --------------- | -------------------------------------------------------------------------------------------------------- |
| entitlement key | the feature id                                                                                           |
| `granted`       | `getBooleanEntitlement` answers `hasAccess`                                                              |
| `denied`        | it answers no access, such as for a feature the subscription does not include or an unknown customer     |
| `unknown`       | the answer `isFallback`: Stigg could not reach the customer's state, whatever the fallback says          |
| `native`        | the `BooleanEntitlement` answer                                                                          |
| `recheckAt`     | always `null`                                                                                            |
| identity        | `{ id: customer, key: customer }`                                                                        |
| `evidence`      | unknown throughout: the client answers from its cache and refetches only on a miss, without saying which |

Each requested feature is one `getBooleanEntitlement` read. Stigg's bulk read is not used: when Stigg cannot serve it, it answers with the configured fallbacks alone, and a feature missing from that answer would look denied.

Numeric, metered, enum and credit entitlements stay on the client: Perk reads boolean access only.

## Updates and refresh

A Perk lives for one request, so the adapter reports no changes. `perk.refresh()` reads the same way `perk.start()` does.

The client takes no abort signal. Its reads never throw: an unreachable state answers with a fallback, which Perk reads as `unknown`.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the Stigg client, and its structural types are typechecked against `@stigg/node-server-sdk` 6.9.0 and 5.1.0. It has not run against Stigg's API from this repository.
