# @priemskiyyy/perk-recurly

Recurly's entitlements as [Perk](../../core)'s entitlement authority on the server. You pass in the client your server created and the account to read, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-recurly recurly
```

## One Perk per request

The subject is the account you name, fixed for the Perk's life. Recurly takes its own id, or `code-` and the code that you gave to the account.

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { recurly } from "@priemskiyyy/perk-recurly";
import Recurly from "recurly";

const client = new Recurly.Client(RECURLY_API_KEY);

const schema = { premium: entitlement() };

export const getPremiumAccess = async (code: string) => {
  const perk = new Perk({
    adapter: recurly({ sdk: client, account: `code-${code}` }),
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

`perk.native` is the client, `perk.snapshot` is the account's list of `Entitlement`, and an entitlement's `native` is its record, with the subscriptions that granted it. `perk.identity()` rejects with `UNSUPPORTED`.

## What it maps

| Perk        | Recurly                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------- |
| key         | the code of the customer permission                                                                 |
| `granted`   | Recurly lists it for the account: for subscriptions that are active, or canceled and still paid for |
| `denied`    | it does not; the adapter reads the whole list, page by page                                         |
| `recheckAt` | always `null`: the list names no end                                                                |
| identity    | `{ id: account, key: account }`                                                                     |
| `evidence`  | `network`, revalidated when the last page arrived, by Perk's clock                                  |

The adapter reports no changes, so `perk.refresh()` reads the same way `perk.start()` does. The client takes no abort signal: when Perk gives up on a read, the adapter asks for no further page.

An account that Recurly does not know fails the read with `READ_FAILED`, so everything is `unknown` and not `denied`.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the client, and its structural types are typechecked against `recurly` 4.85.0. Recurly's own library, answered by the tests instead of the network, reads the same through it on every page. It has not run against Recurly from this repository.
