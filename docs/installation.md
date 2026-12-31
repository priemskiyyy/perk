---
description: "Every Perk package, what it needs and which versions of React and each provider SDK it supports."
---

# Installation

Perk is split into a dependency-free core, a binding for React and React Native, and one adapter per provider SDK. Install the core, the binding if you render with React, and the adapter for your provider.

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-react @priemskiyyy/perk-revenuecat react-native-purchases
```

Every package is ESM only, side-effect free and ships its own type declarations.

## Requirements

| Tool       | Version                                                                  |
| ---------- | ------------------------------------------------------------------------ |
| TypeScript | Perk is written and typechecked with TypeScript 5.8 in strict mode       |
| Node.js    | 22.18 or newer, when Perk runs on a server or in tests                   |
| Bundler    | Any ESM bundler or runtime that resolves `exports`: Vite, Metro, esbuild |

## Core

| Package                     | Contents                                                                                              |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `@priemskiyyy/perk`         | `Perk`, `entitlement`, `PerkError`, `createEntitlementAdapter` and every public type                  |
| `@priemskiyyy/perk/mock`    | `createTestPerk` for the tests of your components, and `createMockAdapter`, a scriptable provider     |
| `@priemskiyyy/perk/testing` | `testEntitlementAdapter`, the conformance suite for adapter authors. It needs Vitest 4 or 5 as a peer |

The core has no dependencies, and only the `testing` entry imports Vitest.

## Framework binding

| Package                   | Framework           | Peer range     | Reads access with |
| ------------------------- | ------------------- | -------------- | ----------------- |
| `@priemskiyyy/perk-react` | React, React Native | `>=18.2.0 <20` | [Hooks](react.md) |

The binding holds no entitlement logic: it wraps Perk's observables in `useSyncExternalStore`. Without React, use the core directly: every handle has `get` and `subscribe`.

## Providers

An SDK adapter takes the SDK your application configured and lists it as an optional peer dependency, so installing the adapter never installs or upgrades the SDK. Install the SDK yourself, at a version inside the range.

| Package                        | Provider SDK             | Peer range     |
| ------------------------------ | ------------------------ | -------------- |
| `@priemskiyyy/perk-revenuecat` | `react-native-purchases` | `>=10.0.0 <13` |
| `@priemskiyyy/perk-adapty`     | `react-native-adapty`    | `>=4.0.0 <5`   |

There are more, for the web, Capacitor, Expo and the server: [Choose a provider](adapters.md) lists them. For an endpoint of your own there is `@priemskiyyy/perk-http`, which needs no SDK; see [Your own backend](your-backend.md).

## Versions

Every package is `0.1`, besides `@priemskiyyy/perk-server`, which is `0.3`. `@priemskiyyy/perk-cli` works with 0.1, 0.2 and 0.3 of it. The adapters and the binding accept `@priemskiyyy/perk` `>=0.1.0 <0.2` as a peer. The API may still change between minor versions.
