# Lumen on Expo

Lumen as a React Native app, over the same simulated API, accounts and Perk as the web examples in `examples/shared`. The API runs inside the app, so no server or provider account is needed.

```sh
pnpm build
pnpm --filter example-expo dev
```

How it fits together:

- `index.tsx` starts Lumen signed in as Ada, wraps the app in `PerkProvider`, and calls `perk.refresh()` when the app returns to the foreground, since a purchase or a trial may have changed while it was away.
- `src/types/Register.d.ts` registers the Perk, so `useEntitlement("pro")` is typed without a generic.
- `src/Application.tsx` switches accounts with `perk.identity()`. While a switch runs, the filters and the access card read as unknown, never denied.
- The devtools need a browser DOM, so this app shows `perk.diagnostics` in its footer instead.

To use a real provider, replace the HTTP adapter with `revenuecat({ sdk: Purchases })` or `adapty({ sdk: adapty })` after configuring the SDK; nothing else in the app changes.

Rebuilding the packages while Metro runs deletes and rewrites their `dist/` folders, which Metro can briefly fail to resolve. Reload with `r`, or restart with `--clear`.

`pnpm check` typechecks the app, and `pnpm --filter example-expo build` bundles it for web, which `pnpm test:examples` drives in Chromium. Nothing in this repository runs it on a device.
