# @priemskiyyy/perk-schematic

Schematic as [Perk](../../core)'s entitlement authority, with the amounts of its metered features. It asks the API that Schematic's own client asks, so there is no SDK to install.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-schematic
```

## Create a Perk

```ts
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { schematic } from "@priemskiyyy/perk-schematic";

export const perk = new Perk({
  adapter: schematic({
    apiKey: SCHEMATIC_PUBLISHABLE_KEY,
    context: (id) => ({
      company: { id: team.id },
      user: { id: id ?? visitorId },
    }),
  }),
  schema: { premium: entitlement(), exports: limit() },
});

await perk.start({ identity: user?.id ?? null });
```

`context` says who stands behind a user id, with the keys that you gave to Schematic. `null` is somebody who is not signed in. In an app the key is a publishable one.

`perk.native` is `null`, because there is no client. `perk.snapshot` is Schematic's answer for every flag, and the `native` of an entitlement or a limit is its answer as the API sends it, with usage, reason and rule.

## What it maps

| Perk        | Schematic                                                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| key         | the key of the flag                                                                                                                  |
| `granted`   | its check says `true`                                                                                                                |
| `denied`    | its check says `false`, also once a metered feature is used up                                                                       |
| `unknown`   | no check, one with an `error`, or one without a `flag_id`, which is a flag that Schematic has not got                                |
| a limit     | the allocation, and `unlimited` when Schematic says so. Granted without one, it is `unknown`, never unlimited                        |
| `recheckAt` | when the usage starts from zero                                                                                                      |
| identity    | the user id, with the whole context in the key                                                                                       |
| `evidence`  | `source: "network"` and `revalidatedAt`, the moment of the answer. `issuedAt` is null and `integrity` unknown: the API names neither |

Once a metered feature is used up, Schematic says no to it, so its limit reads `0`. To show "10 of 10", read the usage and the allocation from `native`.

An outage or a refused key fails the read, and what somebody has stays as it is.

## Identity

`perk.identity(id)` asks for whom `context` names, and only the answer to that question counts. **Somebody in another company is another subject, so create another Perk for it.** A Perk whose `context` begins to say something else for the same id holds nothing: everything is `unknown`, and the read fails with `IDENTITY_MISMATCH`.

An environment that wants signed contexts gets the signature from your server, for each read:

```ts
schematic({
  apiKey: SCHEMATIC_PUBLISHABLE_KEY,
  context,
  getContextSignature: (context, { signal }) =>
    api.signContext(context, { signal }),
});
```

## Updates and refresh

Perk reads at the start, a minute after a reset, so that a clock that is a little ahead does not ask too early, and when you call `perk.refresh()`. With `watch` it also reads when you say so: when the app comes to the front, or when the client that you have anyway hears of a change:

```ts
schematic({
  apiKey: SCHEMATIC_PUBLISHABLE_KEY,
  context,
  watch: (invalidate) => client.addFlagCheckListener("exports", invalidate),
});
```

## Why not over the client

`@schematichq/schematic-js` 1.26.0 keeps answers for several contexts over one web socket, and gives an answer to whichever context it is on when it comes. After a switch, the answer of the user before could so be read as the one of the new user, and it was kept for the next visit. An answer over HTTP belongs to its own question.

## Tests

The adapter runs the Perk conformance suite and its own tests against a fake of the API. Its request, and how it reads an answer, are compared with `@schematichq/schematic-js` 1.26.0 itself. It has not run in a browser, in React Native or against Schematic from this repository.
