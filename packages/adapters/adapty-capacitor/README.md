# @priemskiyyy/perk-adapty-capacitor

Adapty's Capacitor plugin as [Perk](../../core)'s entitlement authority. You pass in the `adapty` instance your application activated, so this package imports no SDK.

## Installation

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-adapty-capacitor @adapty/capacitor
```

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { adaptyCapacitor } from "@priemskiyyy/perk-adapty-capacitor";
import { adapty } from "@adapty/capacitor";

await adapty.activate({ apiKey: ADAPTY_PUBLIC_SDK_KEY });

export const perk = new Perk({
  adapter: adaptyCapacitor({ sdk: adapty }),
  schema: { premium: entitlement() },
});

await perk.start({ identity: user?.id ?? null });
```

`perk.native` is the `adapty` instance, `perk.snapshot` is the accepted `AdaptyProfile`, and an entitlement's `native` is its `AdaptyAccessLevel`.

## What it maps

| Perk           | Adapty                                                                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `granted`      | the access level exists and `isActive` is true                                                                                                 |
| `denied`       | it is inactive, or the profile has no such access level                                                                                        |
| `native`       | `profile.accessLevels[key]`, active or not, or `null`                                                                                          |
| `recheckAt`    | an active access level's `expiresAt`; `null` for lifetime access                                                                               |
| identity `key` | `profile.profileId`                                                                                                                            |
| identity `id`  | `profile.customerUserId`, or `null` for an anonymous profile                                                                                   |
| `evidence`     | unknown throughout: `getProfile()` falls back to Adapty's cache without saying so, and grants local access levels offline without marking them |

Grace periods, trials, refunds and renewal details stay on the native access level. Access comes only from `isActive`.

## Identity

- A user id calls `identify({ customerUserId })`, unless the profile already belongs to that user.
- `null` calls `logout()`, which creates a new anonymous profile, unless the profile is anonymous already.

## Updates and refresh

`onLatestProfileLoad` only asks Perk to read again. The plugin answers with the listener's handle asynchronously, so a dispose before the handle arrives removes the listener once it does. If the plugin rejects the registration, Perk still reads but hears of no changes; a rejected removal is dropped, and the listener stays silent after dispose either way.

Adapty has no cache invalidation, so `perk.refresh()` reads `getProfile()` like any other read. On the web platform the plugin rejects every call.

## Tests

The adapter runs the Perk conformance suite and its own tests against an in-process fake of `adapty`, and its structural types are typechecked against `@adapty/capacitor` 4.1.3. It has not run on a device or against Adapty's backend from this repository.
