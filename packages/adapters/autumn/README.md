# @priemskiyyy/perk-autumn

Autumn as [Perk](../../core)'s entitlement authority on the server, with the amounts of its metered features. You pass in the client your server created and the customer to read, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-autumn autumn-js
```

## One Perk per request

The subject is the customer you name, fixed for the Perk's life. Create a Perk for the request, start it, read it, and dispose it.

```ts
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { autumn } from "@priemskiyyy/perk-autumn";
import { Autumn } from "autumn-js";

const client = new Autumn({ secretKey: AUTUMN_SECRET_KEY });

const schema = { premium: entitlement(), messages: limit() };

export const countMessages = async (customer: string) => {
  const perk = new Perk({ adapter: autumn({ sdk: client, customer }), schema });

  try {
    await perk.start();

    return perk.limit("messages").get();
  } finally {
    perk.dispose();
  }
};
```

`perk.native` is the client, `perk.snapshot` is Autumn's answer for every requested feature, and the `native` of an entitlement or a limit is its answer, with the balance or the flag. `perk.identity()` rejects with `UNSUPPORTED`. The secret key stays on the server.

## What it maps

| Perk        | Autumn                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------ |
| key         | the id of the feature                                                                                        |
| `granted`   | `check` says `allowed`                                                                                       |
| `denied`    | it does not, also once a metered feature is used up                                                          |
| `unknown`   | it lets everybody in for this feature, see below                                                             |
| a limit     | `granted` of the feature's own balance, or `unlimited`. One that draws on shared credits has none: `unknown` |
| `recheckAt` | when the flag ends, or when the balance starts anew                                                          |
| identity    | `{ id: customer, key: customer }`                                                                            |
| `evidence`  | `network`, revalidated when the last answer arrived, by Perk's clock                                         |

**Autumn lets everybody in when a service behind it is down.** Such an answer names neither a flag nor a balance, so here it is no "yes". That one feature is `unknown`. In a Perk that lives longer and had a real answer for it, the read fails instead, so everybody keeps what they had.

## What it asks

One request for the customer, and then one `check` for each requested feature, side by side. No usage is ever recorded. The customer has to exist: one whom Autumn does not know fails the read with `READ_FAILED`, and is not created.

Every read is a new one, so `perk.refresh()` reads the same way `perk.start()` does. The adapter reports no changes.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the client, and its structural types are typechecked against `autumn-js` 1.6.190. Autumn's own library, answered by the tests instead of the network, reads the same through it. It has not run against Autumn from this repository. The answer of the client while Autumn cannot be reached was measured with that version; the one that Autumn itself gives during an outage is taken from its declarations.
