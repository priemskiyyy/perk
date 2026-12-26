# @priemskiyyy/perk-salable

Salable's entitlements as [Perk](../../core)'s entitlement authority on the server. You pass in the client your server created and the grantee to read, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-salable @salable/sdk
```

## One Perk per request

The subject is the grantee you name, by your own id, fixed for the Perk's life.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { salable } from "@priemskiyyy/perk-salable";
import { Salable } from "@salable/sdk";

const client = new Salable(SALABLE_API_KEY);

const schema = { premium: entitlement() };

export const getPremiumAccess = async (userId: string) => {
  const perk = new Perk({
    adapter: salable({ sdk: client, grantee: userId }),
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

Somebody can be in the groups of several owners. `salable({ sdk: client, grantee: userId, owner: teamId })` asks only for what that owner's subscriptions bring.

`perk.native` is the client, `perk.snapshot` is Salable's list, and an entitlement's `native` is its entry. `perk.identity()` rejects with `UNSUPPORTED`.

## What it maps

| Perk        | Salable                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------- |
| key         | the `value` of an entitlement                                                                      |
| `granted`   | Salable lists it for the grantee                                                                   |
| `denied`    | it does not; one request brings the whole list                                                     |
| `unknown`   | the key is the name of a meter or a token, which the answer for an owner lists beside entitlements |
| `recheckAt` | the entry's `expiryDate`                                                                           |
| identity    | `{ id: grantee, key: grantee }`                                                                    |
| `evidence`  | `network`, revalidated when the answer arrived, by Perk's clock                                    |

Salable signs its answer. The adapter does not check the signature, so the integrity is `unverified`.

The adapter reports no changes, so `perk.refresh()` reads the same way `perk.start()` does. The client takes no abort signal.

A grantee that Salable does not know fails the read with `READ_FAILED`, so everything is `unknown` and not `denied`. Somebody who never bought anything is usually no grantee yet. Create one when they sign up, and Salable answers with an empty list, which is a real `denied`.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake, and once more over the real `@salable/sdk` 1.0.82 with a pretend server behind it. It has not run against Salable from this repository.
