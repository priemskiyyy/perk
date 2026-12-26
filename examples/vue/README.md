# Lumen on Vue

The Lumen app from the [React example](../react), rebuilt with [`@priemskiyyy/perk-vue`](../../packages/vue). It runs on the same Perk, the same simulated API and the same accounts from `examples/shared`: switching accounts reads as checking until your API answers for the new one, a purchase unlocks Lumen Pro once your API says so, and the access panel shows what Perk publishes. Nothing leaves your browser.

```sh
pnpm install
pnpm build
pnpm --filter example-vue dev
```

The packages are linked from the workspace, so build them first.

`src/types/Register.d.ts` registers Lumen's Perk once, and `Application.vue` publishes it with `PerkProvider`. From there, composables take entitlement names, typed by the schema, and return computed refs:

```vue
<script setup lang="ts">
import { useEntitlement } from "@priemskiyyy/perk-vue";

const pro = useEntitlement("pro");
</script>

<template>
  <button type="button" :disabled="pro !== 'granted'">Noir</button>
</template>
```

The devtools mount through `@priemskiyyy/perk-devtools/vue`, over the same Perk. `pnpm test:unit` runs `src/Application.test.*` in jsdom, and `pnpm test:examples` drives the built app in Chromium (`../frameworks.spec.ts`).
