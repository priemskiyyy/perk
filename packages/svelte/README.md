# @priemskiyyy/perk-svelte

Svelte stores for [Perk](../core).

```svelte
<script lang="ts">
  import { entitlementStore } from "@priemskiyyy/perk-svelte";

  const access = entitlementStore(perk.entitlement("premium"));
</script>

{#if $access === "unknown"}
  <Loading />
{:else if $access === "denied"}
  <Upgrade />
{:else}
  <Feature />
{/if}
```

A store takes a handle, which works anywhere, or a name, which reads the Perk a component above published with `setPerk`:

```ts
declare module "@priemskiyyy/perk-svelte" {
  interface Register {
    perk: typeof perk;
  }
}
```

```svelte
<script lang="ts">
  import { setPerk } from "@priemskiyyy/perk-svelte";

  let { perk, children } = $props();

  setPerk(() => perk);
</script>

{@render children()}
```

```ts
const access = entitlementStore("premium");
const locked = entitlementStore("exports", (access) => access !== "granted");
```

| Store                                     | Holds                                                             |
| ----------------------------------------- | ----------------------------------------------------------------- |
| `entitlementStore(source, select?)`       | `unknown`, `granted` or `denied`; skips refresh-only changes      |
| `limitStore(source, select?)`             | A number, `unlimited` or `unknown`; notifies only when it changes |
| `entitlementStatusStore(source, select?)` | The Perk's status, shared by every entitlement                    |
| `nativeEntitlementStore(source)`          | The provider's record for the entitlement, typed by the adapter   |
| `perkStatusStore(select?)`                | The status of the Perk published with `setPerk`                   |
| `getPerk()`                               | The Perk published with `setPerk`, not a store                    |

Stores are lazy readable stores: they subscribe to the Perk only while Svelte subscribes to them, work with `get` and `derived`, and notify only when the value, or the selection from it, changes by `Object.is`. `setPerk` only publishes the Perk: it starts nothing and disposes nothing. Start the Perk where the application boots.

Create a store from a name, and call `getPerk`, while a component initializes. A store binds to the Perk it found then. Without `setPerk` above, they throw a `PerkError` with code `INVALID_CONFIGURATION`.

Unlike the React, Vue and Solid bindings, a store has no mounted phase, so it reads the Perk's current state everywhere, the server included. A server-side Perk is normally never started, so the server renders `unknown` and `idle`. A client that starts its Perk before hydrating renders its own state in the first pass, which can disagree with that markup; start the Perk after hydration, in `onMount`, to keep them identical.

Requires Svelte 5 and `@priemskiyyy/perk` 0.1.
