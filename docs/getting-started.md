---
description: "Build a working React entitlement setup in five minutes: declare a schema, register the Perk, start it, read access by name and switch users, with no provider account."
---

# Getting started

This walkthrough builds a React page whose entitlements follow the signed-in user. It uses Perk's mock adapter, so you need no provider account and no server. At the end you replace one line to read the same entitlements from RevenueCat, Adapty or your own backend.

## 1. Install

::: code-group

```sh [pnpm]
pnpm add @priemskiyyy/perk @priemskiyyy/perk-react
```

```sh [npm]
npm install @priemskiyyy/perk @priemskiyyy/perk-react
```

```sh [yarn]
yarn add @priemskiyyy/perk @priemskiyyy/perk-react
```

```sh [bun]
bun add @priemskiyyy/perk @priemskiyyy/perk-react
```

:::

The core has no dependencies. The React binding needs React 18.2 or 19.

## 2. Declare the entitlements

```ts
// src/perk.ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";

export const provider = createMockAdapter({
  entitlements: { premium: "granted" },
});

export const perk = new Perk({
  adapter: provider.adapter,
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
```

The schema lists the entitlements your code checks, by the names your code uses. `key` maps a name to the provider's own name when they differ, so `exports` reads the provider's `pro_exports`.

`createMockAdapter` is a scriptable provider that Perk ships for tests and prototypes. Its decisions are keyed by provider key, and a key it does not hold is `denied`: here `premium` is granted and `pro_exports` is denied.

The `Register` block tells the React hooks which Perk the provider carries, so `useEntitlement("premium")` autocompletes and a typo is a type error. You write it once.

## 3. Start the Perk and provide it

```tsx
// src/main.tsx
import { PerkProvider } from "@priemskiyyy/perk-react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { perk } from "./perk";

perk.start({ identity: "user_1" }).catch(console.error);

const root = document.getElementById("root");

if (root !== null) {
  createRoot(root).render(
    <PerkProvider perk={perk}>
      <App />
    </PerkProvider>,
  );
}
```

`start` opens the adapter, switches the provider to `user_1` and reads once. Creating the Perk does nothing on its own, and neither does the provider: the application decides when entitlements load, with `start`, and when they stop, with `dispose`.

You do not have to await `start`. Until the first snapshot is accepted, every entitlement is `unknown`. The promise rejects when the switch or the read fails, so give it a `catch`; access stays `unknown` and the status reports the error.

## 4. Read access in components

```tsx
// src/App.tsx
import { useEntitlement, usePerk } from "@priemskiyyy/perk-react";

export const App = () => {
  const premium = useEntitlement("premium");
  const exportsAccess = useEntitlement("exports");
  const perk = usePerk();

  const handleSignOutPress = () => {
    perk.identity(null).catch(console.error);
  };

  if (premium === "unknown") {
    return <p>Checking your plan…</p>;
  }

  return (
    <main>
      <p>{premium === "granted" ? "Premium" : "Free plan"}</p>
      <p>
        {exportsAccess === "granted" ? "Exports are on" : "Exports need Pro"}
      </p>
      <button onClick={handleSignOutPress}>Sign out</button>
    </main>
  );
};
```

`useEntitlement` returns `unknown`, `granted` or `denied`, and re-renders only when that access changes, not when a read starts or ends. `usePerk` returns the provided Perk, for switching users and refreshing.

Press the button. `identity(null)` makes every entitlement `unknown` before the provider is asked for anything, switches the provider to an anonymous subject, and publishes that subject's snapshot once it is read. The page shows "Checking your plan…" in between, and never the previous user's plan.

After that it says "Premium" again. That is the mock's answer about the new subject: it decides the same for everybody, until you change it.

## 5. Change a decision

The mock behaves like a provider SDK: change its state and report the change, and Perk reads again.

```ts
import { provider } from "./perk";

provider.entitlements.set("pro_exports", "granted");
provider.update();
```

`update` stands for the SDK's change event. Perk treats every change event as a request to read, never as data, and publishes the new snapshot in one commit.

## 6. Use a real provider

Replace the mock with an adapter over the SDK your application configures. The schema and every component stay the same.

::: code-group

```ts [RevenueCat]
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import Purchases from "react-native-purchases";

Purchases.configure({ apiKey: REVENUECAT_API_KEY });

const adapter = revenuecat({ sdk: Purchases });
```

```ts [Adapty]
import { adapty } from "@priemskiyyy/perk-adapty";
import { adapty as adaptySdk } from "react-native-adapty";

await adaptySdk.activate(ADAPTY_PUBLIC_SDK_KEY);

const adapter = adapty({ sdk: adaptySdk });
```

```ts [Your own backend]
import { http } from "@priemskiyyy/perk-http";

const adapter = http({
  request: ({ signal }) => api.entitlements({ signal }),
  identify: () => {},
});
```

:::

[Your own backend](your-backend.md) shows what that endpoint answers, with sign-in, a checkout and a start without internet. [Choose a provider](adapters.md) lists every adapter.

## Next steps

- [Entitlements](entitlements.md): names, provider keys, handles and the three access states.
- [The runtime](runtime.md): `start`, `refresh`, `dispose`, the status and the timeout.
- [Identity](identity.md): switching users, anonymous subjects and recovery.
- [React](react.md): every hook, the provider and server rendering.
- [Testing](testing.md): holding reads and switches to test loading and failure.
