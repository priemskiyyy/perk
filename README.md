# Perk

**Provider-independent, typed, reactive entitlement state for TypeScript.**

Perk answers one question: what does the current subject have access to, according to your entitlement authority? RevenueCat, Adapty, Superwall, Qonversion, Stripe, Chargebee, Stigg or your own backend decides. Perk makes that decision typed, synchronous to read, reactive, and safe across account switches.

```ts
import Purchases from "react-native-purchases";
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";

Purchases.configure({ apiKey: REVENUECAT_API_KEY });

export const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: { premium: entitlement() },
});

await perk.start({ identity: user?.id ?? null });

perk.entitlement("premium").get(); // "unknown" | "granted" | "denied"
```

```tsx
const access = useEntitlement(perk.entitlement("premium"));
```

## Why not read the provider SDK directly

Checking `customerInfo.entitlements.active.premium` is one line. Perk owns what surrounds it:

- **Unknown is not denied.** Every entitlement is `unknown`, `granted` or `denied`. Before the first read, while switching accounts and after a failed first read it is `unknown`, and nothing in Perk turns that into `denied`.
- **How many, too.** `limit()` declares five widgets or three seats, and reads a number, `unlimited` or `unknown`. A missing amount is never unlimited.
- **One account never inherits another's access.** Switching users clears access before the provider is called, supersedes every read of the previous user, and only ever switches to the latest requested user. A read of any other subject is rejected, including a switch made behind Perk's back.
- **One read, one commit.** A provider snapshot updates every entitlement together, so a render never mixes two reads.
- **Honest evidence.** Perk says what the adapter can prove about a snapshot: when it was observed, the provider's own timestamp, whether a revalidation is proven, and the integrity verdict. A resolved promise is never passed off as a fresh network read.
- **Reactive without waste.** Access listeners run only when access changes, not when a refresh starts or ends.
- **Your SDK, untouched.** Adapters take the SDK your application configured, never configure it, and never call a purchase, restore or paywall API.

Perk does not do purchases, paywalls, restores, receipt validation, trials, grace periods or renewal logic. Your provider keeps doing those. When people buy at more than one place, [`perk-server`](packages/server) puts these together on your server. A client-side `granted` is for the user interface: protect server resources on the server.

## Packages

| Package                                                                            | What it is                                                                                                                                         |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/perk`](packages/core)                                               | The runtime, the mock adapter and the adapter test kit                                                                                             |
| [`@priemskiyyy/perk-server`](packages/server)                                      | Who may use what, wherever they paid: RevenueCat, Adapty, Stripe, Polar, Paddle, Lemon Squeezy, Dodo Payments, Creem and Chargebee, on your server |
| [`@priemskiyyy/perk-cli`](packages/cli)                                            | The `perk` command: why, look, gift, check and play                                                                                                |
| [`@priemskiyyy/perk-react`](packages/react)                                        | Hooks and a provider, for React and React Native                                                                                                   |
| [`@priemskiyyy/perk-vue`](packages/vue)                                            | Composables and a provider for Vue                                                                                                                 |
| [`@priemskiyyy/perk-solid`](packages/solid)                                        | Primitives and a provider for Solid                                                                                                                |
| [`@priemskiyyy/perk-svelte`](packages/svelte)                                      | Stores and a context for Svelte                                                                                                                    |
| [`@priemskiyyy/perk-devtools`](packages/devtools)                                  | A read-only inspector, with React, Vue, Solid and Svelte wrappers                                                                                  |
| [`@priemskiyyy/perk-revenuecat`](packages/adapters/revenuecat)                     | RevenueCat, React Native (`react-native-purchases`)                                                                                                |
| [`@priemskiyyy/perk-revenuecat-web`](packages/adapters/revenuecat-web)             | RevenueCat, web (`@revenuecat/purchases-js`)                                                                                                       |
| [`@priemskiyyy/perk-revenuecat-capacitor`](packages/adapters/revenuecat-capacitor) | RevenueCat, Capacitor (`@revenuecat/purchases-capacitor`)                                                                                          |
| [`@priemskiyyy/perk-revenuecat-rest`](packages/adapters/revenuecat-rest)           | RevenueCat REST API v2, server                                                                                                                     |
| [`@priemskiyyy/perk-adapty`](packages/adapters/adapty)                             | Adapty, React Native (`react-native-adapty`)                                                                                                       |
| [`@priemskiyyy/perk-adapty-capacitor`](packages/adapters/adapty-capacitor)         | Adapty, Capacitor (`@adapty/capacitor`)                                                                                                            |
| [`@priemskiyyy/perk-superwall`](packages/adapters/superwall)                       | Superwall, Expo (`expo-superwall`)                                                                                                                 |
| [`@priemskiyyy/perk-qonversion`](packages/adapters/qonversion)                     | Qonversion, React Native (`@qonversion/react-native-sdk`)                                                                                          |
| [`@priemskiyyy/perk-http`](packages/adapters/http)                                 | Your own entitlements endpoint, through your own client                                                                                            |
| [`@priemskiyyy/perk-clerk`](packages/adapters/clerk)                               | Clerk Billing, web and Expo (the loaded Clerk)                                                                                                     |
| [`@priemskiyyy/perk-kinde`](packages/adapters/kinde)                               | Kinde billing, web (`@kinde/js-utils`)                                                                                                             |
| [`@priemskiyyy/perk-schematic`](packages/adapters/schematic)                       | Schematic, over its API                                                                                                                            |
| [`@priemskiyyy/perk-stripe`](packages/adapters/stripe)                             | Stripe Entitlements, server (`stripe`)                                                                                                             |
| [`@priemskiyyy/perk-chargebee`](packages/adapters/chargebee)                       | Chargebee entitlements, server (`chargebee`)                                                                                                       |
| [`@priemskiyyy/perk-stigg`](packages/adapters/stigg)                               | Stigg, browser (`@stigg/js-client-sdk`)                                                                                                            |
| [`@priemskiyyy/perk-stigg-node`](packages/adapters/stigg-node)                     | Stigg, server (`@stigg/node-server-sdk`)                                                                                                           |
| [`@priemskiyyy/perk-autumn`](packages/adapters/autumn)                             | Autumn, server (`autumn-js`)                                                                                                                       |
| [`@priemskiyyy/perk-openmeter`](packages/adapters/openmeter)                       | OpenMeter, server (`@openmeter/sdk`, a beta)                                                                                                       |
| [`@priemskiyyy/perk-recurly`](packages/adapters/recurly)                           | Recurly entitlements, server (`recurly`)                                                                                                           |
| [`@priemskiyyy/perk-salable`](packages/adapters/salable)                           | Salable entitlements, server (`@salable/sdk`)                                                                                                      |

Every package is ESM only, side-effect free and typed. The core has no dependencies.

## Documentation

The documentation site lives in [`docs/`](docs): `pnpm dev:docs` serves it locally.

- [Purchases on your server](docs/purchases.md), when people buy at more than one place
- [Your own backend](docs/your-backend.md), from the endpoint to a start without internet
- [Writing an adapter](docs/writing-an-adapter.md), for another provider
- [Writing a shop](docs/writing-a-shop.md), for another place where people pay
- [Providers](docs/providers.md): which SDKs fit, and the adapter roadmap
- [Architecture](docs/internals/architecture.md): the owners, the invariants, and the test that guards each one

## Examples

[`examples/`](examples) holds one small app in React, Vue, Solid, Svelte and Expo, over a simulated entitlement backend through `@priemskiyyy/perk-http`: sign in as Alice or Bob, buy premium, take the backend offline, and watch the devtools. `pnpm --filter example-react dev` runs one; `pnpm test:examples` runs them all in Chromium. [`examples/server`](examples/server) is a whole product with a server, a worker and a page, where `perk play ada buy pro` unlocks the open page. See [Example applications](docs/examples.md).

## Status

Nothing is published yet, and the API may still change before the first release. The SDK adapters are tested against fakes that are typechecked against the real SDKs. Those for Stripe, Chargebee, Autumn, Kinde, OpenMeter, Recurly and Salable, and six shops of `perk-server`, are tested once more over the provider's real library, with a pretend server behind it. The RevenueCat REST adapter runs against a fake of its documented API. None has run on a device or against a provider's backend from this repository. `perk-server` and `perk-cli` also wait for [Relay](https://github.com/priemskiyyy/relay) and its Dock, which are not on npm yet.

## Development

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm check:release
```

`pnpm check` builds every package, then runs TypeScript, ESLint, the lint-rule probes, Prettier, the samples of the server's pages, the unit tests and the PostgreSQL tests. `pnpm check:release` adds the documentation, the packed consumer, the release metadata and the example applications. `pnpm test:mutation` plants known mistakes one at a time and expects a test to notice each of them. See [CONTRIBUTING.md](CONTRIBUTING.md), [SUPPORT.md](SUPPORT.md) and [RELEASING.md](RELEASING.md).

## License

[MIT](LICENSE)
