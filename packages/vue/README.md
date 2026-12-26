# @priemskiyyy/perk-vue

Vue composables for [Perk](../core).

```vue
<script setup lang="ts">
import { useEntitlement } from "@priemskiyyy/perk-vue";

const access = useEntitlement(perk.entitlement("premium"));
</script>

<template>
  <Loading v-if="access === 'unknown'" />
  <Upgrade v-else-if="access === 'denied'" />
  <Feature v-else />
</template>
```

A composable takes a handle, which needs no provider, or a name, which reads the nearest `PerkProvider`. Either can be a plain value, a ref or a getter, and the composable follows it when it changes:

```ts
declare module "@priemskiyyy/perk-vue" {
  interface Register {
    perk: typeof perk;
  }
}
```

```vue
<PerkProvider :perk="perk">
  <Application />
</PerkProvider>
```

```ts
const access = useEntitlement("premium");
```

| Composable                     | Returns, as a read-only ref                                      |
| ------------------------------ | ---------------------------------------------------------------- |
| `useEntitlement(source)`       | `unknown`, `granted` or `denied`; skips refresh-only changes     |
| `useLimit(source)`             | A number, `unlimited` or `unknown`; changes only with the amount |
| `useEntitlementStatus(source)` | The Perk's status, shared by every entitlement                   |
| `useNativeEntitlement(source)` | The provider's record for the entitlement, typed by the adapter  |
| `usePerk()`                    | The provider's Perk                                              |
| `usePerkStatus()`              | The provider's Perk status                                       |

`PerkProvider` only publishes the Perk: mounting it starts nothing and unmounting it disposes nothing. Start the Perk where the application boots. A new `perk` on the provider re-points every composable below it.

On the server and until the component is mounted, access and amounts read `unknown`, status reads `idle` and native records read `null`, even for a Perk that already started, and nothing subscribes. So server markup and the hydrating render always agree, like the React binding; the component shows the Perk's state right after it mounts, before the browser paints.

Composables run during component setup. Without a provider, `usePerk`, `usePerkStatus` and every name throw a `PerkError` with code `INVALID_CONFIGURATION` there and then.

Keep the Perk out of deep reactivity: pass it as a plain value or a prop, or hold it in `shallowRef` or `markRaw`. `ref` and `reactive` wrap it in a proxy, and its private fields do not survive one.

Requires Vue 3.5 and `@priemskiyyy/perk` 0.1.
