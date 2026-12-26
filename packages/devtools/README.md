# @priemskiyyy/perk-devtools

An inspector for a running Perk. It shows the adapter, the status and its error, whether the subject is anonymous or identified, the evidence behind the accepted snapshot, and the next recheck. Every entitlement stands there with its provider key and access, and every limit with its amount. A timeline lists the changes of status, subject, access and amount.

It renders into a shadow root, so it neither styles nor is styled by the host page, and it reads nothing but `perk.diagnostics`.

```tsx
import { PerkDevtools } from "@priemskiyyy/perk-devtools/react";
import { perk } from "src/perk";

export const Application = () => (
  <>
    <Inbox />
    {import.meta.env.DEV ? <PerkDevtools perk={perk} /> : null}
  </>
);
```

Without a framework, mount it into any element:

```ts
import { PerkDevtools } from "@priemskiyyy/perk-devtools";

const devtools = new PerkDevtools({ perk });

devtools.mount(document.body);
```

The other wrappers take the same options:

```vue
<script setup lang="ts">
import { PerkDevtools } from "@priemskiyyy/perk-devtools/vue";
</script>

<template>
  <PerkDevtools :perk="perk" />
</template>
```

```tsx
import { PerkDevtools } from "@priemskiyyy/perk-devtools/solid";

<PerkDevtools perk={perk} />;
```

```svelte
<script lang="ts">
  import { createDevtools } from "@priemskiyyy/perk-devtools/svelte";
</script>

<div {@attach createDevtools({ perk })}></div>
```

The Svelte export is an attachment, so it needs Svelte 5.29 or newer. In Vue, keep the Perk out of deep reactivity with `shallowRef` or `markRaw`, because a reactive proxy cannot reach its private fields.

## What it never does

Mounting the inspector, opening it and closing it never start, refresh or dispose the Perk, and unmounting it removes every subscription it made. The only action is the Refresh button, which calls `perk.refresh()` and leaves any failure to show on the status. The timeline records while the panel is closed and renders when it opens.

## The provider's snapshot

Diagnostics name no user and carry no provider payload, so the inspector is safe to show. `native: true` adds a tab with `perk.snapshot`, such as RevenueCat's `CustomerInfo`, as JSON. It is off by default because a provider payload can hold user ids and purchase details. A snapshot JSON cannot hold, such as one with a cycle or a throwing getter, still renders.

```ts
new PerkDevtools({ perk, native: true });
```

## Options

| Option   | Default    | What it does                              |
| -------- | ---------- | ----------------------------------------- |
| `perk`   | required   | The Perk to inspect                       |
| `now`    | `Date.now` | The clock for the timeline's timestamps   |
| `native` | `false`    | Shows the provider's raw snapshot as JSON |

The panel remembers whether it was open, the active tab, its edge and its size in `localStorage`, and works without it. Render it in development builds; nothing in it is meant for production users.

## Verification

The tests run the inspector and every wrapper in jsdom over the mock adapter, with React 19, Vue 3.5 and Solid 1.9, and call the Svelte attachment directly. None has run in a real browser from this repository, and the Svelte attachment has not been mounted by the Svelte compiler here.
