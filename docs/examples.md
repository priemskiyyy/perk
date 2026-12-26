---
description: "The Perk example applications: one small app in React, Vue, Solid, Svelte and Expo over a simulated entitlement backend, what each shows, and how to run and test them."
---

# Example applications

The repository's [`examples/`](https://github.com/priemskiyyy/perk/tree/main/examples) folder holds one product, Lumen, built five times: in React, Vue, Solid, Svelte and Expo. Lumen is a photo editor with a free tier and a Pro plan. Every gated feature asks Perk before it unlocks, and Perk asks your API, which runs inside the page through [`@priemskiyyy/perk-http`](https://github.com/priemskiyyy/perk/tree/main/packages/adapters/http), so nothing needs a key or a server.

- **Ada** has Lumen Pro and HD exports. **Grace** is on the free plan. A signed-out visitor is a guest, and every sign-out makes a new one.
- Switching accounts calls `perk.identity()`. While the switch runs, every entitlement reads `unknown`, never `denied`, and the app shows the feature as checking.
- **Buy Lumen Pro** and **Start a 20 s trial** change what your API answers, and Perk reads it again. The trial's end is a recheck hint: Perk reads again then, and your API decides.
- Grace has room for three albums, and Pro for as many as you like. The amount is a [limit](entitlements.md#limits), and Lumen does the counting.
- The React example is the full tour. It shows three switches in a row where only the last reaches your API, the evidence behind the accepted answer, the network log, and a timeline of `perk.diagnostics`. Its lab slows your API past the timeout, takes it offline, reloads with the last answer while it is, or switches its session behind Perk's back.
- The Vue, Solid and Svelte examples show the app and its access panel with their binding, and mount the devtools. The Expo app refreshes when it returns to the foreground.

## With a server

[`examples/server`](https://github.com/priemskiyyy/perk/tree/main/examples/server) is Lumen with a real server: [`perk-server`](purchases.md) behind Hono, a worker, and a page that hears of every change. It runs on a playground, so nothing needs an account:

```sh
pnpm build
pnpm --filter example-server dev
cd examples/server && pnpm exec perk play ada buy pro --at web
```

## What they share

The domain, the simulated API, the Tailwind theme and the class recipes are shared in `examples/shared`; each application only renders them, with its framework's binding.

## Run one

```sh
pnpm install
pnpm build
pnpm --filter example-react dev
```

Replace `example-react` with `example-vue`, `example-solid`, `example-svelte` or `example-expo`. The Expo app also runs on a device or simulator with `pnpm --filter example-expo ios` or `android`.

## Test them

```sh
pnpm test:examples
```

This builds the packages and each application, and drives them in Chromium with Playwright:

- At phone and desktop widths, a switch reads unknown and then the new account's answer, with no page errors and no horizontal scroll.
- A purchase unlocks Lumen Pro.
- Three fast switches reach your API once.
- A failed refresh keeps access.
- A reload while your API is offline opens with the last answer.
- A session switched behind Perk's back turns it unknown.
- The devtools show the `http` adapter and name no user.

The Vue, Solid, Svelte and Expo apps run the switch and the purchase. `pnpm test:unit` runs each example's own tests in jsdom.
