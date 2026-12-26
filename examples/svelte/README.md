# Lumen on Svelte

The Lumen app from the [React example](../react), rebuilt with [`@priemskiyyy/perk-svelte`](../../packages/svelte). It runs on the same Perk, the same simulated API and the same accounts from `examples/shared`: switching accounts reads as checking until your API answers for the new one, a purchase unlocks Lumen Pro once your API says so, and the access panel shows what Perk publishes. Nothing leaves your browser.

```sh
pnpm install
pnpm build
pnpm --filter example-svelte dev
```

The packages are linked from the workspace, so build them first.

`src/types/Register.d.ts` registers Lumen's Perk once, and `Application.svelte` publishes it with `setPerk`. From there, stores take entitlement names, typed by the schema, and read with `$`:

```svelte
<script lang="ts">
  import { entitlementStore } from "@priemskiyyy/perk-svelte";

  const pro = entitlementStore("pro");
</script>

<button type="button" disabled={$pro !== "granted"}>Noir</button>
```

The devtools mount through `@priemskiyyy/perk-devtools/svelte`, over the same Perk. `pnpm test:unit` runs `src/Application.test.*` in jsdom, and `pnpm test:examples` drives the built app in Chromium (`../frameworks.spec.ts`).
