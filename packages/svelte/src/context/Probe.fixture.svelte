<script lang="ts">
  import { getPerk } from "src/context/getPerk";
  import { entitlementStatusStore } from "src/stores/entitlementStatusStore";
  import { entitlementStore } from "src/stores/entitlementStore";
  import { limitStore } from "src/stores/limitStore";
  import { nativeEntitlementStore } from "src/stores/nativeEntitlementStore";
  import { perkStatusStore } from "src/stores/perkStatusStore";
  import type { RegisteredPerk } from "src/types/Register";

  let { expected }: { expected?: RegisteredPerk } = $props();

  const premium = entitlementStore("premium");
  const locked = entitlementStore("exports", (access) => access !== "granted");
  const status = entitlementStatusStore("premium", (current) => current.state);
  const perkState = perkStatusStore((current) => current.state);
  const native = nativeEntitlementStore("premium");
  const widgets = limitStore("widgets");
  const perk = getPerk();
</script>

<output data-provided={perk === expected}
  >{$premium}:{$locked}:{$status}:{$perkState}:{$widgets}:{JSON.stringify(
    $native,
  )}</output
>
