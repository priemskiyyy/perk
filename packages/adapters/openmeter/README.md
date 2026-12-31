# @priemskiyyy/perk-openmeter

OpenMeter as [Perk](../../core)'s entitlement authority on the server, with the amounts of its metered entitlements. You pass in the client your server created and the customer to read, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-openmeter @openmeter/sdk@beta
```

## One Perk per request

The subject is the customer you name, by the id at OpenMeter or by your own key, fixed for the Perk's life.

```ts
import { OpenMeter } from "@openmeter/sdk";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { openmeter } from "@priemskiyyy/perk-openmeter";

const client = new OpenMeter({ apiKey: OPENMETER_API_KEY });

const schema = { premium: entitlement(), exports: limit() };

export const getAccess = async (customer: string) => {
  const perk = new Perk({
    adapter: openmeter({ sdk: client, customer }),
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

`perk.native` is the client, `perk.snapshot` is the customer's entitlements by feature, and the `native` of an entitlement or a limit is its `EntitlementValue`, with balance, usage and overage. `perk.identity()` rejects with `UNSUPPORTED`.

## What it maps

| Perk        | OpenMeter                                                                                                                                                              |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| key         | the key of the feature                                                                                                                                                 |
| `granted`   | the customer's access says `hasAccess`                                                                                                                                 |
| `denied`    | it does not, also once a metered feature is used up, or it does not name the feature                                                                                   |
| a limit     | `totalAvailableGrantAmount`: every grant that is active now, and what was already used of those that have ended. Granted without one, it is `unknown`, never unlimited |
| `recheckAt` | always `null`: the answer names no date                                                                                                                                |
| identity    | `{ id: customer, key: customer }`                                                                                                                                      |
| `evidence`  | `network`, revalidated when the answer arrived, by Perk's clock                                                                                                        |

With a soft limit, OpenMeter lets them go on past the amount: the entitlement stays `granted`, and the limit is still that amount.

Every read is one request, and Perk's abort signal ends it. The adapter reports no changes.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of the client, and its structural types are typechecked against `@openmeter/sdk` 1.0.0-beta.240. OpenMeter's own library, answered by the tests instead of the network, reads the same through it. By hand, it ran against a real OpenMeter 1.0.0-beta.240 in Docker, with a boolean, a static, a metered and a soft entitlement, before and after they were used up, and read what the table above says. No test here repeats that. The SDK is a beta, so its shape may still change.
