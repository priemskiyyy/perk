# Lumen, a Perk example

Lumen is a small photo editor with a free tier and a Pro plan, built to show what Perk decides for each account: `unknown` until your API answers, never another account's access, and honest about what it knows. Your API runs inside the page over `@priemskiyyy/perk-http`, so nothing leaves your browser and no provider account is needed.

```sh
pnpm install
pnpm build
pnpm --filter example-react dev
```

The packages are linked from the workspace, so build them first.

## The tour

The page walks through five sections, each with a "Try this" hint:

1. **Unlock a feature.** Lumen opens signed in as Ada, on Pro. Switch to Grace: while the switch runs, Film, Noir and HD exports read as checking, never as locked, and then show Grace's free plan. Buy Lumen Pro as Grace, and it unlocks once your API says so. Grace has room for three albums and Pro for as many as you like: `useLimit("albums")` reads the amount, and Lumen counts. The access panel beside the app lists each entitlement with its provider key and your API's record, and what each state means.
2. **One account at a time.** The subject panel shows who the app, your API and Perk each think is signed in. **Switch three times fast** calls `perk.identity()` three times in a row: only the last one reaches your API, and the two it replaced end as `SUPERSEDED`, with none of their access ever shown.
3. **Only what can be proven.** The evidence panel shows the source, your API's timestamp, when Perk observed the answer, that no revalidation is proven, and the next recheck. Start the 20 second trial as Grace: Perk schedules one read for its end, and Lumen Pro turns back to denied only when your API says so.
4. **Break your API.** Set the latency past Perk's 5 second timeout, take the API offline, fail the next request, refund Lumen Pro, or move the API's session to the other account behind Perk's back. A failed refresh keeps the access already shown. Reload the page while the API is offline: Lumen opens with the last answer, which `remembered()` kept in the tab's session storage, and the evidence says `cache`. An answer for another account turns access unknown with `IDENTITY_MISMATCH`. The network panel lists every request.
5. **Watch it happen.** The timeline is `perk.diagnostics`, in words: the status, whether the subject is anonymous, and each access change, with no user id. **Restart** replaces the Perk; **Dispose** ends it.

**Reset demo** in the header starts over. The Perk button in the corner opens the devtools over the same Perk.

## How it fits together

The domain lives in [`examples/shared`](../README.md#shared-code), which the Vue, Solid, Svelte and Expo examples use too. This folder is the React page over it.

| File                                                  | Role                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/main.tsx`                                        | Starts Lumen once, outside React, and renders it.                                                       |
| `../shared/lumen/utils/startLumen.ts`                 | Creates your API and the first runtime, and starts the Perk signed in as Ada, as the tests do.          |
| `../shared/lumen/runtime/createLumenRuntime.ts`       | One Perk over the HTTP adapter, with its memory, switch log and diagnostics timeline. A restart is new. |
| `../shared/lumen/backend/createEntitlementBackend.ts` | Your API: sessions, plans, purchases, trials, refunds, latency, outages and the network log.            |
| `src/types/Register.d.ts`                             | Registers the Perk, so hooks take entitlement names and native records are typed.                       |
| `src/components/Lumen/`                               | The product: the account switcher and the features that `useEntitlement` gates.                         |
| `src/components/Access/`                              | What Perk publishes: `useEntitlement` and `useNativeEntitlement` for every entitlement.                 |
| `src/components/Accounts/`, `Evidence/`, `Lab/`       | The subject, the switches, the evidence, your API's grants, the lab and the network.                    |
| `src/components/Timeline/`                            | The diagnostics timeline, read with `useSyncExternalStore`.                                             |
| `src/Application.test.tsx`                            | The flows driven through the buttons, with a fresh API and runtime per test.                            |

Styling is Tailwind with a few `class-variance-authority` recipes in `../shared/ui/styles/`, and icons come from Phosphor.

## Using a real provider

Replace `http({ request, identify })` with the adapter for your provider, such as `revenuecatWeb({ sdk: Purchases })` after `Purchases.configure`, or give the HTTP adapter a `request` over your own API client. Nothing else in the app changes.

## Tests

`pnpm test:unit` runs the example's tests in jsdom against the built packages:

- the first answer, and a switch that reads unknown before Grace's denial
- a purchase, and the albums each plan has room for
- three fast switches with two superseded
- a failed refresh that keeps access, and a reload while the API is offline
- a session switched behind Perk's back
- a trial that ends by a recheck

`pnpm test:examples` drives the built page in Chromium with Playwright (`../lumen.spec.ts`): at 375 and 1280 px wide, a switch reads unknown and then denied with no page errors and no horizontal scroll. It also checks a purchase, the three fast switches against the network log, a failed refresh and a mismatch, a reload while the API is offline, and that the devtools show the `http` adapter and name no user. It is not part of `pnpm check`.
