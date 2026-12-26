---
description: "Adapty's React Native SDK as Perk's entitlement authority: installation, what an AdaptyProfile maps to, identity through identify and logout, change events, refresh and what was verified."
---

# Adapty

`@priemskiyyy/perk-adapty` makes Adapty's React Native SDK, `react-native-adapty`, Perk's entitlement authority. You pass in the `adapty` instance your application activated, so the adapter imports no SDK and never activates it.

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-adapty react-native-adapty
```

`react-native-adapty` is an optional peer dependency, from 4.0.0 up to but excluding 5. Install it yourself, as Adapty's documentation describes for bare React Native or an Expo development build.

## Create a Perk

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { adapty } from "@priemskiyyy/perk-adapty";
import { adapty as adaptySdk } from "react-native-adapty";

await adaptySdk.activate(ADAPTY_PUBLIC_SDK_KEY);

export const perk = new Perk({
  adapter: adapty({ sdk: adaptySdk }),
  schema: { premium: entitlement() },
});

await perk.start({ identity: user?.id ?? null });
```

The schema's provider keys are Adapty access level ids. `perk.native` is the `adapty` instance, `perk.snapshot` is the accepted `AdaptyProfile`, and an entitlement's `native` is its `AdaptyAccessLevel`.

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

- A user id calls `identify`, unless the profile already belongs to that user.
- `null` calls `logout`, which creates a new anonymous profile, unless the profile is anonymous already.

Once Perk manages `adapty`, never call `identify` or `logout` yourself; see [Identity](../identity.md#subjects-switched-outside-perk).

## Updates and refresh

`onLatestProfileLoad` only asks Perk to read again. Adapty has no cache invalidation, so `perk.refresh()` reads `getProfile()` like any other read.

## What it never calls

The adapter's structural type has no purchase, restore or paywall method, so it cannot call one. Purchases and paywalls stay on `adapty` itself: call them there, then `perk.refresh()`.

## What was verified

The adapter runs the Perk conformance suite and its own tests against an in-process fake of `adapty`, and its structural types are typechecked against `react-native-adapty`. It has not run on a device or against Adapty's backend from this repository.
