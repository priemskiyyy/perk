---
description: "Perk in React Native and Expo with the RevenueCat and Adapty adapters: configuring the SDK, starting at boot, switching users, refreshing after purchases, asking again in the foreground, and a start without internet."
---

# React Native and Expo

Perk and its React binding run unchanged in React Native and Expo. The hooks, the provider and the runtime are the same as on the web; only the adapter is mobile-specific.

| Provider   | Adapter                        | SDK                      |
| ---------- | ------------------------------ | ------------------------ |
| RevenueCat | `@priemskiyyy/perk-revenuecat` | `react-native-purchases` |
| Adapty     | `@priemskiyyy/perk-adapty`     | `react-native-adapty`    |

Both SDKs ship native code. Install and configure them as their own documentation describes for your setup, bare React Native or an Expo development build. The adapters add no native code.

## Create the Perk

Configure the SDK first, then create the Perk at module scope. The adapter takes the SDK you configured and never configures it.

::: code-group

```ts [RevenueCat]
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import Purchases from "react-native-purchases";

Purchases.configure({ apiKey: REVENUECAT_API_KEY });

export const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});
```

```ts [Adapty]
import { entitlement, Perk } from "@priemskiyyy/perk";
import { adapty } from "@priemskiyyy/perk-adapty";
import { adapty as adaptySdk } from "react-native-adapty";

await adaptySdk.activate(ADAPTY_PUBLIC_SDK_KEY);

export const perk = new Perk({
  adapter: adapty({ sdk: adaptySdk }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});
```

:::

The keys are the ones your provider project uses: RevenueCat entitlement identifiers, or Adapty access level ids. Both are public SDK keys; never ship a secret key in an app.

## Start at boot

Start once you know who is signed in, with the user id or `null` for an anonymous user, and provide the Perk:

```tsx
import { PerkProvider } from "@priemskiyyy/perk-react";

perk.start({ identity: session?.user.id ?? null }).catch(reportError);

export const App = () => (
  <PerkProvider perk={perk}>
    <Navigation />
  </PerkProvider>
);
```

Until the first snapshot is accepted, every entitlement is `unknown`: render a placeholder, not the paywall.

## Switch users with Perk

When a user signs in or out, switch with `perk.identity()`:

```ts
await perk.identity(user.id);
await perk.identity(null);
```

Never call `Purchases.logIn`, `logOut`, `adapty.identify` or `logout` yourself once Perk manages the SDK. Perk clears access before the provider switches and rejects a read of any subject it did not ask for, so a switch made behind its back shows as `IDENTITY_MISMATCH`, never as the wrong user's access. See [Identity](identity.md).

## Purchases, restores and paywalls

Perk never calls a purchase, restore, sync or paywall API. Call them on the SDK as usual, and refresh when they finish:

```ts
import Purchases from "react-native-purchases";

await Purchases.purchasePackage(selectedPackage);
await perk.refresh();
```

RevenueCat's customer info listener and Adapty's `onLatestProfileLoad` already make Perk read again after SDK activity, but only as a request to read: `refresh()` asks for the strongest read the adapter can do. For RevenueCat that deletes the SDK's cache first: refresh after purchases and restores, not at every return to the foreground or on a timer. Adapty has no cache invalidation, so its refresh reads like any other read.

## Returning to the foreground

A subscription can change while the app is in the background.

**With RevenueCat there is nothing to do.** Its SDK asks again when the app returns and its answer is older than about 5 minutes, and Perk hears of it. Do not call `refresh()` here: it deletes the SDK's cache first, so a customer who returns without internet, and then starts the app once more without internet, has no plan.

With Adapty, refresh when the app becomes active again:

```ts
import { AppState } from "react-native";

const subscription = AppState.addEventListener("change", (state) => {
  if (state !== "active") {
    return;
  }

  perk.refresh().catch(reportError);
});
```

Keep the subscription for as long as the Perk lives, and call `subscription.remove()` when you dispose it.

With your own backend you need none of that. `http` takes a `watch`, and asks again whenever it says so:

```ts
import { http } from "@priemskiyyy/perk-http";
import { AppState } from "react-native";

const adapter = http({
  request: ({ signal }) => api.entitlements({ signal }),
  watch: (invalidate) => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        invalidate();
      }
    });

    return () => subscription.remove();
  },
});
```

Perk calls `watch` when it starts and what it returned when it is disposed, so there is nothing to clean up. The read is an ordinary one: it may answer from memory, and several changes during a read share one follow-up. A push message or a socket fits in the same place.

## Without internet

With `http`, wrap the request in `remembered` to keep the last answer on the device, so a paying user who opens the app in a tunnel still has their plan:

```ts
import { http, remembered } from "@priemskiyyy/perk-http";

const adapter = http({
  identify: () => {},
  request: remembered({
    request: ({ signal }) => api.entitlements({ signal }),
    storage: {
      read: () => mmkv.getString("perk") ?? null,
      write: (text) => mmkv.set("perk", text),
    },
  }),
});
```

`identify` runs before the first read, so it must not ask a server about somebody who is signed in already, or the start fails without internet. Here the app has its own sign-in, and there is nothing left to do. [Your own backend](your-backend.md) has the whole way.

In a tunnel a request often hangs instead of failing, so after 8 seconds the last answer comes, too; `patience` changes that. What was granted stays granted until its end, and is `unknown` after it: a phone without internet cannot know whether a plan was renewed. The [package's README](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/http#without-internet) has every case. RevenueCat and Adapty keep a cache of their own in the SDK, so their adapters need none.

## What was verified

The adapters run the Perk conformance suite and their own tests against in-process fakes of the SDKs, and their structural types are typechecked against the real SDK packages. The RevenueCat adapter also ran by hand on an Android phone, an iPhone and in an iOS simulator against RevenueCat's Test Store; [its page](adapters/revenuecat.md#what-was-verified) says what was seen. The Adapty adapter has not run on a device or against Adapty's backend from this repository.
