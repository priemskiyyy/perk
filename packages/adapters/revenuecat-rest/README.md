# @priemskiyyy/perk-revenuecat-rest

RevenueCat's REST API v2 as [Perk](../../core)'s entitlement authority on a server, for one customer. It reads with `fetch`, so this package depends on no SDK.

The key is a **secret** API v2 key: keep it on the server, in your secret store, and never ship it to a browser or an app. It needs `project_configuration:entitlements:read` and `customer_information:customers:read`. The adapter sends it to `https://api.revenuecat.com` only, and never puts it in an error.

It reads one customer in one request. When people also pay on the web, or you want to hear of changes, use [`@priemskiyyy/perk-server`](../../server) instead.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-revenuecat-rest
```

## One Perk per request

The subject is fixed to one customer, so create a Perk for each request, read it, and dispose it. Never share one across requests or users.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecatRest } from "@priemskiyyy/perk-revenuecat-rest";

const schema = { premium: entitlement() };

export const hasPremium = async (userId: string) => {
  const perk = new Perk({
    adapter: revenuecatRest({
      project: {
        id: REVENUECAT_PROJECT_ID,
        key: process.env.REVENUECAT_SECRET_KEY,
      },
      customer: userId,
    }),
    schema,
  });

  try {
    await perk.start({ identity: userId });

    return perk.entitlement("premium").get() === "granted";
  } finally {
    perk.dispose();
  }
};
```

`customer` is the App User ID your apps log in with. `fetch` defaults to the global one; pass your own to add retries or tracing, as long as it reaches RevenueCat. `perk.native` is `null`, `perk.snapshot` is the customer's active entitlements as RevenueCat listed them, and an entitlement's `native` is its active entitlement, or `null`.

## What it maps

Every read lists the project's entitlements, to name them by lookup key as every other Perk RevenueCat adapter does, then the customer's active entitlements. It follows every page, 100 items at a time, so a read makes at least two requests.

| Perk                     | RevenueCat                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `granted`                | the customer's active entitlements list the entitlement with that `lookup_key`                                |
| `denied`                 | they do not; a customer RevenueCat has never seen (`404 resource_missing`) is denied everything               |
| `unknown`                | an active entitlement is missing from the project's list, so a key the list does not name cannot be ruled out |
| `native`                 | the active entitlement, with its `entitlement_id` and `expires_at`, or `null`                                 |
| `recheckAt`              | an active entitlement's `expires_at`; `null` for lifetime access                                              |
| identity                 | `{ id: customer, key: customer }`; `perk.identity()` rejects with `UNSUPPORTED`                               |
| `evidence.source`        | `network`: every read is a request to RevenueCat's API                                                        |
| `evidence.revalidatedAt` | when the last page arrived, on Perk's clock                                                                   |
| `evidence.issuedAt`      | `null`: the API gives no time for the answer                                                                  |
| `evidence.integrity`     | `unknown`: the answer is not signed                                                                           |

A project RevenueCat does not have, or cannot show this key, fails the read instead of denying. So does any other error status, with RevenueCat's error type and message, and any answer that is not the list RevenueCat documents, or whose next page points outside `https://api.revenuecat.com`.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the API, built from RevenueCat's API v2 reference. By hand, not in CI, it ran against RevenueCat's API v2 on 2026-12-31, with a key that has only the two permissions above: `granted` after a Test Store purchase, `denied` for a customer without one and for an unknown customer, and `READ_FAILED` with a wrong key or project.
